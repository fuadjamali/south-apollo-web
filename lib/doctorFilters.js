// The phone finder's own choices (shortcuts, day, online, fee), applied to what the search already found.
// scripts/visiting-days.test.mjs runs this with plain Node.
import { sessionsOn } from "./visitingDays.js";

// One tap for the kinds of doctor asked for most. Matched on the specialty's English name as JafzBiz has it; a
// shortcut that no doctor fits is not shown.
export const SHORTCUTS = [
  { id: "child", match: /child|p(a)?ediatric/i },
  { id: "women", match: /gyn|obstet/i },
  { id: "medicine", match: /^medicine/i },
  { id: "heart", match: /cardi|heart/i },
  { id: "bone", match: /orthop/i },
  { id: "skin", match: /derma|\bskin\b/i },
  { id: "brain", match: /neuro/i },
  { id: "eye", match: /ophthal|\beye\b/i },
];

export const inShortcut = (doctor, id) => Boolean(SHORTCUTS.find((s) => s.id === id)?.match.test(doctor.specialty_en || ""));

export const liveShortcuts = (doctors) => SHORTCUTS.filter((s) => doctors.some((d) => inShortcut(d, s.id)));

export function filterDoctors(doctors, { shortcut = null, day = null, online = false, maxFee = null, instant = false }, now) {
  return doctors.filter(
    (d) =>
      (!shortcut || inShortcut(d, shortcut)) &&
      (!day || sessionsOn(d.visiting, day, now).length > 0) &&
      (!online || d.telehealth) &&
      (!instant || d.book_instant) &&
      // A doctor with no fee given is not claimed to be within it.
      (!maxFee || (d.fee > 0 && d.fee <= maxFee))
  );
}

// "Fee up to" amounts worth offering: ones that keep some doctors and leave others out.
export function feeSteps(doctors) {
  const fees = doctors.map((d) => d.fee).filter((f) => f > 0);
  const steps = [500, 600, 800, 1000, 1500].filter((step) => fees.some((f) => f <= step) && fees.some((f) => f > step));
  // Amounts that keep the same doctors are one choice.
  const seen = new Set();
  return steps.filter((step) => {
    const kept = fees.filter((f) => f <= step).length;
    if (seen.has(kept)) return false;
    seen.add(kept);
    return true;
  });
}
