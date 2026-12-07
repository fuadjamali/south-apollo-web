import Image from "next/image";

// A home-page photo that an admin may replace. `src` is the uploaded picture (Vercel Blob, see
// next.config.mjs images.remotePatterns); with none, `fallback` (a static import from
// public/images/home) shows, with its blur placeholder. Always fills its parent.
export default function SectionPhoto({ src, fallback, alt = "", ...props }) {
  const picture = src || fallback;
  if (!picture) return null;
  return <Image src={picture} alt={alt} fill placeholder={src ? "empty" : "blur"} {...props} />;
}
