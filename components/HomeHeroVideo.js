"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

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

// Devices keep their copy of the film: raise this when replacing any of the files.
const V = "?v=1";

const FILES = {
  wide: { webm: `/videos/hero-loop.webm${V}`, mp4: `/videos/hero-loop.mp4${V}` },
  small: { webm: `/videos/hero-loop-small.webm${V}`, mp4: `/videos/hero-loop-small.mp4${V}` },
};

// A video player downloads the film again on later visits, whatever the cache headers say, so
// the page saves its own copy on the device and plays that.
async function saved(url) {
  const store = await caches.open("hero-film");
  let answer = await store.match(url);
  if (!answer) {
    answer = await fetch(url);
    if (answer.status !== 200) throw new Error(`Film answered ${answer.status}`);
    // A full device must not stop this visit's playback.
    await store.put(url, answer.clone()).catch(() => {});
    // Throw away copies of a replaced film.
    for (const old of await store.keys()) if (!old.url.endsWith(V)) await store.delete(old);
  }
  return URL.createObjectURL(await answer.blob());
}

// One playable address per file for as long as the page is open. Where the browser cannot save
// files, the film plays straight from the site.
const playable = new Map();
function playableFilm(url) {
  if (!playable.has(url)) playable.set(url, saved(url).catch(() => url));
  return playable.get(url);
}

export default function HomeHeroVideo() {
  const size = useSyncExternalStore(subscribe, filmSize, () => "");
  const [film, setFilm] = useState({ size: "", src: "" });

  useEffect(() => {
    if (!size) return;
    let gone = false;
    const webm = document.createElement("video").canPlayType('video/webm; codecs="vp9"');
    playableFilm(FILES[size][webm ? "webm" : "mp4"]).then((src) => {
      if (!gone) setFilm({ size, src });
    });
    return () => {
      gone = true;
    };
  }, [size]);

  if (!size || film.size !== size) return null;
  return (
    <video
      key={film.src}
      src={film.src}
      className="absolute inset-0 h-full w-full object-cover"
      autoPlay
      muted
      loop
      playsInline
      aria-hidden="true"
    />
  );
}
