import { db, once } from "@/lib/db";
import { localizeFields, mergeTranslationSql } from "@/lib/i18n/localize";
import { OVERLAY_STRENGTHS, TEXT_STYLES } from "@/lib/overlaySettings";

const HERO_SLIDES_LOCK_KEY = "south_apollo_web:hero_slides";
export const MEDIA_TYPES = ["image", "video"];
const DEFAULT_FOCAL_POSITION = 50;

function cleanFocalPosition(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return DEFAULT_FOCAL_POSITION;
  return Math.min(100, Math.max(0, Math.round(parsed)));
}

async function ensureTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS hero_slides (
      id SERIAL PRIMARY KEY,
      display_order INT NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT true,
      heading TEXT NOT NULL,
      subheading TEXT,
      media_type VARCHAR(10) NOT NULL DEFAULT 'image',
      background_image VARCHAR(500),
      background_image_mobile VARCHAR(500),
      background_video VARCHAR(500),
      primary_cta_label VARCHAR(100),
      primary_cta_href VARCHAR(255),
      secondary_cta_label VARCHAR(100),
      secondary_cta_href VARCHAR(255),
      overlay_strength VARCHAR(10) NOT NULL DEFAULT 'medium',
      text_style VARCHAR(10) NOT NULL DEFAULT 'auto',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  // Vertical anchor for this slide's own image/video, as a 0-100 percent (CSS
  // object-position's Y axis — 0 pins the top of the media to the top of the box, 100 pins the
  // bottom to the bottom, 50 is centered). Added after the table already shipped — see
  // lib/heroSlides.js's other ALTER TABLE calls in this file's siblings for the same pattern.
  // Defaults to 50 (centered) so existing slides render exactly as before this was added.
  await client.query(
    `ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS focal_position INT NOT NULL DEFAULT 50`
  );
  // Bangla (and any later language) text for the slide, shaped { bn: { heading, subheading,
  // primary_cta_label, secondary_cta_label } } like every other admin-editable row — see
  // lib/i18n/localize.js. A blank translation shows the English text.
  await client.query(
    `ALTER TABLE hero_slides ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb`
  );
}

export const HERO_TRANSLATABLE_FIELDS = ["heading", "subheading", "primary_cta_label", "secondary_cta_label"];

// The form's Bangla inputs → the JSON stored under translations.bn. Every field is written
// (blank included) so clearing a Bangla field really clears it.
function bnTranslationJson(data) {
  return JSON.stringify({
    heading: data.headingBn || "",
    subheading: data.subheadingBn || "",
    primary_cta_label: data.primaryCtaLabelBn || "",
    secondary_cta_label: data.secondaryCtaLabelBn || "",
  });
}

// Global hero container settings — a singleton, not per-slide, since every slide in the
// carousel crossfades inside the same box; letting each slide pick its own height would make
// the section visibly resize on every autoplay tick. Kept in its own table rather than a column
// tacked onto hero_slides so it isn't tied to (or lost with) any particular slide.
async function ensureSettingsTable(client) {
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS hero_settings (
        id SERIAL PRIMARY KEY,
        height_px INT,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  } catch (err) {
    // See lib/people.js's ensureTable comment — concurrent first-time
    // "CREATE TABLE IF NOT EXISTS" callers can race under Postgres.
    if (err.code !== "23505" && err.code !== "42P07") throw err;
  }
  await client.query(
    "INSERT INTO hero_settings (id, height_px) VALUES (1, NULL) ON CONFLICT (id) DO NOTHING"
  );
  // Which top section the home page shows (added with the 2026-12 redesign): "clinic" is the
  // built-in one (headline, search, the clinic film, quick actions — components/HomeHero.js);
  // "slides" is the slide carousel edited on this admin page (components/HeroCarousel.js).
  await client.query(
    `ALTER TABLE hero_settings ADD COLUMN IF NOT EXISTS style VARCHAR(10) NOT NULL DEFAULT 'clinic'`
  );
}

export const HERO_STYLES = ["clinic", "slides"];

// height_px is nullable and defaults to NULL — "auto," today's existing behavior where the
// section's height simply follows its content (heading/subheading/buttons + padding). An admin
// only gets a fixed-height hero once they deliberately type a number.
export async function getHeroSettings() {
  const client = await db.connect();
  try {
    await ensureSettingsTable(client);
    const { rows } = await client.query("SELECT * FROM hero_settings WHERE id = 1");
    return rows[0];
  } finally {
    client.release();
  }
}

export async function updateHeroStyle(style) {
  if (!HERO_STYLES.includes(style)) return;
  const client = await db.connect();
  try {
    await ensureSettingsTable(client);
    await client.query("UPDATE hero_settings SET style = $1, updated_at = now() WHERE id = 1", [style]);
  } finally {
    client.release();
  }
}

