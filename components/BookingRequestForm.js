"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconCircleCheck, IconPhone, IconExternalLink } from "@tabler/icons-react";
import { useLocale, useT } from "@/components/LocaleContext";
import BotCheckBox from "@/components/BotCheckBox";
import { callBooking, dayText, newRequestId } from "@/lib/bookingBrowser";
import { branchLabel, minuteText, sessionLabel } from "@/lib/visitingDays";
import { booksAtOnce, canOpenDay, canPick, keepChoice, refusedKey } from "@/lib/bookingChoice";
import { carriedDraft, clearCarriedDraft, noteDraft } from "@/lib/bookingDraft";

const fieldClass =
  "mt-1 w-full rounded-xl border border-border bg-surface px-4 py-3 text-base text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const labelClass = "block text-sm font-semibold text-foreground";
const buttonOutline = "inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-surface-alt";

const telHref = (number) => `tel:${number.replace(/[^\d+]/g, "")}`;

const BLANK = { patientName: "", phone: "", age: "", gender: "", problem: "", forSomeoneElse: false, callerName: "", callerPhone: "", website: "" };

function CallButton({ phone, t }) {
  if (!phone) return null;
  return (
    <a href={telHref(phone)} className={buttonOutline}>
      <IconPhone size={16} aria-hidden="true" />
      {t("appointment.callNow", { number: phone })}
    </a>
  );
}

