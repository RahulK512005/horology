"use client";

import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function Reel({ children }: { children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ x: number; scroll: number; moved: boolean } | null>(null);
  function scroll(direction: number) {
    const element = rail.current;
    const item = element?.firstElementChild;
    if (!element || !item) return;
    element.scrollBy({ left: direction * (item.clientWidth + 24), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  return <section className="watch-section page-width">
    <div className="section-heading"><div><p className="eyebrow"><span /> The watch edit</p><h2>Selected timepieces.</h2></div><Link href="/shop" className="text-link">Shop all watches</Link></div>
    <div className="watch-reel" ref={rail} aria-label="Featured watches" tabIndex={0}
      onPointerDown={(event) => {
        if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as Element).closest("button")) return;
        dragging.current = { x: event.clientX, scroll: event.currentTarget.scrollLeft, moved: false };
      }}
      onPointerMove={(event) => {
        const start = dragging.current;
        if (!start || event.buttons !== 1) return;
        const distance = event.clientX - start.x;
        if (Math.abs(distance) > 6) {
          start.moved = true;
          event.currentTarget.scrollLeft = start.scroll - distance;
        }
      }}
      onDragStart={(event) => event.preventDefault()}
      onPointerUp={() => { if (dragging.current && !dragging.current.moved) dragging.current = null; }}
      onClickCapture={(event) => {
        if (dragging.current?.moved) { event.preventDefault(); event.stopPropagation(); dragging.current = null; }
      }}>{children}</div>
    <div className="reel-controls"><span /><button className="icon-btn" aria-label="Previous watches" onClick={() => scroll(-1)}><ChevronLeft /></button><button className="icon-btn" aria-label="Next watches" onClick={() => scroll(1)}><ChevronRight /></button></div>
  </section>;
}
