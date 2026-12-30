import { db, once } from "@/lib/db";

const ensureTable = once(() => ensureTableRun());
async function ensureTableRun() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS branding (
        id SERIAL PRIMARY KEY,
        logo_url VARCHAR(500),
        favicon_url VARCHAR(500),
        apple_icon_url VARCHAR(500),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  } catch (err) {
    // See lib/sectionHeadings.js's ensureTable comment — concurrent first-time
    // "CREATE TABLE IF NOT EXISTS" callers can race under Postgres.
    if (err.code !== "23505" && err.code !== "42P07") throw err;
  }
  // Added after the table already shipped — a second logo for dark backgrounds (the footer,
  // which is always dark regardless of site theme, and the header in dark mode). NULL means
  // "no dark variant uploaded", in which case consumers fall back to logo_url.
  await db.query(`ALTER TABLE branding ADD COLUMN IF NOT EXISTS logo_dark_url VARCHAR(500)`);
}

// Singleton, always row id=1 — see lib/businessInfo.js's ensureRow comment for why this
// pattern (explicit id + ON CONFLICT DO NOTHING) instead of "SELECT COUNT then INSERT if
// empty", which is racy under concurrent requests. All three URLs default to NULL — every
// consumer (components/Logo.js, app/layout.js's favicon metadata) falls back to the built-in
// vector mark / app/icon.svg when nothing's been uploaded, so a fresh deployment looks correct
// before an admin ever visits this page.
const ensureRow = once(() => ensureRowRun());
async function ensureRowRun() {
  await db.query(
    "INSERT INTO branding (id) VALUES (1) ON CONFLICT (id) DO NOTHING"
  );
}

export async function getBranding() {
  await ensureTable();
  await ensureRow();
  const { rows } = await db.query("SELECT * FROM branding WHERE id = 1");
  return rows[0];
}

export async function updateBranding({ logoUrl, logoDarkUrl, faviconUrl, appleIconUrl }) {
  await ensureTable();
  await ensureRow();
  await db.query(
    `UPDATE branding
     SET logo_url = $1, logo_dark_url = $2, favicon_url = $3, apple_icon_url = $4, updated_at = now()
     WHERE id = 1`,
    [logoUrl || null, logoDarkUrl || null, faviconUrl || null, appleIconUrl || null]
  );
}
