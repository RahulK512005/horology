import { Prisma } from "@prisma/client";
import { db } from "../db.js";
import type { Delivery } from "./basket.js";
import { ShopError } from "./http.js";

export type ShippingAddress = {
  name: string; email: string; phone: string; line1: string; line2: string;
  city: string; state: string; postalCode: string; country: string;
};
export type Snapshot = {
  address: ShippingAddress; delivery: Delivery; coupon: string;
  subtotal: number; discount: number; shipping: number; total: number;
  items: { productId: string; name: string; price: number; quantity: number }[];
};

export const openStatuses = ["CREATING", "READY"];

export function readSnapshot(value: Prisma.JsonValue) {
  // Only the checkout service writes this version of the server-side snapshot.
  return value as unknown as Snapshot;
}

// Lock in product-ID order so two multi-watch reservations can complete safely.
export async function reserveStock(tx: Prisma.TransactionClient, items: Snapshot["items"]) {
  if (!items.length) throw new ShopError(409, "Your bag is empty.");
  const ids = items.map(item => item.productId).sort();
  const rows = await tx.$queryRaw<{ id: string; stock: number; active: boolean }[]>`
    SELECT id, stock, active FROM "Product" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE
  `;
  const stock = new Map(rows.map(row => [row.id, row.active ? row.stock : 0]));
  if (items.some(item => (stock.get(item.productId) ?? 0) < item.quantity)) return false;
  for (const item of items) {
    await tx.product.update({ where: { id: item.productId }, data: { stock: { decrement: item.quantity } } });
  }
  return true;
}

export async function releaseHold(id: string, reason: "EXPIRED" | "FAILED" | "CANCELLED") {
  await db.$transaction(async tx => {
    const changed = await tx.payment.updateMany({
      where: { id, status: { in: openStatuses }, ...(reason === "EXPIRED" && { expiresAt: { lte: new Date() } }) },
      data: { status: reason },
    });
    if (!changed.count) return;
    const payment = await tx.payment.findUniqueOrThrow({ where: { id } });
    const items = readSnapshot(payment.snapshot).items.sort((a, b) => a.productId.localeCompare(b.productId));
    for (const item of items) {
      await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
    }
  });
}

export async function expireReservations() {
  const expired = await db.payment.findMany({
    where: { status: { in: openStatuses }, expiresAt: { lte: new Date() } }, take: 100, select: { id: true },
    orderBy: { expiresAt: "asc" },
  });
  for (const hold of expired) await releaseHold(hold.id, "EXPIRED");
}

