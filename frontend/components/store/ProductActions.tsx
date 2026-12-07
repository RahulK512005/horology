"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Minus, Plus } from "lucide-react";
import { useShop } from "@/components/ShopProvider";

type ActionProps = { id: string; name: string; stock: number };

export function Favorite({ id, name }: Pick<ActionProps, "id" | "name">) {
  const { isWished, toggleWish } = useShop();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const selected = isWished(id);
  async function toggle() {
    setError("");
    setPending(true);
    try { await toggleWish(id); }
    catch { setError("Could not update wishlist."); }
    finally { setPending(false); }
  }
  return <><button type="button" className="favorite icon-btn" aria-label={(selected ? "Remove " : "Save ") + name + (selected ? " from wishlist" : " to wishlist")} aria-pressed={selected} disabled={pending} onClick={toggle}><Heart fill={selected ? "currentColor" : "none"} /></button>{error && <span className="inline-notice" role="alert">{error}</span>}</>;
}

export function Purchase({ id, name, stock, compact = false }: ActionProps & { compact?: boolean }) {
  const { addItem } = useShop();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function add(checkout = false) {
    setPending(true);
    setMessage("");
    try {
      await addItem(id, quantity);
      setMessage("Added to your bag.");
      if (checkout) router.push("/checkout");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update your bag.");
    } finally { setPending(false); }
  }
  if (compact) return <div className="compact-add"><button type="button" disabled={!stock || pending} onClick={() => add()} aria-label={'Add ' + name + ' to bag'}><Plus size={16} />{pending ? "Adding…" : stock ? "Add to bag" : "Sold out"}</button><span role="status">{message}</span></div>;
  return <div className="purchase-panel">
    <div className="quantity-line"><label htmlFor={'qty-' + id}>Quantity</label><div className="quantity-control"><button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus size={15} /></button><output id={'qty-' + id}>{quantity}</output><button type="button" aria-label="Increase quantity" disabled={quantity >= Math.min(99, stock)} onClick={() => setQuantity(quantity + 1)}><Plus size={15} /></button></div></div>
    <div className="purchase-buttons"><button className="button" disabled={!stock || pending} onClick={() => add()}>{stock ? "Add to bag" : "Sold out"}</button><button className="button button-secondary" disabled={!stock || pending} onClick={() => add(true)}>Buy now</button><Favorite id={id} name={name} /></div>
    <p className="feedback" role="status">{message}</p>
  </div>;
}
