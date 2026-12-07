import { Router } from "express";
import { getProduct, listCategories, listProducts } from "../lib/catalog.js";
import { HttpError, json, respondToError } from "../lib/http.js";

export const catalogRouter = Router();

catalogRouter.get("/", async (req, res) => {
  try {
    const ids = typeof req.query.ids === "string" ? req.query.ids : null;
    const products = await listProducts(ids === null ? undefined : ids.split(",").slice(0, 100));
    return json(res, { products });
  } catch (error) {
    return respondToError(res, error);
  }
});

catalogRouter.get("/categories", async (_req, res) => {
  try {
    return json(res, { categories: await listCategories() });
  } catch (error) {
    return respondToError(res, error);
  }
});

catalogRouter.get("/:slug", async (req, res) => {
  try {
    const product = await getProduct(req.params.slug);
    if (!product) throw new HttpError(404, "Product not found.");
    return json(res, { product });
  } catch (error) {
    return respondToError(res, error);
  }
});
