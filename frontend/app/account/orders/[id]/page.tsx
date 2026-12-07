import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUserOrder } from "@/lib/backend";
import { rupees } from "@/lib/storefront";

const stages = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];
export const metadata = { title: "Order tracking" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { order, unauthorized } = await getUserOrder(id);
  if (unauthorized) redirect("/account/sign-in?next=" + encodeURIComponent("/account/orders/" + id));
  if (!order) notFound();
  return <section className="page-shell">
    <Link href="/account/orders">Order history</Link>
    <h1>Order {id.slice(0, 8)}</h1>
    <p>Payment confirmed. Total paid {rupees(order.total)}.</p>
    <ol>{stages.map(stage => <li key={stage} aria-current={stage === order.status ? "step" : undefined}>
      {stage}{stage === order.status ? " (current status)" : ""}
    </li>)}</ol>
    <ul className="bag-lines">{(order.items ?? []).map(item => <li key={item.id}>{item.name} × {item.quantity} · {rupees(item.price * item.quantity)}</li>)}</ul>
  </section>;
}
