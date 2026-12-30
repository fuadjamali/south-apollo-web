import { db, once } from "@/lib/db";

const ensureTable = once(() => ensureTableRun());
async function ensureTableRun() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS certifications (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        image VARCHAR(500),
        display_order INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  } catch (err) {
    // See lib/sectionHeadings.js's ensureTable comment — concurrent first-time
    // "CREATE TABLE IF NOT EXISTS" callers can race under Postgres.
    if (err.code !== "23505" && err.code !== "42P07") throw err;
  }
}

export async function getCertifications() {
  await ensureTable();
  const { rows } = await db.query(
    "SELECT * FROM certifications ORDER BY display_order ASC, id ASC"
  );
  return rows;
}

export async function getCertification(id) {
  await ensureTable();
  const { rows } = await db.query("SELECT * FROM certifications WHERE id = $1", [id]);
  return rows[0] || null;
}

export async function createCertification({ name, image, displayOrder }) {
  await ensureTable();
  await db.query(
    "INSERT INTO certifications (name, image, display_order) VALUES ($1, $2, $3)",
    [name, image || null, displayOrder || 0]
  );
}

export async function updateCertification(id, { name, image, displayOrder }) {
  await ensureTable();
  await db.query(
    "UPDATE certifications SET name = $1, image = $2, display_order = $3, updated_at = now() WHERE id = $4",
    [name, image || null, displayOrder || 0, id]
  );
}

export async function deleteCertification(id) {
  await ensureTable();
  await db.query("DELETE FROM certifications WHERE id = $1", [id]);
}
