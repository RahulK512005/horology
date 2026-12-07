import Link from "next/link";
import { Photo } from "@/components/store/Photo";

export const metadata = { title: "Our craft" };
export default function About() {
  return <section className="page-shell">
    <p className="eyebrow">Inside Horology</p><h1>Every second has a story.</h1>
    <div className="brand-story">
      <div className="story-photo"><Photo src="/images/watch-01-detail.webp" alt="Close-up of an obsidian watch dial" sizes="50vw" /></div>
      <div className="story-content"><h2>Craft and proportion</h2><p>We design around the details you use every day: a legible dial, a crown you can grip, and a balanced case.</p>
      <p>The demonstration collection explores mechanical and quartz movements, polished steel cases and sapphire crystals. Check each watch page for sample specifications and water resistance.</p>
      <Link href="/shop" className="hero-secondary">Explore the collection</Link></div>
    </div>
  </section>;
}
