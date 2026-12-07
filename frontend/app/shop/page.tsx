import Catalog from "@/components/store/Catalog";
import type { Query } from "@/lib/storefront";

export const metadata = { title: "Shop all watches" };
export const dynamic = "force-dynamic";

export default async function ShopPage({ searchParams }: { searchParams: Promise<Query> }) {
  return <Catalog query={await searchParams} />;
}
