import { IconCheck } from "@tabler/icons-react";
import HomeSectionHead from "@/components/HomeSectionHead";
import { splitLines, discountPercent } from "@/lib/healthPackages";
import { localDigits } from "@/lib/visitingDays";

// Home-page teaser for the Health Check-up page: clean price cards — the price large, the old
// price crossed out with the saving, the first few tests in plain words and the total count.
// The full test lists, awareness text and contacts stay on /health-checkup, which every card
// links to.
export default function HomeHealthPackagesSection({ heading, subheading, packages, locale, t, sectionMaxW, style }) {
  const taka = (amount) => `৳${localDigits(amount.toLocaleString("en-US"), locale)}`;

  return (
    <section id="health-packages" className="py-16 lg:py-[88px]" style={style}>
      <div className={`mx-auto ${sectionMaxW} px-4 sm:px-6`}>
        <HomeSectionHead
          eyebrow={t("homePackages.eyebrow")}
          heading={heading}
          lead={subheading}
          linkHref="/health-checkup"
          linkLabel={t("home.viewAllPackages")}
        />

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-[22px]">
          {packages.slice(0, 3).map((pkg) => {
            const percent = discountPercent(pkg);
            const tests = splitLines(pkg.tests);
            return (
              <a
                key={pkg.id}
                href="/health-checkup"
                className="group flex flex-col rounded-[22px] border border-border bg-surface px-7 py-[30px] transition hover:border-primary hover:shadow-[0_20px_50px_rgb(0_98_204/0.12)]"
              >
                <h3 className="text-[22px] font-bold leading-snug tracking-tight group-hover:text-primary">{pkg.name}</h3>
                <p className="mt-4 text-[38px] font-extrabold leading-none tracking-tight">
                  {taka(pkg.price)}{" "}
                  <small className="text-base font-semibold tracking-normal text-muted">{t("homePackages.perPerson")}</small>
                </p>
                {percent !== null && (
                  <p className="mt-2 text-sm text-muted">
                    <s className="mr-2">{taka(pkg.previous_price)}</s>
                    <span className="font-bold text-accent">{t("packages.save", { percent: localDigits(percent, locale) })}</span>
                  </p>
                )}
                {tests.length > 0 && (
                  <ul className="mb-6 mt-5 grid flex-1 content-start gap-2.5 text-sm">
                    {tests.slice(0, 5).map((test) => (
                      <li key={test} className="flex gap-2.5">
                        <IconCheck size={18} className="shrink-0 text-emerald-600" aria-hidden="true" />
                        {test}
                      </li>
                    ))}
                    <li className="font-semibold text-primary">
                      {t("homePackages.testsInAll", { count: localDigits(tests.length, locale) })}
                    </li>
                  </ul>
                )}
                <span className="mt-auto block rounded-full border-[1.5px] border-primary py-3 text-center text-[15px] font-bold text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                  {t("homePackages.details")}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
