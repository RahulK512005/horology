import AuthForm from "../AuthForm";
export const metadata = { title: "Reset password", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; token?: string }> }) {
  const query = await searchParams;
  return <AuthForm mode="reset-password" next={typeof query.next === "string" && query.next.startsWith("/") ? query.next : undefined} token={typeof query.token === "string" ? query.token : undefined} />;
}
