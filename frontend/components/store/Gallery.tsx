"use client";

import { useRef, useState } from "react";
import { X, ZoomIn } from "lucide-react";
import { Photo } from "./Photo";

type GalleryImage = { url: string; alt: string; position: number };

export default function Gallery({ images, name }: { images: GalleryImage[]; name: string }) {
  const [selected, setSelected] = useState(0);
  const zoom = useRef<HTMLDialogElement>(null);
  const image = images[selected];
  if (!image) return <div className="gallery-main">Image unavailable</div>;
  return <div className="gallery"><button className="gallery-main" aria-label={'Enlarge ' + name + ' image'} onClick={() => zoom.current?.showModal()}><Photo key={image.url} src={image.url} alt={image.alt || name} sizes="(max-width: 760px) 100vw, 50vw" priority /><span><ZoomIn size={20} /></span></button>
    <div className="gallery-thumbs">{images.map((item, index) => <button key={item.url + index} onClick={() => setSelected(index)} aria-label={'Show ' + (item.alt || 'image ' + (index + 1))} aria-pressed={selected === index}><Photo src={item.url} alt="" sizes="72px" /></button>)}</div>
    <dialog className="zoom-dialog" aria-label={'Enlarged view of ' + name} ref={zoom}><button className="dialog-close icon-btn" aria-label="Close enlarged view" onClick={() => zoom.current?.close()}><X /></button><div className="zoom-photo"><Photo src={image.url} alt={image.alt || name} sizes="85vw" /></div></dialog>
  </div>;
}
