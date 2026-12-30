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
import { getContactInfo } from "@/lib/contactInfo";
import { getHealthCheckupPage } from "@/lib/healthPackages";
import { getDoctorDirectory, hotlineFor } from "@/lib/doctorDirectory";
import { doctorJsonLd, jsonLdText } from "@/lib/jafzbizMap";
import { buildBreadcrumbJsonLd } from "@/lib/structuredData";

// A doctor's own page, so a search for the doctor's name or specialty finds it.
export const dynamic = "force-dynamic";

const pick = (row, field, locale) => (locale === "bn" ? row[`${field}_bn`] || row[`${field}_en`] : row[`${field}_en`] || row[`${field}_bn`]);

async function find(params) {
  const [{ slug }, directory] = await Promise.all([params, getDoctorDirectory()]);
  if (directory.status !== "ready") return { directory, doctor: null };
  return { directory, doctor: directory.doctors.find((d) => d.slug === decodeURIComponent(slug)) || null };
}

export async function generateMetadata({ params }) {
  const { directory, doctor } = await find(params);
  if (!doctor) return {};
  const { locale } = await getT();
  const name = pick(doctor, "name", locale);
  return buildPageMetadata({
    title: [name, pick(doctor, "specialty", locale)].filter(Boolean).join(", "),
    description: [pick(doctor, "degrees", locale), pick(doctor, "expertise", locale), pick(doctor, "schedule", locale)]
      .filter(Boolean)
      .join(". ")
      .replace(/\s+/g, " ")
      .slice(0, 160),
    path: doctor.page_url,
    image: doctor.photo || undefined,
    type: "profile",
    noIndex: directory.hideFromSearch,
  });
}

export default async function DoctorPage({ params }) {
  const { directory, doctor } = await find(params);
  if (!doctor) {
    // JafzBiz is not answering: a passing redirect, so a search engine keeps the page and tries again. A doctor who
    // is really gone, or a site not connected yet, is "not found".
    if (directory.status === "unavailable") redirect("/doctors");
    notFound();
  }

  const { locale, t } = await getT();
  const [headerProps, checkupPage, business, contact] = await Promise.all([
    getSiteHeaderProps(locale),
    getHealthCheckupPage(),
    getBusinessInfo(),
    getContactInfo(),
  ]);
  const hotline = hotlineFor(directory, checkupPage);
  const others = directory.doctors.filter((d) => d.specialty_id && d.specialty_id === doctor.specialty_id && d.id !== doctor.id).slice(0, 4);
  const jsonLd = doctorJsonLd(doctor, {
    baseUrl: process.env.NEXTAUTH_URL || "http://localhost:3000",
    clinicName: business.name,
    address: contact?.address_en || null,
    phone: hotline || null,
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdText(buildBreadcrumbJsonLd([
            { name: business.name, path: "/" },
            { name: t("doctors.pageTitle"), path: "/doctors" },
            { name: pick(doctor, "name", locale), path: doctor.page_url },
          ])),
        }}
      />
      <SiteHeader {...headerProps} />

      <main className="mx-auto max-w-3xl px-6 py-10">
        <Link href="/doctors" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <IconArrowLeft size={16} aria-hidden="true" />
          {t("appointment.backToDoctors")}
        </Link>
        <div className="mt-4">
          <DoctorProfileCard doctor={doctor} locale={locale} t={t} hotline={hotline} full />
        </div>

        {others.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-bold">{t("doctorPage.others", { specialty: pick(doctor, "specialty", locale) })}</h2>
            <ul className="mt-3 space-y-2">
              {others.map((d) => (
                <li key={d.id}>
                  <a href={d.page_url} className="block rounded-xl border border-border bg-surface p-4 hover:border-primary">
                    <span className="font-semibold">{pick(d, "name", locale)}</span>
                    {pick(d, "degrees", locale) && <span className="mt-1 block text-sm text-muted">{pick(d, "degrees", locale)}</span>}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
