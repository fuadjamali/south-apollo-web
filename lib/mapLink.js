// Google Maps links for a branch's "Map search" (Admin → Branches). The admin can type a search
// ("South Apollo Diagnostic Complex, Sadar Road, Barishal") or paste the clinic's Google Maps
// share link (https://maps.app.goo.gl/...). A link is turned once, on save, into the full place
// address it opens (resolveMapsLink), which names the exact listing; the home map then shows that
// listing (mapEmbedSrc) and "Get directions" opens it (mapOpenHref).
// No imports on purpose: scripts/map-link.test.mjs runs this with plain Node.

const SHORT = /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i;
const LONG = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)(\/|\?)/i;

export const isMapsLink = (value) => SHORT.test(value || "") || LONG.test(value || "");

// The place a full Google Maps address points at: its listing id (cid), the pin, and the name.
export function parseMapsLink(url) {
  if (!LONG.test(url || "")) return null;
  const listing = url.match(/!1s0x[0-9a-f]+:(0x[0-9a-f]+)/i);
  const cidParam = url.match(/[?&]cid=(\d+)/);
  const pin = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) || url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const name = url.match(/\/place\/([^/@?]+)/);
  return {
    cid: listing ? BigInt(listing[1]).toString() : cidParam ? cidParam[1] : null,
    lat: pin ? Number(pin[1]) : null,
    lng: pin ? Number(pin[2]) : null,
    name: name ? decodeURIComponent(name[1].replace(/\+/g, " ")) : null,
  };
}

// A full place address without Google's tracking parameters (entry, g_ep, skid...); the path alone
// opens the same place.
export function cleanMapsLink(url) {
  return LONG.test(url || "") && /\/maps\/place\//.test(url) ? url.split("?")[0] : url;
}

// Follows a share link (maps.app.goo.gl) to the full place address it opens. Anything else, or a
// link that can't be followed right now, comes back as it was.
export async function resolveMapsLink(value, fetchImpl = fetch) {
  const text = (value || "").trim();
  if (!SHORT.test(text)) return cleanMapsLink(text);
  try {
    const res = await fetchImpl(text, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    const location = res.headers.get("location");
    return location && LONG.test(location) ? cleanMapsLink(location) : text;
  } catch {
    return text;
  }
}

const embed = (params) => `https://maps.google.com/maps?${params}&z=17&output=embed`;

// The map to show in the page: the exact listing when the link names one, else its pin, else a search.
export function mapEmbedSrc(query) {
  const text = (query || "").trim();
  if (!text) return null;
  if (!isMapsLink(text)) return embed(`q=${encodeURIComponent(text)}`);
  const place = parseMapsLink(text);
  if (place?.cid) return embed(`cid=${place.cid}`);
  if (place?.lat != null) return embed(`q=${place.lat},${place.lng}`);
  if (place?.name) return embed(`q=${encodeURIComponent(place.name)}`);
  return null;
}

// Where "Get directions" / "Open in Maps" goes: the link itself, or a Google Maps search.
export function mapOpenHref(query) {
  const text = (query || "").trim();
  if (!text) return null;
  return isMapsLink(text) ? text : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`;
}
