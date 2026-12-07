import Link from "next/link";
import HomeSectionHead from "@/components/HomeSectionHead";
import { clinicNow, nextVisit, dayLabel, hoursText, localDigits } from "@/lib/visitingDays";

function pick(row, field, locale) {
  const en = row[`${field}_en`];
  const bn = row[`${field}_bn`];
  return locale === "bn" ? bn || en : en || bn;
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

// Home-page teaser for the Find a Doctor page (/doctors): four doctors as portrait cards (photo,
// specialty, next visit, a green "Today" badge when they're in today) and the busiest departments
// as chips. The search box is in the hero above, so it isn't repeated here.
export default function HomeDoctorsSection({ heading, subheading, doctors, specialties, locale, t, sectionMaxW, style }) {
  const now = clinicNow();
  // Admin order (JafzBiz), doctors with a photo first so the row looks complete.
  const featured = [...doctors.filter((d) => d.photo), ...doctors.filter((d) => !d.photo)].slice(0, 4);
  const departments = specialties
    .filter((s) => s.doctor_count > 0)
    .sort((a, b) => b.doctor_count - a.doctor_count);
  const chips = departments.slice(0, 11);
  const more = departments.length - chips.length;

  return (
    <section id="find-doctor" className="bg-surface-alt py-16 lg:py-[88px]" style={style}>
      <div className={`mx-auto ${sectionMaxW} px-4 sm:px-6`}>
        <HomeSectionHead
          eyebrow={t("homeDoctors.eyebrow")}
          heading={heading}
          lead={subheading}
          linkHref="/doctors"
          linkLabel={t("homeDoctors.seeAll", { count: localDigits(doctors.length, locale) })}
        />

        <ul className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-[22px]">
          {featured.map((doctor) => {
            const name = pick(doctor, "name", locale);
            const visit = nextVisit(doctor, now);
            const today = visit?.date === now.date;
            return (
              <li key={doctor.id}>
                <a
                  href={doctor.page_url}
                  className="group flex h-full flex-col overflow-hidden rounded-[18px] border border-border bg-surface transition hover:-translate-y-1 hover:shadow-[0_10px_30px_rgb(10_31_68/0.08)]"
                >
                  <div className="relative aspect-[4/5] bg-[linear-gradient(180deg,#e9f1fd,#dce8f9)] dark:bg-none dark:bg-surface-alt">
                    {doctor.photo ? (
                      // JafzBiz picture (any host) — plain <img>, same reasoning as the doctor finder.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={doctor.photo}
                        alt={name}
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-4xl font-extrabold text-primary/60" aria-hidden="true">
                        {initials(doctor.name_en || name)}
                      </span>
                    )}
                    {today && (
                      <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        {dayLabel(now.date, now, locale)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3 sm:px-[18px] sm:pb-[18px] sm:pt-4">
                    <h3 className="text-sm font-bold leading-snug group-hover:text-primary sm:text-base">{name}</h3>
                    <p className="text-[13px] font-semibold text-primary">{pick(doctor, "specialty", locale)}</p>
                    {visit && (
                      <p className="mt-1.5 text-[13px] text-muted">
                        {dayLabel(visit.date, now, locale)} · {hoursText(visit.sessions, locale)}
                      </p>
                    )}
                    <span className="mt-auto block pt-3.5">
                      <span className="block rounded-full bg-accent py-2.5 text-center text-sm font-bold text-accent-foreground group-hover:brightness-95">
                        {doctor.book_url ? t("homeDoctors.book") : t("homeDoctors.view")}
                      </span>
                    </span>
                  </div>
                </a>
              </li>
            );
          })}
        </ul>

        {chips.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2.5">
            {chips.map((s) => (
              <a
                key={s.id}
                href={`/specialties/${s.slug}`}
                className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold hover:border-primary hover:text-primary"
              >
                {pick(s, "name", locale)}
              </a>
            ))}
            {more > 0 && (
              <Link
                href="/doctors"
                className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-primary hover:border-primary"
              >
                {t("homeDoctors.more", { count: localDigits(more, locale) })}
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
