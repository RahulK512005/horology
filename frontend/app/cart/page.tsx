"use client";

import Link from "next/link";
import { useState } from "react";
import { useShop } from "@/components/ShopProvider";
import { rupees as money } from "@/lib/storefront";
import { Photo } from "@/components/store/Photo";
import { LockKeyhole, Minus, Plus } from "lucide-react";

export default function CartPage() {
  const { items, setQuantity, ready, syncError } = useShop();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const subtotal = items.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const net = items.reduce((sum, line) => sum + (line.product.discountPrice ?? line.product.price) * line.quantity, 0);
  const shipping = net && net < 12000 ? 150 : 0;

  async function update(id: string, value: number) {
    setBusy(true);
    setError("");
    try {
      await setQuantity(id, value);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to update the bag.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="page-shell shopping-bag"><h1>Shopping bag</h1>
    {(error || syncError) && <p role="alert">{error || syncError}</p>}
    {!ready ? <p>Loading bag…</p> : items.length ? <div className="bag-layout">
      <ul className="bag-products">{items.map(({ product, quantity }) => <li key={product.id}>
        <Link href={"/watches/" + product.slug} className="bag-photo" aria-label={"View " + product.name}>
          {product.images[0] && <Photo src={product.images[0].url} alt="" sizes="110px" />}
        </Link>
        <div className="bag-product-details">
          <Link href={"/watches/" + product.slug}>{product.name}</Link>
          <small>{product.movement} · {product.caseDiameter} mm</small>
          <strong>{money((product.discountPrice ?? product.price) * quantity)}</strong>
          <div className="bag-controls">
            <div className="bag-stepper" role="group" aria-label={"Quantity for " + product.name}>
              <button aria-label={"Decrease quantity of " + product.name} disabled={busy || quantity <= 1} onClick={() => void update(product.id, quantity - 1)}><Minus size={15} /></button>
              <output aria-live="polite">{quantity}</output>
              <button aria-label={"Increase quantity of " + product.name} disabled={busy || quantity >= Math.min(product.stock, 99)} onClick={() => void update(product.id, quantity + 1)}><Plus size={15} /></button>
            </div>
            <button className="bag-remove" disabled={busy} onClick={() => void update(product.id, 0)}>Remove</button>
          </div>
        </div>
      </li>)}</ul>
      <aside className="bag-summary"><h2>Order summary</h2>
        <dl><div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div><div><dt>Discount</dt><dd>{subtotal > net ? "−" : ""}{money(subtotal - net)}</dd></div><div><dt>Standard shipping</dt><dd>{shipping ? money(shipping) : "Complimentary"}</dd></div><div className="bag-total"><dt>Total</dt><dd>{money(net + shipping)}</dd></div></dl>
        <Link className="button" href="/checkout"><LockKeyhole size={16} aria-hidden />Checkout</Link>
      </aside>
    </div> : <div className="empty-state"><p>Your bag is empty.</p><Link href="/shop" className="button">Explore watches</Link></div>}
  </section>;
}
