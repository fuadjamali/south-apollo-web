// Checks the pure parts of the JafzBiz connection: the conversion to this site's doctor rows, the body finder and search,
// the connection settings' rules and how the key is kept.
//   node --test scripts/jafzbiz-map.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { awayText, doctorJsonLd, jsonLdText, roomParts, slugify, specialtyName, toBodyFinder, toDoctorRows, toSpecialtyRows, webAddress } from "../lib/jafzbizMap.js";
import { buildIndex, doctorsForProblem, findDoctors, matchProblems } from "../lib/doctorSearch.js";
import { bookingApiBase, checkApiUrl, environmentUrl, isTestSystem, keyHint, keyToUse, summarise } from "../lib/jafzbizRules.js";
import { open, seal } from "../lib/secretBox.js";

const bi = (en, local = null) => ({ en, local });
const specialties = [
  { id: "a1", en: "Medicine Department", local: "মেডিসিন বিভাগ", keywords: ["fever", "জ্বর"], forChildren: false, doctors: 2 },
  { id: "a2", en: "Medicine", local: null, keywords: [], forChildren: false, doctors: 1 },
  { id: "a3abcdef99", en: "মেডিসিন", local: null, keywords: [], forChildren: false, doctors: 1 },
];
const doctor = {
  slug: "dr-sample-rahman",
  name: bi("Prof. Dr. Sample Rahman", "অধ্যাপক ডাঃ স্যাম্পল রহমান"),
  specialty: { id: "a1", en: "Medicine Department", local: "মেডিসিন বিভাগ" },
  degrees: bi("MBBS, FCPS"),
  designation: bi(null),
  treats: bi("Fever, diabetes"),
  keywords: ["fever", "jor"],
  visiting: {
    text: bi("Sat to Wed: 11:00 AM - 2:00 PM", "শনি থেকে বুধ"),
    sessions: [{ day: 6, start: "11:00", end: "14:00", branch: null }],
    away: [{ from: "2026-12-03", to: "2026-12-05" }, { from: "2027-02-01", to: "2027-02-02" }],
    note: bi("Call before Friday"),
  },
  room: "Room 212",
  fee: { amount: 1000, currency: "BDT" },
  serialPhone: "01700000000",
  online: true,
  bookingUrl: "https://example.com/book/x/dr-sample-rahman",
  photo: "https://api.example.com/api/public/v1/photos/abc?v=1",
  order: 3,
  updatedAt: "2026-11-28T10:00:00+00:00",
};

test("specialty addresses are readable, unique and never empty", () => {
  assert.equal(slugify("Gynaecology & Obstetrics Department"), "gynaecology-and-obstetrics");
  const rows = toSpecialtyRows(specialties);
  assert.deepEqual(rows.map((s) => s.slug), ["medicine", "medicine-2", "specialty-a3abcdef"]);
  assert.equal(rows[0].keywords_en, "fever, জ্বর");
  assert.equal(rows[0].doctor_count, 2);
});

test("the words the pages add themselves are taken off", () => {
  assert.equal(specialtyName("Orthopedics Department"), "Orthopedics");
  assert.equal(specialtyName("অর্থোপেডিক বিভাগ"), "অর্থোপেডিক");
  assert.equal(specialtyName("Medicine & Chest"), "Medicine & Chest");
  assert.equal(specialtyName("Department"), "Department");
});

test("a room is a number when its name has one, else its name as JafzBiz has it", () => {
  for (const [typed, number] of [["Room No-101", "101"], ["Room 212", "212"], ["room no. 5", "5"], ["Chamber: 7A", "7A"], ["301", "301"], ["Doctor Chamber-406", "406"], ["Doctor's Room 3", "3"]]) {
    assert.deepEqual(roomParts(typed), { room: number, room_name: null }, typed);
  }
  for (const name of ["Doctor Chamber", "North Wing", "Room", "Block B 2nd floor"]) {
    assert.deepEqual(roomParts(name), { room: null, room_name: name }, name);
  }
  assert.deepEqual(roomParts(null), { room: null, room_name: null });
});

