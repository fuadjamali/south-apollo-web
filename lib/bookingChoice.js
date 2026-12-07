// What the booking form decides, kept apart so it can be tested with plain Node (scripts/booking-choice.test.mjs).
// No imports on purpose.

// A session a visitor can send. "full" and "away" cannot be, and "closed" means online booking has shut: call.
export const canPick = (status) => status === "open" || status === "few";

export const refusedKey = (date, sessionKey) => `${date}|${sessionKey}`;

// Whether the button books at once: only when JafzBiz says so for this very session. A session it has just refused to
// book at once stays a request, whatever a slightly old list still says. A JafzBiz that says nothing means a request.
export const booksAtOnce = (date, session, refused) => session?.booking === "instant" && !refused.has(refusedKey(date, session.key));

const openSessions = (day) => day.sessions.filter((s) => canPick(s.status));

// The day and session to have chosen when the list of open days arrives.
// First time (nothing chosen yet): the first day that is open, and its first open session.
// Asked again after a refusal: the same session while it is still open. If it has gone, no session is chosen, so that
// nothing can be sent for a time the visitor did not pick.
export function keepChoice(days, date, sessionKey) {
  const first = days.find((d) => openSessions(d).length > 0);
  if (!date) return { date: first?.date ?? null, sessionKey: first ? openSessions(first)[0].key : null };
  const same = days.find((d) => d.date === date);
  if (!same) return { date: first?.date ?? null, sessionKey: null };
  return { date, sessionKey: openSessions(same).some((s) => s.key === sessionKey) ? sessionKey : null };
}

// A day can be opened while something on it can be sent, or to read that online booking has closed.
export const canOpenDay = (day) => day.sessions.some((s) => canPick(s.status) || s.status === "closed");
