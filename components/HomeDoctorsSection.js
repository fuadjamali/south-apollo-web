import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { Eyebrow } from "@/components/HomeSectionHead";
import HomeFeaturedDoctors from "@/components/HomeFeaturedDoctors";
import { clinicNow, nextVisit, dayLabel, hoursText, localDigits } from "@/lib/visitingDays";

function pick(row, field, locale) {
  const en = row[`${field}_en`];
  const bn = row[`${field}_bn`];
  return locale === "bn" ? bn || en : en || bn;
}

// Home-page teaser for the Find a Doctor page (/doctors): the words and the busiest departments
// on the left, four randomly picked doctors on the right (on phones the doctors come between the
// words and the departments). The search box is in the hero above, so it isn't repeated here.
export default function HomeDoctorsSection({ heading, subheading, doctors, specialties, locale, t, sectionMaxW, style }) {
  const now = clinicNow();
  // Doctors with a photo, so the cards look complete; everyone if there are too few of those.
  const withPhoto = doctors.filter((d) => d.photo);
  // Only what a card shows, worded here so the browser has nothing to work out but the shuffle.
  const cards = (withPhoto.length >= 4 ? withPhoto : doctors).map((doctor) => {
    const visit = nextVisit(doctor, now);
    return {
      id: doctor.id,
      department: doctor.specialty_id,
      name: pick(doctor, "name", locale),
      nameEn: doctor.name_en || doctor.name_bn || "",
      specialty: pick(doctor, "specialty", locale),
      photo: doctor.photo,
      href: doctor.page_url,
      today: visit?.date === now.date ? dayLabel(now.date, now, locale) : null,
      visit: visit ? `${dayLabel(visit.date, now, locale)} · ${hoursText(visit.sessions, locale)}` : null,
      action: doctor.book_url ? t("homeDoctors.book") : t("homeDoctors.view"),
    };
  });
  const departments = specialties
    .filter((s) => s.doctor_count > 0)
    .sort((a, b) => b.doctor_count - a.doctor_count);
  const chips = departments.slice(0, 11);
  const more = departments.length - chips.length;

  return (
    <section id="find-doctor" className="bg-surface-alt py-16" style={style}>
      <div
        className={`mx-auto grid ${sectionMaxW} gap-y-8 px-4 sm:px-6 lg:grid-cols-[1fr_minmax(0,33rem)] lg:grid-rows-[1fr_1fr] lg:gap-x-14`}
      >
        <div className="lg:self-end">
          <Eyebrow>{t("homeDoctors.eyebrow")}</Eyebrow>
          {heading && (
            <h2 className="mt-2.5 text-[clamp(1.9rem,4vw,3rem)] font-extrabold leading-tight tracking-tight">
              {heading}
            </h2>
          )}
          {subheading && <p className="mt-4 max-w-xl text-[17px] text-muted">{subheading}</p>}
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <HomeFeaturedDoctors doctors={cards} />
        </div>

        <div className="lg:self-start">
          {chips.length > 0 && (
            <div className="flex flex-wrap gap-2.5">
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
          <Link
            href="/doctors"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-bold text-accent-foreground hover:brightness-90"
          >
            {t("homeDoctors.seeAll")}
            <IconArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
