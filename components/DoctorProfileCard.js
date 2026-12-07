import { IconClock, IconDoor, IconCash, IconPhone, IconCalendarPlus, IconVideo } from "@tabler/icons-react";

// One doctor: in Find a Doctor, in a specialty's list, and (`full`) on the doctor's own page. It has no state, so it
// works both in a server page (search engines read it as it is) and inside the finder in the browser.
const pick = (row, field, locale) => {
  const en = row[`${field}_en`];
  const bn = row[`${field}_bn`];
  return locale === "bn" ? bn || en : en || bn;
};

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

export default function DoctorProfileCard({ doctor, locale, t, hotline, full = false, showNumber = false }) {
  const name = pick(doctor, "name", locale);
  const specialty = pick(doctor, "specialty", locale);
  const phone = doctor.serial_phone || hotline;
  const Heading = full ? "h1" : "h2";
  const lines = (text, className = "") => (text ? <p className={`whitespace-pre-line ${className}`}>{text}</p> : null);

  return (
    <article className="@container flex flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex gap-4">
        {doctor.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={doctor.photo}
            alt={name}
            loading={full ? "eager" : "lazy"}
            className={`shrink-0 rounded-xl border border-border object-cover ${full ? "h-40 w-32" : "h-28 w-[5.6rem]"}`}
          />
        ) : (
          <div
            aria-hidden="true"
            className={`flex shrink-0 items-center justify-center rounded-xl bg-surface-alt text-2xl font-bold text-primary ${full ? "h-40 w-32" : "h-28 w-[5.6rem]"}`}
          >
            {initials(doctor.name_en || name)}
          </div>
        )}
        <div className="min-w-0 space-y-1">
          <Heading className={`font-bold leading-snug ${full ? "text-2xl sm:text-3xl" : "text-lg"}`}>
            {!full && doctor.page_url ? (
              <a href={doctor.page_url} className="hover:text-primary hover:underline">
                {name}
              </a>
            ) : (
              name
            )}
          </Heading>
          {lines(pick(doctor, "degrees", locale), "text-sm text-muted")}
          {lines(pick(doctor, "designation", locale), "text-sm")}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {specialty &&
              (doctor.specialty_slug ? (
                <a href={`/specialties/${doctor.specialty_slug}`} className="rounded-full bg-primary/10 px-3 py-0.5 text-xs font-semibold text-primary hover:underline">
                  {specialty}
                </a>
              ) : (
                <span className="rounded-full bg-primary/10 px-3 py-0.5 text-xs font-semibold text-primary">{specialty}</span>
              ))}
            {doctor.telehealth && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-600/10 px-3 py-0.5 text-xs font-semibold text-green-700 dark:text-green-400">
                <IconVideo size={14} aria-hidden="true" />
                {t("doctors.telehealth")}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex-1 space-y-2 text-sm">
        {pick(doctor, "expertise", locale) && (
          <p className="text-muted">
            <span className="font-semibold text-foreground">{t("doctors.expertise")}:</span> {pick(doctor, "expertise", locale)}
          </p>
        )}
        {pick(doctor, "schedule", locale) && (
          <p className="flex gap-2">
            <IconClock size={18} className="mt-px shrink-0 text-primary" aria-label={t("doctors.schedule")} />
            <span className="whitespace-pre-line">{pick(doctor, "schedule", locale)}</span>
          </p>
        )}
        {(doctor.room || doctor.room_name || doctor.fee) && (
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
            {(doctor.room || doctor.room_name) && (
              <span className="inline-flex items-center gap-1.5">
                <IconDoor size={18} className="text-primary" aria-hidden="true" />
                {doctor.room ? t("doctors.room", { room: doctor.room }) : doctor.room_name}
              </span>
            )}
            {doctor.fee && (
              <span className="inline-flex items-center gap-1.5">
                <IconCash size={18} className="text-primary" aria-hidden="true" />
                {t("doctors.fee", { amount: doctor.fee.toLocaleString("en-US") })}
              </span>
            )}
          </p>
        )}
      </div>

      {/* With the number written out, the buttons need a line each on a computer. */}
      <div className={`mt-4 grid grid-cols-1 gap-2 ${phone && doctor.book_url ? `@[22rem]:grid-cols-2 ${showNumber ? "md:!grid-cols-1" : ""}` : ""}`}>
        {doctor.book_url && (
          <a
            href={doctor.book_url}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-3 py-2.5 text-sm font-semibold text-accent-foreground hover:brightness-90"
          >
            <IconCalendarPlus size={16} aria-hidden="true" />
            {t(doctor.book_instant ? "doctors.book" : "doctors.request")}
          </a>
        )}
        {phone && (
          <a
            href={telHref(phone)}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-primary px-3 py-2.5 text-sm font-semibold text-primary hover:bg-primary/10"
            aria-label={`${t("doctors.callSerial")} ${phone}`}
          >
            <IconPhone size={16} aria-hidden="true" />
            {/* A computer may not be able to call, so the number is there to read. One span: no gap before the colon. */}
            <span>
              {t("doctors.callSerial")}
              {showNumber && <span className="max-md:hidden">: {phone}</span>}
            </span>
          </a>
        )}
      </div>
      {!full && doctor.page_url && (
        <a href={doctor.page_url} className="mt-3 text-center text-sm font-semibold text-primary hover:underline">
          {t("doctorPage.viewProfile")}
        </a>
      )}
    </article>
  );
}
