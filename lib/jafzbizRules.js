// The rules of the JafzBiz connection settings, kept apart from the database and the network so they can be tested with
// plain Node (scripts/jafzbiz-map.test.mjs and jafzbiz-cache.test.mjs). No imports on purpose.

export const API_PATH = "/api/public/v1";

const KEY_PATTERN = /^jbk_live_[A-Za-z0-9_-]{20,80}$/;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

// { url } tidied, or { error } in words an admin can act on.
export function checkApiUrl(typed) {
  const text = (typed || "").trim().replace(/\/+$/, "");
  if (!text) return { error: "Enter the API address." };
  if (text.length > 300) return { error: "The API address is too long." };
  let url;
  try {
    url = new URL(text);
  } catch {
    return { error: "Enter the whole address, starting with https://" };
  }
  const local = url.protocol === "http:" && LOCAL_HOSTS.has(url.hostname);
  if (url.protocol !== "https:" && !local) return { error: "The address must start with https://" };
  if (url.username || url.password || url.search || url.hash) {
    return { error: "The address must not contain a name, a password, ? or #." };
  }
  if (!url.pathname.endsWith(API_PATH)) return { error: `The address must end with ${API_PATH}` };
  return { url: `${url.origin}${url.pathname}` };
}

export const looksLikeKey = (key) => KEY_PATTERN.test(key || "");

// Enough to recognise a saved key, never enough to use it.
export const keyHint = (key) => `${key.slice(0, 13)}…`;

// Which key goes with this address: a newly typed one, else the saved one, but the saved key is never sent to a
// different address.
export function keyToUse({ typedKey, url, savedUrl, savedKey }) {
  const typed = (typedKey || "").trim();
  if (typed) {
    return looksLikeKey(typed) ? { key: typed } : { error: "That does not look like a JafzBiz API key. It starts with jbk_live_" };
  }
  if (!savedKey) return { error: "Paste the API key." };
  if (url !== savedUrl) return { error: "The address has changed, so paste the key again." };
  return { key: savedKey };
}

// The public booking API of this clinic, or null while its online booking is off. The clinic's own code is the last
// part of its booking page address.
export function bookingApiBase(apiUrl, clinic) {
  const code = /\/book\/([a-z0-9-]{3,40})\/?$/.exec(clinic?.bookingUrl || "")?.[1];
  return code && apiUrl?.endsWith(API_PATH) ? `${apiUrl.slice(0, -API_PATH.length)}/api/public/booking/${code}` : null;
}

export const environmentUrl = (apiUrl) => `${apiUrl.slice(0, -API_PATH.length)}/api/site/environment`;

// Only a system that says it is not the live one gets the "test only" notice. An unknown answer does not, so a passing
// fault can never tell real patients that their request does not count.
export const isTestSystem = (environment) => ["dev", "test", "stage"].includes(environment);

// What "Test connection" and the status panel show.
export function summarise(data) {
  const { clinic, doctors, specialties, finder, environment } = data;
  const warnings = [];
  if (doctors.length === 0) warnings.push("JafzBiz sends no doctors yet. Switch on “Show on website” for them in Doctor Profile.");
  const noPhoto = doctors.filter((d) => !d.photo).length;
  if (noPhoto) warnings.push(`${noPhoto} of ${doctors.length} doctors have no photo.`);
  const noHours = doctors.filter((d) => !d.visiting?.sessions?.length).length;
  if (noHours) warnings.push(`${noHours} of ${doctors.length} doctors have no visiting hours.`);
  return {
    clinicName: clinic?.name || "",
    doctorCount: doctors.length,
    specialtyCount: specialties.length,
    problemCount: finder?.problems?.length || 0,
    bookingOn: Boolean(clinic?.bookingUrl),
    languages: clinic?.secondLanguage ? `English, ${clinic.secondLanguage.name}` : "English only",
    environment: environment || null,
    warnings,
  };
}
