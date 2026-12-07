"use client";

import { useSyncExternalStore } from "react";

// The clinic film loop over the hero photo, muted. Phones get a smaller copy. It is put on the
// page only after everything else has loaded, so it doesn't slow the first view; until then, and
// for visitors who ask for less motion or use data saver, the still photo underneath shows.
const WIDE = "(min-width: 1024px)";
const STILL = "(prefers-reduced-motion: reduce)";

function subscribe(onChange) {
  const queries = [window.matchMedia(WIDE), window.matchMedia(STILL)];
  queries.forEach((q) => q.addEventListener("change", onChange));
  window.addEventListener("load", onChange);
  return () => {
    queries.forEach((q) => q.removeEventListener("change", onChange));
    window.removeEventListener("load", onChange);
  };
}

// Which copy to play: "wide", "small", or "" for none.
function filmSize() {
  if (document.readyState !== "complete") return "";
  if (window.matchMedia(STILL).matches || navigator.connection?.saveData) return "";
  return window.matchMedia(WIDE).matches ? "wide" : "small";
}

// Devices keep the film for a year (next.config.mjs): raise this when replacing any of the files.
const V = "?v=1";

const FILES = {
  wide: { webm: `/videos/hero-loop.webm${V}`, mp4: `/videos/hero-loop.mp4${V}` },
  small: { webm: `/videos/hero-loop-small.webm${V}`, mp4: `/videos/hero-loop-small.mp4${V}` },
};

export default function HomeHeroVideo() {
  const size = useSyncExternalStore(subscribe, filmSize, () => "");
  if (!size) return null;
  return (
    <video
      key={size}
      className="absolute inset-0 h-full w-full object-cover"
      autoPlay
      muted
      loop
      playsInline
      aria-hidden="true"
    >
      <source src={FILES[size].webm} type="video/webm" />
      <source src={FILES[size].mp4} type="video/mp4" />
    </video>
  );
}
