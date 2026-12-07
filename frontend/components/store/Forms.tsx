"use client";

import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";

export function StoreForm({ mode }: { mode: "newsletter" | "contact" }) {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setStatus("");
    try {
      const response = await fetch('/api/' + mode, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Please try again.");
      setStatus(result.message || (mode === "contact" ? "Your message has been received." : "You’re on the list."));
      form.reset();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to send. Please try again.");
    } finally {
      setPending(false);
    }
  }
  if (mode === "newsletter") return <form className="newsletter-form" onSubmit={submit}>
    <label className="sr-only" htmlFor="letter-email">Email address</label>
    <div><Mail size={18} aria-hidden /><input id="letter-email" required name="email" type="email" autoComplete="email" placeholder="Your email address" /><button disabled={pending}>{pending ? "Joining…" : "Subscribe"}</button></div>
    <p role="status">{status}</p>
  </form>;
  return <form className="contact-form" onSubmit={submit}>
    <label>Your name<input name="name" autoComplete="name" required maxLength={100} /></label>
    <label>Email address<input name="email" autoComplete="email" type="email" required /></label>
    <label>Subject<input name="subject" required maxLength={150} /></label>
    <label>Message<textarea name="message" required minLength={10} maxLength={2000} rows={6} /></label>
    <button className="button" disabled={pending}>{pending ? "Sending…" : "Send message"}</button>
    <p role="status">{status}</p>
  </form>;
}
