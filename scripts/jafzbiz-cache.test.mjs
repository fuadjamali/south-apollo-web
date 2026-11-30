// Checks what the site does while JafzBiz is slow, down or refusing, with a pretend JafzBiz and a pretend clock.
//   node --test scripts/jafzbiz-cache.test.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { forgetJafzbiz, jafzbizDirectory } from "../lib/jafzbiz.js";

const MINUTE = 60_000;
let now = Date.parse("2026-11-28T06:00:00Z");
Date.now = () => now;
console.warn = () => {};

const config = { url: "https://jafzbiz.test/api/public/v1", key: "test-key" };
let mode = "ok";
let calls = 0;
let seen = [];
globalThis.fetch = async (url, options) => {
  calls++;
  seen.push({ url, key: options.headers["X-Api-Key"], cache: options.cache, redirect: options.redirect });
  if (mode === "down") throw new TypeError("fetch failed");
  const status = mode === "ok" ? 200 : Number(mode);
  const body =
    status !== 200 ? { error: `refused ${status}` }
    : url.endsWith("/doctors") ? [{ slug: "a" }]
    : url.endsWith("/specialties") ? []
    : url.endsWith("/environment") ? { environment: "test" }
    : { name: "Clinic" };
  return { ok: status === 200, status, json: async () => body };
};

const ask = (options) => jafzbizDirectory(config, options);

beforeEach(() => {
  forgetJafzbiz();
  mode = "ok";
  calls = 0;
  seen = [];
});

// One round is five calls: clinic, specialties, doctors, body finder and which system it is.
test("one answer serves five minutes, and visitors arriving together share the calls", async () => {
  const [a, b] = await Promise.all([ask(), ask()]);
  assert.equal(a.data.doctors.length, 1);
  assert.equal(b.data.doctors.length, 1);
  assert.equal(a.data.environment, "test");
  assert.equal(calls, 5);
  assert.deepEqual(
    seen.map((s) => s.url).sort(),
    [...["body-finder", "clinic", "doctors", "specialties"].map((p) => `${config.url}/${p}`), "https://jafzbiz.test/api/site/environment"].sort()
  );
  assert.ok(seen.every((s) => s.cache === "no-store" && s.redirect === "error"));
  // The key goes only to the Website API.
  assert.ok(seen.every((s) => s.key === (s.url.endsWith("/environment") ? undefined : "test-key")));
  now += 4 * MINUTE;
  await ask();
  assert.equal(calls, 5);
  now += 2 * MINUTE;
  await ask();
  assert.equal(calls, 10);
});

test("Get latest now asks again at once, only once", async () => {
  await ask();
  now += MINUTE;
  const pressed = now;
  now += 1000;
  await ask({ refreshAfter: pressed });
  assert.equal(calls, 10);
  await ask({ refreshAfter: pressed });
  assert.equal(calls, 10);
});

test("while JafzBiz is down the last copy is shown, asked again after a minute, and dropped after a day", async () => {
  await ask();
  mode = "down";
  now += 6 * MINUTE;
  let answer = await ask();
  assert.equal(answer.data.doctors.length, 1);
  assert.equal(answer.problem, "JafzBiz could not be reached.");
  const after = calls;
  now += 30_000;
  await ask();
  assert.equal(calls, after, "not asked again within a minute");
  now += MINUTE;
  await ask();
  assert.equal(calls, after + 5);
  now += 24 * 60 * MINUTE;
  answer = await ask();
  assert.equal(answer.data, null);
  mode = "ok";
  now += 2 * MINUTE;
  answer = await ask();
  assert.equal(answer.data.doctors.length, 1);
  assert.equal(answer.problem, null);
});

for (const status of ["401", "403"]) {
  test(`a refused key (${status}) drops the copy at once`, async () => {
    await ask();
    mode = status;
    now += 6 * MINUTE;
    const answer = await ask();
    assert.equal(answer.data, null);
    assert.equal(answer.problem, `refused ${status}`);
  });
}

test("a server error or too many calls keeps the copy", async () => {
  for (const status of ["500", "429"]) {
    forgetJafzbiz();
    mode = "ok";
    await ask();
    mode = status;
    now += 6 * MINUTE;
    assert.equal((await ask()).data.doctors.length, 1, status);
  }
});

test("a copy made with another address or key is not used", async () => {
  await ask();
  mode = "down";
  assert.equal((await jafzbizDirectory({ ...config, url: "https://other.test/api/public/v1" })).data, null);
  mode = "ok";
  forgetJafzbiz();
  await ask();
  mode = "down";
  assert.equal((await jafzbizDirectory({ ...config, key: "another-key" })).data, null);
});
