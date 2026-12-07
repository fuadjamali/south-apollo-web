// Pure functions that turn what the JafzBiz Website API sends into the rows this site's doctor pages use, so the
// search, the cards and the chat widget all read the same names.
// No imports on purpose: scripts/jafzbiz-map.test.mjs runs them with plain Node.

// "Medicine Department" -> "medicine". Latin letters and digits only; "" when there are none.
export function slugify(text) {
  return (text || "")
    .toLowerCase()
    .replace(/\bdepartment\b/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// "Orthopedics Department" -> "Orthopedics", as this site's own list names specialties (the pages add "doctors"
// themselves). A name that is only that word is left alone.
export function specialtyName(name) {
  if (!name) return null;
  return name.replace(/\s+(department|বিভাগ)\s*$/i, "").trim() || name;
}

// How JafzBiz names a room decides what the card says. "Room No-101", "Doctor Chamber-406" and "101" give the number
// alone (the card writes "Room 101" itself); a name with no number, such as "Doctor Chamber", is shown as it is.
export function roomParts(room) {
  const text = (room || "").trim();
  if (!text) return { room: null, room_name: null };
  const number = /^(?:(?:doctor'?s?\s+)?(?:room|chamber))?[\s.:#-]*(?:no(?![a-z])[\s.:#-]*)?(\d[\dA-Za-z/-]*)$/i.exec(text)?.[1];
  return number ? { room: number, room_name: null } : { room: null, room_name: text };
}

// Only a web address is ever put in a link or an image.
export function webAddress(value) {
  return typeof value === "string" && /^https?:\/\/[^\s"'<>]+$/i.test(value) ? value : null;
}

// A date with no time ("2026-12-03") written without moving it to another day.
function dayText(date, lang) {
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

const AWAY_SHOWN_DAYS = 14;

// Leave that is on now or starts within two weeks: later leave would only confuse today's visitor.
export function awayText(away, lang, today) {
  const limit = new Date(`${today}T00:00:00Z`);
  limit.setUTCDate(limit.getUTCDate() + AWAY_SHOWN_DAYS);
  const soon = limit.toISOString().slice(0, 10);
  const spans = (away || [])
    .filter((a) => a.to >= today && a.from <= soon)
    .map((a) => (a.from === a.to ? dayText(a.from, lang) : `${dayText(a.from, lang)} - ${dayText(a.to, lang)}`));
  if (spans.length === 0) return "";
  return `${lang === "bn" ? "ছুটিতে" : "Away"}: ${spans.join(", ")}`;
}

// The visiting hours as the cards show them: the schedule, the clinic's note, then any leave. The Bangla version is
// only made when there is Bangla visiting-hours text (the second language is on).
function scheduleText(visiting, lang, today) {
  const key = lang === "bn" ? "local" : "en";
  const main = visiting?.text?.[key];
  if (lang === "bn" && !main) return null;
  const note = visiting?.note?.[key] || (lang === "bn" ? visiting?.note?.en : null);
  return [main, note, awayText(visiting?.away, lang, today)].filter(Boolean).join("\n") || null;
}

export function toSpecialtyRows(specialties) {
  const taken = new Set();
  return (specialties || []).map((s, i) => {
    const base = slugify(s.en) || `specialty-${String(s.id).slice(0, 8)}`;
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    taken.add(slug);
    return {
      id: s.id,
      slug,
      name_en: specialtyName(s.en) || "",
      name_bn: specialtyName(s.local),
      // JafzBiz sends the words of both languages together; the search reads both columns anyway.
      keywords_en: (s.keywords || []).join(", ") || null,
      keywords_bn: null,
      display_order: i + 1,
      doctor_count: s.doctors || 0,
    };
  });
}

export function toDoctorRows(doctors, specialtyRows, today, { takeRequests = false } = {}) {
  const specialties = new Map(specialtyRows.map((s) => [s.id, s]));
  return (doctors || []).map((d) => {
    const specialty = d.specialty ? specialties.get(d.specialty.id) : null;
    const fee = d.fee && d.fee.currency === "BDT" ? Number(d.fee.amount) : 0;
    return {
      id: d.slug,
      slug: d.slug,
      name_en: d.name?.en || "",
      name_bn: d.name?.local || null,
      degrees_en: d.degrees?.en || null,
      degrees_bn: d.degrees?.local || null,
      designation_en: d.designation?.en || null,
      designation_bn: d.designation?.local || null,
      expertise_en: d.treats?.en || null,
      expertise_bn: d.treats?.local || null,
      schedule_en: scheduleText(d.visiting, "en", today),
      schedule_bn: scheduleText(d.visiting, "bn", today),
      specialty_id: specialty?.id ?? null,
      specialty_slug: specialty?.slug ?? null,
      specialty_en: specialtyName(d.specialty?.en),
      specialty_bn: specialtyName(d.specialty?.local),
      specialty_keywords_en: specialty?.keywords_en ?? null,
      specialty_keywords_bn: null,
      ...roomParts(d.room),
      fee: Number.isFinite(fee) && fee > 0 ? fee : null,
      serial_phone: d.serialPhone || null,
      photo: webAddress(d.photo),
      display_order: d.order || 0,
      keywords_en: (d.keywords || []).join(", ") || null,
      keywords_bn: null,
      telehealth: Boolean(d.online),
      // This website's request form, only while it takes requests and JafzBiz takes them for this doctor: otherwise
      // only the call button shows.
      book_url: takeRequests && d.bookingUrl ? `/doctors/${encodeURIComponent(d.slug)}/book` : null,
      // The form gives a serial at once, as JafzBiz has this doctor set. Anything else it says (or nothing) is a request.
      // One session can still be a request only: the form asks JafzBiz about each.
      book_instant: takeRequests && Boolean(d.bookingUrl) && d.bookingMode === "instant",
      // JafzBiz's own booking page, for when the form here cannot be used.
      jafzbiz_url: webAddress(d.bookingUrl),
      page_url: `/doctors/${encodeURIComponent(d.slug)}`,
      sessions: d.visiting?.sessions || [],
      away: d.visiting?.away || [],
      updated_at: d.updatedAt || null,
    };
  });
}

// The body finder ("Where is the problem?"): only problems that lead to a specialty with a doctor.
export function toBodyFinder(finder, specialtyRows) {
  const known = new Set(specialtyRows.map((s) => s.id));
  const problems = (finder?.problems || [])
    .map((p) => ({
      id: p.id,
      area: p.area,
      name_en: p.name?.en || p.name?.local || "",
      name_bn: p.name?.local || null,
      specialty_ids: (p.specialties || []).filter((id) => known.has(id)),
      emergency: Boolean(p.emergency),
      words: p.words || [],
    }))
    .filter((p) => p.specialty_ids.length > 0 && p.name_en);
  const used = new Set(problems.map((p) => p.area));
  const areas = (finder?.areas || [])
    .filter((a) => used.has(a.code))
    .map((a) => ({ code: a.code, name_en: a.en || a.code, name_bn: a.local || null }));
  return { areas, problems };
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// schema.org data for one doctor's page, so a search engine can read the name, specialty, hours and clinic.
export function doctorJsonLd(doctor, { baseUrl, clinicName, address, phone }) {
  const url = `${baseUrl}${doctor.page_url}`;
  const drop = (object) => Object.fromEntries(Object.entries(object).filter(([, v]) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0)));
  return drop({
    "@context": "https://schema.org",
    "@type": "Physician",
    "@id": url,
    url,
    name: doctor.name_en || doctor.name_bn,
    alternateName: doctor.name_en && doctor.name_bn ? doctor.name_bn : null,
    description: [doctor.degrees_en, doctor.expertise_en].filter(Boolean).join(". "),
    medicalSpecialty: doctor.specialty_en,
    image: doctor.photo ? new URL(doctor.photo, baseUrl).toString() : null,
    telephone: doctor.serial_phone || phone,
    address: address || null,
    parentOrganization: drop({ "@type": "MedicalClinic", name: clinicName, url: baseUrl }),
    openingHoursSpecification: doctor.sessions.map((s) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAYS[s.day], opens: s.start, closes: s.end })),
  });
}

// For a <script type="application/ld+json">: "<" is escaped so no text can close the tag.
export const jsonLdText = (data) => JSON.stringify(data).replace(/</g, "\\u003c");
