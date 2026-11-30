"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconChevronDown, IconSearch } from "@tabler/icons-react";
import { useLocale, useT } from "@/components/LocaleContext";
import { buildIndex, searchDoctors } from "@/lib/doctorSearch";
import { carryDraft } from "@/lib/bookingDraft";

const pick = (row, field, locale) => (locale === "bn" ? row[`${field}_bn`] || row[`${field}_en`] : row[`${field}_en`] || row[`${field}_bn`]);

// Type-to-search box on the request page: changes the doctor without going back to the list. It searches the same
// details as Find a Doctor, in both languages, among the doctors who take requests.
export default function DoctorSwitcher({ doctors, current }) {
  const locale = useLocale();
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef(null);

  const index = useMemo(() => buildIndex(doctors), [doctors]);
  const results = useMemo(() => searchDoctors(index, query).results, [index, query]);
  const chosen = doctors.find((d) => d.slug === current);

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function show() {
    if (open) return;
    setQuery("");
    setActive(Math.max(0, doctors.findIndex((d) => d.slug === current)));
    setOpen(true);
  }

  function choose(doctor) {
    setOpen(false);
    if (!doctor || doctor.slug === current) return;
    carryDraft();
    router.push(doctor.book_url);
  }

  function onKeyDown(e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => Math.min(Math.max(i + step, 0), Math.max(results.length - 1, 0)));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <label htmlFor="doctorSwitch" className="block text-sm font-semibold">
        {t("docRequest.changeDoctor")}
      </label>
      <div className="relative mt-1">
        <IconSearch size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id="doctorSwitch"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="doctorSwitchList"
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `doctorSwitch-${results[active].slug}` : undefined}
          autoComplete="off"
          spellCheck={false}
          // Closed, it shows the doctor being booked; open, what is being typed.
          value={open ? query : chosen ? pick(chosen, "name", locale) : ""}
          placeholder={t("docRequest.changeDoctorPlaceholder")}
          onFocus={show}
          onClick={show}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          className="w-full rounded-xl border border-border bg-surface py-3 pl-10 pr-11 text-base text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={t("docRequest.changeDoctor")}
          // Keeps the cursor in the box, so the list does not close and reopen.
          onMouseDown={(e) => {
            e.preventDefault();
            if (open) return setOpen(false);
            document.getElementById("doctorSwitch").focus();
            show();
          }}
          className="absolute right-1 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:bg-surface-alt"
        >
          <IconChevronDown size={18} className={open ? "rotate-180" : ""} />
        </button>
      </div>

      <ul
        id="doctorSwitchList"
        ref={listRef}
        role="listbox"
        aria-label={t("docRequest.changeDoctor")}
        hidden={!open || results.length === 0}
        className="absolute left-0 right-0 z-20 mt-1 max-h-80 overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-xl"
      >
        {open &&
          results.map((d, i) => (
            <li
              key={d.slug}
              id={`doctorSwitch-${d.slug}`}
              role="option"
              aria-selected={d.slug === current}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(d)}
              onMouseMove={() => setActive(i)}
              className={`cursor-pointer rounded-lg px-3 py-2 ${i === active ? "bg-primary/10" : ""}`}
            >
              <span className={`block text-sm font-semibold leading-snug ${d.slug === current ? "text-primary" : ""}`}>{pick(d, "name", locale)}</span>
              {pick(d, "specialty", locale) && <span className="block text-xs text-muted">{pick(d, "specialty", locale)}</span>}
            </li>
          ))}
      </ul>
      {open && results.length === 0 && (
        <p role="status" className="absolute left-0 right-0 z-20 mt-1 rounded-xl border border-border bg-surface p-3 text-sm text-muted shadow-xl">
          {t("docRequest.noDoctorFound")}
        </p>
      )}
    </div>
  );
}
