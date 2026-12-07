import { randomBytes } from "node:crypto";
import nodemailer from "nodemailer";
import { db } from "./db.js";
import { hashPassword, tokenDigest } from "./auth.js";
import { HttpError } from "./http.js";

export async function sendResetEmail(email: string) {
  const { SMTP_URL, MAIL_FROM, APP_URL } = process.env;
  if (!SMTP_URL || !MAIL_FROM || !APP_URL) {
    throw new HttpError(503, "Password recovery email is currently unavailable. Please contact the store.");
  }
  const user = await db.user.findUnique({ where: { email }, select: { id: true, active: true } });
  if (!user?.active) return;
  const token = randomBytes(32).toString("hex");
  const tokenHash = tokenDigest(token);
  await db.$transaction([
    db.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    db.passwordResetToken.create({ data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 30 * 60000) } }),
  ]);
  const link = new URL("/account/reset-password", APP_URL);
  link.searchParams.set("token", token);
  try {
    await nodemailer.createTransport(SMTP_URL).sendMail({
      from: MAIL_FROM, to: email, subject: "Reset your HOROLOGY password",
      text: "Open this link within 30 minutes to choose a new password.\n\n" + link.href + "\n\nIf you did not request a reset, you can ignore this message.",
    });
  } catch {
    await db.passwordResetToken.deleteMany({ where: { tokenHash } });
    console.error("Password recovery email delivery failed.");
  }
}

export async function redeemResetToken(token: string, password: string) {
  const tokenHash = tokenDigest(token);
  const reset = await db.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!reset || reset.expiresAt <= new Date()) throw new HttpError(400, "This reset link has expired or has already been used.");
  const passwordHash = await hashPassword(password);
  await db.$transaction(async (tx) => {
    const used = await tx.passwordResetToken.deleteMany({ where: { id: reset.id, expiresAt: { gt: new Date() } } });
    if (!used.count) throw new HttpError(400, "Request a new reset link.");
    await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: reset.userId } });
    await tx.passwordResetToken.deleteMany({ where: { userId: reset.userId } });
  });
}
