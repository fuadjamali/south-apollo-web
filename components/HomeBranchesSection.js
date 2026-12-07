import { IconMapPin, IconPhone, IconDirections, IconStarFilled } from "@tabler/icons-react";
import HomeSectionHead from "@/components/HomeSectionHead";
import SectionPhoto from "@/components/SectionPhoto";
import sadarRoadImg from "@/public/images/home/aerial-sadar-road.webp";
import medicalCollegeImg from "@/public/images/home/aerial-medical-college.webp";
import { parsePhoneLines, phoneLabel } from "@/lib/contactInfo";
import { directionsHref } from "@/lib/branches";

function pick(row, field, locale) {
  const en = row[`${field}_en`];
  const bn = row[`${field}_bn`];
  return locale === "bn" ? bn || en : en || bn;
}

const tel = (number) => `tel:${number.replace(/[^\d+]/g, "")}`;

// Aerial photos of the two branches from the clinic film, matched by the branch's English name,
// for a branch with no photo of its own (Admin → Branches).
// A branch added later simply shows without one.
const PHOTOS = [
  { match: /sadar/i, image: sadarRoadImg },
  { match: /medical/i, image: medicalCollegeImg },
];
const photoFor = (branch) => PHOTOS.find((p) => p.match.test(branch.name_en || ""))?.image;

// Home "Our Branches": one card per active branch, main branch first — an aerial photo, name, a
// short intro, address, every phone number as a tap-to-call link, and a Google Maps directions link.
export default function HomeBranchesSection({ heading, subheading, branches, locale, t, sectionMaxW, style }) {
  return (
    <section id="branches" className="bg-surface-alt py-16 lg:py-[88px]" style={style}>
      <div className={`mx-auto ${sectionMaxW} px-4 sm:px-6`}>
        <HomeSectionHead eyebrow={t("branches.eyebrow")} heading={heading} lead={subheading} />

        <div className={`grid gap-6 ${branches.length > 1 ? "md:grid-cols-2" : "max-w-xl"}`}>
          {branches.map((branch) => {
            const directions = directionsHref(branch);
            const firstNumber = parsePhoneLines(branch.phones)[0]?.numbers[0];
            const photo = photoFor(branch);
            const name = pick(branch, "name", locale);
            return (
              <article
                key={branch.id}
                className="relative flex flex-col overflow-hidden rounded-[18px] border border-border bg-surface"
              >
                {branch.image || photo ? (
                  <div className="relative aspect-[2/1]">
                    <SectionPhoto
                      src={branch.image}
                      fallback={photo}
                      alt={branch.image ? name : t("branches.photoAlt", { name })}
                      sizes="(min-width: 1024px) 560px, (min-width: 768px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-1.5 bg-gradient-to-r from-primary to-accent" aria-hidden="true" />
                )}
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <div>
                    {branch.is_main && (
                      <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
                        <IconStarFilled size={12} aria-hidden="true" />
                        {t("branches.main")}
                      </span>
                    )}
                    <h3 className="text-xl font-bold leading-snug">{name}</h3>
                  </div>

                  {pick(branch, "intro", locale) && (
                    <p className="mt-4 whitespace-pre-line leading-relaxed text-muted">{pick(branch, "intro", locale)}</p>
                  )}

                  <div className="mt-5 space-y-3 border-t border-border pt-5 text-sm text-muted">
                    {pick(branch, "address", locale) && (
                      <p className="flex gap-3">
                        <IconMapPin size={20} className="mt-px shrink-0 text-primary" aria-hidden="true" />
                        <span>{pick(branch, "address", locale)}</span>
                      </p>
                    )}
                    {parsePhoneLines(branch.phones).map((line, i) => (
                      <p key={i} className="flex gap-3">
                        <IconPhone size={20} className="mt-px shrink-0 text-primary" aria-hidden="true" />
                        <span className="flex flex-wrap gap-x-3 gap-y-1">
                          {line.label && <span className="font-semibold text-foreground">{phoneLabel(line.label, t)}:</span>}
                          {line.numbers.map((number) => (
                            <a key={number} href={tel(number)} className="hover:text-primary hover:underline">
                              {number}
                            </a>
                          ))}
                        </span>
                      </p>
                    ))}
                  </div>

                  <div className="mt-auto flex flex-wrap gap-3 pt-6">
                    {directions && (
                      <a
                        href={directions}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
                      >
                        <IconDirections size={16} aria-hidden="true" />
                        {t("branches.directions")}
                      </a>
                    )}
                    {firstNumber && (
                      <a
                        href={tel(firstNumber)}
                        className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-primary px-5 py-2.5 text-sm font-bold text-primary hover:bg-primary/10"
                      >
                        <IconPhone size={16} aria-hidden="true" />
                        {t("branches.call")} {firstNumber}
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
