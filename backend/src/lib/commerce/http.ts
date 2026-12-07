import type { Request, Response } from "express";
import { allowedOrigins } from "../http.js";

export class ShopError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Route handlers share the same JSON error shape, including authentication errors.
export async function respond(res: Response, action: () => Promise<unknown>) {
  try {
    const data = await action();
    res.setHeader("Cache-Control", "private, no-store");
    return res.json(data);
  } catch (error) {
    const status = error instanceof Error && "status" in error ? Number((error as { status: unknown }).status) : 500;
    if (status >= 500) console.error("Commerce request failed", error instanceof Error ? error.name : "UnknownError");
    const message = status === 500 ? "The shop could not complete this request. Please try again." : (error as Error).message;
    res.setHeader("Cache-Control", "no-store");
    return res.status(status).json({ error: message });
  }
}

export type Input = Record<string, unknown>;

export function object(value: unknown): Input {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ShopError(400, "Expected an object.");
  return value as Input;
}

export function field(value: unknown, label: string, max = 150) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    throw new ShopError(400, "Enter a valid " + label + ".");
  }
  return value.trim();
}

export function jsonBody(req: Request): Input {
  const origin = req.headers.origin;
  const host = req.headers.host;
  const selfOrigin = host ? `${req.protocol}://${host}` : "";
  if (origin && origin !== selfOrigin && !allowedOrigins().has(origin)) {
    throw new ShopError(403, "This request must come from the shop.");
  }
  if (!req.is("application/json")) {
    throw new ShopError(415, "Send a JSON request.");
  }
  return object(req.body);
}
