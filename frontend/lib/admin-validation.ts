export const sections = ["products", "categories", "orders", "customers", "reviews", "messages"] as const;
export type Section = (typeof sections)[number];

export function sectionFrom(value?: string): Section {
  return sections.find((section) => section === value) || "products";
}
