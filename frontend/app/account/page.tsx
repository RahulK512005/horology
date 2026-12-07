import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccountData } from "@/lib/backend";
import AccountSettings from "./AccountSettings";
import styles from "./forms.module.css";

export const metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage() {
  const account = await getAccountData();
  if (!account) redirect("/account/sign-in?next=/account");
  const { user, addresses } = account;
  return <main className={styles.outer}><div className={styles.shell}>
    <h1>Your account.</h1><p>{user.name} · {user.email}</p>
    <nav aria-label="Your account" className={styles.links}><Link href="/account/orders">Order history</Link><Link href="/wishlist">Wishlist</Link>{user.role === "ADMIN" && <Link href="/admin">Store administration</Link>}</nav>
    <AccountSettings name={user.name} addresses={addresses} />
  </div></main>;
}
