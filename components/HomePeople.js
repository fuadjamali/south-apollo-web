import Image from "next/image";
import HomeSectionHead, { Eyebrow } from "@/components/HomeSectionHead";
import hallImg from "@/public/images/home/waiting-hall-patients.webp";
import elderImg from "@/public/images/home/patient-elder.webp";
import motherChildImg from "@/public/images/home/patient-mother-child.webp";
import childImg from "@/public/images/home/patient-child.webp";
import teamImg from "@/public/images/home/team-group.webp";

const FACES = [
  { image: elderImg, alt: "people.elderAlt" },
  { image: motherChildImg, alt: "people.motherChildAlt" },
  { image: childImg, alt: "people.childAlt" },
];

// Home "Our patients" and "Our people": real faces from the clinic film — the waiting hall, three
// patients, then the whole team in one wide band. Feature Config → "Our patients & team photos".
export default function HomePeople({ t, sectionMaxW, style }) {
  return (
    <section id="people" className="py-16 lg:py-[88px]" style={style}>
      <div className={`mx-auto ${sectionMaxW} px-4 sm:px-6`}>
        <HomeSectionHead eyebrow={t("people.eyebrow")} heading={t("people.heading")} />
        <div className="grid grid-cols-3 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:gap-3.5">
          <figure className="relative col-span-3 h-[190px] overflow-hidden rounded-[18px] sm:h-[240px] lg:col-span-1">
            <Image src={hallImg} alt={t("people.hallAlt")} fill placeholder="blur" sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
          </figure>
          {FACES.map(({ image, alt }) => (
            <figure key={alt} className="relative h-[130px] overflow-hidden rounded-[18px] sm:h-[240px]">
              <Image src={image} alt={t(alt)} fill placeholder="blur" sizes="(min-width: 1024px) 240px, 33vw" className="object-cover" />
            </figure>
          ))}
        </div>

        <div className="relative mt-6 flex min-h-[360px] items-end overflow-hidden rounded-[28px] text-white lg:mt-8 lg:min-h-[460px]">
          <Image src={teamImg} alt={t("people.teamAlt")} fill placeholder="blur" sizes="(min-width: 1280px) 1150px, 100vw" className="object-cover object-[center_35%]" />
          <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,rgb(10_31_68/0.9))]" aria-hidden="true" />
          <div className="relative max-w-3xl px-6 py-7 lg:px-12 lg:py-10">
            <Eyebrow tone="dark">{t("people.teamEyebrow")}</Eyebrow>
            <h2 className="mt-2.5 text-[clamp(1.75rem,3.4vw,2.5rem)] font-extrabold leading-tight tracking-tight">
              {t("people.teamHeading")}
            </h2>
            <p className="mt-3 text-[17px] text-[#d6e2f5]">{t("people.teamText")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
