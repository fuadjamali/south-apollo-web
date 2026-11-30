"use client";

import { useMemo, useState } from "react";
import { IconAlertTriangle, IconPhone } from "@tabler/icons-react";
import { useT } from "@/components/LocaleContext";
import DoctorFinderView from "@/components/DoctorFinderView";
import { buildIndex, findDoctors, doctorsForProblem, suggestSpecialties } from "@/lib/doctorSearch";

// Find a Doctor: what is searched for and what that finds. components/DoctorFinderView.js draws it, the same way on
// phones and computers.
export default function DoctorFinder({ doctors, specialties, finder, initialQuery = "", initialProblem = "", hotline, whatsappHref, startTime }) {
  const t = useT();
  const startProblem = finder.problems.find((p) => p.id === initialProblem) || null;
  const [query, setQuery] = useState(startProblem ? "" : initialQuery);
  const [problemId, setProblemId] = useState(startProblem?.id ?? null);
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

  const emergencyAlert = emergency && (
    <div role="alert" className="mt-4 flex gap-3 rounded-xl border border-accent bg-accent/10 p-4">
      <IconAlertTriangle size={22} className="mt-px shrink-0 text-accent" aria-hidden="true" />
      <div className="text-sm">
        <p className="font-bold">{t("doctors.emergencyTitle")}</p>
        <p className="mt-0.5">{t("doctors.emergencyBody")}</p>
        {hotline && (
          <a href={`tel:${hotline.replace(/[^\d+]/g, "")}`} className="mt-2 inline-flex items-center gap-1.5 font-bold text-accent hover:underline">
            <IconPhone size={16} aria-hidden="true" />
            {t("doctors.callHotline", { number: hotline })}
          </a>
        )}
      </div>
    </div>
  );

  return (
    <DoctorFinderView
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
  );
}
