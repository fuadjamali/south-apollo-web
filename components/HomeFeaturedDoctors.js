"use client";

import { useEffect, useState } from "react";
import { IconArrowRight } from "@tabler/icons-react";

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Four doctors, one per department first so the cards show the range of the clinic; topped up
// from the rest when there are fewer departments than cards.
function fourFrom(list) {
  const seen = new Set();
  const picked = [];
  for (const doctor of list) {
    if (picked.length < 4 && !seen.has(doctor.department)) {
      seen.add(doctor.department);
      picked.push(doctor);
    }
  }
  for (const doctor of list) {
    if (picked.length < 4 && !picked.includes(doctor)) picked.push(doctor);
  }
  return picked;
}

const initials = (name) =>
  name
    .replace(/^(prof\.?|dr\.?|assoc\.?|asst\.?)\s+/gi, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

// The home page's doctor cards, a fresh random four on every visit. The server renders the first
// four in list order (real markup without JavaScript, and nothing for hydration to disagree
// with); the shuffle happens right after mount, while the section is still below the screen.
export default function HomeFeaturedDoctors({ doctors }) {
  const [featured, setFeatured] = useState(() => fourFrom(doctors));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFeatured(fourFrom(shuffled(doctors)));
  }, [doctors]);

  return (
    <ul className="grid grid-cols-2 gap-3.5 lg:gap-[18px]">
      {featured.map((doctor) => (
        <li key={doctor.id}>
          <a
            href={doctor.href}
            className="group flex h-full flex-col overflow-hidden rounded-[18px] border border-border bg-surface transition hover:-translate-y-1 hover:shadow-[0_10px_30px_rgb(10_31_68/0.08)]"
          >
            <div className="relative aspect-square lg:aspect-[11/10] bg-[linear-gradient(180deg,#e9f1fd,#dce8f9)] dark:bg-none dark:bg-surface-alt">
              {doctor.photo ? (
                // JafzBiz picture (any host) — plain <img>, same reasoning as the doctor finder.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={doctor.photo} alt={doctor.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-top" />
              ) : (
                <span className="grid h-full w-full place-items-center text-4xl font-extrabold text-primary/60" aria-hidden="true">
                  {initials(doctor.nameEn)}
                </span>
              )}
              {doctor.today && (
                <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                  {doctor.today}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col p-3 sm:px-4 sm:pb-4">
              <h3 className="text-sm font-bold leading-snug group-hover:text-primary sm:text-base">{doctor.name}</h3>
              <p className="text-[13px] font-semibold text-primary">{doctor.specialty}</p>
              {doctor.visit && <p className="mt-1 text-[13px] text-muted">{doctor.visit}</p>}
              <span className="mt-auto inline-flex items-center gap-1 pt-2.5 text-sm font-bold text-accent">
                {doctor.action}
                <IconArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}