function Status({ status, t }) {
  const colour =
    status === "open"
      ? "bg-green-600/10 text-green-700 dark:text-green-400"
      : status === "few"
        ? "bg-amber-500/15 text-amber-800 dark:text-amber-400"
        : status === "closed"
          ? "bg-primary/10 text-primary"
          : "bg-surface-alt text-muted";
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${colour}`}>{t(`docRequest.${status}`)}</span>;
}

export default function BookingRequestForm({ base, slug, doctorName, phone, fallbackUrl }) {
  const locale = useLocale();
  const t = useT();
  // loading · ready · unavailable (requests cannot be sent from here)
  const [stage, setStage] = useState("loading");
  const [problemText, setProblemText] = useState("");
  const [availability, setAvailability] = useState(null);
  // The chosen day and session, kept together: see keepChoice.
  const [choice, setChoice] = useState({ date: null, sessionKey: null });
  const { date, sessionKey } = choice;
  // Sessions JafzBiz has just refused to book at once: their button is "Send request", and only the visitor presses it.
  const [refused, setRefused] = useState(() => new Set());
  // JafzBiz's "are you a person" check, when it wants one. A token works once.
  const [botKey, setBotKey] = useState(null);
  const [botToken, setBotToken] = useState(null);
  const [botRound, setBotRound] = useState(0);
  const onToken = useCallback((token) => setBotToken(token), []);
  const [slot, setSlot] = useState(null);
  // What was typed for another doctor a moment ago, if the doctor box brought the visitor here.
  const [fields, setFields] = useState(() => carriedDraft() || BLANK);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(null);
  const requestId = useRef(null);
  const sentRef = useRef(null);

  // closed=true: also the sessions whose online booking has shut, so the visitor is told to call.
  const loadDays = useCallback(
    () => callBooking(`${base}/doctors/${encodeURIComponent(slug)}/availability?closed=true`),
    [base, slug]
  );

  const showDays = useCallback((days) => {
    setAvailability(days);
    setChoice((current) => keepChoice(days.days, current.date, current.sessionKey));
    setSlot(null);
  }, []);

  useEffect(() => {
    let gone = false;
    Promise.all([callBooking(base), loadDays()]).then(([clinic, days]) => {
      if (gone) return;
      if (!clinic.ok || !days.ok) {
        setProblemText(days.status === 404 ? days.data?.error || "" : "");
        setStage("unavailable");
        return;
      }
      setBotKey(clinic.data?.botCheckKey || null);
      showDays(days.data);
      setStage("ready");
    });
    return () => {
      gone = true;
    };
  }, [base, loadDays, showDays]);

  useEffect(() => {
    clearCarriedDraft();
  }, []);

  useEffect(() => {
    // Once sent, there is nothing to carry on.
    noteDraft(sent ? null : fields);
  }, [fields, sent]);

  useEffect(() => {
    if (sent) sentRef.current?.focus();
  }, [sent]);

  if (stage === "loading") {
    return (
      <p role="status" className="py-6 text-center text-muted">
        {t("docRequest.loading")}
      </p>
    );
  }

  if (stage === "unavailable") {
    return (
      <div role="status" className="space-y-4 text-center">
        <p className="font-semibold">{t("docRequest.unavailable")}</p>
        {problemText && <p className="text-sm text-muted">{problemText}</p>}
        <div className="flex flex-wrap justify-center gap-3">
          <CallButton phone={phone} t={t} />
          {fallbackUrl && (
            <a href={fallbackUrl} className={buttonOutline} target="_blank" rel="noopener noreferrer">
              <IconExternalLink size={16} aria-hidden="true" />
              {t("docRequest.otherPage")}
            </a>
          )}
        </div>
      </div>
    );
  }

  if (sent?.status === "booked" && sent.serial != null) {
    const time = sent.slotMinute ?? null;
    return (
      <div ref={sentRef} tabIndex={-1} role="status" className="rounded-2xl border border-green-600/30 bg-green-600/5 p-6 text-center">
        <IconCircleCheck size={48} className="mx-auto text-green-600" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-bold">{t("docBook.bookedTitle")}</h2>
        <p className="mt-3 text-sm text-muted">{t("docBook.yourSerial")}</p>
        <p className="text-6xl font-extrabold leading-tight text-primary">{sent.serial.toLocaleString(locale === "bn" ? "bn-BD" : "en-US", { useGrouping: false })}</p>
        <p className="mt-2 font-semibold">{doctorName}</p>
        <p>
          {dayText(sent.date, locale, { weekday: "long", day: "numeric", month: "long" })}
          {sent.sessionName && ` · ${sessionLabel(sent.sessionName, sent.startMinute, locale)} (${minuteText(sent.startMinute, locale)} - ${minuteText(sent.endMinute, locale)})`}
          {sent.branch && ` · ${branchLabel(sent.branch, locale)}`}
        </p>
        <p className={`mt-2 ${time != null ? "font-bold" : "text-sm text-muted"}`}>{time != null ? t("docBook.yourTime", { time: minuteText(time, locale) }) : t("docBook.serialIsPlace")}</p>
        <p className="mt-4 text-sm text-muted">{t("docRequest.keepRef")}</p>
        <p className="text-2xl font-extrabold tracking-wide text-primary">{sent.reference}</p>
        <p className="mt-3 text-sm">{t("docBook.ifCancelled")}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <a
            href={`/doctors/request-status?ref=${encodeURIComponent(sent.reference)}`}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            {t("docRequest.checkLink")}
          </a>
          <CallButton phone={sent.bookingPhone || phone} t={t} />
        </div>
        <p className="mt-4">
          <Link href="/doctors" className="text-sm font-semibold text-primary hover:underline">
            {t("appointment.backToDoctors")}
          </Link>
        </p>
      </div>
    );
  }

  if (sent) {
    return (
      <div ref={sentRef} tabIndex={-1} role="status" className="rounded-2xl border border-green-600/30 bg-green-600/5 p-6 text-center">
        <IconCircleCheck size={48} className="mx-auto text-green-600" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-bold">{t("docRequest.sentTitle")}</h2>
        <p className="mt-3 text-sm text-muted">{t("docRequest.keepRef")}</p>
        <p className="text-2xl font-extrabold tracking-wide text-primary">{sent.reference}</p>
        <p className="mt-3">
          {doctorName} · {dayText(sent.date, locale, { weekday: "long", day: "numeric", month: "long" })}
          {sent.sessionName && ` · ${sessionLabel(sent.sessionName, sent.startMinute, locale)}`}
        </p>
        <p className="mt-2 font-semibold">{t("docRequest.waiting")}</p>
        {sent.message && <p className="mt-2 whitespace-pre-line text-sm text-muted">{sent.message}</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <a
            href={`/doctors/request-status?ref=${encodeURIComponent(sent.reference)}`}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            {t("docRequest.checkLink")}
          </a>
          <CallButton phone={sent.bookingPhone || phone} t={t} />
        </div>
        <p className="mt-4">
          <Link href="/doctors" className="text-sm font-semibold text-primary hover:underline">
            {t("appointment.backToDoctors")}
          </Link>
        </p>
      </div>
    );
  }

  const days = availability.days;
  const day = days.find((d) => d.date === date) || null;
  const session = day?.sessions.find((s) => s.key === sessionKey && canPick(s.status)) || null;
  const atOnce = booksAtOnce(date, session, refused);
  const dayHasOpen = Boolean(day?.sessions.some((s) => canPick(s.status)));
  const dayHasClosed = Boolean(day?.sessions.some((s) => s.status === "closed"));
  const anyOpen = days.some((d) => d.sessions.some((s) => canPick(s.status)));

  if (!anyOpen) {
    return (
      <div role="status" className="space-y-4 text-center">
        <p className="font-semibold">{t("docRequest.noDays")}</p>
        <CallButton phone={phone} t={t} />
      </div>
    );
  }

  const set = (name) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setFields((current) => ({ ...current, [name]: value }));
  };

  function pickDay(next) {
    setChoice({ date: next.date, sessionKey: next.sessions.find((s) => canPick(s.status))?.key ?? null });
    setSlot(null);
    setError("");
  }

  async function send(e) {
    e.preventDefault();
    if (sending) return;
    if (!day || !session) return setError(t("docRequest.pickSession"));
    if (availability.timeSlots && !slot) return setError(t("docRequest.pickTime"));
    if (botKey && !botToken) return setError(t("docBook.botWait"));
    const age = fields.age.replace(/[০-৯]/g, (digit) => digit.charCodeAt(0) - 0x09e6).trim();
    setSending(true);
    setError("");
    requestId.current ??= newRequestId();
    const answer = await callBooking(`${base}/requests`, {
      doctorSlug: slug,
      date: day.date,
      sessionKey: session.key,
      slotStart: availability.timeSlots ? slot : null,
      patientName: fields.patientName,
      phone: fields.phone,
      age: /^\d{1,3}$/.test(age) ? Number(age) : null,
      gender: fields.gender || null,
      problem: fields.problem.trim() || null,
      forSomeoneElse: fields.forSomeoneElse,
      callerName: fields.forSomeoneElse ? fields.callerName : null,
      callerPhone: fields.forSomeoneElse ? fields.callerPhone : null,
      requestId: requestId.current,
      botToken,
      // True only when the button says "Book and get serial". Without it JafzBiz takes a request.
      instant: atOnce,
      // The box nobody sees: only a robot fills it.
      website: fields.website || null,
    });
    if (answer.ok && answer.data?.reference) {
      setSent(answer.data);
    } else {
      // It cannot be booked at once any more. Nothing was saved, and nothing is sent until the visitor presses again.
      const noLongerAtOnce = answer.data?.code === "instant_unavailable";
      if (noLongerAtOnce) setRefused((current) => new Set(current).add(refusedKey(day.date, session.key)));
      // Everything typed stays on screen. JafzBiz's own words say what to put right.
      setError(answer.status === 429 ? t("docRequest.tooMany") : noLongerAtOnce ? t("docBook.instantGone") : answer.data?.error || t("docRequest.failed"));
      setBotToken(null);
      setBotRound((round) => round + 1);
      // No answer at all keeps the same id, so pressing again cannot book twice. An answered refusal saved nothing.
      if (answer.status !== 0) requestId.current = null;
      // The session or time has gone: show what is open now.
      if (answer.status === 409) {
        const fresh = await loadDays();
        if (fresh.ok) showDays(fresh.data);
      }
    }
    setSending(false);
  }

  return (
    <form onSubmit={send} className="space-y-6">
      <fieldset className="min-w-0">
        <legend className="text-lg font-bold">{t("docRequest.stepDay")}</legend>
        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
          {days.map((d) => {
            return (
              <button
                key={d.date}
                type="button"
                disabled={!canOpenDay(d)}
                aria-pressed={d.date === date}
                onClick={() => pickDay(d)}
                className={`rounded-xl border p-2 text-center text-sm ${
                  d.date === date ? "border-2 border-primary bg-primary/10" : "border-border bg-surface"
                } disabled:opacity-50`}
              >
                <span className="block font-semibold">{dayText(d.date, locale)}</span>
                <span className="mt-1 block">
                  <Status status={d.status} t={t} />
                </span>
              </button>
            );
          })}
        </div>

        {day && (
          <div className="mt-2 space-y-2">
            {day.sessions.map((s) => (
              <button
                key={s.key}
                type="button"
                disabled={!canPick(s.status)}
                aria-pressed={s.key === sessionKey}
                onClick={() => {
                  setChoice({ date: day.date, sessionKey: s.key });
                  setSlot(null);
                  setError("");
                }}
                className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm ${
                  s.key === sessionKey ? "border-2 border-primary bg-primary/10" : "border-border bg-surface"
                } disabled:opacity-50`}
              >
                <span>
                  <span className="font-semibold">{sessionLabel(s.name, s.startMinute, locale)}</span> · {minuteText(s.startMinute, locale)} - {minuteText(s.endMinute, locale)}
                  {s.branch && ` · ${branchLabel(s.branch, locale)}`}
                </span>
                <span className="flex flex-wrap items-center gap-1.5">
                  {canPick(s.status) && s.instantFull && (
                    <span className="inline-block rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-400">{t("docBook.instantFull")}</span>
                  )}
                  <Status status={s.status} t={t} />
                </span>
              </button>
            ))}
            {dayHasClosed && (
              <div className="space-y-2 pt-1">
                <p className="text-sm text-muted">{t("docBook.closedNote")}</p>
                <CallButton phone={phone} t={t} />
              </div>
            )}
          </div>
        )}

        {availability.timeSlots && session?.slots?.length > 0 && (
          <div className="mt-4">
            <p className={labelClass}>{t("docRequest.time")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {session.slots.map((s) => (
                <button
                  key={s.start}
                  type="button"
                  aria-pressed={slot === s.start}
                  onClick={() => setSlot(s.start)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm ${slot === s.start ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface"}`}
                >
                  {minuteText(s.startMinute, locale)}
                </button>
              ))}
            </div>
          </div>
        )}
      </fieldset>

      {/* A day with nothing to send (online booking closed) has no patient form. What was typed is kept. */}
      {dayHasOpen && (
      <fieldset className="min-w-0 space-y-4">
        <legend className="text-lg font-bold">{t("docRequest.stepPatient")}</legend>
        {/* Honeypot */}
        <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" value={fields.website} onChange={set("website")} />
          </label>
        </div>

        <div className="pt-3">
          <label htmlFor="patientName" className={labelClass}>
            {t("appointment.name")}
          </label>
          <input id="patientName" required minLength={2} maxLength={100} autoComplete="name" value={fields.patientName} onChange={set("patientName")} className={fieldClass} />
        </div>

        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <div>
            <label htmlFor="phone" className={labelClass}>
              {t("appointment.phone")}
            </label>
            <input id="phone" type="tel" inputMode="tel" required maxLength={30} autoComplete="tel" placeholder="01XXXXXXXXX" value={fields.phone} onChange={set("phone")} className={fieldClass} />
          </div>
          <div>
            <label htmlFor="age" className={labelClass}>
              {t("appointment.age")} <span className="font-normal text-muted">({t("appointment.optional")})</span>
            </label>
            <input id="age" inputMode="numeric" maxLength={3} value={fields.age} onChange={set("age")} className={fieldClass} />
          </div>
        </div>

        <div className="sm:max-w-xs">
          <label htmlFor="gender" className={labelClass}>
            {t("docRequest.gender")} <span className="font-normal text-muted">({t("appointment.optional")})</span>
          </label>
          <select id="gender" value={fields.gender} onChange={set("gender")} className={fieldClass}>
            <option value="">{t("docRequest.choose")}</option>
            <option value="Female">{t("docRequest.female")}</option>
            <option value="Male">{t("docRequest.male")}</option>
            <option value="Other">{t("docRequest.other")}</option>
          </select>
        </div>

        <div>
          <label htmlFor="problem" className={labelClass}>
            {t("docRequest.problem")} <span className="font-normal text-muted">({t("appointment.optional")})</span>
          </label>
          <textarea id="problem" rows={3} maxLength={500} value={fields.problem} onChange={set("problem")} className={fieldClass} />
        </div>

        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={fields.forSomeoneElse} onChange={set("forSomeoneElse")} className="h-4 w-4" />
          {t("docRequest.forSomeoneElse")}
        </label>
        {fields.forSomeoneElse && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="callerName" className={labelClass}>
                {t("docRequest.callerName")}
              </label>
              <input id="callerName" required minLength={2} maxLength={100} value={fields.callerName} onChange={set("callerName")} className={fieldClass} />
            </div>
            <div>
              <label htmlFor="callerPhone" className={labelClass}>
                {t("docRequest.callerPhone")}
              </label>
              <input id="callerPhone" type="tel" inputMode="tel" required maxLength={30} placeholder="01XXXXXXXXX" value={fields.callerPhone} onChange={set("callerPhone")} className={fieldClass} />
            </div>
          </div>
        )}
      </fieldset>
      )}

      {botKey && dayHasOpen && <BotCheckBox key={botRound} siteKey={botKey} onToken={onToken} />}

      {error && (
        <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {dayHasOpen && (
        <div className="space-y-3">
          {/* Said next to the button, for the chosen session: what pressing it does. */}
          {session && (
            <p className={session.instantFull ? "rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-medium" : "text-center text-sm font-medium"}>
              {t(atOnce ? "docBook.instantNow" : session.instantFull ? "docBook.instantFullNote" : "docRequest.intro")}
            </p>
          )}
          <button type="submit" disabled={sending} className="w-full rounded-full bg-accent px-6 py-3.5 text-base font-semibold text-accent-foreground hover:brightness-90 disabled:opacity-60">
            {atOnce ? (sending ? t("docBook.booking") : t("docBook.bookNow")) : sending ? t("docRequest.sending") : t("docRequest.send")}
          </button>
          <p className="text-center text-xs text-muted">{t("docRequest.privacy")}</p>
        </div>
      )}
    </form>
  );
}
