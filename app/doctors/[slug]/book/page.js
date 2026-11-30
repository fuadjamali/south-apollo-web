import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { IconArrowLeft, IconClock, IconDoor, IconCash, IconAlertTriangle } from "@tabler/icons-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import BookingRequestForm from "@/components/BookingRequestForm";
import DoctorSwitcher from "@/components/DoctorSwitcher";
import { getT } from "@/lib/i18n/server";
import { getSiteHeaderProps } from "@/lib/siteHeader";
import { buildPageMetadata } from "@/lib/seo";
import { getDoctorDirectory, hotlineFor, toPublicDirectory } from "@/lib/doctorDirectory";
import { getHealthCheckupPage } from "@/lib/healthPackages";

// The request form for one doctor. The visitor's browser sends the request straight to JafzBiz.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const [{ slug }, { t }] = await Promise.all([params, getT()]);
  return buildPageMetadata({ title: t("docRequest.pageTitle"), path: `/doctors/${slug}/book`, noIndex: true });
}

const pick = (row, field, locale) => (locale === "bn" ? row[`${field}_bn`] || row[`${field}_en`] : row[`${field}_en`] || row[`${field}_bn`]);

export default async function BookDoctorPage({ params }) {
  const [{ slug }, directory] = await Promise.all([params, getDoctorDirectory()]);
  if (directory.status === "unavailable") redirect("/doctors");
  const doctor = directory.doctors.find((d) => d.slug === decodeURIComponent(slug));
  if (!doctor) notFound();
  // Requests are not taken just now (switched off here, or in JafzBiz): the doctor's page has the call button.
  if (!doctor.book_url) redirect(doctor.page_url);

  const { locale, t } = await getT();
  const [headerProps, checkupPage] = await Promise.all([getSiteHeaderProps(locale), getHealthCheckupPage()]);
  const phone = doctor.serial_phone || hotlineFor(directory, checkupPage);
  const name = pick(doctor, "name", locale);
  const schedule = pick(doctor, "schedule", locale);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader {...headerProps} />

      <main className="mx-auto max-w-5xl px-6 py-10">
        <Link href="/doctors" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <IconArrowLeft size={16} aria-hidden="true" />
          {t("appointment.backToDoctors")}
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold">{t("docRequest.pageTitle")}</h1>
            <p className="mt-2 text-muted">{t("docRequest.intro")}</p>
          </div>
          <div className="w-full sm:w-80">
            <DoctorSwitcher doctors={toPublicDirectory(directory).doctors.filter((d) => d.book_url)} current={doctor.slug} />
          </div>
        </div>
        {directory.testMode && (
          <p role="note" className="mt-4 flex items-center gap-2 rounded-xl border border-accent bg-accent/10 px-4 py-3 text-sm font-bold">
            <IconAlertTriangle size={20} className="shrink-0 text-accent" aria-hidden="true" />
            {t("docRequest.testNotice")}
          </p>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <aside className="h-fit space-y-5">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <div className="flex gap-4">
                {doctor.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={doctor.photo} alt={name} className="h-32 w-[6.4rem] shrink-0 rounded-xl border border-border object-cover" />
                )}
                <div className="min-w-0">
                  <h2 className="text-lg font-bold leading-snug">{name}</h2>
                  {pick(doctor, "degrees", locale) && <p className="mt-1 whitespace-pre-line text-sm text-muted">{pick(doctor, "degrees", locale)}</p>}
                  {pick(doctor, "specialty", locale) && (
                    <span className="mt-2 inline-block rounded-full bg-primary/10 px-3 py-0.5 text-xs font-semibold text-primary">
                      {pick(doctor, "specialty", locale)}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
                {schedule && (
                  <p className="flex gap-2">
                    <IconClock size={18} className="mt-px shrink-0 text-primary" aria-label={t("doctors.schedule")} />
                    <span className="whitespace-pre-line">{schedule}</span>
                  </p>
                )}
                {(doctor.room || doctor.room_name) && (
                  <p className="flex gap-2">
                    <IconDoor size={18} className="shrink-0 text-primary" aria-hidden="true" />
                    {doctor.room ? t("doctors.room", { room: doctor.room }) : doctor.room_name}
                  </p>
                )}
                {doctor.fee && (
                  <p className="flex gap-2">
                    <IconCash size={18} className="shrink-0 text-primary" aria-hidden="true" />
                    {t("doctors.fee", { amount: doctor.fee.toLocaleString("en-US") })}
                  </p>
                )}
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-surface-alt p-6 text-sm">
              <h2 className="font-bold">{t("docRequest.nextTitle")}</h2>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-muted">
                <li>{t("docRequest.next1")}</li>
                <li>{t("docRequest.next2")}</li>
                <li>{t("docRequest.next3")}</li>
              </ol>
              <Link href="/doctors/request-status" className="mt-3 inline-block font-semibold text-primary hover:underline">
                {t("docRequest.checkLink")}
              </Link>
            </div>
          </aside>

          <section className="h-fit min-w-0 rounded-2xl border border-border bg-surface p-6 shadow-sm">
            {/* A new form for each doctor: its own open days and its own request. */}
            <BookingRequestForm key={doctor.slug} base={directory.bookingBase} slug={doctor.slug} doctorName={name} phone={phone} fallbackUrl={doctor.jafzbiz_url} />
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
