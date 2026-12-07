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
import { sharedNumber } from "@/lib/serialNumber";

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
  const serial = listed ? sharedNumber(directory.doctors, hotline) : "";
  // WhatsApp is in each doctor's details, under the same Feature Config switch as the floating button.
  const whatsappHref = isEnabled("footer", moduleStates) ? getWhatsappHref(socialSettings) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader {...headerProps} compact={listed} callNumber={hotline} />

      <main>
        {/* Only a small heading, so the search and the first doctors are on the first screen. */}
        <section className="mx-auto max-w-site">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 pt-3 md:px-6 md:pt-5">
            <h1 className="text-lg font-bold md:text-2xl">{t("doctors.heading")}</h1>
            {serial && (
              <a href={`tel:${serial.replace(/[^\d+]/g, "")}`} className="text-sm font-bold text-primary hover:underline max-md:hidden">
                {t("doctors.callSerial")}: {serial}
              </a>
            )}
          </div>
        </section>

        <section className={`mx-auto max-w-site ${listed ? "pb-4 md:pb-10" : "px-6 py-10"}`}>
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

      <SiteFooter noFloating={listed} />
    </div>
  );
}
