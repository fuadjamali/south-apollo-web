// SERVER ONLY. Who may use the admin.
//
// Every admin server action starts with `await requireAdmin();`. The route guard (proxy.js) is not enough by itself: an
// action is its own way in, and one request that the guard does not see would otherwise run it with no sign-in at all.
// scripts/admin-auth.test.mjs fails when an admin action has no check. See node_modules/next/dist/docs (data security).

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// Sends a visitor who is not signed in to the login page, before anything else happens.
export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/admin/login");
  return session;
}
