import { db, once } from "@/lib/db";

// The admin's changes to the built-in home sections: one JSON row per section. The shape and the
// fall-back rules are in lib/homeContentShape.js.

export const HOME_SECTIONS = ["hero", "services", "whyUs", "people"];

const ensureTable = once(() => ensureTableRun());
async function ensureTableRun() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS home_content (
        section VARCHAR(20) PRIMARY KEY,
        data JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  } catch (err) {
    // See lib/sectionHeadings.js's ensureTable comment — concurrent first-time
    // "CREATE TABLE IF NOT EXISTS" callers can race under Postgres.
    if (err.code !== "23505" && err.code !== "42P07") throw err;
  }
}

// { hero: {…}, services: {…}, whyUs: {…}, people: {…} } — {} where nothing was changed.
export async function getHomeContent() {
  await ensureTable();
  const { rows } = await db.query("SELECT section, data FROM home_content");
  const content = Object.fromEntries(HOME_SECTIONS.map((s) => [s, {}]));
  for (const row of rows) content[row.section] = row.data;
  return content;
}

// Applies `change(data) => data` to one section with the row locked, so two saves in quick
// succession (say two photo uploads) can't overwrite each other.
export async function updateHomeContent(section, change) {
  if (!HOME_SECTIONS.includes(section)) throw new Error("Unknown home section.");
  await ensureTable();
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("INSERT INTO home_content (section) VALUES ($1) ON CONFLICT (section) DO NOTHING", [section]);
    const { rows } = await client.query("SELECT data FROM home_content WHERE section = $1 FOR UPDATE", [section]);
    const data = change(rows[0].data);
    await client.query("UPDATE home_content SET data = $2, updated_at = now() WHERE section = $1", [
      section,
      JSON.stringify(data),
    ]);
    await client.query("COMMIT");
    return data;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
