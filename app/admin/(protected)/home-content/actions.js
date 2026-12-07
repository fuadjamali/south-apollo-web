"use server";

// Saves for Admin → Hero (clinic design), Diagnostics, Why Us and Patients & Team.
// Each photo and each tile is its own form, so one upload never exceeds Vercel's 4.5MB limit.

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/adminAuth";
import { uploadImageCompressed, deleteImage } from "@/lib/blob";
import { getHomeContent, updateHomeContent } from "@/lib/homeContent";
import {
  TEXT_FIELDS,
  PHOTO_SLOTS,
  QUICK_LINKS,
  DEFAULT_TILES,
  MAX_TILES,
  TILE_FIELDS,
  readTextForm,
  tilesOf,
  moveItem,
} from "@/lib/homeContentShape";

const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function refresh() {
  revalidatePath("/");
  for (const path of ["hero", "home-diagnostics", "home-why-us", "home-people"]) {
    revalidatePath(`/admin/${path}`);
  }
}

// Uploads the picked file, if any. Returns { url } or { error } (wrong type, too large, storage).
async function upload(file) {
  try {
    return { url: await uploadImageCompressed(file, "home") };
  } catch (err) {
    console.error("Home photo upload failed:", err);
    return { error: err.message || "The photo could not be uploaded." };
  }
}

export async function saveSectionTextAction(prevState, formData) {
  await requireAdmin();
  const section = formData.get("section")?.toString();
  if (!has(TEXT_FIELDS, section)) return { error: "Unknown section." };
  const text = readTextForm(formData, Object.keys(TEXT_FIELDS[section]));
  await updateHomeContent(section, (data) => ({ ...data, text }));
  refresh();
  return { success: "Saved." };
}

// The clinic hero's film switch and quick link boxes.
export async function saveHeroOptionsAction(prevState, formData) {
  await requireAdmin();
  const film = formData.get("film") === "on";
  const hiddenLinks = Object.keys(QUICK_LINKS).filter((key) => formData.get(`link.${key}`) !== "on");
  await updateHomeContent("hero", (data) => ({ ...data, film, hiddenLinks }));
  refresh();
  return { success: "Saved." };
}

// One photo slot: a new picture, back to the built-in one, and (Patients & Team) shown or not.
export async function savePhotoAction(prevState, formData) {
  await requireAdmin();
  const section = formData.get("section")?.toString();
  const slot = formData.get("slot")?.toString();
  if (!has(PHOTO_SLOTS, section) || !has(PHOTO_SLOTS[section], slot)) return { error: "Unknown photo." };

  const { url, error } = await upload(formData.get("photoFile"));
  if (error) return { error };
  const useOriginal = formData.get("useOriginal") === "on";
  const canHide = section === "people";
  const show = formData.get("show") === "on";

  let old = null;
  await updateHomeContent(section, (data) => {
    const photos = { ...data.photos };
    if (url || useOriginal) old = photos[slot] || null;
    if (url) photos[slot] = url;
    else if (useOriginal) delete photos[slot];
    const hidden = new Set(data.hidden);
    if (canHide) {
      if (show) hidden.delete(slot);
      else hidden.add(slot);
    }
    return { ...data, photos, hidden: [...hidden] };
  });
  await deleteImage(old);
  refresh();
  return { success: "Saved." };
}

export async function saveTileAction(prevState, formData) {
  await requireAdmin();
  const id = formData.get("id")?.toString();
  const { url, error } = await upload(formData.get("photoFile"));
  if (error) return { error };
  const words = readTextForm(formData, TILE_FIELDS, "");
  const useOriginal = formData.get("useOriginal") === "on";
  const hidden = formData.get("show") !== "on";

  let old = null;
  let found = false;
  await updateHomeContent("services", (data) => ({
    ...data,
    tiles: tilesOf(data).map((tile) => {
      if (tile.id !== id) return tile;
      found = true;
      if (url || (useOriginal && tile.builtin)) old = tile.photo || null;
      const photo = url || (useOriginal && tile.builtin ? null : tile.photo || null);
      const next = { id: tile.id, builtin: tile.builtin, tagKey: tile.tagKey, photo, hidden };
      for (const field of TILE_FIELDS) if (words[field]) next[field] = words[field];
      return next;
    }),
  }));
  // The tile was removed while this form was open: don't leave the new upload behind.
  await deleteImage(found ? old : url);
  if (!found) return { error: "That tile no longer exists." };
  refresh();
  return { success: "Saved." };
}

export async function addTileAction() {
  await requireAdmin();
  await updateHomeContent("services", (data) => {
    const tiles = tilesOf(data);
    if (tiles.length >= MAX_TILES) return data;
    return { ...data, tiles: [...tiles, { id: `t${Date.now()}`, builtin: null, photo: null }] };
  });
  refresh();
}

export async function moveTileAction(formData) {
  await requireAdmin();
  const id = formData.get("id")?.toString();
  const step = formData.get("step") === "up" ? -1 : 1;
  await updateHomeContent("services", (data) => ({ ...data, tiles: moveItem(tilesOf(data), id, step) }));
  refresh();
}

export async function removeTileAction(formData) {
  await requireAdmin();
  const id = formData.get("id")?.toString();
  let old = null;
  await updateHomeContent("services", (data) => {
    old = tilesOf(data).find((tile) => tile.id === id)?.photo || null;
    return { ...data, tiles: tilesOf(data).filter((tile) => tile.id !== id) };
  });
  await deleteImage(old);
  refresh();
}

// Back to the six original tiles; added tiles and uploaded tile photos are deleted.
export async function restoreTilesAction() {
  await requireAdmin();
  const { services } = await getHomeContent();
  await updateHomeContent("services", (data) => ({ ...data, tiles: DEFAULT_TILES }));
  await Promise.all(tilesOf(services).map((tile) => deleteImage(tile.photo)));
  refresh();
}
