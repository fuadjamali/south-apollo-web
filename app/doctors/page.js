import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import DoctorFinder from "@/components/DoctorFinder";
import DoctorsUnavailable from "@/components/DoctorsUnavailable";
import { getT } from "@/lib/i18n/server";
import { getSiteHeaderProps } from "@/lib/siteHeader";
import { buildPageMetadata } from "@/lib/seo";
import { getDoctorDirectory, hotlineFor, toPublicDirectory } from "@/lib/doctorDirectory";
import { getHealthCheckupPage } from "@/lib/healthPackages";
import { getSocialSettings, getWhatsappHref } from "@/lib/socialSettings";
import { getModuleStates, isEnabled } from "@/lib/plan";
import { clinicNow } from "@/lib/visitingDays";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const [{ t }, directory] = await Promise.all([getT(), getDoctorDirectory()]);
  return buildPageMetadata({
    title: t("doctors.pageTitle"),
    description: t("doctors.intro"),
    path: "/doctors",
    noIndex: directory.hideFromSearch,
  });
}

export default async function DoctorsPage({ searchParams }) {
  const { locale, t } = await getT();
  const [{ q, problem }, headerProps, directory, checkupPage, socialSettings, moduleStates] = await Promise.all([
    searchParams,
    getSiteHeaderProps(locale),
    getDoctorDirectory(),
    getHealthCheckupPage(),
    getSocialSettings(),
    getModuleStates(),
  ]);
  // The clinic's appointment hotline (kept with the Health Check-up page text at /admin/health-packages), else the
  // clinic's number in JafzBiz. A doctor's own serial number comes first.
  const hotline = hotlineFor(directory, checkupPage);
  const listed = directory.status === "ready" && directory.doctors.length > 0;
  // On a phone WhatsApp is in each doctor's details, under the same Feature Config switch as the floating button.
  const whatsappHref = isEnabled("footer", moduleStates) ? getWhatsappHref(socialSettings) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader {...headerProps} compactOnPhone={listed} callNumber={hotline} />

      <main>
        {/* On a phone only a small heading, so the search and the first doctors are on the first screen. */}
        <section className="border-b border-border bg-surface-alt max-md:border-0 max-md:bg-transparent">
          <div className="mx-auto max-w-4xl px-6 py-14 text-center max-md:px-4 max-md:pb-0 max-md:pt-3 max-md:text-left">
            <p className="text-sm font-semibold uppercase tracking-wide text-accent max-md:hidden">{t("doctors.eyebrow")}</p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl max-md:mt-0 max-md:text-lg">{t("doctors.heading")}</h1>
            <p className="mx-auto mt-4 max-w-2xl text-muted max-md:hidden">{t("doctors.intro")}</p>
          </div>
        </section>

        <section className={`mx-auto max-w-6xl px-6 py-10 ${listed ? "max-md:px-0 max-md:pb-4 max-md:pt-0" : ""}`}>
          {listed ? (
            <DoctorFinder
              {...toPublicDirectory(directory)}
              initialQuery={typeof q === "string" ? q : ""}
              initialProblem={typeof problem === "string" ? problem : ""}
              hotline={hotline}
              whatsappHref={whatsappHref}
              startTime={clinicNow()}
            />
          ) : (
            <DoctorsUnavailable t={t} phone={hotline} />
          )}
        </section>
      </main>

      <SiteFooter noFloatingOnPhone={listed} />
    </div>
  );
}
