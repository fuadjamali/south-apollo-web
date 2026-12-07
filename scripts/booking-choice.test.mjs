// Checks what the booking form decides.
//   node --test scripts/booking-choice.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { booksAtOnce, canOpenDay, canPick, keepChoice, refusedKey } from "../lib/bookingChoice.js";

const session = (key, status = "open", booking = "instant") => ({ key, status, booking });
const day = (date, ...sessions) => ({ date, sessions });
const none = new Set();

test("it books at once only when JafzBiz says so for that session", () => {
  assert.equal(booksAtOnce("2026-12-05", session(600), none), true);
  assert.equal(booksAtOnce("2026-12-05", session(600, "open", "request"), none), false);
  assert.equal(booksAtOnce("2026-12-05", { key: 600, status: "open" }, none), false); // an older JafzBiz says nothing
  assert.equal(booksAtOnce("2026-12-05", undefined, none), false);
});

test("a refused session stays a request, and only that one", () => {
  const refused = new Set([refusedKey("2026-12-05", 600)]);
  assert.equal(booksAtOnce("2026-12-05", session(600), refused), false);
  assert.equal(booksAtOnce("2026-12-05", session(1080), refused), true);
  assert.equal(booksAtOnce("2026-12-06", session(600), refused), true);
});

test("at first the first open session is chosen, passing over closed and full ones", () => {
  const days = [day("2026-12-05", session(600, "closed"), session(1080, "full")), day("2026-12-06", session(600, "full"), session(1080, "few"))];
  assert.deepEqual(keepChoice(days, null, null), { date: "2026-12-06", sessionKey: 1080 });
  assert.deepEqual(keepChoice([day("2026-12-05", session(600, "closed"))], null, null), { date: null, sessionKey: null });
});

test("after asking again, the chosen session stays chosen: the form never moves to another one", () => {
  const days = [day("2026-12-05", session(600), session(1080)), day("2026-12-06", session(600))];
  assert.deepEqual(keepChoice(days, "2026-12-05", 1080), { date: "2026-12-05", sessionKey: 1080 });
  const gone = [day("2026-12-05", session(600), session(1080, "full")), day("2026-12-06", session(600))];
  assert.deepEqual(keepChoice(gone, "2026-12-05", 1080), { date: "2026-12-05", sessionKey: null });
  assert.deepEqual(keepChoice([day("2026-12-06", session(600))], "2026-12-05", 1080), { date: "2026-12-06", sessionKey: null });
});

test("closed is not sendable, but its day can be opened to read why", () => {
  assert.deepEqual(["open", "few", "full", "away", "closed"].map(canPick), [true, true, false, false, false]);
  assert.equal(canOpenDay(day("2026-12-05", session(600, "closed"))), true);
  assert.equal(canOpenDay(day("2026-12-05", session(600, "full"))), false);
});
