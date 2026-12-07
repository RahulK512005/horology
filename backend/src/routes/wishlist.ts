import { Router } from "express";
import { requireUser } from "../lib/auth.js";
import { updateWishlist, wishlist } from "../lib/commerce/basket.js";
import { jsonBody, respond } from "../lib/commerce/http.js";

export const wishlistRouter = Router();

wishlistRouter.get("/", (req, res) => {
  void respond(res, async () => wishlist((await requireUser(req)).id));
});

wishlistRouter.post("/", (req, res) => {
  void respond(res, async () => updateWishlist((await requireUser(req)).id, jsonBody(req)));
});
