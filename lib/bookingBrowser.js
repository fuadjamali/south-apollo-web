// What the request and status forms share. These run in the visitor's browser and talk to JafzBiz's public booking
// API directly: no key is involved, patient details never pass through or stay on this website, and JafzBiz counts its
// limits per visitor.

import { formatDate } from "@/lib/i18n/translate";
import { localDigits } from "@/lib/visitingDays";

// { ok, status, data }. status 0 means no answer at all: no connection, or this website's address is not yet allowed
// in JafzBiz (Platform Admin > Domains).
export async function callBooking(url, body) {
  try {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => null) };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

// "2026-12-05" written without moving it to another day.
export const dayText = (date, locale, options = { weekday: "short", day: "numeric", month: "short" }) =>
  localDigits(formatDate(`${date}T00:00:00Z`, locale, { ...options, timeZone: "UTC" }), locale);

// One id per request being written, so pressing Send twice makes one request.
export function newRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  // A page opened over plain http on another computer has no randomUUID.
  return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}
