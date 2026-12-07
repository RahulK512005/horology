"use client";
import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { submitJson } from "@/lib/client-request";
import styles from "./forms.module.css";

export type AuthMode = "sign-in" | "sign-up" | "forgot-password" | "reset-password";
export const headings = {
  "sign-in": "Welcome back.",
  "sign-up": "Create an account.",
  "forgot-password": "Recover your account.",
  "reset-password": "Choose a new password.",
};

export type DemoCredential = { label: string; email: string; password: string; destination: string };

export default function AuthForm({ mode, next, token, demos = [] }: { mode: AuthMode; next?: string; token?: string; demos?: DemoCredential[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [completed, setCompleted] = useState(false);
  const returning = mode === "sign-in";
  const joining = mode === "sign-up";
  const recovering = mode === "forgot-password";
  const resetting = mode === "reset-password";
  const nextSuffix = next ? "?next=" + encodeURIComponent(next) : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setFeedback("");
    try {
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      const result = await submitJson<{message: string}>("/api/auth/" + mode, { ...fields, token });
      if (returning || joining) {
        const demo = demos.find(item => item.email === fields.email);
        const target = new URL(next || demo?.destination || "/account", window.location.origin);
        window.location.assign(target.origin === window.location.origin ? target.href : "/account");
      } else {
        setFeedback(result.message);
        setCompleted(true);
      }
    } catch (error) { setFeedback(error instanceof Error ? error.message : "Please try again."); }
    finally { setPending(false); }
  }

  return <main className={styles.outer}><section className={styles.shell + " " + styles.narrow}>
    <h1>{headings[mode]}</h1>
    {recovering && <p>Enter the email you used when you registered. Your reset link is valid for 30 minutes.</p>}
    {joining && <p>Save your favourites, manage delivery addresses and track your orders.</p>}
    {resetting && !token ? <p>Open the reset link from your email or request another link.</p> : !completed && <form ref={formRef} className={styles.form} onSubmit={submit}>
      {joining && <label>Full name<input name="name" autoComplete="name" maxLength={100} required /></label>}
      {!resetting && <label>Email address<input name="email" type="email" maxLength={254} autoComplete="email" required /></label>}
      {!recovering && <label>{resetting ? "New password" : "Password"}<input name="password" type="password" autoComplete={returning ? "current-password" : "new-password"} minLength={returning ? 1 : 10} maxLength={128} required /></label>}
      {(joining || resetting) && <small>Use at least 10 characters.</small>}
      <button className={styles.action} disabled={pending}>{pending ? "Please wait…" : returning ? "Sign in" : joining ? "Create account" : recovering ? "Send reset link" : "Save password"}</button>
    </form>}
    {returning && demos.length > 0 && <div className={styles.links} aria-label="Local demo credentials">
      {demos.map(demo => <button className={styles.secondary} type="button" key={demo.email} disabled={pending} onClick={() => {
        const email = formRef.current?.elements.namedItem("email");
        const password = formRef.current?.elements.namedItem("password");
        if (!(email instanceof HTMLInputElement) || !(password instanceof HTMLInputElement)) return;
        email.value = demo.email;
        password.value = demo.password;
        setFeedback(demo.label + " credentials filled in. Select Sign in to continue.");
      }}>Use {demo.label.toLowerCase()} credentials</button>)}
    </div>}
    <p role="status" className={styles.feedback}>{feedback}</p>
    <nav className={styles.links} aria-label="Account options">
      {!returning && <Link href={"/account/sign-in" + nextSuffix}>Sign in</Link>}
      {returning && <Link href={"/account/sign-up" + nextSuffix}>Create an account</Link>}
      {(returning || resetting) && <Link href="/account/forgot-password">Forgot password?</Link>}
    </nav>
  </section></main>;
}
