import express, { Router } from "express";
import { confirmCapture } from "../lib/commerce/checkout.js";
import { respond, ShopError } from "../lib/commerce/http.js";
import { verifySignature } from "../lib/commerce/razorpay.js";

export const webhooksRouter = Router();

webhooksRouter.post("/razorpay", express.raw({ type: "application/json", limit: "64kb" }), (req, res) => {
  void respond(res, async () => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) throw new ShopError(503, "Webhook is not configured.");
    const body = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
    const signatureHeader = req.headers["x-razorpay-signature"];
    const signature = typeof signatureHeader === "string" ? signatureHeader : "";
    if (!verifySignature(body, signature, secret)) throw new ShopError(401, "Invalid signature.");
    const event = JSON.parse(body);
    if (event.event === "payment.captured") {
      const payment = event.payload?.payment?.entity;
      if (typeof payment?.id !== "string" || typeof payment.order_id !== "string") {
        throw new ShopError(400, "Payment data is missing.");
      }
      await confirmCapture(payment.order_id, payment.id);
    }
    return { received: true };
  });
});
