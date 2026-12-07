import { Router } from "express";
import { requireUser } from "../lib/auth.js";
import { cartSummary, deliveryMethod, updateCart } from "../lib/commerce/basket.js";
import { jsonBody, respond } from "../lib/commerce/http.js";

export const cartRouter = Router();

cartRouter.get("/", (req, res) => {
  void respond(res, async () => {
    const user = await requireUser(req);
    const delivery = typeof req.query.delivery === "string" ? req.query.delivery : null;
    const coupon = typeof req.query.coupon === "string" ? req.query.coupon : undefined;
    return cartSummary(user.id, deliveryMethod(delivery), coupon);
  });
});

cartRouter.post("/", (req, res) => {
  void respond(res, async () => updateCart((await requireUser(req)).id, jsonBody(req)));
});
