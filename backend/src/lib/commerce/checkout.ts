import type { Prisma } from "@prisma/client";
import { db } from "../db.js";
import { cartSummary, deliveryMethod, lockShopper } from "./basket.js";
import { field, object, ShopError, type Input } from "./http.js";
import { createGatewayOrder, gatewayConfig, readGatewayPayment, verifySignature } from "./razorpay.js";
import { expireReservations, openStatuses, readSnapshot, releaseHold, reserveStock, type ShippingAddress, type Snapshot } from "./reservations.js";

function shippingAddress(input: unknown): ShippingAddress {
  const address = object(input);
  const email = field(address.email, "email address", 254).toLowerCase();
  const phone = field(address.phone, "phone number", 25).replace(/[\s()-]/g, "");
  const postalCode = field(address.postalCode, "PIN code", 6);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new ShopError(400, "Enter a valid email address.");
  if (!/^(?:\+91|91)?[6-9]\d{9}$/.test(phone)) throw new ShopError(400, "Enter a valid Indian mobile number.");
  if (!/^[1-9]\d{5}$/.test(postalCode) || !["IN", "India"].includes(String(address.country))) {
    throw new ShopError(400, "Choose an Indian delivery address with a six-digit PIN code.");
  }
  return {
    name: field(address.name, "name"), email, phone, line1: field(address.line1, "street address", 250),
    line2: address.line2 ? field(address.line2, "address line", 250) : "",
    city: field(address.city, "city", 100), state: field(address.state, "state", 100), postalCode, country: "IN",
  };
}

export async function startCheckout(userId: string, input: Input) {
  const { keyId } = gatewayConfig();
  const address = shippingAddress(input.address);
  const delivery = deliveryMethod(input.delivery);
  const coupon = input.coupon ? field(input.coupon, "offer code", 40).toUpperCase() : "";
  await expireReservations();
  const hold = await db.$transaction(async tx => {
    await lockShopper(tx, userId);
    const cart = await cartSummary(userId, delivery, coupon, tx);
    const snapshot: Snapshot = {
      address, delivery, coupon, subtotal: cart.subtotal, discount: cart.discount, shipping: cart.shipping, total: cart.total,
      items: cart.items.map(({ product, quantity }) => ({
        productId: product.id, name: product.name, price: product.discountPrice ?? product.price, quantity,
      })),
    };
    const existing = await tx.payment.findFirst({ where: { userId, status: { in: openStatuses } } });
    if (existing) {
      // PostgreSQL JSONB may reorder keys. Compare stable data fields rather than JSON text.
      const prior = readSnapshot(existing.snapshot);
      const sameAddress = Object.entries(address).every(([key, value]) => prior.address[key as keyof ShippingAddress] === value);
      const sameLines = snapshot.items.length === prior.items.length && snapshot.items.every((line, i) =>
        line.productId === prior.items[i].productId && line.quantity === prior.items[i].quantity && line.price === prior.items[i].price);
      if (existing.status === "READY" && sameAddress && sameLines && prior.delivery === delivery && prior.coupon === coupon && prior.total === cart.total) {
        return existing;
      }
      throw new ShopError(409, "A checkout is open. Close that payment window and release its reservation before starting again.");
    }
    if (!(await reserveStock(tx, snapshot.items))) throw new ShopError(409, "Stock changed. Review the quantities in your bag.");
    return tx.payment.create({ data: {
      userId, amount: snapshot.total * 100, snapshot: snapshot as Prisma.InputJsonValue,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    } });
  });
  if (hold.providerOrderId) return { keyId, providerOrderId: hold.providerOrderId, amount: hold.amount, currency: "INR" };

  try {
    const order = await createGatewayOrder(hold.id, hold.amount);
    if (order.amount !== hold.amount || order.currency !== "INR" || !/^order_[a-zA-Z0-9]+$/.test(order.id)) {
      throw new ShopError(502, "The gateway returned an invalid order.");
    }
    const linked = await db.payment.updateMany({
      where: { id: hold.id, status: "CREATING" }, data: { providerOrderId: order.id, status: "READY" },
    });
    if (!linked.count) throw new ShopError(409, "Checkout expired. Please start again.");
    return { keyId, providerOrderId: order.id, amount: order.amount, currency: order.currency };
  } catch (error) {
    await releaseHold(hold.id, "FAILED");
    throw error;
  }
}