test("a doctor becomes the row the pages already use", () => {
  const [row] = toDoctorRows([doctor], toSpecialtyRows(specialties), "2026-11-28", { takeRequests: true });
  assert.equal(row.id, "dr-sample-rahman");
  assert.equal(row.name_bn, "অধ্যাপক ডাঃ স্যাম্পল রহমান");
  assert.equal(row.expertise_en, "Fever, diabetes");
  assert.equal(row.specialty_slug, "medicine");
  assert.equal(row.room, "212");
  assert.equal(row.fee, 1000);
  assert.equal(row.telehealth, true);
  assert.equal(row.book_url, "/doctors/dr-sample-rahman/book");
  assert.equal(row.jafzbiz_url, "https://example.com/book/x/dr-sample-rahman");
  // With this website's requests switched off there is only the call button.
  assert.equal(toDoctorRows([doctor], [], "2026-11-28")[0].book_url, null);
  assert.equal(row.page_url, "/doctors/dr-sample-rahman");
  assert.equal(row.schedule_en, "Sat to Wed: 11:00 AM - 2:00 PM\nCall before Friday\nAway: 3 Dec - 5 Dec");
  assert.match(row.schedule_bn, /^শনি থেকে বুধ\nCall before Friday\nছুটিতে: /);
});

test("what the clinic does not send stays empty, and only web addresses are linked", () => {
  const bare = { ...doctor, fee: null, room: null, bookingUrl: null, photo: "javascript:alert(1)", specialty: null, visiting: { text: bi(null), sessions: [], away: [], note: null } };
  const [row] = toDoctorRows([bare], [], "2026-11-28", { takeRequests: true });
  assert.equal(row.fee, null);
  assert.equal(row.room, null);
  assert.equal(row.book_url, null);
  assert.equal(row.photo, null);
  assert.equal(row.specialty_id, null);
  assert.equal(row.schedule_en, null);
  assert.equal(row.schedule_bn, null);
  assert.equal(webAddress('https://x.test/"onload="x'), null);
  assert.equal(toDoctorRows([{ ...doctor, fee: { amount: 50, currency: "GBP" } }], [], "2026-11-28")[0].fee, null);
});

test("only leave that is on or near is shown", () => {
  assert.equal(awayText([{ from: "2027-02-01", to: "2027-02-02" }], "en", "2026-11-28"), "");
  assert.equal(awayText([{ from: "2026-11-01", to: "2026-11-27" }], "en", "2026-11-28"), "");
  assert.equal(awayText([{ from: "2026-12-12", to: "2026-12-12" }], "en", "2026-11-28"), "Away: 12 Dec");
});

const finderAnswer = {
  areas: [{ code: "chest", en: "Chest", local: "বুক" }, { code: "head", en: "Head", local: "মাথা" }, { code: "skin", en: "Skin", local: null }],
  problems: [
    { id: "p1", area: "chest", name: bi("Chest pain", "বুকে ব্যথা"), specialties: ["heart", "med"], emergency: true, audience: "all", words: ["heart pain", "buke betha"] },
    { id: "p2", area: "head", name: bi("Headache", "মাথা ব্যথা"), specialties: ["med"], emergency: false, audience: "all", words: ["migraine"] },
    { id: "p3", area: "skin", name: bi("Rash"), specialties: ["nobody"], emergency: false, audience: "all", words: [] },
  ],
};
const clinicSpecialties = toSpecialtyRows([
  { id: "med", en: "Medicine", local: null, keywords: [], doctors: 1 },
  { id: "heart", en: "Cardiology", local: null, keywords: [], doctors: 1 },
]);
const sample = (slug, name, specialtyId, order) => ({ ...doctor, slug, name: bi(name), specialty: { id: specialtyId, en: specialtyId }, treats: bi(null), keywords: [], degrees: bi("MBBS"), order });
const clinicDoctors = toDoctorRows([sample("med-1", "Dr. Karim", "med", 1), sample("heart-1", "Dr. Nila", "heart", 2)], clinicSpecialties, "2026-11-28");

test("the body finder offers only problems that lead to a doctor", () => {
  const finder = toBodyFinder(finderAnswer, clinicSpecialties);
  assert.deepEqual(finder.problems.map((p) => p.id), ["p1", "p2"]);
  assert.deepEqual(finder.areas.map((a) => a.code), ["chest", "head"]);
  assert.deepEqual(toBodyFinder(null, clinicSpecialties), { areas: [], problems: [] });
  // The problem's first specialty comes first.
  assert.deepEqual(doctorsForProblem(clinicDoctors, finder.problems[0]).map((d) => d.slug), ["heart-1", "med-1"]);
});

