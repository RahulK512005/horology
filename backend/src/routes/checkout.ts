import { Router } from "express";
import { requireUser } from "../lib/auth.js";
import { startCheckout, verifyCheckout } from "../lib/commerce/checkout.js";
import { jsonBody, respond } from "../lib/commerce/http.js";
import { gatewayAvailable } from "../lib/commerce/razorpay.js";

export const checkoutRouter = Router();

checkoutRouter.get("/status", (_req, res) => {
  void respond(res, async () => ({ paymentConfigured: gatewayAvailable() }));
});

checkoutRouter.post("/", (req, res) => {
  void respond(res, async () => startCheckout((await requireUser(req)).id, jsonBody(req)));
});

checkoutRouter.post("/verify", (req, res) => {
  void respond(res, async () => verifyCheckout((await requireUser(req)).id, jsonBody(req)));
});
