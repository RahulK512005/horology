import type { MetadataRoute } from "next";
import { listProducts } from "@/lib/backend";
import { collections } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin =
    process.env.APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");
  const paths = ["/", "/shop", "/about", "/contact", ...Object.keys(collections).map(slug => "/collections/" + slug)];
  const products = await listProducts();
  return [
    ...paths.map(path => ({ url: new URL(path, origin).href })),
    ...products.map(product => ({ url: new URL("/watches/" + product.slug, origin).href, lastModified: product.updatedAt })),
  ];
}
