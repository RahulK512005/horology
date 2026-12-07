"use client";

import Link from "next/link";
import { useShop } from "@/components/ShopProvider";
import ProductCard from "@/components/store/ProductCard";

export default function WishlistPage() {
  const { products, ready, syncError } = useShop();
  return <section className="page-shell"><h1>Wishlist</h1>
    {syncError && <p role="alert">{syncError}</p>}
    {!ready ? <p>Loading wishlist…</p> : products.length ?
      <div className="product-grid">{products.map(watch => <ProductCard key={watch.id} watch={watch} />)}</div> :
      <><p>You have no saved watches.</p><Link className="button" href="/shop">Explore watches</Link></>}
  </section>;
}
