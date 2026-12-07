import { HttpError } from "./http.js";

// Bound the login/reset workload for this server process. Deployments with multiple
// replicas should also rate-limit these routes at their shared gateway.
const windows = new Map<string, { count: number; expires: number }>();
export function limitAttempts(key: string, maximum: number, minutes = 10) {
  const now = Date.now();
  if (windows.size >= 10000) {
    for (const [id, value] of windows) if (value.expires <= now) windows.delete(id);
    if (windows.size >= 10000 && !windows.has(key)) throw new HttpError(429, "Please try again later.");
  }
  let counter = windows.get(key);
  if (!counter || counter.expires <= now) {
    counter = { count: 0, expires: now + minutes * 60000 };
    windows.set(key, counter);
  }
  if (++counter.count > maximum) throw new HttpError(429, "Too many attempts. Please try again later.");
}
