"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { jafzbizAction } from "@/app/admin/(protected)/doctors/actions";

const card = "rounded-xl border border-border bg-surface p-6 shadow-sm";
const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none";
const button = "rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-alt disabled:opacity-50";
const mainButton = "rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50";

const SYSTEM_NAMES = { dev: "Development (test)", test: "Test", stage: "Stage (test)", production: "Live" };

function statusOf(form, status, problem, live) {
  if (status === "off") {
    return form.apiUrl
      ? { pill: "Off", tone: "bg-gray-500", box: "border-border bg-surface", text: "The connection is switched off, so the website shows no doctors.", sub: "Tick “Show doctors on the website” and press Save." }
      : { pill: "Not set up", tone: "bg-gray-500", box: "border-border bg-surface", text: "The website shows no doctors yet.", sub: "Enter the JafzBiz address and key below." };
  }
  if (status === "unavailable" || !live) {
    return { pill: "Problem", tone: "bg-red-600", box: "border-accent bg-accent/10", text: problem || "JafzBiz did not answer.", sub: "Visitors see “Our doctor list is not available just now” and the number to call." };
  }
  if (problem) {
    return { pill: "Problem", tone: "bg-amber-600", box: "border-amber-500 bg-amber-500/10", text: `The last check failed: ${problem}`, sub: `Visitors see ${live.doctorCount} doctors from the last good answer, kept for up to a day.` };
  }
  return { pill: "Connected", tone: "bg-green-700", box: "border-primary bg-primary/10", text: `Visitors see ${live.doctorCount} doctors from JafzBiz.`, sub: "The website checks again about every five minutes." };
}

