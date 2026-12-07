import { z } from "zod";
import { db } from "./db.js";
import { HttpError } from "./http.js";
import { categoryInput, idInput, productInput } from "./admin-validation.js";

export async function adminMetrics() {
  const [sales, customers, products, lowStock] = await Promise.all([
    db.order.aggregate({ _sum: { total: true }, _count: true }),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count({ where: { active: true } }),
    db.product.count({ where: { active: true, stock: { lte: 3 } } }),
  ]);
  return { revenue: sales._sum.total ?? 0, orders: sales._count, customers, products, lowStock };
}

export const pageSize = 20;
export async function adminRecords(section: string, page: number) {
  const pagination = { skip: (page - 1) * pageSize, take: pageSize + 1 };
  const recent = { createdAt: "desc" } as const;
  switch (section) {
    case "products": return db.product.findMany({ ...pagination, include: { images: { orderBy: { position: "asc" } }, category: true }, orderBy: [{ name: "asc" }, { id: "asc" }] });
    case "categories": return db.category.findMany({ ...pagination, include: { _count: { select: { products: true } } }, orderBy: { name: "asc" } });
    case "orders": return db.order.findMany({ ...pagination, include: { user: { select: { name: true, email: true } }, items: true }, orderBy: recent });
    case "customers": return db.user.findMany({ ...pagination, where: { role: "CUSTOMER" }, select: { id: true, name: true, email: true, active: true, _count: { select: { orders: true } } }, orderBy: recent });
    case "reviews": return db.review.findMany({ ...pagination, include: { product: { select: { name: true } } }, orderBy: recent });
    case "messages": return db.contactMessage.findMany({ ...pagination, orderBy: recent });
    default: throw new HttpError(404, "Unknown admin section.");
  }
}

export async function changeRecord(section: string, input: unknown, remove: boolean) {
  if (remove) {
    const { id } = idInput.parse(input);
    if (section === "products") {
      // Preserve the product foreign key and purchase history when removing a listing.
      await db.product.update({ where: { id }, data: { active: false } });
      return "Product withdrawn from the store.";
    }
    if (section === "categories") {
      await db.category.delete({ where: { id } });
      return "Category deleted.";
    }
    throw new HttpError(405, "This record cannot be deleted.");
  }

  switch (section) {
    case "products": {
      const { id, images, ...fields } = productInput.parse(input);
      const photos = images.map((url, position) => ({ url, position, alt: fields.name + ", view " + (position + 1) }));
      if (id) {
        await db.product.update({ where: { id }, data: { ...fields, images: { deleteMany: {}, create: photos } } });
      } else {
        await db.product.create({ data: { ...fields, images: { create: photos } } });
      }
      return "Product saved.";
    }
    case "categories": {
      const { id, ...data } = categoryInput.parse(input);
      if (id) await db.category.update({ where: { id }, data });
      else await db.category.create({ data });
      return "Category saved.";
    }
    case "customers": {
      const { id, active } = z.object({ id: z.string(), active: z.boolean() }).parse(input);
      await db.$transaction(async tx => {
        const result = await tx.user.updateMany({ where: { id, role: "CUSTOMER" }, data: { active } });
        if (!result.count) throw new HttpError(404, "Customer not found.");
        if (!active) {
          await tx.session.deleteMany({ where: { userId: id } });
          await tx.passwordResetToken.deleteMany({ where: { userId: id } });
        }
      });
      return active ? "Customer access restored." : "Customer access suspended.";
    }
    case "reviews": {
      const { id, approved } = z.object({ id: z.string(), approved: z.boolean() }).parse(input);
      await db.$transaction(async tx => {
        const review = await tx.review.update({ where: { id }, data: { approved } });
        const ratings = await tx.review.aggregate({ where: { productId: review.productId, approved: true }, _avg: { rating: true } });
        await tx.product.update({ where: { id: review.productId }, data: { rating: ratings._avg.rating ?? 0 } });
      });
      return approved ? "Review published." : "Review hidden.";
    }
    case "orders": {
      const { id, status } = z.object({ id: z.string(), status: z.enum(["PROCESSING", "SHIPPED", "DELIVERED"]) }).parse(input);
      const previous = { PROCESSING: "CONFIRMED", SHIPPED: "PROCESSING", DELIVERED: "SHIPPED" };
      const change = await db.order.updateMany({ where: { id, status: previous[status] }, data: { status } });
      if (!change.count) throw new HttpError(409, "This order changed. Refresh to see its current status.");
      return "Order status updated.";
    }
    default: throw new HttpError(404, "Unknown admin action.");
  }
}
