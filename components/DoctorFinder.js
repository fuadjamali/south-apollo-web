"use client";

import { useMemo, useState } from "react";
import {
  IconSearch,
  IconX,
  IconStethoscope,
  IconPhone,
  IconSparkles,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { useLocale, useT } from "@/components/LocaleContext";
import DoctorProfileCard from "@/components/DoctorProfileCard";
import DoctorFinderPhone from "@/components/DoctorFinderPhone";
import { buildIndex, findDoctors, doctorsForProblem, suggestSpecialties } from "@/lib/doctorSearch";

// Picks the current language's value, falling back to the other one so a doctor whose Bangla
// (or English) text hasn't been entered yet still shows something.
function pick(row, field, locale) {
  const en = row[`${field}_en`];
  const bn = row[`${field}_bn`];
  return locale === "bn" ? bn || en : en || bn;
}

function telHref(number) {
  return `tel:${number.replace(/[^\d+]/g, "")}`;
}

export default function DoctorFinder({ doctors, specialties, finder, initialQuery = "", initialProblem = "", hotline, whatsappHref, startTime }) {
  const locale = useLocale();
  const t = useT();
  const startProblem = finder.problems.find((p) => p.id === initialProblem) || null;
  const [query, setQuery] = useState(startProblem ? "" : initialQuery);
  const [problemId, setProblemId] = useState(startProblem?.id ?? null);
  const [area, setArea] = useState(startProblem?.area ?? null);
  const [specialtyId, setSpecialtyId] = useState(null);

  const index = useMemo(() => buildIndex(doctors), [doctors]);
  // Only specialties that lead to at least one doctor: no dead ends. (The body finder's problems are already so.)
  const liveSpecialties = useMemo(
    () => {
      const counts = new Map();
      for (const d of doctors) counts.set(d.specialty_id, (counts.get(d.specialty_id) || 0) + 1);
      // Busiest departments first, so the most-needed ones are the first chips a patient sees.
      return specialties
        .filter((s) => counts.has(s.id))
        .sort((a, b) => counts.get(b.id) - counts.get(a.id) || a.name_en.localeCompare(b.name_en));
    },
    [specialties, doctors]
  );

  const problem = finder.problems.find((p) => p.id === problemId) || null;
  let results;
  let loose = false;
  let about = [];
  if (problem) {
    results = doctorsForProblem(specialtyId ? doctors.filter((d) => d.specialty_id === specialtyId) : doctors, problem);
    about = [problem];
  } else {
    ({ results, loose, problems: about } = findDoctors(index, finder.problems, query, specialtyId));
  }
  // Chosen or typed: either way a warning sign is not left to wait for an appointment.
  const emergency = about.some((p) => p.emergency);
  const suggestions = problem
    ? liveSpecialties.filter((s) => problem.specialty_ids.includes(s.id))
    : suggestSpecialties(liveSpecialties, query);

  // The address keeps what was chosen, so the page can be shared or come back to.
  function remember(key, value) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("q");
      url.searchParams.delete("problem");
      if (value) url.searchParams.set(key, value);
      window.history.replaceState(null, "", url);
    } catch {}
  }

  function updateQuery(value) {
    setQuery(value);
    setProblemId(null);
    remember("q", value.trim());
  }

  function chooseProblem(id) {
    const next = problemId === id ? null : id;
    setProblemId(next);
    setQuery("");
    setSpecialtyId(null);
    remember("problem", next);
  }

  // For the phone layout, whose panels name what they want rather than toggle it.
  function pickProblem(id) {
    setProblemId(id);
    setSpecialtyId(null);
    if (id) setQuery("");
    remember("problem", id);
  }

  function pickSpecialty(id) {
    setSpecialtyId(id);
    if (id && problemId) {
      setProblemId(null);
      remember("problem", null);
    }
  }

  function clearShared() {
    setSpecialtyId(null);
    updateQuery("");
  }

  function chooseArea(code) {
    setArea(area === code ? null : code);
    if (problemId) chooseProblem(problemId);
  }

  const chip = (active) =>
    `rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-surface hover:border-primary hover:text-primary"
    }`;

  if (doctors.length === 0) {
    return <p className="py-10 text-center text-muted">{t("doctors.noDoctors")}</p>;
  }

  const emergencyAlert = emergency && (
    <div role="alert" className="mt-4 flex gap-3 rounded-xl border border-accent bg-accent/10 p-4">
      <IconAlertTriangle size={22} className="mt-px shrink-0 text-accent" aria-hidden="true" />
      <div className="text-sm">
        <p className="font-bold">{t("doctors.emergencyTitle")}</p>
        <p className="mt-0.5">{t("doctors.emergencyBody")}</p>
        {hotline && (
          <a href={telHref(hotline)} className="mt-2 inline-flex items-center gap-1.5 font-bold text-accent hover:underline">
            <IconPhone size={16} aria-hidden="true" />
            {t("doctors.callHotline", { number: hotline })}
          </a>
        )}
      </div>
    </div>
  );

  return (
    <>
    {/* Two layouts of the same search: styles show one, so nothing jumps while the page loads. */}
    <div className="md:hidden">
      <DoctorFinderPhone
        doctors={doctors}
        specialties={specialties}
        finder={finder}
        query={query}
        onQuery={updateQuery}
        problem={problem}
        onProblem={pickProblem}
        specialtyId={specialtyId}
        onSpecialty={pickSpecialty}
        onClearShared={clearShared}
        results={results}
        loose={loose}
        suggestions={query ? suggestions : []}
        alert={emergencyAlert}
        hotline={hotline}
        whatsappHref={whatsappHref}
        startTime={startTime}
      />
    </div>
    <div className="hidden md:block">
      {/* Search */}
      <div className="relative">
        <IconSearch
          size={20}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          aria-label={t("doctors.searchLabel")}
          placeholder={t("doctors.searchPlaceholder")}
          className="w-full rounded-full border border-border bg-surface py-3.5 pl-12 pr-12 text-base shadow-sm placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        {query && (
          <button
            type="button"
            onClick={() => updateQuery("")}
            aria-label={t("doctors.clear")}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted hover:bg-surface-alt"
          >
            <IconX size={18} />
          </button>
        )}
      </div>

      {/* Body finder: a part of the body, then the problem */}
      {finder.areas.length > 0 && (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <IconStethoscope size={20} className="text-primary" aria-hidden="true" />
            {t("doctors.finderTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("doctors.finderIntro")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {finder.areas.map((a) => (
              <button key={a.code} type="button" onClick={() => chooseArea(a.code)} aria-expanded={area === a.code} className={chip(area === a.code)}>
                {pick(a, "name", locale)}
              </button>
            ))}
          </div>
          {area && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              {finder.problems
                .filter((p) => p.area === area)
                .map((p) => (
                  <button key={p.id} type="button" onClick={() => chooseProblem(p.id)} aria-pressed={problemId === p.id} className={chip(problemId === p.id)}>
                    {pick(p, "name", locale)}
                  </button>
                ))}
            </div>
          )}
        </div>
      )}

      {emergencyAlert}

      {/* Suggested specialty for what was typed / tapped */}
      {suggestions.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-primary/10 px-4 py-3 text-sm">
          <IconSparkles size={18} className="text-primary" aria-hidden="true" />
          <span className="font-semibold text-primary">{t("doctors.suggested")}</span>
          {suggestions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSpecialtyId(specialtyId === s.id ? null : s.id)}
              className="rounded-full bg-surface px-3 py-1 font-semibold text-primary hover:underline"
            >
              {pick(s, "name", locale)}
            </button>
          ))}
        </div>
      )}

      {/* Specialty filter */}
      {liveSpecialties.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={() => setSpecialtyId(null)} className={chip(!specialtyId)}>
            {t("doctors.allSpecialties")}
          </button>
          {liveSpecialties.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSpecialtyId(specialtyId === s.id ? null : s.id)}
              aria-pressed={specialtyId === s.id}
              className={chip(specialtyId === s.id)}
            >
              {pick(s, "name", locale)}
            </button>
          ))}
        </div>
      )}

      {/* Results */}
      <p className="mt-6 text-sm text-muted" aria-live="polite">
        {problem && <>{t("doctors.problemDoctors", { problem: pick(problem, "name", locale) })} · </>}
        {results.length === 1 ? t("doctors.countOne") : t("doctors.count", { count: results.length })}
        {loose && results.length > 0 && <> · {t("doctors.looseMatch")}</>}
      </p>

      {results.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="text-muted">{t("doctors.empty")}</p>
          {hotline && (
            <a
              href={telHref(hotline)}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:brightness-90"
            >
              <IconPhone size={16} aria-hidden="true" />
              {t("doctors.callHotline", { number: hotline })}
            </a>
          )}
        </div>
      ) : (
        <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {results.map((d) => (
            <DoctorProfileCard key={d.id} doctor={d} locale={locale} t={t} hotline={hotline} />
          ))}
        </div>
      )}
    </div>
    </>
  );
}
