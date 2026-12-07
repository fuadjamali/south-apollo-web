"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createBranch, updateBranch, deleteBranch, getBranch } from "@/lib/branches";
import { uploadImageCompressed, deleteImage } from "@/lib/blob";
import { requireAdmin } from "@/lib/adminAuth";
import { resolveMapsLink } from "@/lib/mapLink";

const TEXT = ["name_en", "name_bn", "intro_en", "intro_bn", "address_en", "address_bn", "phones", "map_query"];

async function readForm(formData) {
  const data = {};
  for (const field of TEXT) data[field] = formData.get(field)?.toString().trim() || "";
  // A pasted Google Maps share link becomes the full place address it opens, so the home map can
  // show that exact listing without asking Google on every page view.
  data.map_query = await resolveMapsLink(data.map_query);
  data.is_main = formData.get("is_main") === "on";
  data.active = formData.get("active") === "on";
  data.display_order = parseInt(formData.get("display_order"), 10) || 0;
  return data;
}

// The branch's photo after this save. Returns the old one too, to delete once the save worked.
async function readPhoto(formData, existing) {
  const current = existing?.image || null;
  try {
    const uploaded = await uploadImageCompressed(formData.get("imageFile"), "branches");
    if (uploaded) return { image: uploaded, old: current };
  } catch (err) {
    console.error("Branch photo upload failed:", err);
    return { error: err.message || "The photo could not be uploaded." };
  }
  if (formData.get("removeImage") === "on") return { image: null, old: current };
  return { image: current, old: null };
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin/branches");
}

export async function createBranchAction(prevState, formData) {
  await requireAdmin();
  const data = await readForm(formData);
  if (!data.name_en) return { error: "Enter the branch name in English." };
  const photo = await readPhoto(formData, null);
  if (photo.error) return { error: photo.error };
  await createBranch({ ...data, image: photo.image });
  refresh();
  redirect("/admin/branches");
}

export async function updateBranchAction(id, prevState, formData) {
  await requireAdmin();
  const data = await readForm(formData);
  if (!data.name_en) return { error: "Enter the branch name in English." };
  const photo = await readPhoto(formData, await getBranch(id));
  if (photo.error) return { error: photo.error };
  await updateBranch(id, { ...data, image: photo.image });
  await deleteImage(photo.old);
  refresh();
  redirect("/admin/branches");
}

export async function deleteBranchAction(formData) {
  await requireAdmin();
  const id = formData.get("id");
  if (!id) return;
  const branch = await getBranch(id);
  await deleteBranch(id);
  await deleteImage(branch?.image);
  refresh();
  redirect("/admin/branches");
}
