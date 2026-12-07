"use client";

import { useActionState, useState } from "react";
import { updateHeroStyleAction } from "@/app/admin/(protected)/hero/actions";

const OPTIONS = [
  {
    value: "clinic",
    label: "Clinic hero (recommended)",
    hint: "Headline, doctor search, a short film of the clinic on computers (a still photo on phones) and quick links. Fast to load. The slides below are not shown.",
  },
  {
    value: "slides",
    label: "Slides",
    hint: "The slides below, one after another.",
  },
];

// Picks the home page's top section: the built-in clinic hero (components/HomeHero.js) or the
// slide carousel managed on this page (components/HeroCarousel.js).
export default function HeroStyleForm({ style }) {
  const [state, formAction, pending] = useActionState(updateHeroStyleAction, {});
  const [value, setValue] = useState(style || "clinic");

  return (
    <form action={formAction} className="rounded-lg border border-border bg-surface-alt p-4">
      <fieldset>
        <legend className="text-sm font-medium text-foreground">Home page top section</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {OPTIONS.map((option) => (
            <label
              key={option.value}
              className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${
                value === option.value ? "border-primary bg-surface" : "border-border"
              }`}
            >
              <input
                type="radio"
                name="style"
                value={option.value}
                checked={value === option.value}
                onChange={() => setValue(option.value)}
                className="mt-0.5"
              />
              <span>
                <span className="block font-semibold text-foreground">{option.label}</span>
                <span className="mt-0.5 block text-xs text-muted">{option.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <button
        type="submit"
        disabled={pending}
        className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save"}
      </button>
      {state?.success && <p className="mt-2 text-sm text-green-600 dark:text-green-400">{state.success}</p>}
    </form>
  );
}