export async function cancelCheckout(userId: string, providerOrderId: string) {
  const hold = await db.payment.findFirst({ where: { userId, providerOrderId } });
  if (hold) await releaseHold(hold.id, "CANCELLED");
  return { released: true };
}

export async function verifyCheckout(userId: string, input: Input) {
  const providerOrderId = field(input.razorpay_order_id, "order ID", 100);
  const paymentId = field(input.razorpay_payment_id, "payment ID", 100);
  const signature = field(input.razorpay_signature, "signature", 100);
  const pending = await db.payment.findFirst({ where: { providerOrderId, userId } });
  if (!pending?.providerOrderId) throw new ShopError(404, "Checkout could not be found.");
  if (!verifySignature(pending.providerOrderId + "|" + paymentId, signature, gatewayConfig().secret)) {
    throw new ShopError(400, "Payment signature verification failed.");
  }
  return confirmCapture(providerOrderId, paymentId);
}

// The signed browser return and signed webhook converge on ONE locked payment row.
export async function confirmCapture(providerOrderId: string, paymentId: string) {
  const intent = await db.payment.findUnique({ where: { providerOrderId } });
  if (!intent) throw new ShopError(404, "Checkout could not be found.");
  if (intent.orderId && intent.providerPaymentId === paymentId) return { orderId: intent.orderId };
  const captured = await readGatewayPayment(paymentId);
  if (captured.id !== paymentId || captured.order_id !== providerOrderId || captured.currency !== "INR" ||
      captured.amount !== intent.amount || captured.status !== "captured" || (captured.amount_refunded ?? 0) > 0) {
    throw new ShopError(409, "Payment capture is pending or could not be verified. Check order history before trying again.");
  }
  const result = await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "Payment" WHERE id = ${intent.id} FOR UPDATE`;
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: intent.id } });
    if (payment.orderId) return { orderId: payment.orderId };
    if (payment.status === "REFUND_REVIEW") return null;
    const snapshot = readSnapshot(payment.snapshot);
    // A late payment may arrive after the reservation was released. Acquire fresh
    // stock or persist an exception that can be reconciled in the gateway dashboard.
    if (!openStatuses.includes(payment.status) && !await reserveStock(tx, snapshot.items)) {
      await tx.payment.update({ where: { id: payment.id }, data: { providerPaymentId: paymentId, status: "REFUND_REVIEW" } });
      return null;
    }
    await lockShopper(tx, payment.userId);
    const order = await tx.order.create({ data: {
      userId: payment.userId, address: snapshot.address, delivery: snapshot.delivery,
      subtotal: snapshot.subtotal, discount: snapshot.discount, shipping: snapshot.shipping, total: snapshot.total,
      items: { create: snapshot.items },
    } });
    await tx.payment.update({ where: { id: payment.id }, data: { status: "CAPTURED", providerPaymentId: paymentId, orderId: order.id } });
    for (const line of snapshot.items) {
      const current = await tx.cartItem.findFirst({ where: { cart: { userId: payment.userId }, productId: line.productId } });
      if (!current) continue;
      if (current.quantity <= line.quantity) await tx.cartItem.delete({ where: { id: current.id } });
      else await tx.cartItem.update({ where: { id: current.id }, data: { quantity: { decrement: line.quantity } } });
    }
    return { orderId: order.id };
  });
  if (!result) throw new ShopError(409, "Payment received after stock ran out. Contact support with payment reference " + paymentId + " for a refund.");
  return result;
}

