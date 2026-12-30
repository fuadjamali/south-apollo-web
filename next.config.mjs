/** @type {import('next').NextConfig} */

// Baseline security headers for every response. Vercel already sends Strict-Transport-Security.
// A Content-Security-Policy is deliberately not set here: the site embeds a Google Map, links to
// WhatsApp and serves images from Vercel Blob, and a policy strict enough to be worth having
// needs testing against all of those first.
const SECURITY_HEADERS = [
  // Stop browsers from guessing a file's type (e.g. running an upload as a script).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Only this site may frame its pages — blocks clickjacking of the admin and patient logins.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Send only the origin, not the full page URL (which can carry search terms), to other sites.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site never needs these device features.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // The parts of a Content-Security-Policy that cannot break the Google Map, WhatsApp links or
  // Blob pictures: no other site may frame a page, no plugins, the page's base address and the
  // targets of its forms stay on this site. Which scripts may run is still not limited (see above).
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
];

const nextConfig = {
  // Do not name the framework in every answer.
  poweredByHeader: false,
  // Pictures uploaded in Admin live in Vercel Blob; this lets next/image resize them.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      // Doctors' photos, served by JafzBiz (components/SmartImage.js lists the same hosts).
      { protocol: "https", hostname: "**.jafzbiz.com" },
      { protocol: "https", hostname: "resocationbackend-production.up.railway.app" },
    ],
    // Uploads and doctor photos get a new address when they change, so a resized copy can be kept.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // 90 for the home page's photos (components/SectionPhoto.js), which are frames from the clinic
    // film and go soft at the default 75; everything else keeps 75.
    qualities: [75, 90],
  },
  experimental: {
    serverActions: {
      // Matches lib/blob.js's MAX_UPLOAD_BYTES and Vercel's own hard ceiling for
      // Server Action request bodies — Next.js defaults this to 1MB, which silently
      // rejects any upload above that before the action even runs.
      bodySizeLimit: "4.5mb",
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // The hero film may be cached for a year. Its address carries a version
      // (components/HomeHeroVideo.js), which must be raised whenever the film is replaced.
      { source: "/videos/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default nextConfig;
