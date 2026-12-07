import { notFound } from "next/navigation";
import Link from "next/link";

const policies = {
  shipping: { title: "Shipping and returns", body: "The demo ships within India. Standard delivery is ₹150 and becomes complimentary on orders of ₹12,000 or more after discounts. Express delivery is ₹300. Contact client care to ask about a return." },
  privacy: { title: "Privacy", body: "Account and address information is used to provide account access and order services. Payment details are entered through Razorpay. Contact client care with questions about information held by this store." },
  terms: { title: "Terms", body: "HOROLOGY is a demonstration store with fictional products, example specifications and test-mode payments. Orders placed in this store are for testing." },
} as const;

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!Object.hasOwn(policies, slug)) notFound();
  const policy = policies[slug as keyof typeof policies];
  return <section className="page-shell"><h1>{policy.title}</h1><p>{policy.body}</p><Link href="/contact">Contact client care</Link></section>;
}