test("a typed problem finds its doctors in either language, and says when it is a warning sign", () => {
  const { problems } = toBodyFinder(finderAnswer, clinicSpecialties);
  const index = buildIndex(clinicDoctors);
  for (const typed of ["chest pain", "বুকে ব্যথা", "I have a heart pain since morning", "buke betha"]) {
    const found = findDoctors(index, problems, typed);
    assert.deepEqual(found.results.map((d) => d.slug), ["heart-1", "med-1"], typed);
    assert.ok(found.problems.some((p) => p.emergency), typed);
  }
  assert.deepEqual(findDoctors(index, problems, "migraine").results.map((d) => d.slug), ["med-1"]);
  // A name is still a name, and a word as general as "pain" names no problem.
  assert.deepEqual(findDoctors(index, problems, "Nila").results.map((d) => d.slug), ["heart-1"]);
  assert.deepEqual(matchProblems(problems, "pain"), []);
  assert.deepEqual(findDoctors(index, problems, "zzz").results, []);
  assert.equal(findDoctors(index, problems, "").results.length, 2);
});

test("only a safe JafzBiz API address is accepted, and the saved key never goes to another one", () => {
  assert.deepEqual(checkApiUrl(" https://api.example.com/api/public/v1/ "), { url: "https://api.example.com/api/public/v1" });
  assert.deepEqual(checkApiUrl("http://localhost:5043/api/public/v1"), { url: "http://localhost:5043/api/public/v1" });
  for (const bad of ["", "api.example.com/api/public/v1", "http://api.example.com/api/public/v1", "https://api.example.com", "https://u:p@api.example.com/api/public/v1", "https://api.example.com/api/public/v1?x=1"]) {
    assert.ok(checkApiUrl(bad).error, bad);
  }
  const key = `jbk_live_${"a".repeat(32)}`;
  const url = "https://api.example.com/api/public/v1";
  assert.deepEqual(keyToUse({ typedKey: "", url, savedUrl: url, savedKey: key }), { key });
  assert.ok(keyToUse({ typedKey: "", url: "https://evil.test/api/public/v1", savedUrl: url, savedKey: key }).error);
  assert.ok(keyToUse({ typedKey: "password", url, savedUrl: url, savedKey: key }).error);
  assert.ok(keyToUse({ typedKey: "", url, savedUrl: null, savedKey: null }).error);
  assert.equal(keyHint(key), "jbk_live_aaaa…");
});

test("the booking API and the test notice come from what JafzBiz says", () => {
  const url = "https://api.example.com/api/public/v1";
  assert.equal(bookingApiBase(url, { bookingUrl: "https://app.example.com/book/south-apollo" }), "https://api.example.com/api/public/booking/south-apollo");
  assert.equal(bookingApiBase(url, { bookingUrl: null }), null);
  assert.equal(bookingApiBase(url, { bookingUrl: "https://app.example.com/book/../admin" }), null);
  assert.equal(environmentUrl(url), "https://api.example.com/api/site/environment");
  assert.deepEqual(["dev", "test", "stage", "production", null].map(isTestSystem), [true, true, true, false, false]);
  const summary = summarise({ clinic: { name: "C", secondLanguage: { name: "বাংলা" } }, doctors: [{ photo: null, visiting: { sessions: [] } }], specialties: [], finder: { problems: [1] }, environment: "test" });
  assert.equal(summary.doctorCount, 1);
  assert.equal(summary.languages, "English, বাংলা");
  assert.equal(summary.warnings.length, 2);
});

test("the saved key cannot be read without the website's secret, and damage is noticed", () => {
  const sealed = seal("jbk_live_secret", "site-secret", "jafzbiz-api-key");
  assert.ok(!sealed.includes("jbk_live"));
  assert.notEqual(sealed, seal("jbk_live_secret", "site-secret", "jafzbiz-api-key"));
  assert.equal(open(sealed, "site-secret", "jafzbiz-api-key"), "jbk_live_secret");
  assert.equal(open(sealed, "other-secret", "jafzbiz-api-key"), null);
  assert.equal(open(sealed, "site-secret", "something-else"), null);
  assert.equal(open(sealed.slice(0, -4) + "AAAA", "site-secret", "jafzbiz-api-key"), null);
  assert.equal(open("nonsense", "site-secret", "jafzbiz-api-key"), null);
});

test("search engine data is complete and cannot close its script tag", () => {
  const [row] = toDoctorRows([{ ...doctor, treats: bi("</script><script>alert(1)</script>") }], toSpecialtyRows(specialties), "2026-11-28");
  const data = doctorJsonLd(row, { baseUrl: "https://clinic.test", clinicName: "Sample Clinic", address: null, phone: null });
  assert.equal(data["@type"], "Physician");
  assert.equal(data.url, "https://clinic.test/doctors/dr-sample-rahman");
  assert.equal(data.telephone, "01700000000");
  assert.deepEqual(data.openingHoursSpecification, [{ "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "11:00", closes: "14:00" }]);
  assert.equal("address" in data, false);
  assert.ok(!jsonLdText(data).includes("<"));
});
