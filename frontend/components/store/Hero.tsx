"use client";

import Link from "next/link";
import { useRef } from "react";
import { Compass, Watch } from "lucide-react";
import { Photo } from "./Photo";

export default function Hero() {
  const stage = useRef<HTMLElement>(null);
  return <section className="hero" ref={stage} onPointerMove={(event) => {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    stage.current?.style.setProperty("--pan", ((event.clientX - bounds.left) / bounds.width * 8 - 4) + "px");
  }} onPointerLeave={() => stage.current?.style.setProperty("--pan", "0px")}>
    <div className="hero-photo"><Photo src="/images/hero.webp" alt="Studio portrait of a dark-dial watch with a champagne-gold bezel" priority sizes="100vw" /></div>
    <div className="hero-shade" />
    <div className="hero-inner page-width"><div className="hero-copy">
      <p className="eyebrow"><span /> The signature collection</p>
      <h1>Timeless<br /><em>by Design.</em></h1>
      <p className="hero-intro">Precision in every movement. Character in every detail. Discover watches made to mark your time.</p>
      <div className="hero-actions">
        <Link href="/shop" className="button button-gold"><Watch size={18} aria-hidden="true" />Explore collection</Link>
        <Link href="/about" className="hero-secondary"><Compass size={18} aria-hidden="true" />Discover our craft</Link>
      </div>
    </div></div>
  </section>;
}
