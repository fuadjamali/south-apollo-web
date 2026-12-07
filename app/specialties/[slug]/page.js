import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import DoctorProfileCard from "@/components/DoctorProfileCard";
import { getT } from "@/lib/i18n/server";
import { getSiteHeaderProps } from "@/lib/siteHeader";
import { buildPageMetadata } from "@/lib/seo";
import { getBusinessInfo } from "@/lib/businessInfo";
import { getHealthCheckupPage } from "@/lib/healthPackages";
import { getDoctorDirectory, hotlineFor } from "@/lib/doctorDirectory";

// A specialty's doctors on one page, for searches like "medicine doctor".
export const dynamic = "force-dynamic";

const pick = (row, field, locale) => (locale === "bn" ? row[`${field}_bn`] || row[`${field}_en`] : row[`${field}_en`] || row[`${field}_bn`]);

async function find(params) {
  const [{ slug }, directory] = await Promise.all([params, getDoctorDirectory()]);
  if (directory.status !== "ready") return { directory, specialty: null, doctors: [] };
  const specialty = directory.specialties.find((s) => s.slug === decodeURIComponent(slug)) || null;
  return { directory, specialty, doctors: specialty ? directory.doctors.filter((d) => d.specialty_id === specialty.id) : [] };
}

async function words(specialty) {
  const [{ locale, t }, business] = await Promise.all([getT(), getBusinessInfo()]);
  const name = pick(specialty, "name", locale);
  return {
    locale,
    t,
    heading: t("specialtyPage.heading", { specialty: name }),
    intro: t("specialtyPage.intro", { specialty: name, business: business.name }),
  };
}

export async function generateMetadata({ params }) {
  const { directory, specialty, doctors } = await find(params);
  if (!specialty || doctors.length === 0) return {};
  const { heading, intro } = await words(specialty);
  return buildPageMetadata({ title: heading, description: intro, path: `/specialties/${specialty.slug}`, noIndex: directory.hideFromSearch });
}

export default async function SpecialtyPage({ params }) {
  const { directory, specialty, doctors } = await find(params);
  if (!specialty || doctors.length === 0) {
    if (directory.status === "unavailable") redirect("/doctors");
    notFound();
  }

  const { locale, t, heading, intro } = await words(specialty);
  const [headerProps, checkupPage] = await Promise.all([getSiteHeaderProps(locale), getHealthCheckupPage()]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader {...headerProps} />

      <main className="mx-auto max-w-site px-6 py-10">
        <Link href="/doctors" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <IconArrowLeft size={16} aria-hidden="true" />
          {t("appointment.backToDoctors")}
        </Link>
        <h1 className="mt-3 text-3xl font-bold">{heading}</h1>
        <p className="mt-2 max-w-2xl text-muted">{intro}</p>
        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {doctors.map((d) => (
            <DoctorProfileCard key={d.id} doctor={d} locale={locale} t={t} hotline={hotlineFor(directory, checkupPage)} />
          ))}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
