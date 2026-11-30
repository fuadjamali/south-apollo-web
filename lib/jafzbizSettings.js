// SERVER ONLY. The one thing this website keeps about doctors: how to reach JafzBiz (Content > Doctors in the admin).
// The doctors themselves are never saved here.

import { db } from "@/lib/db";
import { open, seal } from "@/lib/secretBox";
import { keyHint } from "@/lib/jafzbizRules";

const PURPOSE = "jafzbiz-api-key";

let tableReady = null;

function ensureTable() {
  tableReady ??= db
    .query(
      `CREATE TABLE IF NOT EXISTS jafzbiz_settings (
        id INT PRIMARY KEY,
        enabled BOOLEAN NOT NULL DEFAULT false,
        api_url VARCHAR(300),
        api_key_sealed TEXT,
        key_hint VARCHAR(40),
        take_requests BOOLEAN NOT NULL DEFAULT false,
        hide_from_search BOOLEAN NOT NULL DEFAULT true,
        refresh_requested_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`
    )
    .catch((error) => {
      // Two first visitors at once: the other one made the table.
      if (error.code === "23505" || error.code === "42P07") return;
      tableReady = null;
      throw error;
    });
  return tableReady;
}

async function row() {
  await ensureTable();
  const { rows } = await db.query("SELECT * FROM jafzbiz_settings WHERE id = 1");
  return rows[0] || null;
}

const savedKey = (saved) => (saved?.api_key_sealed ? open(saved.api_key_sealed, process.env.NEXTAUTH_SECRET, PURPOSE) : null);

// For the public pages: { enabled, url, key, takeRequests, hideFromSearch, refreshAfter }.
export async function getJafzbizConnection() {
  const saved = await row();
  const key = savedKey(saved);
  return {
    enabled: Boolean(saved?.enabled && saved.api_url && key),
    url: saved?.api_url || null,
    key,
    takeRequests: Boolean(saved?.take_requests),
    hideFromSearch: saved?.hide_from_search ?? true,
    refreshAfter: saved?.refresh_requested_at ? new Date(saved.refresh_requested_at).getTime() : 0,
  };
}

// For the admin form: everything except the key itself.
export async function getJafzbizForm() {
  const saved = await row();
  return {
    enabled: Boolean(saved?.enabled),
    apiUrl: saved?.api_url || "",
    keyHint: saved?.key_hint || null,
    keyUnreadable: Boolean(saved?.api_key_sealed) && !savedKey(saved),
    takeRequests: Boolean(saved?.take_requests),
    hideFromSearch: saved?.hide_from_search ?? true,
  };
}

export async function getSavedSecret() {
  const saved = await row();
  return { url: saved?.api_url || null, key: savedKey(saved) };
}

export async function saveJafzbizSettings({ enabled, apiUrl, key, takeRequests, hideFromSearch }) {
  await ensureTable();
  await db.query(
    `INSERT INTO jafzbiz_settings (id, enabled, api_url, api_key_sealed, key_hint, take_requests, hide_from_search, refresh_requested_at, updated_at)
     VALUES (1, $1, $2, $3, $4, $5, $6, now(), now())
     ON CONFLICT (id) DO UPDATE SET enabled = $1, api_url = $2, api_key_sealed = $3, key_hint = $4, take_requests = $5,
       hide_from_search = $6, refresh_requested_at = now(), updated_at = now()`,
    [enabled, apiUrl, seal(key, process.env.NEXTAUTH_SECRET, PURPOSE), keyHint(key), takeRequests, hideFromSearch]
  );
}

// Removing the key also switches the connection off.
export async function removeJafzbizKey() {
  await ensureTable();
  await db.query(
    "UPDATE jafzbiz_settings SET enabled = false, take_requests = false, api_key_sealed = NULL, key_hint = NULL, updated_at = now() WHERE id = 1"
  );
}

// "Get latest now": every server that reads this asks JafzBiz again instead of using what it holds.
export async function requestJafzbizRefresh() {
  await ensureTable();
  await db.query("UPDATE jafzbiz_settings SET refresh_requested_at = now() WHERE id = 1");
}
