"use client";

import { useState } from "react";
import { useLocale, useT } from "@/components/LocaleContext";
import { callBooking, dayText } from "@/lib/bookingBrowser";
import { localDigits, minuteText, sessionLabel } from "@/lib/visitingDays";

const fieldClass =
  "mt-1 w-full rounded-xl border border-border bg-surface px-4 py-3 text-base text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const labelClass = "block text-sm font-semibold text-foreground";

// The reference alone shows nothing: the mobile number on the request is needed too. The number is sent in the body of
// the request, never in an address.
export default function RequestStatusForm({ base, initialReference = "" }) {
  const locale = useLocale();
  const t = useT();
  const [reference, setReference] = useState(initialReference);
  const [phone, setPhone] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function check(e) {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    setError("");
    setResult(null);
    const answer = await callBooking(`${base}/requests/status`, { reference, phone });
    if (answer.ok && answer.data?.status) setResult(answer.data);
    else if (answer.status === 404) setError(t("docStatus.notFound"));
    else if (answer.status === 429) setError(t("docRequest.tooMany"));
    else setError(t("docStatus.unavailable"));
    setChecking(false);
  }

  const doctor = result && (locale === "bn" ? result.doctor?.local || result.doctor?.en : result.doctor?.en || result.doctor?.local);

  return (
    <>
      <form onSubmit={check} className="space-y-4">
        <div>
          <label htmlFor="reference" className={labelClass}>
            {t("docStatus.reference")}
          </label>
          <input id="reference" required maxLength={12} autoComplete="off" placeholder="WR-XXXXXX" value={reference} onChange={(e) => setReference(e.target.value)} className={`${fieldClass} uppercase`} />
        </div>
        <div>
          <label htmlFor="statusPhone" className={labelClass}>
            {t("docStatus.phone")}
          </label>
          <input id="statusPhone" type="tel" inputMode="tel" required maxLength={30} autoComplete="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldClass} />
        </div>
        <button type="submit" disabled={checking} className="w-full rounded-full bg-primary px-6 py-3 text-base font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60">
          {checking ? t("docStatus.checking") : t("docStatus.check")}
        </button>
      </form>

      <div aria-live="polite">
        {error && (
          <p className="mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
            {error}
          </p>
        )}
        {result && (
          <div className="mt-5 rounded-xl border border-border bg-surface-alt p-4">
            <p className="text-lg font-bold">
              {/* "On hold" comes as cancelled with a mark: the booking is kept and may come back. */}
              {t(result.status === "cancelled" && result.onHold ? "docStatus.onHold" : `docStatus.${result.status}`)}
              {result.status === "booked" && result.serial != null && ` · ${t("docStatus.serial", { serial: localDigits(result.serial, locale) })}`}
            </p>
            <p className="mt-1">
              {doctor} · {dayText(result.date, locale, { weekday: "long", day: "numeric", month: "long" })}
              {result.sessionName && ` · ${sessionLabel(result.sessionName, result.startMinute, locale)} (${minuteText(result.startMinute, locale)} - ${minuteText(result.endMinute, locale)})`}
            </p>
            {result.reason && <p className="mt-2 text-sm text-muted">{t("docStatus.reason", { reason: result.reason })}</p>}
            {result.bookingPhone && (
              <a href={`tel:${result.bookingPhone.replace(/[^\d+]/g, "")}`} className="mt-3 inline-block font-semibold text-primary hover:underline">
                {t("appointment.callNow", { number: result.bookingPhone })}
              </a>
            )}
          </div>
        )}
      </div>
    </>
  );
}
