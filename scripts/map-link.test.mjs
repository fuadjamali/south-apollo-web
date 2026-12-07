import test from "node:test";
import assert from "node:assert/strict";
import { isMapsLink, parseMapsLink, cleanMapsLink, resolveMapsLink, mapEmbedSrc, mapOpenHref } from "../lib/mapLink.js";

const PLACE =
  "https://www.google.com/maps/place/South+Apollo+Diagnostic+pvt+L/@22.7003679,90.3672123,17z/data=!3m1!4b1!4m6!3m5!1s0x375535002a7b041d:0x7b4616e13c02aa0a!8m2!3d22.700363!4d90.3697872!16s%2Fg%2F11vxbtsbl6?entry=tts&g_ep=abc&skid=xyz";
const CLEAN = PLACE.split("?")[0];

test("recognises Google Maps links, not searches", () => {
  assert.equal(isMapsLink("https://maps.app.goo.gl/NXQGxTCoLFAhWUZ56"), true);
  assert.equal(isMapsLink(PLACE), true);
  assert.equal(isMapsLink("South Apollo, Sadar Road, Barishal"), false);
  assert.equal(isMapsLink("https://example.com/maps/place/x"), false);
});

test("reads the listing, the pin and the name from a place address", () => {
  assert.deepEqual(parseMapsLink(PLACE), { cid: "8882812471665142282", lat: 22.700363, lng: 90.3697872, name: "South Apollo Diagnostic pvt L" });
});

test("drops the tracking parameters", () => {
  assert.equal(cleanMapsLink(PLACE), CLEAN);
});

test("follows a share link once, and keeps it when it can't", async () => {
  const ok = async () => ({ headers: new Map([["location", PLACE]]) });
  assert.equal(await resolveMapsLink("https://maps.app.goo.gl/NXQGxTCoLFAhWUZ56", ok), CLEAN);
  const down = async () => { throw new Error("offline"); };
  assert.equal(await resolveMapsLink("https://maps.app.goo.gl/NXQGxTCoLFAhWUZ56", down), "https://maps.app.goo.gl/NXQGxTCoLFAhWUZ56");
  assert.equal(await resolveMapsLink("  Sadar Road, Barishal ", ok), "Sadar Road, Barishal");
});

test("shows the exact listing, else the pin, else a search", () => {
  assert.equal(mapEmbedSrc(CLEAN), "https://maps.google.com/maps?cid=8882812471665142282&z=17&output=embed");
  assert.equal(mapEmbedSrc("https://www.google.com/maps/@22.7,90.36,17z"), "https://maps.google.com/maps?q=22.7,90.36&z=17&output=embed");
  assert.equal(mapEmbedSrc("Sadar Road, Barishal"), "https://maps.google.com/maps?q=Sadar%20Road%2C%20Barishal&z=17&output=embed");
  assert.equal(mapEmbedSrc(""), null);
});

test("directions open the link itself or a search", () => {
  assert.equal(mapOpenHref(CLEAN), CLEAN);
  assert.equal(mapOpenHref("Sadar Road"), "https://www.google.com/maps/search/?api=1&query=Sadar%20Road");
});
