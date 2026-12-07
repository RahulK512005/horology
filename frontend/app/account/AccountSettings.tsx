"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { submitJson } from "@/lib/client-request";
import styles from "./forms.module.css";

type Address = { id: string; name: string; phone: string; line1: string; line2: string | null; city: string; state: string; postalCode: string; country: string };
const addressFields = [
  ["name", "Recipient", "name"], ["phone", "Phone", "tel"], ["line1", "Street address", "address-line1"],
  ["line2", "Apartment / building (optional)", "address-line2"], ["city", "City", "address-level2"],
  ["state", "State or territory", "address-level1"], ["postalCode", "PIN code", "postal-code"],
] as const;

export default function AccountSettings({ name, addresses }: { name: string; addresses: Address[] }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState<Address | "new" | null>(null);

  async function run(task: () => Promise<void>) {
    if (pending) return;
    setPending(true); setFeedback("");
    try { await task(); router.refresh(); }
    catch (error) { setFeedback(error instanceof Error ? error.message : "Please try again."); }
    finally { setPending(false); }
  }
  function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    void run(async () => {
      const id = editing && editing !== "new" ? editing.id : undefined;
      await submitJson("/api/account/addresses", { ...data, id, country: "India" }, id ? "PATCH" : "POST");
      setEditing(null); setFeedback("Address saved.");
    });
  }
  return <>
    <p role="status" className={styles.feedback}>{feedback}</p>
    <section className={styles.section}><h2>Profile</h2>
      <form className={styles.form} onSubmit={event => {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        void run(async () => { await submitJson("/api/account", fields, "PATCH"); setFeedback("Profile updated."); });
      }}>
        <label>Full name<input name="name" autoComplete="name" defaultValue={name} maxLength={100} required /></label>
        <button className={styles.action} disabled={pending}>Save profile</button>
      </form>
    </section>
    <section className={styles.section}><div className={styles.row}><h2>Saved addresses</h2>
      <button className={styles.secondary} type="button" onClick={() => setEditing("new")}>Add address</button>
    </div>
      {!addresses.length && <p>Your saved delivery addresses will appear here.</p>}
      <div className={styles.cards}>{addresses.map(address => <article key={address.id} className={styles.address}>
        <strong>{address.name}</strong><p>{address.line1}<br/>{address.line2 && <>{address.line2}<br/></>}{address.city}, {address.state} {address.postalCode}<br/>{address.country}<br/>{address.phone}</p>
        <div className={styles.links}>
          <button className={styles.secondary} onClick={() => setEditing(address)}>Edit</button>
          <button className={styles.secondary} disabled={pending} onClick={() => void run(async () => {
            await submitJson("/api/account/addresses", { id: address.id }, "DELETE"); setEditing(null); setFeedback("Address removed.");
          })}>Remove</button>
        </div>
      </article>)}</div>
      {editing && <form key={editing === "new" ? "new" : editing.id} className={styles.form + " " + styles.section} onSubmit={saveAddress}>
        <h2>{editing === "new" ? "Add address" : "Edit address"}</h2><div className={styles.columns}>
          {addressFields.map(([key, label, complete]) => <label key={key}>{label}
            <input name={key} autoComplete={complete} defaultValue={editing === "new" ? "" : editing[key] || ""} required={key !== "line2"} type={key === "phone" ? "tel" : "text"} maxLength={key === "postalCode" ? 6 : 180}/>
          </label>)}
        </div><p>Delivery country · India</p><div className={styles.links}><button className={styles.action} disabled={pending}>Save address</button><button className={styles.secondary} type="button" onClick={() => setEditing(null)}>Cancel</button></div>
      </form>}
    </section>
    <section className={styles.section}><button className={styles.secondary} disabled={pending} onClick={() => void run(async () => {
      await submitJson("/api/auth/logout", {}); window.location.assign("/");
    })}>Sign out</button></section>
  </>;
}
