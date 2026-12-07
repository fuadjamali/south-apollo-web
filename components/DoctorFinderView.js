"use client";

import { useEffect, useRef, useState } from "react";
import { IconBrandWhatsapp, IconCheck, IconChevronDown, IconChevronRight, IconPhone, IconSearch, IconX } from "@tabler/icons-react";
import { useLocale, useT } from "@/components/LocaleContext";
import BottomSheet from "@/components/BottomSheet";
import DoctorProfileCard from "@/components/DoctorProfileCard";
import { doctorsForProblem } from "@/lib/doctorSearch";
import { feeSteps, filterDoctors, liveShortcuts } from "@/lib/doctorFilters";
import { addDays, clinicNow, dayLabel, hoursText, localDigits, nextVisit, sessionsOn } from "@/lib/visitingDays";
import { sharedNumber } from "@/lib/serialNumber";

// Find a Doctor: compact rows on a phone, upright cards with a large photo on a computer (four across; three on a
// tablet). Both keep the search and filters at the top, and a doctor's details in a panel. The search, the chosen problem and specialty belong
// to components/DoctorFinder.js; the day, fee, online and shortcut choices are only here.

const PAGE = 12;
const NO_EXTRAS = { shortcut: null, day: null, online: false, maxFee: null, instant: false };

