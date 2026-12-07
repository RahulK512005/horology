import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Request, Response } from "express";
import { db } from "./db.js";
import { getCookie, HttpError } from "./http.js";

const deriveKey = promisify(scrypt);
const cookieName = "horology_session";
const sessionLifetime = 60 * 60 * 24 * 14;
export const publicUserFields = { id: true, name: true, email: true, role: true } as const;
export const tokenDigest = (token: string) => createHash("sha256").update(token).digest("hex");

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await deriveKey(password, salt, 64)) as Buffer;
  return salt + ":" + key.toString("hex");
}

export async function passwordMatches(password: string, encoded?: string | null) {
  const [salt, digest] = (encoded || "").split(":");
  const candidate = (await deriveKey(password, salt || "unregistered-account", 64)) as Buffer;
  const expected = Buffer.from(digest || "", "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function isSecureCookie() {
  const appUrl = process.env.FRONTEND_URL || process.env.APP_URL || "";
  return process.env.NODE_ENV === "production" && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(appUrl);
}

export async function startSession(req: Request, res: Response, userId: string) {
  const previous = getCookie(req, cookieName);
  const token = randomBytes(32).toString("hex");
  await db.$transaction(async (tx) => {
    if (previous) await tx.session.deleteMany({ where: { tokenHash: tokenDigest(previous) } });
    await tx.session.deleteMany({ where: { userId, expiresAt: { lte: new Date() } } });
    await tx.session.create({
      data: { userId, tokenHash: tokenDigest(token), expiresAt: new Date(Date.now() + sessionLifetime * 1000) },
    });
  });
  res.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: sessionLifetime * 1000,
    secure: isSecureCookie(),
  });
}

export async function endSession(req: Request, res: Response) {
  const token = getCookie(req, cookieName);
  if (token) await db.session.deleteMany({ where: { tokenHash: tokenDigest(token) } });
  res.clearCookie(cookieName, { path: "/" });
}

export async function currentUser(req: Request) {
  const token = getCookie(req, cookieName);
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: tokenDigest(token) },
    select: { expiresAt: true, user: { select: { ...publicUserFields, active: true } } },
  });
  if (!session || !session.user.active || session.expiresAt <= new Date()) return null;
  const { id, email, name, role } = session.user;
  return { id, email, name, role };
}

export async function requireUser(req: Request) {
  const user = await currentUser(req);
  if (!user) throw new HttpError(401, "Sign in to continue.");
  return user;
}

export async function requireAdmin(req: Request) {
  const user = await requireUser(req);
  if (user.role !== "ADMIN") throw new HttpError(403, "Administrator access required.");
  return user;
}
