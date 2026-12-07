import Link from "next/link";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { getProduct, listProducts } from "@/lib/backend";
import { sellingPrice } from "@/lib/storefront";
import ProductCard, { Price } from "@/components/store/ProductCard";
import Gallery from "@/components/store/Gallery";
import { Purchase } from "@/components/store/ProductActions";
import RecentWatches from "@/components/store/RecentWatches";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props) {
  const watch = await getProduct((await params).slug);
  return watch ? {title: watch.name, description: watch.description, openGraph: {images: watch.images.map(image => image.url)}} : {};
}

export default async function WatchPage({ params }: Props) {
  const watch = await getProduct((await params).slug);
  if (!watch) notFound();
  const others = (await listProducts()).filter((item) => item.id !== watch.id);
  const related = [...others.filter(w => w.category.slug === watch.category.slug), ...others.filter(w => w.category.slug !== watch.category.slug)].slice(0, 4);
  const specification = [["Movement", watch.movement], ["Case material", watch.caseMaterial], ["Case diameter", watch.caseDiameter + " mm"], ["Strap", watch.strapMaterial], ["Dial colour", watch.dialColor], ["Water resistance", watch.waterResistance]];
  const structured = {"@context": "https://schema.org", "@type":"Product", name: watch.name, sku: watch.id, image: watch.images.map(i => i.url), description: watch.description, brand: {"@type":"Brand", name: watch.brand}, offers: {"@type":"Offer", priceCurrency: "INR", price: sellingPrice(watch), availability: "https://schema.org/" + (watch.stock ? "InStock" : "OutOfStock")}};
  return <article className="pdp page-width">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(structured).replace(/</g, "\\u003c")}} />
    <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/shop">Watches</Link><span>/</span><span>{watch.name}</span></nav>
    <div className="pdp-main"><Gallery images={watch.images} name={watch.name} /><div className="pdp-details"><p className="eyebrow"><span /> {watch.category.name}</p><h1>{watch.name}</h1><p className="watch-byline">{watch.movement} · {watch.caseDiameter} mm</p><Price watch={watch} />
      <a className="review-link" href="#owner-reviews"><Star size={14} fill="currentColor" /> {watch.rating.toFixed(1)} · {watch.reviews.length} {watch.reviews.length === 1 ? "review" : "reviews"}</a>
      <p>{watch.description}</p><div className="dial-line"><span>Dial colour</span><strong>{watch.dialColor}</strong></div><p className="stock-state">{watch.stock ? watch.stock + " available" : "Currently sold out"}</p>
      <Purchase id={watch.id} name={watch.name} stock={watch.stock} /><Link className="text-link" href="/policies/shipping">Delivery & returns</Link>
    </div></div>
    <section className="pdp-specs"><div><p className="eyebrow">Watchmaking details</p><h2>The specifications.</h2><p>Sample specifications for this demonstration model.</p></div><dl>{specification.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl></section>
    <section id="owner-reviews" className="pdp-reviews"><h2>Owner reviews</h2><p>Sample reviews for the demonstration catalogue.</p><div className="review-grid">{watch.reviews.map((review) => <figure key={review.id}><span className="stars">{review.rating} / 5</span><blockquote>“{review.body}”</blockquote><figcaption>{review.author}</figcaption></figure>)}</div>{!watch.reviews.length && <p>No reviews yet.</p>}</section>
    {!!related.length && <section className="related"><h2>You may also like.</h2><div className="product-grid">{related.map((item) => <ProductCard watch={item} key={item.id} />)}</div></section>}
    <RecentWatches current={{slug:watch.slug, name:watch.name}} available={others.map(({slug, name}) => ({slug, name}))} />
  </article>;
}
