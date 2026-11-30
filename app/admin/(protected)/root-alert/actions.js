"use server";

import { revalidatePath } from "next/cache";
import { updateRootAlert } from "@/lib/rootAlert";
import { requireAdmin } from "@/lib/adminAuth";

export async function updateRootAlertAction(prevState, formData) {
  await requireAdmin();
  const enabled = formData.get("enabled") === "on";
  const message = formData.get("message")?.toString().trim();
  if (enabled && !message) {
    return { error: "Message can't be empty while the alert is on." };
  }

  await updateRootAlert({
    enabled,
    message: message || "",
    messageBn: formData.get("messageBn")?.toString().trim(),
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/root-alert");
  return { success: "Root Alert saved." };
}
