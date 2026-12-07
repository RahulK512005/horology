import { z } from "zod";

const short = z.string().trim().min(1).max(140);
const slug = z.string().trim().min(1).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase slug with hyphens.");
const whole = z.number().int().nonnegative().max(10000000);

function validImage(value: string) {
  if (/^\/images\/[a-zA-Z0-9_-]+\.(?:webp|jpg|jpeg|png|avif)$/.test(value)) return true;
  try {
    const url = new URL(value);
    return !!process.env.CLOUDINARY_CLOUD_NAME && url.origin === "https://res.cloudinary.com" &&
      url.pathname.startsWith("/" + process.env.CLOUDINARY_CLOUD_NAME + "/image/upload/");
  } catch { return false; }
}

export const productInput = z.object({
  id: z.string().min(1).optional(), name: short, slug, brand: short, categoryId: short,
  audience: z.enum(["men", "women", "unisex"]), description: z.string().trim().min(1).max(5000),
  price: whole.positive(), discountPrice: whole.positive().nullable(), stock: whole,
  movement: short, caseMaterial: short, caseDiameter: z.number().int().min(1).max(100), strapMaterial: short,
  dialColor: short, waterResistance: short, featured: z.boolean(), newArrival: z.boolean(), active: z.boolean(),
  images: z.array(z.string().max(1000).refine(validImage, "Use a catalog image or upload a photo.")).min(1, "Add a product image.").max(8),
}).refine(product => product.discountPrice === null || product.discountPrice < product.price, {
  message: "The sale price must be less than the regular price.",
});

export const categoryInput = z.object({ id: z.string().min(1).optional(), name: short, slug });
export const idInput = z.object({ id: z.string().min(1) });
export const sections = ["products", "categories", "orders", "customers", "reviews", "messages"] as const;
export type Section = typeof sections[number];
export function sectionFrom(value?: string): Section {
  return sections.find(section => section === value) || "products";
}
