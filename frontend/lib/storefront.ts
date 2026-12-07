import type { ProductView } from "./types";

export const rupees = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export const sellingPrice = (watch: ProductView) => watch.discountPrice ?? watch.price;

export const collections = {
  classics: { title: "The Classics", description: "Clean dials, familiar proportions and a place in every rotation.", category: "quartz" },
  minimalist: { title: "Modern Minimal", description: "A study in balance, proportion and the beauty of restraint.", category: "minimalist" },
  automatic: { title: "Automatic Masterpieces", description: "Mechanical movements powered by the motion of your wrist.", category: "automatic" },
  luxury: { title: "The Signature Collection", description: "Distinctive silhouettes and richly detailed finishes.", category: "luxury" },
  men: { title: "Men’s Watches", description: "Discover mechanical, dress and sport watches across the collection." },
  women: { title: "Women’s Watches", description: "Expressive dials and carefully considered dimensions." },
  "new-arrivals": { title: "New Arrivals", description: "The latest additions to the HOROLOGY collection." },
} as const;

export type CollectionSlug = keyof typeof collections;

export function isCollection(slug: string): slug is CollectionSlug {
  return Object.prototype.hasOwnProperty.call(collections, slug);
}

export function inCollection(watch: ProductView, slug: CollectionSlug) {
  if (slug === "men" || slug === "women") return [slug, "unisex"].includes(watch.audience);
  if (slug === "new-arrivals") return watch.newArrival;
  return watch.category.slug === collections[slug].category;
}

export type Query = Record<string, string | string[] | undefined>;
export function field(query: Query, key: string) {
  const value = query[key];
  return typeof value === "string" ? value.trim() : "";
}

export function filterWatches(watches: ProductView[], query: Query) {
  const keywords = field(query, "q").toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = watches.filter((watch) => {
    const text = [watch.name, watch.brand, watch.category.name, watch.movement, watch.strapMaterial, watch.dialColor, watch.audience].join(" ").toLowerCase();
    const price = sellingPrice(watch);
    return keywords.every((word) => text.includes(word))
      && (!field(query, "category") || watch.category.slug === field(query, "category"))
      && (!field(query, "brand") || watch.brand === field(query, "brand"))
      && (!field(query, "movement") || watch.movement === field(query, "movement"))
      && (!field(query, "strap") || watch.strapMaterial === field(query, "strap"))
      && (!field(query, "dial") || watch.dialColor === field(query, "dial"))
      && (field(query, "stock") !== "available" || watch.stock > 0)
      && (!field(query, "min") || price >= Number(field(query, "min")))
      && (!field(query, "max") || price <= Number(field(query, "max")));
  });

  switch (field(query, "sort")) {
    case "price-asc": return filtered.sort((a, b) => sellingPrice(a) - sellingPrice(b));
    case "price-desc": return filtered.sort((a, b) => sellingPrice(b) - sellingPrice(a));
    case "rating": return filtered.sort((a, b) => b.rating - a.rating);
    case "popular": return filtered.sort((a, b) => b.reviews.length - a.reviews.length || b.rating - a.rating);
    case "newest": return filtered.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    default: return filtered.sort((a, b) => Number(b.featured) - Number(a.featured));
  }
}
