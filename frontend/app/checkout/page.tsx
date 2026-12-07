import { getCheckoutStatus } from "@/lib/backend";
import CheckoutForm from "./CheckoutForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  return <CheckoutForm paymentConfigured={await getCheckoutStatus()} />;
}
