// What the request and status forms share. These run in the visitor's browser and talk to JafzBiz's public booking
// API directly: no key is involved, patient details never pass through or stay on this website, and JafzBiz counts its
// limits per visitor.

import { formatDate } from "@/lib/i18n/translate";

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

// 780 -> "1:00 PM", the same in both languages as the clinic's visiting hours are written.
export function clockText(minute) {
  const hour = Math.floor(minute / 60) % 24;
  return `${hour % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

// "2026-12-05" written without moving it to another day.
export const dayText = (date, locale, options = { weekday: "short", day: "numeric", month: "short" }) =>
  formatDate(`${date}T00:00:00Z`, locale, { ...options, timeZone: "UTC" });

// One id per request being written, so pressing Send twice makes one request.
export function newRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  // A page opened over plain http on another computer has no randomUUID.
  return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}