const pick = (row, field, locale) => (locale === "bn" ? row[`${field}_bn`] || row[`${field}_en`] : row[`${field}_en`] || row[`${field}_bn`]);
const telHref = (number) => `tel:${number.replace(/[^\d+]/g, "")}`;
const initials = (name) =>
  (name || "")
    .replace(/^(prof\.?|dr\.?)\s+/gi, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

function Option({ label, side, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex w-full cursor-pointer items-center justify-between gap-3 border-b border-border py-3 text-left text-[15px] ${selected ? "font-bold text-primary" : ""}`}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        {selected && <IconCheck size={16} className="shrink-0" aria-hidden="true" />}
        {label}
      </span>
      <span className="shrink-0 text-sm font-normal text-muted">{side}</span>
    </button>
  );
}

// `shared`: every doctor has the same serial number, which a computer then shows once above the list instead of on
// each row. A phone keeps the call button, where a tap dials.
function DoctorRow({ doctor, when, today, phone, shared, hidden, onOpen }) {
  const locale = useLocale();
  const t = useT();
  const name = pick(doctor, "name", locale);

  return (
    <li
      hidden={hidden}
      className={`${hidden ? "" : "flex"} items-center gap-2.5 border-b border-border px-4 py-3 md:flex-col md:items-stretch md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:bg-surface md:p-0 md:hover:border-primary md:hover:shadow-md`}
    >
      {/* A real link to the doctor's own page, for search engines and "open in new tab". A plain click or tap shows
          the details here instead, so the visitor keeps their place. */}
      <a
        href={doctor.page_url}
        onClick={(e) => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          onOpen();
        }}
        aria-haspopup="dialog"
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left md:flex-col md:items-stretch md:justify-start md:gap-0 md:text-center"
      >
        {doctor.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={doctor.photo} alt="" loading="lazy" className="h-16 w-13 shrink-0 rounded-xl border border-border object-cover md:aspect-[4/5] md:h-auto md:w-full md:rounded-none md:border-0 md:border-b md:object-top" />
        ) : (
          <span aria-hidden="true" className="flex h-16 w-13 shrink-0 items-center justify-center rounded-xl bg-surface-alt font-bold text-primary md:aspect-[4/5] md:h-auto md:w-full md:rounded-none md:text-4xl">
            {initials(doctor.name_en || name)}
          </span>
        )}
        <span className="min-w-0 flex-1 md:flex-none md:px-3 md:pt-3">
          <span className="block text-sm font-bold leading-snug md:text-[15px]">{name}</span>
          <span className="block truncate text-xs text-muted md:text-[13px] md:font-semibold md:text-primary">{pick(doctor, "specialty", locale)}</span>
          <span className="text-xs text-muted max-md:hidden md:line-clamp-2">{pick(doctor, "degrees", locale)}</span>
          <span className={`mt-0.5 block text-xs leading-snug md:text-[13px] ${today ? "font-bold text-green-700 dark:text-green-400" : "font-semibold"}`}>{when}</span>
        </span>
      </a>
      <div className="flex shrink-0 flex-col gap-1.5 md:p-3 md:pt-2.5">
        {doctor.book_url && (
          <a
            href={doctor.book_url}
            aria-label={`${t(doctor.book_instant ? "doctors.book" : "doctors.request")}: ${name}`}
            className="inline-flex min-h-9 min-w-16 items-center justify-center rounded-full bg-accent px-3 text-sm font-bold text-accent-foreground hover:brightness-90 md:min-w-24"
          >
            {t(doctor.book_instant ? "doctors.phone.book" : "doctors.phone.request")}
          </a>
        )}
        {phone && (
          <a
            href={telHref(phone)}
            aria-label={`${t("doctors.callSerial")}: ${name}, ${phone}`}
            className={`inline-flex min-h-9 min-w-16 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-primary px-2 text-primary hover:bg-primary/10 ${shared ? "md:hidden" : ""}`}
          >
            <IconPhone size={17} aria-hidden="true" />
            {!shared && <span className="text-xs font-semibold max-md:hidden">{phone}</span>}
          </a>
        )}
        {(shared || !phone) && (
          <button
            type="button"
            onClick={onOpen}
            aria-haspopup="dialog"
            aria-label={`${t("doctors.phone.details")}: ${name}`}
            className="cursor-pointer text-[13px] font-bold text-primary hover:underline max-md:hidden"
          >
            {t("doctors.phone.detailsShort")}
          </button>
        )}
      </div>
    </li>
  );
}

export default function DoctorFinderPhone({
  doctors,
  specialties,
  finder,
  query,
  onQuery,
  problem,
  onProblem,
  specialtyId,
  onSpecialty,
  onClearShared,
  results,
  loose,
  suggestions,
  alert,
  hotline,
  whatsappHref,
  startTime,
}) {
  const locale = useLocale();
  const t = useT();
  // The server's clinic time, so the first drawing matches; brought up to date once in the browser.
  const [now, setNow] = useState(startTime);
  const [extras, setExtras] = useState(NO_EXTRAS);
  const [sheet, setSheet] = useState(null);
  const [page, setPage] = useState({ key: "", count: PAGE });

  useEffect(() => {
    // A page left open, or come back to, must not go on calling an ended session "Today".
    const refresh = () => setNow(clinicNow());
    const first = setTimeout(refresh, 0);
    const every = setInterval(refresh, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, []);

  // A day that has gone by while the page was open no longer filters.
  const day = extras.day && extras.day >= now.date ? extras.day : null;
  const applied = { ...extras, day };
  const found = filterDoctors(results, applied, now);

  // Ten at first for each new search or filter.
  const key = JSON.stringify([query, problem?.id, specialtyId, applied]);
  const shown = page.key === key ? page.count : PAGE;

  // The next ten appear as the visitor nears the end of the list; the button stays for when that cannot happen.
  const moreRef = useRef(null);
  useEffect(() => {
    const el = moreRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setPage({ key, count: shown + PAGE });
      },
      { rootMargin: "0px 0px 400px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [key, shown, found.length]);

  const number = (n) => localDigits(n, locale);
  const countText = (n) => (n === 1 ? t("doctors.countOne") : t("doctors.count", { count: number(n) }));
  const specialty = specialties.find((s) => s.id === specialtyId) || null;
  const shortcuts = liveShortcuts(doctors);
  const fees = feeSteps(doctors);
  const shared = Boolean(sharedNumber(doctors, hotline));
  const set = (change) => setExtras({ ...applied, ...change });
  const close = () => setSheet(null);

  function clearAll() {
    onClearShared();
    setExtras(NO_EXTRAS);
  }

  function chooseShortcut(id) {
    onClearShared();
    set({ shortcut: applied.shortcut === id ? null : id });
  }

  const chips = [
    problem && { id: "problem", text: pick(problem, "name", locale), remove: () => onProblem(null) },
    specialty && { id: "specialty", text: pick(specialty, "name", locale), remove: () => onSpecialty(null) },
    day && { id: "day", text: dayLabel(day, now, locale), remove: () => set({ day: null }) },
    applied.online && { id: "online", text: t("doctors.telehealth"), remove: () => set({ online: false }) },
    applied.instant && { id: "instant", text: t("doctors.phone.instant"), remove: () => set({ instant: false }) },
    applied.maxFee && { id: "fee", text: t("doctors.phone.feeUpTo", { amount: number(applied.maxFee) }), remove: () => set({ maxFee: null }) },
  ].filter(Boolean);

  function visitLine(doctor) {
    const visit = day ? { date: day, sessions: sessionsOn(doctor.visiting, day, now) } : nextVisit(doctor.visiting, now);
    if (!visit) return { when: t("doctors.phone.callForDays"), today: false };
    return { when: `${dayLabel(visit.date, now, locale)} · ${hoursText(visit.sessions, locale)}`, today: visit.date === now.date };
  }

  const filterButton = (id, active, label) => (
    <button
      type="button"
      onClick={() => {
        setNow(clinicNow());
        setSheet({ type: id });
      }}
      aria-haspopup="dialog"
      className={`flex min-w-0 flex-auto cursor-pointer items-center justify-center gap-0.5 rounded-xl border px-1 py-2 text-[13px] font-semibold md:flex-none md:px-4 md:py-2.5 md:text-sm ${
        active ? "border-primary bg-primary/10 text-primary" : "border-border bg-surface"
      }`}
    >
      <span className="truncate">{label}</span>
      <IconChevronDown size={14} className="shrink-0" aria-hidden="true" />
    </button>
  );

  const pill = (active) =>
    `shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${
      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface"
    }`;

  let panel = null;
  if (sheet?.type === "problem" && !sheet.area) {
    panel = (
      <BottomSheet title={t("doctors.finderTitle")} onClose={close}>
        {finder.areas.map((a) => (
          <Option
            key={a.code}
            label={pick(a, "name", locale)}
            side={<IconChevronRight size={18} aria-hidden="true" />}
            selected={problem?.area === a.code}
            onClick={() => setSheet({ type: "problem", area: a.code })}
          />
        ))}
      </BottomSheet>
    );
  } else if (sheet?.type === "problem") {
    const area = finder.areas.find((a) => a.code === sheet.area);
    panel = (
      <BottomSheet title={pick(area, "name", locale)} onClose={close} onBack={() => setSheet({ type: "problem" })}>
        {finder.problems
          .filter((p) => p.area === sheet.area)
          .map((p) => (
            <Option
              key={p.id}
              label={pick(p, "name", locale)}
              side={countText(doctorsForProblem(doctors, p).length)}
              selected={problem?.id === p.id}
              onClick={() => {
                set({ shortcut: null });
                onProblem(p.id);
                close();
              }}
            />
          ))}
      </BottomSheet>
    );
  } else if (sheet?.type === "specialty") {
    panel = (
      <BottomSheet title={t("doctors.phone.specialty")} onClose={close}>
        {[...specialties]
          .map((s) => ({ s, name: pick(s, "name", locale), count: doctors.filter((d) => d.specialty_id === s.id).length }))
          .filter((x) => x.count > 0)
          .sort((a, b) => a.name.localeCompare(b.name, locale))
          .map(({ s, name, count }) => (
            <Option
              key={s.id}
              label={name}
              side={number(count)}
              selected={specialtyId === s.id}
              onClick={() => {
                set({ shortcut: null });
                onSpecialty(specialtyId === s.id ? null : s.id);
                close();
              }}
            />
          ))}
      </BottomSheet>
    );
  } else if (sheet?.type === "day") {
    panel = (
      <BottomSheet title={t("doctors.phone.whichDay")} onClose={close}>
        {Array.from({ length: 7 }, (_, i) => addDays(now.date, i)).map((date) => (
          <Option
            key={date}
            label={dayLabel(date, now, locale)}
            // How many the day would leave, with everything else chosen.
            side={t("doctors.phone.usuallyVisit", { count: number(filterDoctors(results, { ...applied, day: date }, now).length) })}
            selected={day === date}
            onClick={() => {
              set({ day: day === date ? null : date });
              close();
            }}
          />
        ))}
        <p className="pt-3 text-xs text-muted">{t("doctors.phone.dayNote")}</p>
      </BottomSheet>
    );
  } else if (sheet?.type === "more") {
    panel = (
      <BottomSheet title={t("doctors.phone.moreFilters")} onClose={close}>
        <div className="flex flex-wrap gap-2 py-2">
          {doctors.some((d) => d.book_instant) && (
            <button type="button" aria-pressed={applied.instant} onClick={() => set({ instant: !applied.instant })} className={pill(applied.instant)}>
              {t("doctors.phone.instant")}
            </button>
          )}
          {doctors.some((d) => d.telehealth) && (
            <button type="button" aria-pressed={applied.online} onClick={() => set({ online: !applied.online })} className={pill(applied.online)}>
              {t("doctors.telehealth")}
            </button>
          )}
          {fees.map((amount) => (
            <button
              key={amount}
              type="button"
              aria-pressed={applied.maxFee === amount}
              onClick={() => set({ maxFee: applied.maxFee === amount ? null : amount })}
              className={pill(applied.maxFee === amount)}
            >
              {t("doctors.phone.feeUpTo", { amount: number(amount) })}
            </button>
          ))}
        </div>
        <button type="button" onClick={close} className="mt-3 w-full rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground">
          {t("doctors.phone.showDoctors", { count: countText(found.length) })}
        </button>
      </BottomSheet>
    );
  } else if (sheet?.type === "doctor") {
    const doctor = doctors.find((d) => d.slug === sheet.slug);
    if (doctor)
      panel = (
        <BottomSheet title={t("doctors.phone.details")} onClose={close}>
          {/* The same card as on a wider screen, without its own frame. */}
          <div className="[&>article]:border-0 [&>article]:p-0 [&>article]:shadow-none">
            <DoctorProfileCard doctor={doctor} locale={locale} t={t} hotline={hotline} showNumber />
          </div>
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center justify-center gap-1.5 rounded-full border border-green-600 py-2.5 text-sm font-semibold text-green-700 dark:text-green-400"
            >
              <IconBrandWhatsapp size={18} aria-hidden="true" />
              {t("common.chatOnWhatsapp")}
            </a>
          )}
        </BottomSheet>
      );
  }

  return (
    <div>
      {/* Search and filters stay at the top of the screen; the site header scrolls away above them. */}
      <div className="sticky top-0 z-[15] border-b border-border bg-background px-4 pb-2.5 pt-2 md:flex md:items-center md:gap-2.5 md:px-6 md:py-2.5">
        <div className="relative md:min-w-0 md:flex-1">
          <IconSearch size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            // The phone's keyboard "search" key puts the keyboard away to show the doctors.
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            aria-label={t("doctors.searchLabel")}
            placeholder={t("doctors.phone.searchPlaceholder")}
            className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-10 text-base placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" onClick={() => onQuery("")} aria-label={t("doctors.clear")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted">
              <IconX size={17} />
            </button>
          )}
        </div>
        <div className="mt-2 flex gap-1.5 md:mt-0 md:shrink-0 md:gap-2">
          {finder.areas.length > 0 && filterButton("problem", Boolean(problem), t("doctors.phone.problem"))}
          {filterButton("specialty", Boolean(specialtyId), t("doctors.phone.specialty"))}
          {filterButton("day", Boolean(day), t("doctors.phone.day"))}
          {(fees.length > 0 || doctors.some((d) => d.telehealth || d.book_instant)) && filterButton("more", applied.online || applied.instant || Boolean(applied.maxFee), t("doctors.phone.more"))}
        </div>
      </div>

      {shortcuts.length > 0 && (
        <div className="flex gap-2 overflow-x-auto px-4 pt-2.5 [scrollbar-width:none] md:flex-wrap md:px-6">
          {shortcuts.map((s) => (
            <button key={s.id} type="button" aria-pressed={applied.shortcut === s.id} onClick={() => chooseShortcut(s.id)} className={pill(applied.shortcut === s.id)}>
              {t(`doctors.phone.shortcut.${s.id}`)}
            </button>
          ))}
        </div>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 pt-2.5 md:px-6">
          {chips.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={c.remove}
              aria-label={t("doctors.phone.remove", { filter: c.text })}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-primary px-3 py-1 text-left text-xs font-semibold text-primary-foreground"
            >
              {c.text}
              <IconX size={13} className="shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {alert && <div className="px-4 md:px-6">{alert}</div>}

      {suggestions.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto px-4 pt-2.5 [scrollbar-width:none] md:flex-wrap md:px-6">
          <span className="shrink-0 text-xs font-semibold text-muted">{t("doctors.suggested")}</span>
          {suggestions.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={specialtyId === s.id}
              onClick={() => {
                set({ shortcut: null });
                onSpecialty(specialtyId === s.id ? null : s.id);
              }}
              className={pill(specialtyId === s.id)}
            >
              {pick(s, "name", locale)}
            </button>
          ))}
        </div>
      )}

      <p className="px-4 pb-1 pt-2.5 text-xs text-muted md:px-6 md:pb-2 md:text-sm" aria-live="polite">
        {countText(found.length)}
        {loose && found.length > 0 && <> · {t("doctors.looseMatch")}</>}
      </p>

      {found.length === 0 ? (
        <div className="px-5 py-6 text-center">
          <p className="text-muted">{t("doctors.empty")}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={clearAll} className={pill(false)}>
              {t("doctors.phone.clearAll")}
            </button>
            {hotline && (
              <a href={telHref(hotline)} className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-[13px] font-semibold text-accent-foreground">
                <IconPhone size={15} aria-hidden="true" />
                {t("doctors.callHotline", { number: hotline })}
              </a>
            )}
          </div>
        </div>
      ) : (
        <ul className="md:grid md:grid-cols-3 md:gap-4 md:px-6 lg:grid-cols-4">
          {found.map((d, i) => (
            <DoctorRow
              key={d.id}
              doctor={d}
              {...visitLine(d)}
              phone={d.serial_phone || hotline}
              shared={shared}
              hidden={i >= shown}
              onOpen={() => setSheet({ type: "doctor", slug: d.slug })}
            />
          ))}
        </ul>
      )}

      {found.length > shown && (
        <div ref={moreRef} className="px-4 py-4">
          <button
            type="button"
            onClick={() => setPage({ key, count: shown + PAGE })}
            className="w-full cursor-pointer rounded-full border border-primary py-3 text-sm font-bold text-primary hover:bg-primary/10 md:mx-auto md:block md:w-80"
          >
            {t("doctors.phone.showMore", { count: number(Math.min(PAGE, found.length - shown)), left: number(found.length - shown) })}
          </button>
        </div>
      )}

      {panel}
    </div>
  );
}
