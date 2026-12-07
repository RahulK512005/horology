"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useState, type FormEvent } from "react";
import { shopRequest, useShop } from "@/components/ShopProvider";
import { rupees } from "@/lib/storefront";

type PaymentResult = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Gateway = { keyId: string; providerOrderId: string; amount: number; currency: string };
type Totals = { subtotal: number; discount: number; shipping: number; total: number };
type WidgetOptions = {
  key: string; order_id: string; amount: number; currency: string; name: string;
  handler: (result: PaymentResult) => void;
  modal: { ondismiss: () => void };
};
type GatewayWindow = Window & { Razorpay?: new (options: WidgetOptions) => {
  open(): void; on(event: string, callback: () => void): void;
} };

export default function CheckoutForm({ paymentConfigured }: { paymentConfigured: boolean }) {
  const { ready, signedIn, items, syncError } = useShop();
  const [delivery, setDelivery] = useState("standard");
  const [coupon, setCoupon] = useState("");
  const [totals, setTotals] = useState<Totals>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [widgetStatus, setWidgetStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [paymentResult, setPaymentResult] = useState<PaymentResult>();

  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    setTotals(undefined);
    const query = new URLSearchParams({ delivery, coupon });
    void shopRequest<Totals>("/api/cart?" + query).then(
      result => { if (current) { setTotals(result); setMessage(""); } },
      issue => { if (current) setMessage(issue.message); },
    );
    return () => { current = false; };
  }, [signedIn, delivery, coupon]);

  async function verify(result: PaymentResult) {
    setPaymentResult(result);
    setBusy(true);
    try {
      const { orderId } = await shopRequest<{ orderId: string }>("/api/checkout/verify", result);
      window.location.assign("/account/orders/" + encodeURIComponent(orderId));
    } catch (issue) {
      setMessage(issue instanceof Error ? issue.message : "Confirmation is pending.");
      setBusy(false);
    }
  }

  async function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!paymentConfigured || widgetStatus !== "ready" || busy) return;
    setMessage("");
    setBusy(true);
    const address = { ...Object.fromEntries(new FormData(event.currentTarget)), country: "IN" };
    try {
      const Razorpay = (window as GatewayWindow).Razorpay;
      if (!Razorpay) throw new Error("Razorpay could not load. Refresh this page to retry.");
      const order = await shopRequest<Gateway>("/api/checkout", { address, delivery, coupon });
      const widget = new Razorpay({
        key: order.keyId, order_id: order.providerOrderId, amount: order.amount, currency: order.currency,
        name: "HOROLOGY", handler: result => void verify(result),
        modal: { ondismiss: () => setBusy(false) },
      });
      widget.on("payment.failed", () => setMessage("Payment failed. Retry in the Razorpay window or close it."));
      widget.open();
    } catch (issue) {
      setMessage(issue instanceof Error ? issue.message : "Unable to start payment.");
      setBusy(false);
    }
  }

  return <section className="page-shell"><h1>Checkout</h1>
    {syncError ? <p role="alert">{syncError}</p> : !ready ? <p>Loading checkout…</p> : !signedIn ?
      <Link className="button" href="/account/sign-in?next=/checkout">Sign in to checkout</Link> :
      !items.length ? <Link className="button" href="/shop">Your bag is empty. Shop watches</Link> : <>
        {paymentConfigured && <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive"
          onReady={() => setWidgetStatus((window as GatewayWindow).Razorpay ? "ready" : "failed")}
          onError={() => setWidgetStatus("failed")} />}
        {!paymentConfigured && <p className="payment-notice" role="status">Razorpay test payments are unavailable. Add a test key ID and secret to the server configuration, then restart the store.</p>}
        {paymentConfigured && widgetStatus === "failed" && <p className="payment-notice" role="alert">Razorpay couldn’t load. Check your connection and reload this page to retry.</p>}
        <form className="shop-form" onSubmit={pay}>
          {([["name", "Full name"], ["email", "Email"], ["phone", "Phone"], ["line1", "Address"], ["line2", "Apartment or suite (optional)"], ["city", "City"], ["state", "State"], ["postalCode", "PIN code"]] as const).map(([name, label]) =>
            <label key={name}>{label}<input name={name} required={name !== "line2"} maxLength={150} type={name === "email" ? "email" : name === "phone" ? "tel" : "text"} pattern={name === "postalCode" ? "[1-9][0-9]{5}" : undefined} /></label>)}
          <p>Delivery country: India</p>
          <label>Delivery method<select value={delivery} onChange={event => setDelivery(event.target.value)}><option value="standard">Standard</option><option value="express">Express</option></select></label>
          <label>Coupon<input onBlur={event => setCoupon(event.target.value.trim())} /></label>
          {totals && <dl><dt>Subtotal</dt><dd>{rupees(totals.subtotal)}</dd><dt>Discount</dt><dd>{rupees(totals.discount)}</dd><dt>Shipping</dt><dd>{rupees(totals.shipping)}</dd><dt>Total</dt><dd>{rupees(totals.total)}</dd></dl>}
          {message && <p role="alert">{message}</p>}
          {paymentResult ? <button type="button" className="button" disabled={busy} onClick={() => void verify(paymentResult)}>Check payment confirmation</button> :
            <button className="button" disabled={!totals || busy || !paymentConfigured || widgetStatus !== "ready"}>
              {busy ? "Processing…" : !paymentConfigured ? "Razorpay unavailable" : widgetStatus === "loading" ? "Loading Razorpay…" : "Pay with Razorpay"}
            </button>}
        </form>
      </>}
  </section>;
}
