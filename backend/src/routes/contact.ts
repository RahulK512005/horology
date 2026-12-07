import { Router } from "express";
import { z } from "zod";
import { emailField, nameField } from "../lib/account-validation.js";
import { limitAttempts } from "../lib/auth-throttle.js";
import { db } from "../lib/db.js";
import { json, readJsonBody, respondToError } from "../lib/http.js";

export const contactRouter = Router();

contactRouter.post("/", async (req, res) => {
  try {
    const { name, email, subject, message } = z
      .object({
        name: nameField,
        email: emailField,
        subject: z.string().trim().max(150).optional(),
        message: z.string().trim().min(1, "Enter your message.").max(4000),
      })
      .parse(readJsonBody(req));
    limitAttempts("contact:" + email, 5);
    await db.contactMessage.create({ data: { name, email, message: subject ? subject + "\n\n" + message : message } });
    return json(res, { message: "Your message has reached our team." }, 201);
  } catch (error) {
    return respondToError(res, error);
  }
});