export async function updateHeroSettings({ heightPx }) {
  const client = await db.connect();
  try {
    await ensureSettingsTable(client);
    const parsed = Number(heightPx);
    const clean = heightPx === null || heightPx === "" || !Number.isFinite(parsed) || parsed <= 0
      ? null
      : Math.round(parsed);
    await client.query(
      "UPDATE hero_settings SET height_px = $1, updated_at = now() WHERE id = 1",
      [clean]
    );
  } finally {
    client.release();
  }
}

const ensureReady = once(() => ensureReadyRun());
async function ensureReadyRun() {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [HERO_SLIDES_LOCK_KEY]);
    await ensureTable(client);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getHeroSlides() {
  await ensureReady();
  const { rows } = await db.query("SELECT * FROM hero_slides ORDER BY display_order ASC, id ASC");
  return rows;
}

// Used by the public home page — only active slides, in order, in the visitor's language.
export async function getActiveHeroSlides(locale) {
  const slides = await getHeroSlides();
  return slides
    .filter((s) => s.active)
    .map((s) => localizeFields(s, locale, HERO_TRANSLATABLE_FIELDS));
}

export async function getHeroSlide(id) {
  await ensureReady();
  const { rows } = await db.query("SELECT * FROM hero_slides WHERE id = $1", [id]);
  return rows[0] || null;
}

export async function createHeroSlide(data) {
  await ensureReady();
  const { rows: orderRows } = await db.query(
    "SELECT COALESCE(MAX(display_order), 0) + 1 AS next FROM hero_slides"
  );
  const { rows } = await db.query(
    `INSERT INTO hero_slides
       (display_order, active, heading, subheading, media_type, background_image,
        background_image_mobile, background_video, primary_cta_label, primary_cta_href,
        secondary_cta_label, secondary_cta_href, overlay_strength, text_style, focal_position,
        translations)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, jsonb_build_object('bn', $16::jsonb))
     RETURNING *`,
    [
      orderRows[0].next,
      data.active !== false,
      data.heading,
      data.subheading || null,
      MEDIA_TYPES.includes(data.mediaType) ? data.mediaType : "image",
      data.backgroundImage || null,
      data.backgroundImageMobile || null,
      data.backgroundVideo || null,
      data.primaryCtaLabel || null,
      data.primaryCtaHref || null,
      data.secondaryCtaLabel || null,
      data.secondaryCtaHref || null,
      OVERLAY_STRENGTHS.includes(data.overlayStrength) ? data.overlayStrength : "medium",
      TEXT_STYLES.includes(data.textStyle) ? data.textStyle : "auto",
      cleanFocalPosition(data.focalPosition),
      bnTranslationJson(data),
    ]
  );
  return rows[0];
}

export async function updateHeroSlide(id, data) {
  await ensureReady();
  await db.query(
    `UPDATE hero_slides
     SET heading=$1, subheading=$2, media_type=$3, background_image=$4, background_image_mobile=$5,
         background_video=$6, primary_cta_label=$7, primary_cta_href=$8, secondary_cta_label=$9,
         secondary_cta_href=$10, overlay_strength=$11, text_style=$12, active=$13,
         focal_position=$14, ${mergeTranslationSql("$16", "$17")}, updated_at=now()
     WHERE id = $15`,
    [
      data.heading,
      data.subheading || null,
      MEDIA_TYPES.includes(data.mediaType) ? data.mediaType : "image",
      data.backgroundImage || null,
      data.backgroundImageMobile || null,
      data.backgroundVideo || null,
      data.primaryCtaLabel || null,
      data.primaryCtaHref || null,
      data.secondaryCtaLabel || null,
      data.secondaryCtaHref || null,
      OVERLAY_STRENGTHS.includes(data.overlayStrength) ? data.overlayStrength : "medium",
      TEXT_STYLES.includes(data.textStyle) ? data.textStyle : "auto",
      data.active !== false,
      cleanFocalPosition(data.focalPosition),
      id,
      "bn",
      bnTranslationJson(data),
    ]
  );
}

export async function deleteHeroSlide(id) {
  await ensureReady();
  await db.query("DELETE FROM hero_slides WHERE id = $1", [id]);
}

export async function setHeroSlideOrder(orderedIds) {
  await ensureReady();
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    for (let i = 0; i < orderedIds.length; i++) {
      await client.query(
        "UPDATE hero_slides SET display_order = $1, updated_at = now() WHERE id = $2",
        [i + 1, orderedIds[i]]
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function toggleHeroSlideActive(id, active) {
  await ensureReady();
  await db.query("UPDATE hero_slides SET active = $1, updated_at = now() WHERE id = $2", [active, id]);
}
