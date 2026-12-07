import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
// All names, specifications, prices and reviews belong to this demonstration catalog.
// Rows use stable slugs so running the seed again preserves edits and real inventory.
const watches = [
  ["Meridian Noir", "automatic", "men", 46900, 42900, "Obsidian", "Leather", 40],
  ["Mariner Deep", "sports", "unisex", 38900, null, "Midnight blue", "Steel bracelet", 42],
  ["Atlas Chronograph", "chronograph", "men", 32900, 29900, "Ivory", "Leather", 42],
  ["Forma Forest", "minimalist", "women", 18500, null, "Forest green", "Steel bracelet", 34],
  ["Reserve Skeleton", "automatic", "unisex", 52900, null, "Obsidian", "Leather", 39],
  ["Linea Ivory", "quartz", "women", 16900, null, "Ivory", "Leather", 32],
  ["Relay Midnight", "chronograph", "men", 34900, null, "Midnight blue", "Steel bracelet", 42],
  ["Solstice Copper", "minimalist", "women", 21900, 19500, "Copper", "Leather", 35],
  ["Carré Classique", "quartz", "unisex", 19900, 17900, "Ivory", "Leather", 33],
  ["Monarch Gilt", "luxury", "unisex", 79900, null, "Forest green", "Steel bracelet", 39],
  ["Foundry Openwork", "automatic", "men", 48900, null, "Silver", "Leather", 40],
  ["Contour Porcelain", "minimalist", "women", 14900, 12900, "Ivory", "Leather", 35],
  ["Meridian Azure", "automatic", "unisex", 48900, null, "Azure", "Steel bracelet", 40],
  ["Pace Onyx", "chronograph", "unisex", 31900, null, "Obsidian", "Leather", 38],
  ["Atlas World", "quartz", "women", 26900, 24500, "Ivory", "Steel bracelet", 37],
  ["Regent Moon", "luxury", "men", 89900, null, "Forest green", "Leather", 41],
  ["Vesper Open Heart", "automatic", "women", 44900, 40900, "Ivory", "Leather", 35],
  ["Tempo GMT", "sports", "unisex", 10900, null, "Obsidian", "Steel bracelet", 39],
  ["Vale Cobalt", "luxury", "unisex", 68500, null, "Midnight blue", "Leather", 39],
  ["Tidal Steel", "sports", "men", 28500, null, "Obsidian", "Steel bracelet", 40],
];

const comments = [
  "The minute marks are clear even in low light.",
  "The proportions fit neatly under a shirt cuff.",
  "The dial looks different as the light changes.",
  "I like the balance between the case and strap.",
];
const authors = ["Neha R.", "Aman K.", "Mira S.", "Vikram P."];

async function seed() {
  for (const [index, row] of watches.entries()) {
    const [name, type, audience, price, discountPrice, dialColor, strapMaterial, caseDiameter] = row;
    const category = await db.category.upsert({
      where: { slug: type }, update: {},
      create: { slug: type, name: type.charAt(0).toUpperCase() + type.slice(1) },
    });
    const number = String(index + 1).padStart(2, "0");
    const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replaceAll(" ", "-");
    const movement = ["luxury", "automatic"].includes(type) ? "Automatic" : "Quartz";
    const image = "/images/watch-" + number;
    const rating = index % 5 === 4 ? 4 : 5;
    await db.product.upsert({
      where: { slug }, update: {},
      create: {
        slug, name, categoryId: category.id, audience, price, discountPrice, dialColor,
        strapMaterial, caseDiameter, movement, rating,
        caseMaterial: "316L stainless steel",
        waterResistance: type === "sports" ? "100 m" : "50 m",
        description: name + " pairs a " + dialColor.toLowerCase() + " dial with a " +
          caseDiameter + " mm case and " + strapMaterial.toLowerCase() + ". " +
          (movement === "Automatic" ? "The mechanical movement winds as you wear it." : "A quartz calibre keeps the profile slim and easy to wear."),
        stock: index === 18 ? 0 : index % 4 === 0 ? 3 : 8 + index,
        featured: index < 8, newArrival: index < 4,
        images: { create: [
          { url: image + ".webp", alt: name + ", collection photograph", position: 0 },
          { url: image + "-detail.webp", alt: name + ", dial detail", position: 1 },
        ] },
        reviews: { create: { author: authors[index % 4], rating, approved: true, body: comments[index % 4] } },
      },
    });
  }
  await db.coupon.upsert({
    where: { code: "WELCOME10" }, update: {},
    create: { code: "WELCOME10", percent: 10 },
  });
  console.info("HOROLOGY catalog is ready (" + watches.length + " demo designs).");
}

try {
  await seed();
} finally {
  await db.$disconnect();
}

