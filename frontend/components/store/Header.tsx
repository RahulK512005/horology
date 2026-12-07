"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Heart, Menu, Search, ShoppingBag, UserRound, Watch, X } from "lucide-react";
import { collections } from "@/lib/storefront";
import { useShop } from "@/components/ShopProvider";

const collectionLinks = Object.entries(collections);

export function Wordmark() {
  return <Link href="/" aria-label="Horology home" className="wordmark"><span className="brand-seal"><Watch size={19} strokeWidth={1.3} /></span>HOROLOGY</Link>;
}

export default function Header() {
  const { cartCount, wishlistCount, openCart } = useShop();
  const [menuOpen, setMenuOpen] = useState(false);
  const mega = useRef<HTMLDetailsElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const path = usePathname();

  useEffect(() => {
    setMenuOpen(false);
    if (mega.current) mega.current.open = false;
  }, [path]);

  useEffect(() => {
    if (menuOpen && !drawer.current?.open) drawer.current?.showModal();
    if (!menuOpen && drawer.current?.open) drawer.current?.close();
  }, [menuOpen]);

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (mega.current && !mega.current.contains(event.target as Node)) mega.current.open = false;
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && mega.current) mega.current.open = false;
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return <>
    <a className="skip" href="#main-content">Skip to content</a>
    <div className="announcement"><span>Complimentary shipping on eligible orders</span><i>✦</i><span>Authenticity guaranteed</span><i>✦</i><Link href="/shop?sort=price-asc">Discover selected offers</Link></div>
    <header className="masthead">
      <div className="header-inner">
        <button type="button" className="icon-btn mobile-menu-trigger" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu /></button>
        <Wordmark />
        <nav aria-label="Primary" className="desktop-nav">
          <details ref={mega} className="nav-collections">
            <summary>Collections <ChevronDown size={13} /></summary>
            <div className="mega-menu"><div><span className="eyebrow">The collections</span><Link href="/shop">Shop all watches</Link></div><div className="mega-links">{collectionLinks.map(([slug, item]) => <Link href={'/collections/' + slug} key={slug}>{item.title}</Link>)}</div></div>
          </details>
          <Link href="/collections/men">Men’s</Link><Link href="/collections/women">Women’s</Link><Link href="/collections/new-arrivals">New arrivals</Link><Link href="/about">Our craft</Link>
        </nav>
        <nav aria-label="Your shopping tools" className="tools-nav">
          <Link className="icon-btn" aria-label="Search watches" href="/search"><Search /></Link>
          <Link className="icon-btn account-tool" aria-label="Your account" href="/account"><UserRound /></Link>
          <Link className="icon-btn wish-tool" aria-label={'Wishlist, ' + wishlistCount + ' saved'} href="/wishlist"><Heart />{wishlistCount > 0 && <small>{wishlistCount}</small>}</Link>
          <button className="icon-btn" aria-label={'Open bag, ' + cartCount + ' items'} onClick={openCart}><ShoppingBag />{cartCount > 0 && <small>{cartCount}</small>}</button>
        </nav>
      </div>
    </header>
    <dialog className="nav-drawer" ref={drawer} onClose={() => setMenuOpen(false)} aria-label="Mobile navigation">
      <div className="drawer-heading"><span>HOROLOGY</span><button className="icon-btn" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X /></button></div>
      <nav onClick={() => setMenuOpen(false)}><Link href="/">Home</Link><Link href="/shop">All watches</Link>{collectionLinks.map(([slug, item]) => <Link key={slug} href={'/collections/' + slug}>{item.title}</Link>)}<Link href="/about">Our craft</Link><Link href="/wishlist">Wishlist</Link><Link href="/account">Your account</Link></nav>
    </dialog>
  </>;
}
