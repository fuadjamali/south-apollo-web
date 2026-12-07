import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getBranding } from "@/lib/branding";
import { getBusinessInfo } from "@/lib/businessInfo";

// The picture shown when a link is shared (WhatsApp, Facebook and the rest): the clinic's logo
// on white, with the tagline from Admin → Business Info. WhatsApp's small preview keeps only the
// middle square, so the logo stays within it. Used by every page without a picture of its own
// (lib/seo.js).
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// A large copy of the vector logo (components/BrandLogo.js), which this image maker cannot draw.
const BUNDLED = "public/images/branding/south-apollo-logo-share.png";

// A logo uploaded in Admin → Logo wins, where it is a kind this image maker can read.
async function logoSource(url) {
  const uploaded = url && !url.includes("/images/branding/south-apollo-logo");
  if (uploaded && /^https:\/\/\S+\.(png|jpe?g)(\?|$)/i.test(url)) return url;
  const file = await readFile(path.join(process.cwd(), BUNDLED));
  return `data:image/png;base64,${file.toString("base64")}`;
}

export default async function OpengraphImage() {
  const [business, branding] = await Promise.all([getBusinessInfo(), getBranding()]);
  const logo = await logoSource(branding?.logo_url);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#ffffff",
          borderBottom: "16px solid #0080ff",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" width={600} height={216} style={{ objectFit: "contain" }} />
        {business.tagline && (
          <div style={{ display: "flex", marginTop: 48, maxWidth: 1040, textAlign: "center", fontSize: 34, color: "#16213f" }}>
            {business.tagline}
          </div>
        )}
      </div>
    ),
    { ...size }
  );
}
