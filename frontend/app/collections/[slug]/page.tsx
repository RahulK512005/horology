import { notFound } from "next/navigation";
import Catalog from "@/components/store/Catalog";
import { collections, isCollection, type Query } from "@/lib/storefront";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return isCollection(slug) ? {title: collections[slug].title, description: collections[slug].description} : {};
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { slug } = await params;
  if (!isCollection(slug)) notFound();
  return <Catalog slug={slug} query={await searchParams} />;
}
