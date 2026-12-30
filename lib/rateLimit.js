// SERVER ONLY. Counts attempts per (bucket, key) in the database, in a fixed time window.
//
// Kept in Postgres, not in memory: on Vercel every request can land on a different server
// instance, so a counter in memory would be per instance and almost never reach its limit.
// One row per bucket and key; the row restarts its count when its window has passed.

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { db, once } from "@/lib/db";

let tableReady = null;

const ensureTable = once(() => ensureTableRun());
async function ensureTableRun() {
  if (!tableReady) {
    tableReady = (async () => {
      try {
        await db.query(`
          CREATE TABLE IF NOT EXISTS rate_limits (
            bucket VARCHAR(40) NOT NULL,
            key VARCHAR(64) NOT NULL,
            window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
            count INT NOT NULL DEFAULT 0,
            PRIMARY KEY (bucket, key)
          );
        `);
      } catch (err) {
        // Two first-time callers can race on CREATE TABLE IF NOT EXISTS (see lib/sectionHeadings.js).
        if (err.code !== "23505" && err.code !== "42P07") throw err;
      }
    })().catch((err) => {
      tableReady = null;
      throw err;
    });
  }
  return tableReady;
}

// The stored key is a hash, so the table never holds an email or an internet address.
function keyOf(value) {
  return createHash("sha256").update(String(value ?? "").trim().toLowerCase()).digest("hex");
}

// The visitor's internet address. On Vercel, x-forwarded-for is set by Vercel itself (a value the
// visitor sends is replaced), and its first entry is the visitor. Locally there is none.
export function clientIp(headerBag) {
  const get = (name) => (typeof headerBag?.get === "function" ? headerBag.get(name) : headerBag?.[name]);
  const forwarded = get("x-forwarded-for");
  if (forwarded) return String(forwarded).split(",")[0].trim();
  return get("x-real-ip") || "unknown";
}

// For server actions and pages: the address of the request being handled.
export async function currentIp() {
  return clientIp(await headers());
}

// Counts one attempt. Returns { allowed, count, retryAfterSeconds }: allowed is false once the
// count in this window is over `limit`.
export async function hit(bucket, value, { limit, windowSeconds }) {
  await ensureTable();
  const { rows } = await db.query(
    `INSERT INTO rate_limits (bucket, key, window_start, count)
     VALUES ($1, $2, now(), 1)
     ON CONFLICT (bucket, key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $3) THEN 1 ELSE rate_limits.count + 1 END,
       window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $3) THEN now() ELSE rate_limits.window_start END
     RETURNING count, GREATEST(0, CEIL(EXTRACT(EPOCH FROM (window_start + make_interval(secs => $3) - now()))))::int AS retry_after`,
    [bucket, keyOf(value), windowSeconds]
  );
  // Now and then, drop rows whose window ended long ago, so the table stays small.
  if (Math.random() < 0.01) {
    db.query("DELETE FROM rate_limits WHERE window_start < now() - interval '2 days'").catch(() => {});
  }
  const { count, retry_after: retryAfterSeconds } = rows[0];
  return { allowed: count <= limit, count, retryAfterSeconds };
}

// How many attempts are counted in the current window, without counting one.
export async function peek(bucket, value, { windowSeconds }) {
  await ensureTable();
  const { rows } = await db.query(
    `SELECT count FROM rate_limits
     WHERE bucket = $1 AND key = $2 AND window_start >= now() - make_interval(secs => $3)`,
    [bucket, keyOf(value), windowSeconds]
  );
  return rows[0]?.count ?? 0;
}

export async function clear(bucket, value) {
  await ensureTable();
  await db.query("DELETE FROM rate_limits WHERE bucket = $1 AND key = $2", [bucket, keyOf(value)]);
}

// ---- Sign-in attempts (admin and member alike) ----
//
// Wrong passwords are counted per email AND per internet address, for 15 minutes:
// - 5 wrong for one email: that email is paused for the rest of the 15 minutes, from every address
//   (stops guessing one account's password from many addresses);
// - 20 wrong from one address: that address is paused (stops trying many emails from one place).
// A paused sign-in is refused before the password is even checked, so a right password does not
// get in either. The count is kept for emails with no account too, so the answer never shows
// whether an account exists. A right password clears that email's count.
export const SIGN_IN = { perEmail: 5, perAddress: 20, windowSeconds: 15 * 60 };

export async function signInPaused(kind, email, ip) {
  const [byEmail, byAddress] = await Promise.all([
    peek(`${kind}-login-email`, email, SIGN_IN),
    peek(`${kind}-login-ip`, ip, SIGN_IN),
  ]);
  return byEmail >= SIGN_IN.perEmail || byAddress >= SIGN_IN.perAddress;
}

export async function signInFailed(kind, email, ip) {
  await Promise.all([
    hit(`${kind}-login-email`, email, { limit: SIGN_IN.perEmail, windowSeconds: SIGN_IN.windowSeconds }),
    hit(`${kind}-login-ip`, ip, { limit: SIGN_IN.perAddress, windowSeconds: SIGN_IN.windowSeconds }),
  ]);
}

export async function signInSucceeded(kind, email) {
  await clear(`${kind}-login-email`, email);
}
