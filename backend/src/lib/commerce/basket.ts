import type { Prisma } from "@prisma/client";
import { productDetails, productView } from "../catalog.js";
import { db } from "../db.js";
import { field, object, ShopError, type Input } from "./http.js";

export type Delivery = "standard" | "express";
export function deliveryMethod(value: unknown): Delivery {
  if (!value || value === "standard") return "standard";
  if (value === "express") return value;
  throw new ShopError(400, "Select standard or express delivery.");
}

export function computeTotals(lines: { price: number; salePrice: number; quantity: number }[], delivery: Delivery, percent: number) {
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const saleSubtotal = lines.reduce((sum, line) => sum + line.salePrice * line.quantity, 0);
  const couponDiscount = Math.floor(saleSubtotal * percent / 100);
  const merchandise = saleSubtotal - couponDiscount;
  const shipping = !lines.length ? 0 : delivery === "express" ? 300 : merchandise >= 12000 ? 0 : 150;
  return { subtotal, discount: subtotal - merchandise, shipping, total: merchandise + shipping };
}

// Serialize edits for this shopper, including requests from multiple browser tabs.
export async function lockShopper(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
}

export async function cartSummary(userId: string, delivery: Delivery, coupon?: string, tx: Prisma.TransactionClient = db) {
  const rows = await tx.cartItem.findMany({
    where: { cart: { userId } }, include: { product: { include: productDetails } }, orderBy: { createdAt: "asc" },
  });
  const items = rows.map(row => ({ product: productView(row.product), quantity: row.quantity }));
  const lines = items.map(({ product, quantity }) => ({ price: product.price, salePrice: product.discountPrice ?? product.price, quantity }));
  let percent = 0;
  if (coupon?.trim()) {
    const offer = await tx.coupon.findUnique({ where: { code: coupon.trim().toUpperCase() } });
    if (!offer?.active || (offer.expiresAt && offer.expiresAt <= new Date())) throw new ShopError(400, "This offer code is unavailable.");
    percent = offer.percent;
  }
  return { items, ...computeTotals(lines, delivery, percent) };
}

function cartLine(value: unknown) {
  const input = object(value);
  const productId = field(input.productId, "product ID", 80);
  if (typeof input.quantity !== "number" || !Number.isInteger(input.quantity) || input.quantity < 0 || input.quantity > 99) {
    throw new ShopError(400, "Choose a quantity between 0 and 99.");
  }
  return { productId, quantity: input.quantity };
}

export async function updateCart(userId: string, input: Input) {
  await db.$transaction(async tx => {
    await lockShopper(tx, userId);
    const cart = await tx.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    const isImport = Array.isArray(input.merge);
    if (isImport) {
      if ((input.merge as unknown[]).length > 100) throw new ShopError(400, "Too many cart items.");
      const mergeId = field(input.mergeId, "cart import ID", 100);
      const logged = await tx.cartImport.createMany({ data: [{ cartId: cart.id, mergeId }], skipDuplicates: true });
      if (!logged.count) return;
    }
    const lines = isImport ? (input.merge as unknown[]).map(cartLine) : [cartLine(input)];
    for (const line of lines) {
      const key = { cartId: cart.id, productId: line.productId };
      if (!line.quantity) {
        if (!isImport) await tx.cartItem.deleteMany({ where: key });
        continue;
      }
      const product = await tx.product.findFirst({ where: { id: line.productId, active: true } });
      if (!product || product.stock < 1) {
        if (isImport) continue;
        throw new ShopError(409, "This watch is unavailable.");
      }
      const existing = isImport ? await tx.cartItem.findUnique({ where: { cartId_productId: key } }) : null;
      const quantity = isImport ? Math.min(99, product.stock, line.quantity + (existing?.quantity ?? 0)) : line.quantity;
      if (quantity > product.stock) throw new ShopError(409, "Only " + product.stock + " pieces are available.");
      await tx.cartItem.upsert({ where: { cartId_productId: key }, create: { ...key, quantity }, update: { quantity } });
    }
  });
  return cartSummary(userId, "standard");
}

export async function wishlist(userId: string) {
  const items = await db.wishlistItem.findMany({
    where: { wishlist: { userId }, product: { active: true } },
    include: { product: { include: productDetails } }, orderBy: { createdAt: "desc" },
  });
  return { products: items.map(item => productView(item.product)) };
}

export async function updateWishlist(userId: string, input: Input) {
  await db.$transaction(async tx => {
    await lockShopper(tx, userId);
    const list = await tx.wishlist.upsert({ where: { userId }, create: { userId }, update: {} });
    if (Array.isArray(input.merge)) {
      if (input.merge.length > 100) throw new ShopError(400, "Too many wishlist items.");
      const ids = input.merge.map(id => field(id, "product ID", 80));
      const products = await tx.product.findMany({ where: { active: true, id: { in: ids } }, select: { id: true } });
      await tx.wishlistItem.createMany({ data: products.map(p => ({ productId: p.id, wishlistId: list.id })), skipDuplicates: true });
      return;
    }
    const productId = field(input.productId, "product ID", 80);
    if (typeof input.saved !== "boolean") throw new ShopError(400, "Choose whether to save the watch.");
    const where = { productId, wishlistId: list.id };
    if (!input.saved) {
      await tx.wishlistItem.deleteMany({ where });
      return;
    }
    const product = await tx.product.findFirst({ where: { id: productId, active: true }, select: { id: true } });
    if (!product) throw new ShopError(404, "Watch unavailable.");
    await tx.wishlistItem.createMany({ data: [where], skipDuplicates: true });
  });
  return wishlist(userId);
}

