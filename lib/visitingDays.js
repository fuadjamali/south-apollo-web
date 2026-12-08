// Which days a doctor usually visits, from JafzBiz's weekly sessions ({ day: 0 = Sunday, start: "17:00", end: "19:00" })
// and leave ({ from: "2026-12-03", to: "2026-12-05" }). It says nothing about open places: the request form asks for those.
// Dates are "YYYY-MM-DD" and "now" is the clinic's time (Dhaka), whatever the visitor's phone is set to.
// The words are fixed lists, not Intl: the server and the browser must write exactly the same text.
// No imports on purpose: scripts/visiting-days.test.mjs runs this with plain Node.

export function clinicNow(at = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(at)
      .map((p) => [p.type, p.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

const utc = (date) => new Date(`${date}T00:00:00Z`);

export function addDays(date, days) {
  const d = utc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// The sessions on a date that a visitor can still go to: none during leave, and today only those not yet over.
// A session ending at or before its start runs to midnight or past it, so it is not over today.
export function sessionsOn(visiting, date, now) {
  if (!visiting || date < now.date) return [];
  if ((visiting.away || []).some((a) => a.from <= date && date <= a.to)) return [];
  const weekday = utc(date).getUTCDay();
  return (visiting.sessions || [])
    .filter((s) => s.day === weekday && (date !== now.date || s.end <= s.start || s.end > now.time))
    .sort((a, b) => a.start.localeCompare(b.start));
}

// Far enough to get past two weeks of leave and still find the next weekly visit.
const LOOK_AHEAD_DAYS = 42;

export function nextVisit(visiting, now) {
  for (let i = 0; i < LOOK_AHEAD_DAYS; i++) {
    const date = addDays(now.date, i);
    const sessions = sessionsOn(visiting, date, now);
    if (sessions.length) return { date, sessions };
  }
  return null;
}

const WEEKDAYS = { en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], bn: ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহস্পতি", "শুক্র", "শনি"] };
const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  bn: ["জানু", "ফেব", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"],
};

export const localDigits = (text, locale) => (locale === "bn" ? String(text).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]) : String(text));

const TODAY = { en: ["Today", "Tomorrow"], bn: ["আজ", "আগামীকাল"] };

// "Today", "Tomorrow", else "Wed 2 Dec".
export function dayLabel(date, now, locale) {
  const lang = locale === "bn" ? "bn" : "en";
  if (date === now.date) return TODAY[lang][0];
  if (date === addDays(now.date, 1)) return TODAY[lang][1];
  const d = utc(date);
  return `${WEEKDAYS[lang][d.getUTCDay()]} ${localDigits(d.getUTCDate(), lang)} ${MONTHS[lang][d.getUTCMonth()]}`;
}

// The part of the day as the clinic's Bangla visiting hours name it.
const bnPeriod = (hour) => (hour < 4 ? "রাত" : hour < 6 ? "ভোর" : hour < 12 ? "সকাল" : hour < 15 ? "দুপুর" : hour < 18 ? "বিকাল" : hour < 20 ? "সন্ধ্যা" : "রাত");

function clock(time) {
  const [hour, minute] = time.split(":").map(Number);
  return { hour, half: hour % 24 < 12 ? "AM" : "PM", text: `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, "0")}` : ""}` };
}

// "5–7 PM", "10 AM–1 PM"; two sessions are joined with a comma.
export function hoursText(sessions, locale) {
  return sessions
    .map(({ start, end }) => {
      const a = clock(start);
      const b = clock(end);
      if (locale === "bn") return localDigits(`${bnPeriod(a.hour)} ${a.text}টা–${bnPeriod(b.hour)} ${b.text}টা`, "bn");
      return a.half === b.half ? `${a.text}–${b.text} ${b.half}` : `${a.text} ${a.half}–${b.text} ${b.half}`;
    })
    .join(", ");
}

// The booking pages' words for what JafzBiz sends in English: a time (minutes after midnight), a
// session's name and its branch. A name not listed here is shown as JafzBiz wrote it.

// 780 -> "1:00 PM", or "দুপুর ১টা" as the Bangla visiting hours write it.
export function minuteText(minute, locale) {
  const hour = Math.floor(minute / 60) % 24;
  const mm = String(minute % 60).padStart(2, "0");
  if (locale === "bn") return localDigits(`${bnPeriod(hour)} ${hour % 12 || 12}${minute % 60 ? `:${mm}` : ""}টা`, "bn");
  return `${hour % 12 || 12}:${mm} ${hour < 12 ? "AM" : "PM"}`;
}

const SESSION_BN = { morning: "সকাল", noon: "দুপুর", afternoon: "বিকাল", evening: "সন্ধ্যা", night: "রাত" };

export function sessionLabel(name, startMinute, locale) {
  const key = String(name || "").trim().toLowerCase();
  if (locale !== "bn" || !SESSION_BN[key]) return name;
  // An "Afternoon" session that starts at midday is দুপুর in Bangla, not বিকাল.
  if (key === "afternoon" && startMinute != null && startMinute < 15 * 60) return "দুপুর";
  return SESSION_BN[key];
}

const BRANCH_BN = [
  [/^sadar road( branch)?$/i, "সদর রোড"],
  [/^medical college( branch)?$/i, "মেডিকেল কলেজ"],
];

export function branchLabel(name, locale) {
  const found = locale === "bn" && BRANCH_BN.find(([match]) => match.test(String(name || "").trim()));
  return found ? found[1] : name;
}
