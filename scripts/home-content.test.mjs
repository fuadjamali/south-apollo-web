// The admin-editable home sections: what falls back to the built-in text, and when.
//   node --test scripts/home-content.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TILES,
  sectionText,
  tilesOf,
  tileText,
  tileIsShown,
  readTextForm,
  moveItem,
} from "../lib/homeContentShape.js";

const t = (key, vars) => `[${key}${vars ? ` ${vars.doctors}` : ""}]`;

test("an unchanged field shows the built-in text", () => {
  assert.equal(sectionText({}, "hero", "en", t)("title1"), "[hero.title1]");
});

test("the admin's words replace it in that language only", () => {
  const data = { text: { title1: { en: "New headline" } } };
  assert.equal(sectionText(data, "hero", "en", t)("title1"), "New headline");
  assert.equal(sectionText(data, "hero", "bn", t)("title1"), "[hero.title1]");
});

test("{doctors} is filled in the admin's own introduction", () => {
  const data = { text: { lead: { en: "{doctors} doctors here" } } };
  assert.equal(sectionText(data, "hero", "en", t)("lead", { doctors: 45 }), "45 doctors here");
});

test("with nothing saved there are the six original tiles", () => {
  assert.equal(tilesOf({}).length, 6);
  assert.deepEqual(tilesOf({ tiles: [] }), []);
});

test("an original tile keeps built-in words where a box is empty", () => {
  const tile = { ...DEFAULT_TILES[0], title: { en: "CT 128" } };
  assert.deepEqual(tileText(tile, "en", t), { title: "CT 128", text: "[services.ctText]", tag: "[services.tagImaging]" });
  assert.equal(tileText(tile, "bn", t).title, "[services.ct]");
});

test("an added tile uses the other language when one is empty", () => {
  const tile = { id: "t1", builtin: null, title: { en: "MRI" } };
  assert.deepEqual(tileText(tile, "bn", t), { title: "MRI", text: "", tag: "" });
});

test("an added tile shows only with a name and a photo", () => {
  assert.equal(tileIsShown({ id: "t1", builtin: null, title: { en: "MRI" } }), false);
  assert.equal(tileIsShown({ id: "t1", builtin: null, photo: "x.jpg" }), false);
  assert.equal(tileIsShown({ id: "t1", builtin: null, title: { bn: "এমআরআই" }, photo: "x.jpg" }), true);
  assert.equal(tileIsShown({ ...DEFAULT_TILES[0], hidden: true }), false);
});

test("empty boxes are not stored", () => {
  const form = new Map([["text.heading.en", "  Hello  "], ["text.heading.bn", "   "], ["text.lead.en", ""]]);
  assert.deepEqual(readTextForm(form, ["heading", "lead"]), { heading: { en: "Hello" } });
});

test("a tile moves one place and stays inside the list", () => {
  const list = [{ id: "a" }, { id: "b" }];
  assert.deepEqual(moveItem(list, "b", -1).map((i) => i.id), ["b", "a"]);
  assert.deepEqual(moveItem(list, "a", -1).map((i) => i.id), ["a", "b"]);
});
