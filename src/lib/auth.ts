import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "wardrobe_session";
export const MAX_AGE = 60 * 60 * 24 * 90; // 90 Tage

// Ein statisches Token pro Secret: SESSION_SECRET rotieren = alle Geräte ausloggen.
export function token(): string | null {
  const s = process.env.SESSION_SECRET;
  if (!s) return null;
  return createHmac("sha256", s).update("wardrobe-v1").digest("hex");
}

export function safeEqual(a: string, b: string) {
  const h = (x: string) => createHmac("sha256", "cmp").update(x).digest();
  return timingSafeEqual(h(a), h(b));
}

/** Fail closed: without SESSION_SECRET nobody is logged in. */
export function isValidSession(cookieValue: string | undefined) {
  const t = token();
  return !!t && !!cookieValue && safeEqual(cookieValue, t);
}

/** Second line of defence inside every route handler (the proxy matcher can miss paths). */
export async function requireSession(): Promise<Response | null> {
  const { cookies } = await import("next/headers");
  const value = (await cookies()).get(COOKIE)?.value;
  if (isValidSession(value)) return null;
  return Response.json({ error: "Nicht angemeldet" }, { status: 401 });
}
