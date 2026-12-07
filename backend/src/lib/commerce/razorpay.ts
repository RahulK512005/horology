import { createHmac, timingSafeEqual } from "node:crypto";
import { ShopError } from "./http.js";

export function gatewayAvailable() {
  return Boolean(process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") && process.env.RAZORPAY_KEY_SECRET);
}

export function gatewayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId?.startsWith("rzp_test_") || !secret) {
    throw new ShopError(503, "Test payments need a Razorpay test key and secret on the server.");
  }
  return { keyId, secret };
}

export function verifySignature(value: string, signature: string, secret: string) {
  if (!/^[a-f\d]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(value).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

type GatewayPayment = { id: string; order_id: string; status: string; amount: number; currency: string; amount_refunded?: number };

async function gateway<T>(path: string, method: "GET" | "POST", body?: object): Promise<T> {
  const { keyId, secret } = gatewayConfig();
  const authorization = Buffer.from(keyId + ":" + secret).toString("base64");
  try {
    const response = await fetch("https://api.razorpay.com/v1/" + path, {
      method, headers: { Authorization: "Basic " + authorization, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined, cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Gateway unavailable");
    return await response.json() as T;
  } catch {
    throw new ShopError(502, "The payment gateway did not respond. Please try again.");
  }
}

export function createGatewayOrder(receipt: string, amount: number) {
  return gateway<{ id: string; amount: number; currency: string }>("orders", "POST", { receipt, amount, currency: "INR" });
}

export function readGatewayPayment(id: string) {
  if (!/^pay_[a-zA-Z0-9]+$/.test(id)) throw new ShopError(400, "Invalid payment identifier.");
  return gateway<GatewayPayment>("payments/" + id, "GET");
}

