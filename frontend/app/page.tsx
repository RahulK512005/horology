import Link from "next/link";
import { BadgeCheck, Gem, PackageCheck, Star } from "lucide-react";
import { listProducts } from "@/lib/backend";
import { collections, inCollection } from "@/lib/storefront";
import Hero from "@/components/store/Hero";
import ProductCard from "@/components/store/ProductCard";
import Reel from "@/components/store/Reel";
import { Photo } from "@/components/store/Photo";

export const dynamic = "force-dynamic";
const editorial = ["classics", "minimalist", "automatic", "luxury"] as const;

export default async function Home() {
  const watches = await listProducts();
  const featured = [...watches.filter((watch) => watch.featured), ...watches.filter((watch) => !watch.featured)].slice(0, 8);
  const testimonials = watches.flatMap((watch) => watch.reviews.slice(0, 1).map((review) => ({ watch, review }))).slice(0, 3);
  return <>
    <Hero />
    <div className="benefits"><div className="page-width"><span><PackageCheck />Complimentary shipping*</span><span><BadgeCheck />Authenticity guarantee</span><span><Gem />Considered craftsmanship</span></div></div>
    <section className="collections-section page-width">
      <div className="section-heading"><div><p className="eyebrow"><span /> Explore the maison</p><h2>Our collections.</h2></div><Link className="text-link" href="/shop">View all watches</Link></div>
      <div className="collection-grid">{editorial.map((slug, index) => {
        const collection = collections[slug];
        const watch = watches.find((item) => inCollection(item, slug));
        const image = watch?.images[0];
        return <Link className="collection-block" key={slug} href={'/collections/' + slug}>
          <div className="collection-photo"><Photo src={image?.url || '/images/watch-0' + (index + 1) + '.webp'} alt="" sizes="(max-width: 760px) 50vw, 25vw" /></div>
          <div className="collection-copy"><h3>{collection.title}</h3><p>{collection.description}</p><span>Explore collection</span></div>
        </Link>;
      })}</div>
    </section>
    {featured.length > 0 && <Reel>{featured.map((watch) => <ProductCard key={watch.id} watch={watch} />)}</Reel>}
    <section className="brand-story"><div className="story-photo"><Photo src="/images/watch-01-detail.webp" alt="A close look at the detailing of a watch dial" sizes="(max-width: 760px) 100vw, 50vw" /></div>
      <div className="story-content"><p className="eyebrow"><span /> Inside Horology</p><h2>Every Second<br />Has a <em>Story.</em></h2><p>A minute track fine enough to disappear at a distance. A crown shaped to sit between two fingers. Our interest begins with the small decisions that make a watch feel right.</p><Link href="/about" className="hero-secondary">Discover our craft</Link></div>
    </section>
    {testimonials.length > 0 && <section className="review-section page-width"><div className="section-heading"><div><p className="eyebrow"><span /> Sample owner reviews</p><h2>On the wrist.</h2></div></div><div className="review-grid">{testimonials.map(({watch, review}) => <figure key={review.id}><span className="stars" aria-label={review.rating + ' out of 5 stars'}>{Array.from({length: review.rating}, (_, i) => <Star key={i} size={13} fill="currentColor" />)}</span><blockquote>“{review.body}”</blockquote><figcaption>{review.author}<Link href={'/watches/' + watch.slug}>{watch.name}</Link></figcaption></figure>)}</div></section>}
  </>;
}
