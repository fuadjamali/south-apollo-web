import {
  IconSearch,
  IconStethoscope,
  IconPhone,
  IconPhoneCall,
  IconUserSearch,
  IconHeartbeat,
  IconMapPin,
  IconBrandWhatsapp,
} from "@tabler/icons-react";
import { Eyebrow } from "@/components/HomeSectionHead";
import HomeHeroVideo from "@/components/HomeHeroVideo";
import SectionPhoto from "@/components/SectionPhoto";
import { sectionText } from "@/lib/homeContentShape";
import { clinicNow, sessionsOn, localDigits } from "@/lib/visitingDays";
import heroPoster from "@/public/images/home/hero-poster.webp";
import callCentre from "@/public/images/home/call-centre-agent.webp";

export const HERO_PHOTOS = { main: heroPoster, small: callCentre };

const tel = (number) => `tel:${number.replace(/[^\d+]/g, "")}`;

function pick(row, field, locale) {
  const en = row[`${field}_en`];
  const bn = row[`${field}_bn`];
  return locale === "bn" ? bn || en : en || bn;
}

// The home page's top section (Admin → Hero → "Clinic hero"): headline, doctor search, live
// numbers, the clinic film (computers) or its still (phones), and a bar of quick links that
// overlaps the bottom edge. Replaces the slide carousel; one photo instead of six keeps the
// phone page fast. Every number comes from the live data, so nothing here goes stale. `content`
// is what the admin changed (lib/homeContentShape.js): words, photos, film and quick links.
export default function HomeHero({
  t,
  locale,
  doctors,
  departmentCount,
  branchCount,
  problems,
  hotline,
  whatsappHref,
  packagesFrom,
  content = {},
}) {
  const text = sectionText(content, "hero", locale, t);
  const photos = content.photos || {};
  const hidden = new Set(content.hiddenLinks);
  const num = (n) => localDigits(n, locale);
  const now = clinicNow();
  const doctorsToday = doctors.filter((d) => sessionsOn(d, now.date, now).length > 0).length;
  const doctorNote =
    doctorsToday === 1
      ? t("hero.doctorToday")
      : doctorsToday > 1
        ? t("hero.doctorsToday", { count: num(doctorsToday) })
        : t("hero.doctorsAll", { count: num(doctors.length) });
  const chips = problems
    .filter((p) => !p.emergency)
    .slice(0, 4)
    .map((p) => ({ id: p.id, label: pick(p, "name", locale) }));

  const trust = [
    { value: text("yearsValue"), label: t("hero.statYears") },
    doctors.length > 0 && { value: num(doctors.length), label: t("hero.statDoctors") },
    departmentCount > 0 && { value: num(departmentCount), label: t("hero.statDepartments") },
    branchCount > 0 && { value: num(branchCount), label: t("hero.statBranches") },
  ].filter(Boolean);

  const tiles = [
    doctors.length > 0 && !hidden.has("findDoctor") && {
      href: "/doctors",
      Icon: IconUserSearch,
      tint: "bg-primary/10 text-primary",
      title: t("quick.findDoctor"),
      text: t("quick.findDoctorText", { doctors: num(doctors.length), departments: num(departmentCount) }),
    },
    packagesFrom > 0 && !hidden.has("checkup") && {
      href: "/health-checkup",
      Icon: IconHeartbeat,
      tint: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
      title: t("quick.checkup"),
      text: t("quick.checkupText", { price: `৳${num(packagesFrom.toLocaleString("en-US"))}` }),
    },
    branchCount > 0 && !hidden.has("branches") && {
      href: "#branches",
      Icon: IconMapPin,
      tint: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
      title: t("quick.branches"),
      text: t("quick.branchesText"),
    },
    whatsappHref && !hidden.has("whatsapp") && {
      href: whatsappHref,
      external: true,
      Icon: IconBrandWhatsapp,
      tint: "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400",
      title: t("quick.whatsapp"),
      text: t("quick.whatsappText"),
    },
  ].filter(Boolean);
  const callTile = hotline && !hidden.has("hotline");
  const cols = tiles.length + (callTile ? 1 : 0);
  const lgCols = { 1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" }[cols] || "lg:grid-cols-5";

  return (
    <div style={{ order: -1 }}>
      <section className="relative overflow-hidden bg-[radial-gradient(1200px_500px_at_85%_0%,#dcebff_0%,transparent_60%),linear-gradient(180deg,#f6f9ff,#ffffff)] pb-28 pt-9 dark:bg-[linear-gradient(180deg,var(--surface-alt),var(--background))] lg:pb-32 lg:pt-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 2xl:max-w-7xl">
          <div>
            <Eyebrow>{text("eyebrow")}</Eyebrow>
            <h1 className="mt-4 text-[clamp(2.25rem,4.4vw,3.25rem)] font-extrabold leading-[1.12] tracking-tight">
              {text("title1")}
              <br />
              <span className="text-primary">{text("title2")}</span>
              <br />
              {text("title3")}
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              {doctors.length > 0
                ? text("lead", { doctors: num(doctors.length) })
                : // The admin's own introduction is used here too, unless it needs the doctor count.
                  content.text?.lead?.[locale] && !content.text.lead[locale].includes("{doctors}")
                  ? content.text.lead[locale]
                  : t("hero.leadShort")}
            </p>

            {doctors.length > 0 && (
              <form
                action="/doctors"
                method="get"
                role="search"
                className="mt-7 flex max-w-[560px] items-center gap-2 rounded-full border border-border bg-surface p-1.5 pl-5 shadow-[0_10px_30px_rgb(10_31_68/0.08)] focus-within:border-primary"
              >
                <IconSearch size={20} className="shrink-0 text-muted" aria-hidden="true" />
                <input
                  type="search"
                  name="q"
                  aria-label={t("doctors.searchLabel")}
                  placeholder={t("hero.searchPlaceholder")}
                  className="min-w-0 flex-1 bg-transparent py-2 text-[15px] placeholder:text-muted focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-full bg-accent px-5 py-3 text-[15px] font-bold text-accent-foreground shadow-[0_8px_20px_rgb(215_25_32/0.25)] hover:brightness-95 sm:px-6"
                >
                  {t("home.doctorsSearch")}
                </button>
              </form>
            )}

            {chips.length > 0 && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <span>{t("hero.popular")}</span>
                {chips.map((chip) => (
                  <a
                    key={chip.id}
                    href={`/doctors?problem=${encodeURIComponent(chip.id)}`}
                    className="rounded-full border border-border bg-surface px-3 py-1 font-medium text-foreground hover:border-primary hover:text-primary"
                  >
                    {chip.label}
                  </a>
                ))}
              </div>
            )}

            <dl className="mt-9 grid grid-cols-4 gap-3 sm:flex sm:gap-9">
              {trust.map((item) => (
                <div key={item.label} className="flex flex-col-reverse justify-end text-[13px] text-muted">
                  <dt>{item.label}</dt>
                  <dd className="text-[22px] font-extrabold text-foreground sm:text-[26px]">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative h-[340px] sm:h-[440px] lg:h-[520px]">
            <div className="absolute inset-[0_0_50px_30px] overflow-hidden rounded-[28px] bg-surface-alt shadow-[0_30px_60px_rgb(10_31_68/0.18)] lg:inset-[0_0_70px_50px]">
              <SectionPhoto
                src={photos.main}
                fallback={heroPoster}
                alt={t("hero.videoAlt")}
                preload
                fetchPriority="high"
                sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, 100vw"
                className="object-cover"
              />
              {content.film !== false && <HomeHeroVideo webm="/videos/hero-loop.webm" mp4="/videos/hero-loop.mp4" />}
            </div>
            <div className="absolute bottom-0 left-0 aspect-[4/3] w-[46%] overflow-hidden rounded-[20px] border-[6px] border-surface shadow-[0_10px_30px_rgb(10_31_68/0.12)]">
              <SectionPhoto
                src={photos.small}
                fallback={callCentre}
                alt={t("hero.callCentreAlt")}
                sizes="(min-width: 1024px) 260px, 46vw"
                className="object-cover object-[30%_center]"
              />
            </div>
            {doctors.length > 0 && (
              <div className="absolute right-0 top-3.5 flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-[13px] shadow-[0_10px_30px_rgb(10_31_68/0.12)] lg:-right-2.5 lg:top-9">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <IconStethoscope size={22} aria-hidden="true" />
                </span>
                <span>
                  <b className="block text-[15px]">{doctorNote}</b>
                  <span className="text-muted">{t("hero.bookOnline")}</span>
                </span>
              </div>
            )}
            {hotline && (
              <a
                href={tel(hotline)}
                className="absolute bottom-5 right-6 hidden items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-[13px] shadow-[0_10px_30px_rgb(10_31_68/0.12)] hover:ring-2 hover:ring-accent/30 sm:flex"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-accent dark:bg-red-500/15">
                  <IconPhoneCall size={22} aria-hidden="true" />
                </span>
                <span>
                  <b className="block text-[15px]">{t("hero.realPerson")}</b>
                  <span className="text-muted">{hotline}</span>
                </span>
              </a>
            )}
          </div>
        </div>
      </section>

      {cols > 0 && (
        <div className="relative z-[2] mx-auto -mt-[70px] max-w-6xl px-4 sm:px-6 2xl:max-w-7xl">
          <div
            className={`grid grid-cols-2 gap-px overflow-hidden rounded-[22px] bg-border shadow-[0_20px_50px_rgb(10_31_68/0.12)] ${lgCols}`}
          >
            {tiles.map(({ href, external, Icon, tint, title, text }) => (
              <a
                key={title}
                href={href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="bg-surface p-[18px] transition hover:bg-surface-alt sm:p-6"
              >
                <span className={`mb-3.5 grid h-12 w-12 place-items-center rounded-[14px] ${tint}`}>
                  <Icon size={24} aria-hidden="true" />
                </span>
                <b className="block text-base">{title}</b>
                <span className="text-[13px] text-muted">{text}</span>
              </a>
            ))}
            {callTile && (
              <a
                href={tel(hotline)}
                className={`bg-accent p-[18px] text-accent-foreground transition hover:brightness-95 sm:p-6 ${
                  tiles.length % 2 === 0 ? "col-span-2 lg:col-span-1" : ""
                }`}
              >
                <span className="mb-3.5 grid h-12 w-12 place-items-center rounded-[14px] bg-white/20">
                  <IconPhone size={24} aria-hidden="true" />
                </span>
                <b className="block text-base">{hotline}</b>
                <span className="text-[13px]">{t("quick.callText")}</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
