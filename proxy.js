import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { getModuleStates, isAdminPathEnabled, isPublicPathEnabled } from "@/lib/plan";
import siteConfig from "@/config/site";

const PUBLIC_ROUTES = [
  "/",
  "/admin/login",
  "/robots.txt",
  "/sitemap.xml",
  // The website template's own price comparison: only where config/site.js has `plans` (not on a
  // clinic site).
  ...(siteConfig.plans ? ["/compare-plans"] : []),
  "/privacy-policy",
  "/terms-of-service",
  // Next's dynamic OG image convention (app/opengraph-image.js) — served at this exact path
  // with no file extension, so it isn't caught by the matcher's own extension exclusions below
  // the way a static .png/.svg would be. Without this, every social-preview crawler's request
  // for it 401s.
  "/opengraph-image",
];
const PUBLIC_PREFIXES = [
  "/api/auth",
  "/api/enquiries",
  "/api/track-visit",
  "/api/upload-product-photo",
  "/api/gallery-photos",
  "/api/doctors-directory",
  "/blog",
  "/products",
  "/news-events",
  "/gallery",
  "/team",
  "/cart",
  "/checkout",
  "/order-confirmation",
  "/booking",
  "/booking-confirmation",
  "/leave-a-review",
  "/health-checkup",
  "/doctors",
  "/specialties",
  // Member auth routes are self-protecting: app/member/(protected)/layout.js does its own
  // getMemberSession() redirect server-side, so this proxy doesn't need to gate them (member
  // sessions use a separate signed cookie, not the admin NextAuth token checked below).
  "/member",
];

// Explicit allowlist, not a "/admin" prefix match — a path here means a real
// page.js exists for it. Add new admin routes here as they're built; anything
// under /admin that ISN'T listed falls through to the unrecognized-route branch
// (401 Site Unavailable) rather than silently 404ing via Next's default page.
const PROTECTED_ROUTES = [
  "/admin",
  "/admin/section-text",
  "/admin/nav",
  "/admin/site-text",
  "/admin/root-alert",
  "/admin/admin-text",
  "/admin/admin-nav",
  "/admin/enquiries",
  "/admin/analytics",
  "/admin/contact",
  "/admin/social",
  "/admin/business",
  "/admin/logo",
  "/admin/legal",
  "/admin/about",
  "/admin/vision-mission",
  "/admin/history",
  "/admin/account",
  "/admin/subscription",
  "/admin/subscription/compare",
  "/admin/ai-settings",
  "/admin/features",
  "/admin/home-layout",
  "/admin/home-diagnostics",
  "/admin/home-why-us",
  "/admin/home-people",
  "/admin/member-resets",
  "/admin/account-closures",
];

// For admin route trees that legitimately have dynamic children (e.g. /admin/products/[id]/edit),
// an exact-match list doesn't work — use a prefix match instead, scoped to just that subtree.
// "/admin/team" also covers "/admin/team-members*" (string prefix match), so one entry protects both.
const PROTECTED_PREFIXES = [
  "/admin/hero",
  "/admin/products",
  "/admin/blog",
  "/admin/reviews",
  "/admin/team",
  "/admin/people",
  "/admin/members",
  "/admin/partners",
  "/admin/news-events",
  "/admin/stats",
  "/admin/how-it-works",
  "/admin/gallery",
  "/admin/orders",
  "/admin/portfolio",
  "/admin/certifications",
  "/admin/booking-services",
  "/admin/availability",
  "/admin/bookings",
  "/admin/discount-codes",
  "/admin/testimonials",
  "/admin/booking-waitlist",
  "/admin/health-packages",
  "/admin/doctors",
  "/admin/branches",
];

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_ROUTES.includes(pathname) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    // A route can be on the public allowlist and still belong to a module this deployment's
    // plan doesn't include (e.g. /blog on a Basic-tier site), or a module the admin has
    // switched off via Feature Config — treat either the same as an unrecognized route rather
    // than rendering it.
    const states = await getModuleStates();
    if (!isPublicPathEnabled(pathname, states)) {
      return NextResponse.rewrite(new URL("/site-unavailable", request.url), { status: 401 });
    }
    return NextResponse.next();
  }

  if (
    PROTECTED_ROUTES.includes(pathname) ||
    PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    // Same plan check for admin routes — a module outside the plan (or switched off via
    // Feature Config) is unreachable regardless of auth, not just hidden from the nav.
    const states = await getModuleStates();
    if (!isAdminPathEnabled(pathname, states)) {
      return NextResponse.rewrite(new URL("/site-unavailable", request.url), { status: 401 });
    }

    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });

    if (!token) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL("/site-unavailable", request.url), { status: 401 });
}

export const config = {
  matcher: [
    // Pictures and videos in public/ (the home hero's clinic film is /videos/hero-loop.mp4) skip the checks.
    "/((?!_next/static|_next/image|favicon.ico|site-unavailable|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm)$).*)",
    // Every admin address, whatever it ends in. The line above leaves out addresses that look like pictures, and
    // "/admin/orders/5.png" is not a picture: it is the order page, which runs the order actions.
    "/admin/:path*",
  ],
};
