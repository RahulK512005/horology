import { createHash } from "node:crypto";
import { Router } from "express";
import { adminMetrics, adminRecords, changeRecord, pageSize } from "../lib/admin-store.js";
import { sectionFrom, sections } from "../lib/admin-validation.js";
import { requireAdmin } from "../lib/auth.js";
import { listCategories } from "../lib/catalog.js";
import { HttpError, json, readJsonBody, respondToError } from "../lib/http.js";

export const adminRouter = Router();

adminRouter.get("/overview", async (req, res) => {
  try {
    await requireAdmin(req);
    const section = sectionFrom(typeof req.query.section === "string" ? req.query.section : undefined);
    const rawPage = Number(req.query.page || 1);
    const page = Number.isSafeInteger(rawPage) ? Math.max(1, Math.min(100000, Math.trunc(rawPage))) : 1;
    const [metrics, records, categories] = await Promise.all([adminMetrics(), adminRecords(section, page), listCategories()]);
    return json(res, {
      metrics,
      section,
      sections,
      page,
      pageSize,
      records: records.slice(0, pageSize),
      hasNext: records.length > pageSize,
      categories,
    });
  } catch (error) {
    return respondToError(res, error);
  }
});

adminRouter.post("/image-upload", async (req, res) => {
  try {
    await requireAdmin(req);
    readJsonBody(req);
    const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: secret } = process.env;
    if (!cloud || !apiKey || !secret) throw new HttpError(503, "Configure the Cloudinary account to enable image uploads.");
    const timestamp = String(Math.floor(Date.now() / 1000));
    const folder = "horology/products";
    const allowed_formats = "jpg,jpeg,png,webp,avif";
    const signature = createHash("sha256")
      .update("allowed_formats=" + allowed_formats + "&folder=" + folder + "&timestamp=" + timestamp + secret)
      .digest("hex");
    return json(res, {
      url: "https://api.cloudinary.com/v1_1/" + encodeURIComponent(cloud) + "/image/upload",
      fields: { allowed_formats, folder, timestamp, signature, api_key: apiKey },
    });
  } catch (error) {
    return respondToError(res, error);
  }
});

adminRouter.get("/:resource", async (req, res) => {
  try {
    await requireAdmin(req);
    const page = Number(req.query.page || 1);
    const records = await adminRecords(req.params.resource, Number.isSafeInteger(page) ? Math.min(Math.max(1, page), 100000) : 1);
    return json(res, { records: records.slice(0, pageSize), hasNext: records.length > pageSize });
  } catch (error) {
    return respondToError(res, error);
  }
});

adminRouter.post("/:resource", async (req, res) => {
  try {
    await requireAdmin(req);
    const result = await changeRecord(req.params.resource, readJsonBody(req), false);
    return json(res, { message: result });
  } catch (error) {
    return respondToError(res, error);
  }
});

adminRouter.delete("/:resource", async (req, res) => {
  try {
    await requireAdmin(req);
    const result = await changeRecord(req.params.resource, readJsonBody(req), true);
    return json(res, { message: result });
  } catch (error) {
    return respondToError(res, error);
  }
});
