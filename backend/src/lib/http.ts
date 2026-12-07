import { Prisma } from "@prisma/client";
import type { Request, Response } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function getCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return part.slice(idx + 1).trim();
      }
    }
  }
  return undefined;
}

export function allowedOrigins(): Set<string> {
  const origins = new Set<string>();
  for (const raw of [
    process.env.FRONTEND_URL,
    process.env.APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ]) {
    if (!raw) continue;
    try {
      origins.add(new URL(raw).origin);
    } catch {
      // Ignore malformed env values
    }
  }
  return origins;
}

export function assertSameOrigin(req: Request) {
  const origin = req.headers.origin;
  if (!origin) return;
  const host = req.headers.host;
  const selfOrigin = host ? `${req.protocol}://${host}` : "";
  if (origin !== selfOrigin && !allowedOrigins().has(origin)) {
    throw new HttpError(403, "Open this form from the store.");
  }
}

export function readJsonBody(req: Request): unknown {
  if (!req.is("application/json")) {
    throw new HttpError(415, "Send the form as JSON.");
  }
  assertSameOrigin(req);
  if (req.body === undefined || req.body === null) {
    throw new HttpError(400, "The form could not be read.");
  }
  return req.body;
}

export function json(res: Response, data: unknown, status = 200) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).json(data);
}

export function respondToError(res: Response, error: unknown) {
  if (error instanceof HttpError) return json(res, { error: error.message }, error.status);
  if (error instanceof ZodError) return json(res, { error: error.issues[0]?.message || "Check the form fields." }, 400);
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return json(res, { error: "That entry already exists." }, 409);
    if (error.code === "P2025") return json(res, { error: "That entry could not be found." }, 404);
    if (error.code === "P2003") return json(res, { error: "That entry is in use or no longer available." }, 409);
  }
  console.error("Store request failed", error instanceof Error ? error.name : "UnknownError");
  return json(res, { error: "We could not complete this request. Please try again." }, 500);
}
