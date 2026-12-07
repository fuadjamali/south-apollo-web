"use client";

import { useSyncExternalStore } from "react";

// The clinic film loop over the hero photo — computers only. Phones, visitors who ask for less
// motion and data-saver browsers keep the still photo underneath and never download the video
// (it's only put on the page once the screen is known to be wide enough).
const WIDE = "(min-width: 1024px)";
const STILL = "(prefers-reduced-motion: reduce)";

function subscribe(onChange) {
  const queries = [window.matchMedia(WIDE), window.matchMedia(STILL)];
  queries.forEach((q) => q.addEventListener("change", onChange));
  return () => queries.forEach((q) => q.removeEventListener("change", onChange));
}

function shouldPlay() {
  return window.matchMedia(WIDE).matches && !window.matchMedia(STILL).matches && !navigator.connection?.saveData;
}

export default function HomeHeroVideo({ webm, mp4 }) {
  const play = useSyncExternalStore(subscribe, shouldPlay, () => false);
  if (!play) return null;
  return (
    <video
      className="absolute inset-0 h-full w-full object-cover"
      autoPlay
      muted
      loop
      playsInline
      aria-hidden="true"
    >
      <source src={webm} type="video/webm" />
      <source src={mp4} type="video/mp4" />
    </video>
  );
}
