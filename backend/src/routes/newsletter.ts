import { Router } from "express";
import { z } from "zod";
import { emailField } from "../lib/account-validation.js";
import { limitAttempts } from "../lib/auth-throttle.js";
import { db } from "../lib/db.js";
import { json, readJsonBody, respondToError } from "../lib/http.js";

export const newsletterRouter = Router();

newsletterRouter.post("/", async (req, res) => {
  try {
    const { email } = z.object({ email: emailField }).parse(readJsonBody(req));
    limitAttempts("newsletter:" + email, 10);
    await db.newsletterSubscriber.upsert({ where: { email }, create: { email }, update: {} });
    return json(res, { message: "Thank you for joining the HOROLOGY newsletter." });
  } catch (error) {
    return respondToError(res, error);
  }
});
