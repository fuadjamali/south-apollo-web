import { NextResponse } from "next/server";
import { getDoctorDirectory, hotlineFor, toPublicDirectory } from "@/lib/doctorDirectory";
import { getHealthCheckupPage } from "@/lib/healthPackages";

// Registered in proxy.js's PUBLIC_PREFIXES (no auth) and lib/plan.js's PUBLIC_ROUTE_MODULES
// (gated on the "doctors" module, same as /doctors itself) — same pattern as
// /api/gallery-photos. Takes no request params, so without `dynamic = "force-dynamic"` Next
// would happily render this once at build time and serve that frozen snapshot forever.
export const dynamic = "force-dynamic";

// Public directory data for the site-wide doctor-finder chat widget
// (components/DoctorChatWidget.js) — fetched lazily, once, the first time a visitor opens it,
// so every other page's payload is unaffected. Same trimmed shape /doctors itself sends its
// client component. The JafzBiz key stays on the server.
export async function GET() {
  const [directory, checkupPage] = await Promise.all([getDoctorDirectory(), getHealthCheckupPage()]);

  return NextResponse.json({
    ...toPublicDirectory(directory),
    // The clinic's appointment hotline — used as the call fallback for a doctor with no serial
    // number of their own, same as the /doctors page.
    hotline: hotlineFor(directory, checkupPage),
  });
}
