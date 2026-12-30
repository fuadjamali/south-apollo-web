"use client";

import Image from "next/image";
import { useState } from "react";

// A picture that came from the database or JafzBiz. Where its host is one next.config.mjs
// images.remotePatterns allows (or it is a file of this site), it is sent resized to the space it
// fills; anything else stays a plain <img>, so an unlisted address can never break a page. Either
// way it loads only when near the screen, unless `loading` says otherwise. If resizing fails (for
// example the host's monthly allowance is used up), the original picture is shown instead.
const RESIZABLE = [/\.public\.blob\.vercel-storage\.com$/, /(^|\.)jafzbiz\.com$/, /^resocationbackend-production\.up\.railway\.app$/];

function canResize(src) {
  if (/\.svg($|\?)/i.test(src)) return false;
  if (src.startsWith("/")) return !src.startsWith("//") && !src.includes("?");
  try {
    const url = new URL(src);
    return url.protocol === "https:" && RESIZABLE.some((host) => host.test(url.hostname));
  } catch {
    return false;
  }
}

export default function SmartImage({ src, alt = "", fill, width, height, sizes, quality, loading = "lazy", className, style }) {
  const [failed, setFailed] = useState(null);
  if (!canResize(src) || failed === src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={loading} className={fill ? `absolute inset-0 h-full w-full ${className || ""}` : className} style={style} />;
  }
  return (
    <Image
      src={src}
      alt={alt}
      {...(fill ? { fill: true } : { width, height })}
      sizes={sizes}
      quality={quality}
      loading={loading}
      className={className}
      style={style}
      onError={() => setFailed(src)}
    />
  );
}
