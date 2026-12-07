"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { ProductView } from "@/lib/types";

type Line = { product: ProductView; quantity: number };
type Basket = { items: Line[]; products: ProductView[] };
const emptyBasket: Basket = { items: [], products: [] };

export async function shopRequest<T>(url: string, body?: object): Promise<T> {
  const response = await fetch(url, body ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  } : { cache: "no-store" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "The store could not complete the request.");
  return data;
}

function readGuest(): Basket {
  try {
    return JSON.parse(localStorage.getItem("horology-basket") || "null") ?? emptyBasket;
  } catch {
    return emptyBasket;
  }
}

function useBasket() {
  const [basket, setBasket] = useState(emptyBasket);
  const [signedIn, setSignedIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [syncError, setSyncError] = useState("");
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    async function load() {
      const guest = readGuest();
      setBasket(guest);
      try {
        const { user } = await shopRequest<{ user: unknown }>("/api/auth/me");
        if (!user) return;
        const mergeId = localStorage.getItem("horology-merge") || crypto.randomUUID();
        localStorage.setItem("horology-merge", mergeId);
        const merge = guest.items.map(({ product, quantity }) => ({ productId: product.id, quantity }));
        const saved = guest.products.map(product => product.id);
        const [cart, wishlist] = await Promise.all([
          shopRequest<{ items: Line[] }>("/api/cart", merge.length ? { merge, mergeId } : undefined),
          shopRequest<{ products: ProductView[] }>("/api/wishlist", saved.length ? { merge: saved } : undefined),
        ]);
        setBasket({ items: cart.items, products: wishlist.products });
        setSignedIn(true);
        localStorage.removeItem("horology-basket");
        localStorage.removeItem("horology-merge");
      } catch (error) {
        setSyncError(error instanceof Error ? error.message : "Bag unavailable.");
      } finally {
        setReady(true);
      }
    }
    void load();
  }, []);

  function save(next: Basket) {
    if (!signedIn) localStorage.setItem("horology-basket", JSON.stringify(next));
    setBasket(next);
  }

  async function findProduct(id: string) {
    const { products } = await shopRequest<{ products: ProductView[] }>("/api/catalog?ids=" + encodeURIComponent(id));
    if (!products[0]) throw new Error("Watch unavailable.");
    return products[0];
  }

  async function setQuantity(id: string, quantity: number) {
    if (!ready || syncError) throw new Error(syncError || "Your bag is loading.");
    if (signedIn) {
      const { items } = await shopRequest<{ items: Line[] }>("/api/cart", { productId: id, quantity });
      setBasket(current => ({ ...current, items }));
      return;
    }
    const items = basket.items.filter(line => line.product.id !== id);
    if (quantity > 0) {
      const product = await findProduct(id);
      if (quantity > product.stock || quantity > 99) throw new Error("That quantity is unavailable.");
      items.push({ product, quantity });
    }
    save({ ...basket, items });
  }

  function isWished(id: string) {
    return basket.products.some(product => product.id === id);
  }

  async function toggleWish(id: string) {
    if (!ready || syncError) throw new Error(syncError || "Your wishlist is loading.");
    const saved = !isWished(id);
    if (signedIn) {
      const { products } = await shopRequest<{ products: ProductView[] }>("/api/wishlist", { productId: id, saved });
      setBasket(current => ({ ...current, products }));
      return;
    }
    const products = saved ? [...basket.products, await findProduct(id)] : basket.products.filter(product => product.id !== id);
    save({ ...basket, products });
  }

  return {
    ...basket, signedIn, ready, syncError, drawer, setQuantity, toggleWish, isWished,
    addItem: (id: string, quantity = 1) => setQuantity(id, quantity + (basket.items.find(line => line.product.id === id)?.quantity || 0)),
    cartCount: basket.items.reduce((count, line) => count + line.quantity, 0),
    wishlistCount: basket.products.length,
    openCart: () => drawer.current?.showModal(),
  };
}

const Shop = createContext<ReturnType<typeof useBasket> | null>(null);

export function useShop() {
  const value = useContext(Shop);
  if (!value) throw new Error("ShopProvider is missing.");
  return value;
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const shop = useBasket();
  return <Shop.Provider value={shop}>
    {children}
    <dialog className="bag-drawer" ref={shop.drawer} aria-label="Shopping bag">
      <form method="dialog"><button aria-label="Close bag">Close</button></form>
      <h2>Your shopping bag</h2>
      {shop.items.length ? <ul>{shop.items.map(({ product, quantity }) =>
        <li key={product.id}>{product.name} × {quantity}</li>)}</ul> : <p>Your bag is empty.</p>}
      <Link className="button" href="/cart" onClick={() => shop.drawer.current?.close()}>View bag</Link>
    </dialog>
  </Shop.Provider>;
}
