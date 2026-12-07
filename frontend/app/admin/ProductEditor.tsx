"use client";

import { useState, type ChangeEvent } from "react";
import { shopRequest } from "@/components/ShopProvider";

const textFields = ["name", "slug", "brand", "description", "movement", "caseMaterial", "strapMaterial", "dialColor", "waterResistance"];
const numbers = ["price", "discountPrice", "stock", "caseDiameter"];
const flags = ["active", "featured", "newArrival"];
const label = (name: string) => name.replace(/[A-Z]/g, letter => " " + letter.toLowerCase());

export default function ProductEditor({ section, categories, record, save }: {
  section: "products" | "categories";
  categories: { id: string; name: string }[];
  record?: { id: string };
  save: (form: FormData) => Promise<void>;
}) {
  const initial = (record || {}) as Record<string, unknown>;
  const initialImages = (initial.images || []) as { url: string }[];
  const [images, setImages] = useState(initialImages.map(image => image.url).join("\n"));
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const product = section === "products";

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setUploading(true);
    setNotice("");
    try {
      const signed = await shopRequest<{ url: string; fields: Record<string, string> }>("/api/admin/image-upload", {});
      const body = new FormData();
      for (const [key, value] of Object.entries(signed.fields)) body.set(key, value);
      body.set("file", file);
      const response = await fetch(signed.url, { method: "POST", body });
      if (!response.ok) throw new Error("Image upload failed.");
      const { secure_url } = await response.json();
      setImages(previous => [previous, secure_url].filter(Boolean).join("\n"));
    } catch (issue) {
      setNotice(issue instanceof Error ? issue.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return <form className="shop-form" action={async data => {
    const remove = data.get("operation") === "remove";
    const input: Record<string, unknown> = { id: record?.id };
    for (const name of (product ? textFields : ["name", "slug"])) input[name] = data.get(name);
    if (product) {
      for (const name of numbers) input[name] = name === "discountPrice" && !data.get(name) ? null : Number(data.get(name));
      for (const name of flags) input[name] = data.has(name);
      input.categoryId = data.get("categoryId");
      input.audience = data.get("audience");
      input.images = images.split(/\r?\n/).map(url => url.trim()).filter(Boolean);
    }
    const payload = new FormData();
    payload.set("section", section);
    payload.set("input", JSON.stringify(input));
    if (remove) payload.set("remove", "yes");
    await save(payload);
  }}>
    {(product ? textFields : ["name", "slug"]).map(name => <label key={name}>{label(name)}<input required name={name} defaultValue={String(initial[name] ?? (name === "brand" ? "HOROLOGY" : ""))} /></label>)}
    {product && <>
      <label>Category<select name="categoryId" defaultValue={String(initial.categoryId ?? "")} required><option value="">Select category</option>{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Audience<select name="audience" defaultValue={String(initial.audience ?? "unisex")}><option>unisex</option><option>men</option><option>women</option></select></label>
      {numbers.map(name => <label key={name}>{label(name)}<input type="number" name={name} min="0" required={name !== "discountPrice"} defaultValue={String(initial[name] ?? "")} /></label>)}
      {flags.map(name => <label key={name}><span>{label(name)} <input type="checkbox" name={name} defaultChecked={Boolean(initial[name] ?? name === "active")} /></span></label>)}
      <label>Image URLs, one per line<textarea required value={images} onChange={event => setImages(event.target.value)} /></label>
      <label>Upload product image<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={event => void upload(event)} /></label>
      {notice && <p role="alert">{notice}</p>}
    </>}
    <button className="button" disabled={uploading}>Save</button>
    {record && <button name="operation" value="remove" formNoValidate className="button button-secondary">Remove listing</button>}
  </form>;
}
