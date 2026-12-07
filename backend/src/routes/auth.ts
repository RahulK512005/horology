import { Router } from "express";
import { z } from "zod";
import { emailField, nameField, passwordField } from "../lib/account-validation.js";
import { limitAttempts } from "../lib/auth-throttle.js";
import { currentUser, endSession, hashPassword, passwordMatches, startSession } from "../lib/auth.js";
import { db } from "../lib/db.js";
import { HttpError, json, readJsonBody, respondToError } from "../lib/http.js";
import { redeemResetToken, sendResetEmail } from "../lib/password-reset.js";

export const authRouter = Router();

authRouter.get("/:action", async (req, res) => {
  try {
    if (req.params.action !== "me") throw new HttpError(404, "Unknown account action.");
    return json(res, { user: await currentUser(req) });
  } catch (error) {
    return respondToError(res, error);
  }
});

authRouter.post("/:action", async (req, res) => {
  try {
    const { action } = req.params;
    const data = readJsonBody(req);
    if (action === "logout") {
      await endSession(req, res);
      return json(res, { message: "Signed out." });
    }
    if (action === "reset-password") {
      const { token, password } = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), password: passwordField }).parse(data);
      await redeemResetToken(token, password);
      return json(res, { message: "Password updated. You can now sign in." });
    }
    const { email } = z.object({ email: emailField }).parse(data);
    limitAttempts(action + ":" + email, action === "forgot-password" ? 3 : 15);
    if (action === "forgot-password") {
      await sendResetEmail(email);
      return json(res, { message: "If an account matches this email, we will send a reset link." });
    }
    if (action === "sign-up") {
      const { name, password } = z.object({ name: nameField, password: passwordField }).parse(data);
      const passwordHash = await hashPassword(password);
      const user = await db.user.create({ data: { email, name, passwordHash }, select: { id: true } });
      await startSession(req, res, user.id);
      return json(res, { message: "Account created." }, 201);
    }
    if (action === "sign-in") {
      const { password } = z.object({ password: z.string().min(1).max(128) }).parse(data);
      const user = await db.user.findUnique({ where: { email } });
      const matches = await passwordMatches(password, user?.passwordHash);
      if (!matches || !user?.active) throw new HttpError(401, "Email or password is incorrect.");
      await startSession(req, res, user.id);
      return json(res, { message: "Signed in." });
    }
    throw new HttpError(404, "Unknown account action.");
  } catch (error) {
    return respondToError(res, error);
  }
});
