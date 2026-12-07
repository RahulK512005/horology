import Link from "next/link";
import { redirect } from "next/navigation";
import { listUserOrders } from "@/lib/backend";
import { rupees } from "@/lib/storefront";

export const metadata = { title: "Order history" };

export default async function OrdersPage() {
  const orders = await listUserOrders();
  if (!orders) redirect("/account/sign-in?next=/account/orders");
  return <section className="page-shell"><h1>Order history</h1>
    {orders.length ? <ul className="bag-lines">{orders.map(order => <li key={order.id}>
      <Link href={"/account/orders/" + order.id}>Order {order.id.slice(0, 8)}</Link>
      <span>{new Date(order.createdAt).toLocaleDateString("en-IN")}</span><span>{order.status}</span><span>{rupees(order.total)}</span>
    </li>)}</ul> : <><p>You have no confirmed orders yet.</p><Link href="/shop">Explore watches</Link></>}
  </section>;
}
