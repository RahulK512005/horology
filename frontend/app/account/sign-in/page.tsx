import { readFile } from "node:fs/promises";
import { headers } from "next/headers";
import AuthForm, { type DemoCredential } from "../AuthForm";
export const metadata = { title: "Sign in", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; token?: string }> }) {
  const query = await searchParams;
  const host = (await headers()).get("host") ?? "";
  let demos: DemoCredential[] = [];
  if (process.env.HOROLOGY_LOCAL_DEMO === "1" && /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) {
    try {
      const database = new URL(process.env.DATABASE_URL || "");
      if (database.hostname === "127.0.0.1" && database.port === "55439" && database.username === "horology" && database.pathname === "/postgres") {
        demos = JSON.parse(await readFile(".local/demo-credentials.json", "utf8"));
      }
    } catch {
      // The sign-in page is usable before the optional demo setup runs.
    }
  }
  return <AuthForm mode="sign-in" next={typeof query.next === "string" && query.next.startsWith("/") ? query.next : undefined} demos={demos} />;
}
