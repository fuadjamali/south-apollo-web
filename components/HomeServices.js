import Image from "next/image";
import HomeSectionHead from "@/components/HomeSectionHead";
import ctImg from "@/public/images/home/ct-patient-technologist.webp";
import labImg from "@/public/images/home/lab-wide-team.webp";
import xrayImg from "@/public/images/home/xray-patient.webp";
import echoImg from "@/public/images/home/echo-elderly-patient.webp";
import microImg from "@/public/images/home/pipetting-technician.webp";
import sampleImg from "@/public/images/home/blood-sample-collection.webp";

// Pictures from the clinic's own film (December 2026), one per main service.
const SERVICES = [
  { key: "ct", tag: "tagImaging", image: ctImg },
  { key: "lab", tag: "tagLab", image: labImg },
  { key: "xray", tag: "tagImaging", image: xrayImg },
  { key: "echo", tag: "tagImaging", image: echoImg },
  { key: "micro", tag: "tagLab", image: microImg },
  { key: "sample", tag: "tagCare", image: sampleImg },
];

// Home "Diagnostics": what the clinic does, shown with its own rooms and staff rather than
// words alone. Feature Config → "Diagnostics photo tiles" switches it off.
export default function HomeServices({ t, galleryEnabled, sectionMaxW, style }) {
  return (
    <section id="services" className="py-16 lg:py-[88px]" style={style}>
      <div className={`mx-auto ${sectionMaxW} px-4 sm:px-6`}>
        <HomeSectionHead
          eyebrow={t("services.eyebrow")}
          heading={t("services.heading")}
          lead={t("services.lead")}
          linkHref={galleryEnabled ? "/gallery" : null}
          linkLabel={t("services.seeClinic")}
        />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-[22px]">
          {SERVICES.map(({ key, tag, image }) => (
            <li
              key={key}
              className="group relative isolate aspect-[16/10] overflow-hidden rounded-[18px] text-white sm:aspect-[4/3]"
            >
              <Image
                src={image}
                alt=""
                fill
                placeholder="blur"
                sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
                className="-z-20 object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span
                className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_35%,rgb(10_31_68/0.88))]"
                aria-hidden="true"
              />
              <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-navy">
                {t(`services.${tag}`)}
              </span>
              <div className="absolute inset-x-[22px] bottom-5">
                <h3 className="text-[21px] font-bold leading-snug">{t(`services.${key}`)}</h3>
                <p className="text-sm text-[#d6e2f5]">{t(`services.${key}Text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
