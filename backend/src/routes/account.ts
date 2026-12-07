import { Router } from "express";
import { z } from "zod";
import { addressSchema, nameField } from "../lib/account-validation.js";
import { publicUserFields, requireUser } from "../lib/auth.js";
import { db } from "../lib/db.js";
import { HttpError, json, readJsonBody, respondToError } from "../lib/http.js";

export const accountRouter = Router();

accountRouter.get("/", async (req, res) => {
  try {
    const user = await requireUser(req);
    const addresses = await db.address.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
    return json(res, { user, addresses });
  } catch (error) {
    return respondToError(res, error);
  }
});

accountRouter.patch("/", async (req, res) => {
  try {
    const user = await requireUser(req);
    const { name } = z.object({ name: nameField }).parse(readJsonBody(req));
    return json(res, { user: await db.user.update({ where: { id: user.id }, data: { name }, select: publicUserFields }) });
  } catch (error) {
    return respondToError(res, error);
  }
});

accountRouter.post("/addresses", async (req, res) => {
  try {
    const { id: userId } = await requireUser(req);
    const address = addressSchema.parse(readJsonBody(req));
    return json(res, { address: await db.address.create({ data: { ...address, userId } }) }, 201);
  } catch (error) {
    return respondToError(res, error);
  }
});

accountRouter.patch("/addresses", async (req, res) => {
  try {
    const { id: userId } = await requireUser(req);
    const { id, ...address } = addressSchema.extend({ id: z.string().min(1) }).parse(readJsonBody(req));
    const result = await db.address.updateMany({ where: { id, userId }, data: address });
    if (!result.count) throw new HttpError(404, "Address not found.");
    return json(res, { message: "Address updated." });
  } catch (error) {
    return respondToError(res, error);
  }
});

accountRouter.delete("/addresses", async (req, res) => {
  try {
    const { id: userId } = await requireUser(req);
    const { id } = z.object({ id: z.string().min(1) }).parse(readJsonBody(req));
    const result = await db.address.deleteMany({ where: { id, userId } });
    if (!result.count) throw new HttpError(404, "Address not found.");
    return json(res, { message: "Address removed." });
  } catch (error) {
    return respondToError(res, error);
  }
});

accountRouter.get("/orders", async (req, res) => {
  try {
    const user = await requireUser(req);
    const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
    return json(res, { orders });
  } catch (error) {
    return respondToError(res, error);
  }
});

accountRouter.get("/orders/:id", async (req, res) => {
  try {
    const user = await requireUser(req);
    const order = await db.order.findFirst({ where: { id: req.params.id, userId: user.id }, include: { items: true } });
    if (!order) throw new HttpError(404, "Order not found.");
    return json(res, { order });
  } catch (error) {
    return respondToError(res, error);
  }
});
