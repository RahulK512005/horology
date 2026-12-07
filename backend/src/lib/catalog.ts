import type { Prisma } from "@prisma/client";
import { db } from "./db.js";

export const productDetails = {
  category: { select: { name: true, slug: true } },
  images: { orderBy: { position: "asc" }, select: { url: true, alt: true, position: true } },
  reviews: {
    where: { approved: true }, orderBy: { createdAt: "desc" }, take: 30,
    select: { id: true, author: true, rating: true, body: true, createdAt: true },
  },
} satisfies Prisma.ProductInclude;

type ProductRecord = Prisma.ProductGetPayload<{ include: typeof productDetails }>;

export function productView(record: ProductRecord) {
  return {
    ...record,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    reviews: record.reviews.map(review => ({ ...review, createdAt: review.createdAt.toISOString() })),
  };
}

export type ProductView = ReturnType<typeof productView>;

export async function listProducts(ids?: string[]): Promise<ProductView[]> {
  const rows = await db.product.findMany({
    where: { active: true, ...(ids && { id: { in: ids } }) },
    include: productDetails,
    orderBy: [{ newArrival: "desc" }, { createdAt: "asc" }, { id: "asc" }],
  });
  return rows.map(productView);
}

export async function getProduct(slug: string): Promise<ProductView | null> {
  const row = await db.product.findFirst({ where: { active: true, slug }, include: productDetails });
  return row ? productView(row) : null;
}

export function listCategories() {
  return db.category.findMany({ orderBy: { name: "asc" } });
}

