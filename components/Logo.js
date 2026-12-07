"use client";

import { useLogoUrls } from "@/components/LogoContext";
import BrandLogo from "@/components/BrandLogo";

// The logo files that ship with the site. When Admin → Logo still points at these, the vector
// version (BrandLogo) is drawn instead, so the small lines of text stay sharp. An uploaded logo
// is shown as uploaded.
const BUNDLED_LIGHT = /\/images\/branding\/south-apollo-logo\.png$/;
const BUNDLED_DARK = /\/images\/branding\/south-apollo-logo-white\.png$/;
const isBundled = (url, re) => typeof url === "string" && re.test(url.split("?")[0]);

function DefaultMark({ className }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
    >
      <path d="M50,10 L85,20 L92,50 L80,80 L55,92 L40,92 L48,70 L35,66 L12,72 L25,56 L5,48 L25,38 L18,26 L32,18 Z M38,34 A6,6 0 1,1 37.99,34 Z" />
    </svg>
  );
}

// variant "auto" (default): always the light logo, unaffected by site theme — what every plain
// <Logo /> call site across the ~20 pages that render one wants.
// variant "theme": swaps to the dark-background logo when the site is in dark mode (header,
// whose background actually changes with the theme), via a CSS-only dark: swap so there's no
// hydration flash. Falls back to variant "auto" behavior if no dark logo has been uploaded.
// variant "dark": always the dark-background logo (footer, whose background is dark regardless
// of site theme — bg-gray-900/black either way), falling back to the light logo if none is set.
export default function Logo({ className = "h-7 w-7", variant = "auto", alt = "" }) {
  const { light: logoUrl, dark: logoDarkUrl } = useLogoUrls();
  const lightIsBundled = isBundled(logoUrl, BUNDLED_LIGHT);
  const darkIsBundled = isBundled(logoDarkUrl, BUNDLED_DARK);
  const vector = (tone) => <BrandLogo className={className} tone={tone} alt={alt || undefined} />;

  if (variant === "dark") {
    if (darkIsBundled || (!logoDarkUrl && lightIsBundled)) return vector("dark");
    const src = logoDarkUrl || logoUrl;
    return src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} className={`${className} object-contain`} />
    ) : (
      <DefaultMark className={className} />
    );
  }

  if (variant === "theme" && logoDarkUrl) {
    if (lightIsBundled && darkIsBundled) return vector("theme");
    return (
      <>
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={alt} className={`${className} object-contain dark:hidden`} />
        ) : (
          <DefaultMark className={`${className} dark:hidden`} />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoDarkUrl}
          alt={alt}
          className={`${className} hidden object-contain dark:block`}
        />
      </>
    );
  }

  if (lightIsBundled) return vector("light");

  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt={alt} className={`${className} object-contain`} />;
  }

  return <DefaultMark className={className} />;
}
