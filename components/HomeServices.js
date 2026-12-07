import HomeSectionHead from "@/components/HomeSectionHead";
import SectionPhoto from "@/components/SectionPhoto";
import { sectionText, tilesOf, tileIsShown, tileText } from "@/lib/homeContentShape";
import ctImg from "@/public/images/home/ct-patient-technologist.webp";
import labImg from "@/public/images/home/lab-wide-team.webp";
import xrayImg from "@/public/images/home/xray-patient.webp";
import echoImg from "@/public/images/home/echo-elderly-patient.webp";
import microImg from "@/public/images/home/pipetting-technician.webp";
import sampleImg from "@/public/images/home/blood-sample-collection.webp";

// Pictures from the clinic's own film (December 2026), one per original tile.
export const SERVICE_PHOTOS = {
  ct: ctImg,
  lab: labImg,
  xray: xrayImg,
  echo: echoImg,
  micro: microImg,
  sample: sampleImg,
};

// Home "Diagnostics": what the clinic does, shown with its own rooms and staff rather than
// words alone. Text and tiles: Admin → Diagnostics. Feature Config switches the section off.
export default function HomeServices({ t, locale, content = {}, galleryEnabled, sectionMaxW, style }) {
  const text = sectionText(content, "services", locale, t);
  const tiles = tilesOf(content).filter(tileIsShown);
  if (tiles.length === 0) return null;
  return (
    <section id="services" className="py-16 lg:py-[88px]" style={style}>
      <div className={`mx-auto ${sectionMaxW} px-4 sm:px-6`}>
        <HomeSectionHead
          eyebrow={text("eyebrow")}
          heading={text("heading")}
          lead={text("lead")}
          linkHref={galleryEnabled ? "/gallery" : null}
          linkLabel={t("services.seeClinic")}
        />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-[22px]">
          {tiles.map((tile) => {
            const words = tileText(tile, locale, t);
            return (
              <li
                key={tile.id}
                className="group relative isolate aspect-[16/10] overflow-hidden rounded-[18px] text-white sm:aspect-[4/3]"
              >
                <SectionPhoto
                  src={tile.photo}
                  fallback={SERVICE_PHOTOS[tile.builtin]}
                  sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
                  className="-z-20 object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span
                  className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_35%,rgb(10_31_68/0.88))]"
                  aria-hidden="true"
                />
                {words.tag && (
                  <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-navy">
                    {words.tag}
                  </span>
                )}
                <div className="absolute inset-x-[22px] bottom-5">
                  <h3 className="text-[21px] font-bold leading-snug">{words.title}</h3>
                  {words.text && <p className="text-sm text-[#d6e2f5]">{words.text}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