function BookingCheck({ booking, takeRequests }) {
  if (!booking) return null;
  const states = {
    ready: ["Ready", "bg-green-700", "This website is allowed to send appointment requests."],
    blocked: ["Not allowed", "bg-red-600", `Add ${booking.origin} in JafzBiz: Platform Admin › Domains. Keep the addresses already listed.`],
    off: ["Off in JafzBiz", "bg-gray-500", "Online booking is switched off in JafzBiz (Settings › Online Appointment)."],
    unknown: ["Not checked", "bg-gray-500", "The check got no answer. Try again."],
  };
  const [label, tone, detail] = states[booking.state] || states.unknown;
  return (
    <>
      <p className="mt-2 text-sm">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${tone}`}>{label}</span>{" "}
        {detail}
      </p>
      {takeRequests === false && booking.state === "ready" && (
        <p className="mt-2 text-xs text-muted">“Take appointment requests on this website” is not ticked, so doctors show only the call button.</p>
      )}
    </>
  );
}

function Facts({ facts }) {
  const rows = [
    ["Clinic", facts.clinicName],
    ["Doctors", facts.doctorCount],
    ["Specialties", facts.specialtyCount],
    ["Body finder problems", facts.problemCount],
    ["Online booking", facts.bookingOn ? "On" : "Off"],
    ["Languages", facts.languages],
    ["JafzBiz system", SYSTEM_NAMES[facts.environment] || "Not known"],
  ];
  return (
    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
      {rows.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-muted">{name}</dt>
          <dd className="text-right font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Warnings({ warnings }) {
  if (!warnings.length) return null;
  return (
    <ul className="mt-3 space-y-1 text-sm text-amber-700 dark:text-amber-400">
      {warnings.map((w) => (
        <li key={w}>{w}</li>
      ))}
    </ul>
  );
}

export default function DoctorsApiForm({ form, status, problem, live }) {
  const router = useRouter();
  const [fields, setFields] = useState({
    enabled: form.enabled,
    apiUrl: form.apiUrl,
    apiKey: "",
    takeRequests: form.takeRequests,
    hideFromSearch: form.hideFromSearch,
  });
  const [result, setResult] = useState(null);
  const [pending, startTransition] = useTransition();
  const banner = statusOf(form, status, problem, live);

  function run(intent) {
    const data = new FormData();
    data.set("intent", intent);
    data.set("apiUrl", fields.apiUrl);
    data.set("apiKey", fields.apiKey);
    for (const name of ["enabled", "takeRequests", "hideFromSearch"]) if (fields[name]) data.set(name, "on");
    setResult(null);
    startTransition(async () => {
      const answer = await jafzbizAction(data).catch(() => ({ error: "Something went wrong. Reload the page and try again." }));
      setResult(answer);
      if (answer.message) {
        if (intent !== "refresh") {
          setFields((current) => ({
            ...current,
            apiKey: "",
            ...(intent === "remove" ? { enabled: false, takeRequests: false } : {}),
          }));
        }
        router.refresh();
      }
    });
  }

  const set = (name) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setFields((current) => ({ ...current, [name]: value }));
  };

  const check = (name, label, hint) => (
    <div className="mt-4">
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={fields[name]} onChange={set(name)} className="h-4 w-4" />
        {label}
      </label>
      {hint && <p className="mt-1 pl-6 text-xs text-muted">{hint}</p>}
    </div>
  );

  return (
    <>
      <div role="status" className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm ${banner.box}`}>
        <div>
          <p>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${banner.tone}`}>{banner.pill}</span>{" "}
            <strong>{banner.text}</strong>
          </p>
          <p className="mt-1 text-muted">{banner.sub}</p>
        </div>
        {status !== "off" && (
          <button type="button" className={button} disabled={pending} onClick={() => run("refresh")}>
            ↻ Get latest now
          </button>
        )}
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <form
          className={card}
          onSubmit={(e) => {
            e.preventDefault();
            run("save");
          }}
        >
          <h2 className="font-bold">Doctors API settings</h2>
          {check("enabled", "Show doctors on the website")}

          <label htmlFor="apiUrl" className="mt-4 block text-sm font-semibold">
            API address
          </label>
          <input id="apiUrl" type="url" value={fields.apiUrl} onChange={set("apiUrl")} placeholder="https://…/api/public/v1" autoComplete="off" spellCheck={false} className={fieldClass} />
          <p className="mt-1 text-xs text-muted">Copy it from JafzBiz: Settings › Online Appointment › Website API.</p>

          <label htmlFor="apiKey" className="mt-4 block text-sm font-semibold">
            API key
          </label>
          {form.keyHint && !form.keyUnreadable && (
            <p className="mt-1 text-xs text-muted">
              Saved: <code>{form.keyHint}</code>
            </p>
          )}
          {form.keyUnreadable && <p className="mt-1 text-xs font-semibold text-red-600">The saved key can no longer be read. Paste it again and press Save.</p>}
          <input
            id="apiKey"
            type="password"
            value={fields.apiKey}
            onChange={set("apiKey")}
            placeholder={form.keyHint && !form.keyUnreadable ? "Leave empty to keep the saved key" : "Paste the key"}
            autoComplete="new-password"
            spellCheck={false}
            className={fieldClass}
          />
          <p className="mt-1 text-xs text-muted">Stored encrypted and never shown again. A new address needs the key typed again.</p>

          {check("takeRequests", "Take appointment requests on this website", "When off, doctors show only the call button. Doctors set to Instant booking in JafzBiz give a serial at once; the others take a request. While JafzBiz is a test system, the form says it does not book an appointment.")}
          {check("hideFromSearch", "Ask search engines not to list the doctor pages", "Keep this ticked until the doctors are checked and the website is linked to the live JafzBiz.")}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button type="button" className={button} disabled={pending} onClick={() => run("test")}>
              Test connection
            </button>
            <button type="submit" className={mainButton} disabled={pending}>
              Save
            </button>
            {(form.keyHint || form.keyUnreadable) && (
              <button
                type="button"
                className="ml-auto text-sm font-semibold text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
                disabled={pending}
                onClick={() => {
                  if (window.confirm("Remove the saved key? The website will show no doctors until a key is saved again.")) run("remove");
                }}
              >
                Remove key
              </button>
            )}
          </div>

          <div aria-live="polite">
            {pending && <p className="mt-3 text-sm text-muted">Working…</p>}
            {result?.error && <p className="mt-3 rounded-lg border border-accent bg-accent/10 p-3 text-sm font-medium">{result.error}</p>}
            {result?.message && <p className="mt-3 rounded-lg border border-primary bg-primary/10 p-3 text-sm font-medium">{result.message}</p>}
            {result?.test && (
              <div className="mt-3 rounded-lg border border-green-600/40 bg-green-600/5 p-4">
                <p className="text-sm font-bold">Test result: connected to {result.test.clinicName}</p>
                <Facts facts={result.test} />
                <Warnings warnings={result.test.warnings} />
                <h3 className="mt-3 text-sm font-bold">Appointment requests</h3>
                <BookingCheck booking={result.test.booking} />
                <p className="mt-3 text-xs text-muted">Nothing is saved by a test.</p>
              </div>
            )}
          </div>
        </form>

        <aside className="space-y-5">
          {live && (
            <>
              <div className={card}>
                <h2 className="font-bold">What comes from JafzBiz</h2>
                <Facts facts={live} />
                <Warnings warnings={live.warnings} />
                <p className="mt-3 text-xs text-muted">Last checked {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }).format(live.checkedAt)} (Dhaka)</p>
                <p className="mt-2">
                  <a href="/doctors" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary hover:underline">
                    View the doctors page ↗
                  </a>
                </p>
              </div>
              <div className={card}>
                <h2 className="font-bold">Appointment requests</h2>
                <BookingCheck booking={live.booking} takeRequests={form.takeRequests} />
              </div>
            </>
          )}
          <div className={card}>
            <h2 className="font-bold">How to set it up</h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm">
              <li>
                In JafzBiz, open <strong>Settings › Online Appointment › Website API</strong>. Switch it on and create a key (it is shown once).
              </li>
              <li>Paste the address and key here and press <strong>Test connection</strong>.</li>
              <li>
                Tick <strong>Show doctors on the website</strong>, then <strong>Save</strong>.
              </li>
              <li>
                For appointment requests: JafzBiz online booking is on, this website is listed in JafzBiz <strong>Platform Admin › Domains</strong>, and
                “Take appointment requests” is ticked.
              </li>
            </ol>
          </div>
        </aside>
      </div>
    </>
  );
}
