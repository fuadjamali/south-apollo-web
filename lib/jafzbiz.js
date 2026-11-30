// SERVER ONLY. Reads the clinic's doctors from JafzBiz (its read-only Website API). The key is a server secret: it is
// never sent to the browser, so nothing here may be imported by a client component.
//
// The website keeps no doctor records. What JafzBiz last answered is held in this server's memory, never saved:
//   - an answer is reused for 5 minutes (or until "Get latest now" is pressed in the admin);
//   - if asking again fails, the last good answer is used for up to a day (and JafzBiz is asked again after a minute);
//   - if the key is refused (401/403: revoked, switched off) it is dropped at once.
// With no usable answer the doctor pages say the list is not available and give the number to call.
//
// This is kept here rather than in Next's fetch cache because the doctor pages are rendered on every visit (which turns
// that cache off), and so that what happens when JafzBiz is down is decided here.

import { environmentUrl } from "./jafzbizRules.js";

const FRESH_MS = 5 * 60 * 1000;
const RETRY_MS = 60 * 1000;
const KEEP_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 6000;

const empty = () => ({ source: null, saved: null, triedAt: 0, failedAt: 0, problem: null, loading: null });
const state = (globalThis.jafzbizState ??= empty());

export function forgetJafzbiz() {
  Object.assign(state, empty());
}

async function getJson(url, headers) {
  const res = await fetch(url, {
    headers: { Accept: "application/json", ...headers },
    cache: "no-store",
    // The key must not follow a redirect to another address.
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const error = new Error(body?.error || (res.status === 401 ? "JafzBiz did not accept the key." : `JafzBiz answered ${res.status}.`));
    error.status = res.status;
    throw error;
  }
  return res.json();
}

// One round of calls with these settings, nothing remembered. Throws when any part of the doctor data cannot be read.
export async function fetchJafzbiz({ url, key }) {
  const get = (path) => getJson(`${url}/${path}`, { "X-Api-Key": key });
  const [clinic, specialties, doctors, finder, environment] = await Promise.all([
    get("clinic"),
    get("specialties"),
    get("doctors"),
    get("body-finder"),
    // Only says which system this is; no key is sent, and the doctors do not depend on it.
    getJson(environmentUrl(url), {})
      .then((answer) => answer?.environment || null)
      .catch(() => null),
  ]);
  if (!Array.isArray(doctors) || !Array.isArray(specialties)) throw new Error("That address did not answer like the JafzBiz Website API.");
  return { clinic, specialties, doctors, finder, environment };
}

export const problemText = (error) => (error?.status ? error.message : "JafzBiz could not be reached.");

async function refresh(config) {
  const source = state.source;
  state.triedAt = Date.now();
  try {
    const data = await fetchJafzbiz(config);
    // The settings changed while this was on the way: the answer belongs to the old ones.
    if (state.source !== source) return;
    state.saved = { ...data, at: Date.now() };
    state.failedAt = 0;
    state.problem = null;
  } catch (error) {
    if (state.source !== source) return;
    state.failedAt = Date.now();
    state.problem = problemText(error);
    if (error.status === 401 || error.status === 403) state.saved = null;
    // Never the key or the address with it.
    console.warn(`JafzBiz doctor list: ${state.problem}`);
  }
}

// { data, problem }: data is null when there is nothing usable from JafzBiz.
export async function jafzbizDirectory(config, { refreshAfter = 0 } = {}) {
  const source = `${config.url}\n${config.key}`;
  if (state.source !== source) {
    forgetJafzbiz();
    state.source = source;
  }

  const now = Date.now();
  const asked = refreshAfter > state.triedAt;
  const fresh = state.saved && now - state.saved.at < FRESH_MS;
  const waiting = state.failedAt && now - state.failedAt < RETRY_MS;
  if (asked || (!fresh && !waiting)) {
    // Visitors arriving together share one round of calls.
    state.loading ??= refresh(config).finally(() => {
      state.loading = null;
    });
    await state.loading;
  }
  const usable = state.saved && Date.now() - state.saved.at < KEEP_MS;
  return { data: usable ? state.saved : null, problem: state.problem };
}
