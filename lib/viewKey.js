// SERVER ONLY. A private key for a page that shows one customer's order or booking.
//
// Order and booking numbers count up (ORD-000001, BKG-000001), so anyone could open the next one.
// Each new order and booking gets a random key; its confirmation page opens only with ?k=<key>,
// which only the person who placed it is sent to. A row made before the key existed has none and
// its confirmation page no longer opens (the admin still sees it in the admin).

import { randomBytes, timingSafeEqual } from "node:crypto";

export function newViewKey() {
  return randomBytes(18).toString("base64url");
}

export function matchesViewKey(stored, given) {
  if (typeof stored !== "string" || typeof given !== "string" || !stored || !given) return false;
  const a = Buffer.from(stored);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
