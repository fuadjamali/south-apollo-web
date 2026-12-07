// What the admin can change on the home page's built-in sections, and how it falls back.
// Only changes are stored (lib/homeContent.js): an empty box keeps the built-in text from the
// dictionaries, in that language, and an empty photo keeps the built-in picture.
// No imports, so scripts/home-content.test.mjs can load it on its own.

export const LOCALES = ["en", "bn"];

// field → [admin label, dictionary key, number of lines]
export const TEXT_FIELDS = {
  hero: {
    eyebrow: ["Small line above the headline", "hero.eyebrow", 1],
    title1: ["Headline, line 1", "hero.title1", 1],
    title2: ["Headline, line 2 (blue)", "hero.title2", 1],
    title3: ["Headline, line 3", "hero.title3", 1],
    lead: ["Introduction ({doctors} shows the number of doctors)", "hero.lead", 3],
    yearsValue: ["Years figure", "hero.yearsValue", 1],
  },
  services: {
    eyebrow: ["Small line above the heading", "services.eyebrow", 1],
    heading: ["Heading", "services.heading", 1],
    lead: ["Line below the heading", "services.lead", 2],
  },
  whyUs: {
    eyebrow: ["Small line above the heading", "why.eyebrow", 1],
    heading: ["Heading", "why.heading", 1],
    lead: ["Introduction", "why.lead", 4],
    barcode: ["Point 1", "why.barcode", 1],
    barcodeText: ["Point 1, details", "why.barcodeText", 2],
    equipment: ["Point 2", "why.equipment", 1],
    equipmentText: ["Point 2, details", "why.equipmentText", 2],
    prices: ["Point 3", "why.prices", 1],
    pricesText: ["Point 3, details", "why.pricesText", 2],
    comfort: ["Point 4", "why.comfort", 1],
    comfortText: ["Point 4, details", "why.comfortText", 2],
  },
  people: {
    eyebrow: ["Patients: small line", "people.eyebrow", 1],
    heading: ["Patients: heading", "people.heading", 1],
    teamEyebrow: ["Team: small line", "people.teamEyebrow", 1],
    teamHeading: ["Team: heading", "people.teamHeading", 1],
    teamText: ["Team: text", "people.teamText", 3],
  },
};

// slot → admin label. The built-in picture for each is imported by the section's component.
export const PHOTO_SLOTS = {
  hero: { main: "Main picture", small: "Small picture" },
  whyUs: { first: "Picture 1 (left)", second: "Picture 2 (right)" },
  people: {
    hall: "Waiting hall",
    face1: "Patient 1",
    face2: "Patient 2",
    face3: "Patient 3",
    team: "Team photo",
  },
};

// The quick link boxes under the clinic hero.
export const QUICK_LINKS = {
  findDoctor: "Find a doctor",
  checkup: "Health check-up",
  branches: "Our branches",
  whatsapp: "WhatsApp",
  hotline: "Hotline",
};

// The six original Diagnostics tiles. `builtin` names their dictionary text and photo.
export const DEFAULT_TILES = [
  ["ct", "tagImaging"],
  ["lab", "tagLab"],
  ["xray", "tagImaging"],
  ["echo", "tagImaging"],
  ["micro", "tagLab"],
  ["sample", "tagCare"],
].map(([key, tag]) => ({ id: key, builtin: key, tagKey: tag }));

export const MAX_TILES = 9;
export const TILE_FIELDS = ["title", "text", "tag"];

const fill = (text, vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m)) : text;

// The admin's own words for this field and language, or "".
export const ownText = (data, field, locale) => data?.text?.[field]?.[locale] || "";

// A section's text: the admin's words in this language, else the built-in text.
export function sectionText(data, section, locale, t) {
  return (field, vars) => {
    const own = ownText(data, field, locale);
    return own ? fill(own, vars) : t(TEXT_FIELDS[section][field][1], vars);
  };
}

export const tilesOf = (data) => (Array.isArray(data?.tiles) ? data.tiles : DEFAULT_TILES);

// One tile's words. An original tile falls back to its built-in text; an added one shows the
// other language when this one is empty.
export function tileText(tile, locale, t) {
  const other = locale === "bn" ? "en" : "bn";
  const pick = (field, key) =>
    tile[field]?.[locale] || (tile.builtin ? t(key) : tile[field]?.[other] || "");
  return {
    title: pick("title", `services.${tile.builtin}`),
    text: pick("text", `services.${tile.builtin}Text`),
    tag: pick("tag", `services.${tile.tagKey}`),
  };
}

// An added tile appears once it has a name and a photo; an original one unless switched off.
export const tileIsShown = (tile) =>
  !tile.hidden && Boolean(tile.builtin || (tile.photo && (tile.title?.en || tile.title?.bn)));

// Reads `text.<field>.<locale>` boxes from a submitted form. Empty boxes are left out.
export function readTextForm(formData, fields, prefix = "text.") {
  const text = {};
  for (const field of fields) {
    for (const locale of LOCALES) {
      const value = (formData.get(`${prefix}${field}.${locale}`) ?? "").toString().trim().slice(0, 1000);
      if (value) (text[field] ??= {})[locale] = value;
    }
  }
  return text;
}

export function moveItem(list, id, step) {
  const from = list.findIndex((item) => item.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
