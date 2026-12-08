// Checks the visiting days and the phone finder's filters.
//   node --test scripts/visiting-days.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, clinicNow, dayLabel, hoursText, nextVisit, sessionsOn, minuteText, sessionLabel, branchLabel } from "../lib/visitingDays.js";
import { feeSteps, filterDoctors, inShortcut, liveShortcuts } from "../lib/doctorFilters.js";
import { sharedNumber } from "../lib/serialNumber.js";

// 30 November 2026 is a Monday (day 1).
const now = { date: "2026-11-30", time: "18:00" };
const session = (day, start, end) => ({ day, start, end });
const visiting = (sessions, away = []) => ({ sessions, away });

test("the clinic's time is Dhaka's, whatever the visitor's clock says", () => {
  assert.deepEqual(clinicNow(new Date("2026-11-29T18:30:00Z")), { date: "2026-11-30", time: "00:30" });
  assert.deepEqual(clinicNow(new Date("2026-11-30T12:00:00Z")), { date: "2026-11-30", time: "18:00" });
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("today counts only until its session ends", () => {
  const v = visiting([session(1, "15:30", "18:00"), session(1, "19:00", "21:00")]);
  assert.deepEqual(sessionsOn(v, now.date, now).map((s) => s.start), ["19:00"]);
  assert.equal(sessionsOn(v, now.date, { ...now, time: "21:00" }).length, 0);
  // A later week shows both.
  assert.equal(sessionsOn(v, "2026-12-07", now).length, 2);
  // Ending at midnight is not already over.
  assert.equal(sessionsOn(visiting([session(1, "20:00", "00:00")]), now.date, now).length, 1);
  assert.equal(sessionsOn(v, "2026-11-23", now).length, 0);
});

test("leave is left out, both ends included", () => {
  const v = visiting([0, 1, 2, 3, 4, 5, 6].map((d) => session(d, "19:00", "21:00")), [{ from: "2026-11-30", to: "2026-12-02" }]);
  for (const date of ["2026-11-30", "2026-12-01", "2026-12-02"]) assert.equal(sessionsOn(v, date, now).length, 0, date);
  assert.equal(nextVisit(v, now).date, "2026-12-03");
});

test("the next visit looks past an ended session and long leave", () => {
  assert.equal(nextVisit(visiting([session(1, "10:00", "12:00")]), now).date, "2026-12-07");
  assert.equal(nextVisit(visiting([session(4, "10:00", "12:00")], [{ from: "2026-12-01", to: "2026-12-14" }]), now).date, "2026-12-17");
  assert.equal(nextVisit(visiting([]), now), null);
  assert.equal(nextVisit(undefined, now), null);
});

test("days and hours are written the same way every time", () => {
  assert.equal(dayLabel("2026-11-30", now, "en"), "Today");
  assert.equal(dayLabel("2026-12-01", now, "en"), "Tomorrow");
  assert.equal(dayLabel("2026-12-02", now, "en"), "Wed 2 Dec");
  assert.equal(dayLabel("2026-12-02", now, "bn"), "বুধ ২ ডিসে");
  assert.equal(hoursText([session(1, "17:00", "19:00")], "en"), "5–7 PM");
  assert.equal(hoursText([session(1, "10:00", "13:00")], "en"), "10 AM–1 PM");
  assert.equal(hoursText([session(1, "15:30", "18:00"), session(1, "19:00", "21:00")], "en"), "3:30–6 PM, 7–9 PM");
  assert.equal(hoursText([session(1, "00:00", "12:00")], "en"), "12 AM–12 PM");
  assert.equal(hoursText([session(1, "17:00", "19:00")], "bn"), "বিকাল ৫টা–সন্ধ্যা ৭টা");
});

const doctors = [
  { slug: "a", specialty_en: "Child Specialist", fee: 600, telehealth: true, visiting: visiting([session(2, "10:00", "12:00")]) },
  { slug: "b", specialty_en: "Pediatric Surgery", fee: 1000, telehealth: false, visiting: visiting([session(3, "10:00", "12:00")]) },
  { slug: "c", specialty_en: "Medicine, Heart, Hypertension & Rheumatic Fever Specialist", fee: null, telehealth: false, visiting: visiting([session(2, "10:00", "12:00")]) },
  { slug: "d", specialty_en: "Palliative Medicine Specialist", fee: 800, telehealth: false, visiting: visiting([]) },
];
const slugs = (rows) => rows.map((d) => d.slug).join("");

test("shortcuts match the specialty, and one that fits nobody is not offered", () => {
  assert.equal(slugs(doctors.filter((d) => inShortcut(d, "child"))), "ab");
  assert.equal(slugs(doctors.filter((d) => inShortcut(d, "medicine"))), "c");
  assert.equal(slugs(doctors.filter((d) => inShortcut(d, "heart"))), "c");
  assert.deepEqual(liveShortcuts(doctors).map((s) => s.id), ["child", "medicine", "heart"]);
});

test("the filters work together", () => {
  assert.equal(slugs(filterDoctors(doctors, {}, now)), "abcd");
  assert.equal(slugs(filterDoctors(doctors, { day: "2026-12-01" }, now)), "ac");
  assert.equal(slugs(filterDoctors(doctors, { day: "2026-12-01", shortcut: "child" }, now)), "a");
  assert.equal(slugs(filterDoctors(doctors, { online: true }, now)), "a");
  // No fee given is not claimed to be within an amount.
  assert.equal(slugs(filterDoctors(doctors, { maxFee: 800 }, now)), "ad");
});

test("one serial number is shown once only when every doctor has it", () => {
  assert.equal(sharedNumber([{ serial_phone: "017" }, { serial_phone: "017" }], "096"), "017");
  assert.equal(sharedNumber([{ serial_phone: "017" }, { serial_phone: "018" }], "096"), "");
  // A doctor without one is reached on the clinic's number.
  assert.equal(sharedNumber([{ serial_phone: null }, { serial_phone: "096" }], "096"), "096");
  assert.equal(sharedNumber([{ serial_phone: "017" }, { serial_phone: null }], "096"), "");
  assert.equal(sharedNumber([{ serial_phone: null }], ""), "");
});

test("only fee amounts that change the list are offered", () => {
  assert.deepEqual(feeSteps(doctors), [600, 800]);
  assert.deepEqual(feeSteps([{ fee: 1000 }, { fee: 1000 }]), []);
});

test("booking times, session names and branches are written in the page's language", () => {
  assert.equal(minuteText(720, "en"), "12:00 PM");
  assert.equal(minuteText(720, "bn"), "দুপুর ১২টা");
  assert.equal(minuteText(1170, "bn"), "সন্ধ্যা ৭:৩০টা");
  assert.equal(sessionLabel("Afternoon", 720, "bn"), "দুপুর");
  assert.equal(sessionLabel("Afternoon", 960, "bn"), "বিকাল");
  assert.equal(sessionLabel("Evening", 1140, "bn"), "সন্ধ্যা");
  assert.equal(sessionLabel("Evening", 1140, "en"), "Evening");
  assert.equal(sessionLabel("VIP chamber", 1140, "bn"), "VIP chamber");
  assert.equal(branchLabel("Sadar Road", "bn"), "সদর রোড");
  assert.equal(branchLabel("Sadar Road", "en"), "Sadar Road");
});
