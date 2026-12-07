import Image from "next/image";

// A home-page photo that an admin may replace. `src` is the uploaded picture (Vercel Blob, see
// next.config.mjs images.remotePatterns); with none, `fallback` (a static import from
// public/images/home) shows, with its blur placeholder. Always fills its parent. Quality 90 rather
// than the default 75 keeps the photos crisp (next.config.mjs images.qualities).
export default function SectionPhoto({ src, fallback, alt = "", ...props }) {
  const picture = src || fallback;
  if (!picture) return null;
  return <Image src={picture} alt={alt} fill quality={90} placeholder={src ? "empty" : "blur"} {...props} />;
}
