"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { fetchJafzbiz, forgetJafzbiz, problemText } from "@/lib/jafzbiz";
import { bookingApiBase, checkApiUrl, keyToUse, summarise } from "@/lib/jafzbizRules";
import { getSavedSecret, removeJafzbizKey, requestJafzbizRefresh, saveJafzbizSettings } from "@/lib/jafzbizSettings";
import { checkBookingAccess } from "@/lib/jafzbizBookingCheck";
import { requireAdmin } from "@/lib/adminAuth";

const text = (formData, name) => formData.get(name)?.toString().trim() || "";

export async function jafzbizAction(formData) {
  await requireAdmin();
  // Checked here and not only on the page: an action can be called without ever opening it.
  const session = await getServerSession(authOptions);
  if (!session?.user) return { error: "Log in again to change this." };

  const intent = text(formData, "intent");
  if (intent === "refresh") {
    await requestJafzbizRefresh();
    revalidatePath("/admin/doctors");
    return { message: "Asked JafzBiz again." };
  }
  if (intent === "remove") {
    await removeJafzbizKey();
    forgetJafzbiz();
    revalidatePath("/admin/doctors");
    return { message: "The key is removed and the connection is off." };
  }
  if (intent !== "test" && intent !== "save") return { error: "Reload the page and try again." };

  const enabled = formData.get("enabled") === "on";
  const takeRequests = formData.get("takeRequests") === "on";
  const hideFromSearch = formData.get("hideFromSearch") === "on";

  const address = checkApiUrl(text(formData, "apiUrl"));
  if (address.error) return { error: address.error };
  const saved = await getSavedSecret();
  const chosen = keyToUse({ typedKey: text(formData, "apiKey"), url: address.url, savedUrl: saved.url, savedKey: saved.key });
  if (chosen.error) return { error: chosen.error };

  // A connection that is switched on is only saved once it has answered.
  let data = null;
  if (intent === "test" || enabled) {
    try {
      data = await fetchJafzbiz({ url: address.url, key: chosen.key });
    } catch (error) {
      return { error: `${problemText(error)}${intent === "save" ? " Nothing was saved." : ""}` };
    }
  }

  if (intent === "test") {
    const bookingBase = bookingApiBase(address.url, data.clinic);
    return { test: { ...summarise(data), booking: await checkBookingAccess(bookingBase, await headers()) } };
  }

  await saveJafzbizSettings({ enabled, apiUrl: address.url, key: chosen.key, takeRequests, hideFromSearch });
  forgetJafzbiz();
  revalidatePath("/admin/doctors");
  return { message: enabled ? "Saved. The website now shows the doctors from JafzBiz." : "Saved. The connection is off." };
}
