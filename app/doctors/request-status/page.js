import Link from "next/link";
import { IconArrowLeft, IconAlertTriangle } from "@tabler/icons-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import RequestStatusForm from "@/components/RequestStatusForm";
import DoctorsUnavailable from "@/components/DoctorsUnavailable";
import { getT } from "@/lib/i18n/server";
import { getSiteHeaderProps } from "@/lib/siteHeader";
import { buildPageMetadata } from "@/lib/seo";
import { getDoctorDirectory, hotlineFor } from "@/lib/doctorDirectory";
import { getHealthCheckupPage } from "@/lib/healthPackages";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getT();
  return buildPageMetadata({ title: t("docStatus.pageTitle"), path: "/doctors/request-status", noIndex: true });
}

export default async function RequestStatusPage({ searchParams }) {
  const { locale, t } = await getT();
  const [{ ref }, headerProps, directory, checkupPage] = await Promise.all([
    searchParams,
    getSiteHeaderProps(locale),
    getDoctorDirectory(),
    getHealthCheckupPage(),
  ]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader {...headerProps} />

      <main className="mx-auto max-w-xl px-6 py-10">
        <Link href="/doctors" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <IconArrowLeft size={16} aria-hidden="true" />
          {t("appointment.backToDoctors")}
        </Link>
        <h1 className="mt-3 text-3xl font-bold">{t("docStatus.pageTitle")}</h1>
        {/* Earlier requests can still be checked when this website no longer takes new ones. */}
        {directory.bookingBase ? (
          <>
            <p className="mt-2 text-muted">{t("docStatus.intro")}</p>
            {directory.testMode && (
              <p role="note" className="mt-4 flex items-center gap-2 rounded-xl border border-accent bg-accent/10 px-4 py-3 text-sm font-bold">
                <IconAlertTriangle size={20} className="shrink-0 text-accent" aria-hidden="true" />
                {t("docRequest.testNotice")}
              </p>
            )}
            <section className="mt-6 rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <RequestStatusForm base={directory.bookingBase} initialReference={typeof ref === "string" ? ref.slice(0, 12) : ""} />
            </section>
          </>
        ) : (
          <div className="mt-6">
            <DoctorsUnavailable t={t} phone={hotlineFor(directory, checkupPage)} />
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
