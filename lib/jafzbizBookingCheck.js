// SERVER ONLY. Visitors' browsers send appointment requests straight to JafzBiz, which accepts them only from website
// addresses it has been told about. This asks JafzBiz the question a browser would ask first (the CORS preflight).

// The address the admin is using this website on.
function siteOrigin(requestHeaders) {
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
  if (!host) return null;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  return `${requestHeaders.get("x-forwarded-proto")?.split(",")[0] || (local ? "http" : "https")}://${host}`;
}

// { state: "off" | "ready" | "blocked" | "unknown", origin }
export async function checkBookingAccess(bookingBase, requestHeaders) {
  const origin = siteOrigin(requestHeaders);
  if (!bookingBase) return { state: "off", origin };
  if (!origin) return { state: "unknown", origin };
  try {
    const res = await fetch(`${bookingBase}/requests`, {
      method: "OPTIONS",
      headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(6000),
    });
    const allowed = res.headers.get("access-control-allow-origin");
    return { state: allowed === origin || allowed === "*" ? "ready" : "blocked", origin };
  } catch {
    return { state: "unknown", origin };
  }
}
