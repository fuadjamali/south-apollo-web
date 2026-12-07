import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getSiteText } from "@/lib/siteText";
import { getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

// Already served with a 401 status by proxy.js's rewrite (which alone keeps search engines from
// indexing it) — the explicit noindex here is just defense in depth, same reasoning as the
// transactional pages.
export const metadata = { robots: { index: false, follow: false } };

export default async function SiteUnavailablePage() {
  const { locale, t } = await getT();
  const siteText = await getSiteText(locale);
  const errorCodeLabel = siteText.unavailable_error_code_label;
  const heading = siteText.unavailable_heading;
  const message = siteText.unavailable_message;

  return (
    <div className="min-h-screen bg-surface-alt">
      <div className="fixed right-6 top-6 flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>

      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-8 text-center shadow-sm">
          <Logo className="mx-auto h-14 w-auto text-muted" />

          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">
            {errorCodeLabel}
          </p>
          <h1 className="mt-1 text-xl font-bold text-foreground">{heading}</h1>
          <p className="mt-2 text-sm text-muted">{message}</p>

          <a
            href="/"
            className="mt-6 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            {t("common.backToHome")}
          </a>
        </div>
      </main>
    </div>
  );
}
