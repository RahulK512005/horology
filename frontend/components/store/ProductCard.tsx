"use client";

import Link from "next/link";
import { useRef } from "react";
import { Eye, Star, X } from "lucide-react";
import type { ProductView } from "@/lib/types";
import { rupees, sellingPrice } from "@/lib/storefront";
import { Favorite, Purchase } from "./ProductActions";
import { Photo } from "./Photo";

export function Price({ watch }: { watch: ProductView }) {
  return <span className="price"><strong>{rupees(sellingPrice(watch))}</strong>{watch.discountPrice !== null && watch.discountPrice < watch.price && <del>{rupees(watch.price)}</del>}</span>;
}

export default function ProductCard({ watch }: { watch: ProductView }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const image = watch.images[0];
  const href = '/watches/' + watch.slug;
  return <article className="watch-card">
    <div className="watch-tile">
      <Link href={href} className="watch-image" aria-label={'View ' + watch.name}>
        {image && <Photo src={image.url} alt={image.alt || watch.name} sizes="(max-width: 650px) 50vw, (max-width: 990px) 33vw, 25vw" />}
      </Link>
      <Favorite id={watch.id} name={watch.name} />
      <button type="button" className="quick-look" onClick={() => dialog.current?.showModal()} aria-label={'Quick view of ' + watch.name}><Eye size={15} /><span>Quick view</span></button>
    </div>
    <div className="watch-info">
      <div className="card-topline"><span>{watch.movement} · {watch.caseDiameter} mm</span><span className="rating"><Star size={11} fill="currentColor" />{watch.rating.toFixed(1)}</span></div>
      <h3><Link href={href}>{watch.name}</Link></h3><Price watch={watch} />
      <div className="card-bottom"><small>{watch.stock > 0 ? "In stock" : "Sold out"}</small><Purchase compact id={watch.id} name={watch.name} stock={watch.stock} /></div>
    </div>
    <dialog className="quick-dialog" ref={dialog} aria-label={'Quick view of ' + watch.name} onClick={(event) => { if (event.target === dialog.current) dialog.current?.close(); }}>
      <div className="quick-content"><button className="dialog-close icon-btn" aria-label="Close quick view" onClick={() => dialog.current?.close()}><X /></button>
        <div className="quick-photo">{image && <Photo src={image.url} alt={image.alt || watch.name} sizes="300px" />}</div>
        <div className="quick-copy"><p className="eyebrow">{watch.category.name}</p><h2>{watch.name}</h2><Price watch={watch} /><p>{watch.description}</p><p>{watch.movement} · {watch.caseDiameter} mm · {watch.dialColor}</p><Purchase compact id={watch.id} name={watch.name} stock={watch.stock} /><Link onClick={() => dialog.current?.close()} href={href} className="text-link">View watch details</Link></div>
      </div>
    </dialog>
  </article>;
}
