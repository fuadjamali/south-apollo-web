import HomeSectionHead, { Eyebrow } from "@/components/HomeSectionHead";
import SectionPhoto from "@/components/SectionPhoto";
import { sectionText } from "@/lib/homeContentShape";
import hallImg from "@/public/images/home/waiting-hall-patients.webp";
import elderImg from "@/public/images/home/patient-elder.webp";
import motherChildImg from "@/public/images/home/patient-mother-child.webp";
import childImg from "@/public/images/home/patient-child.webp";
import teamImg from "@/public/images/home/team-group.webp";

export const PEOPLE_PHOTOS = {
  hall: hallImg,
  face1: elderImg,
  face2: motherChildImg,
  face3: childImg,
  team: teamImg,
};

const FACES = [
  { slot: "face1", alt: "people.elderAlt" },
  { slot: "face2", alt: "people.motherChildAlt" },
  { slot: "face3", alt: "people.childAlt" },
];

// The photo row's columns for however many faces show: below lg the faces share a row under the
// waiting hall; from lg the hall (twice as wide) sits beside them.
const ROW = { 0: "", 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" };
const WITH_HALL = { 0: "lg:grid-cols-1", 1: "lg:grid-cols-[2fr_1fr]", 2: "lg:grid-cols-[2fr_1fr_1fr]", 3: "lg:grid-cols-[2fr_1fr_1fr_1fr]" };

// Home "Our patients" and "Our people": real faces from the clinic film — the waiting hall, three
// patients, then the whole team in one wide band. Admin → Patients & Team changes or hides any
// photo; a hidden one leaves no gap.
export default function HomePeople({ t, locale, content = {}, sectionMaxW, style }) {
  const text = sectionText(content, "people", locale, t);
  const photos = content.photos || {};
  const hidden = new Set(content.hidden);
  const faces = FACES.filter((face) => !hidden.has(face.slot));
  const hall = !hidden.has("hall");
  const team = !hidden.has("team");

  return (
    <section id="people" className="py-16 lg:py-[88px]" style={style}>
      <div className={`mx-auto ${sectionMaxW} px-4 sm:px-6`}>
        <HomeSectionHead eyebrow={text("eyebrow")} heading={text("heading")} />
        {(hall || faces.length > 0) && (
          <div className={`grid gap-3 lg:gap-3.5 ${ROW[faces.length]} ${hall ? WITH_HALL[faces.length] : ""}`}>
            {hall && (
              <figure className="relative col-span-full h-[190px] overflow-hidden rounded-[18px] sm:h-[240px] lg:col-span-1">
                <SectionPhoto src={photos.hall} fallback={hallImg} alt={photos.hall ? "" : t("people.hallAlt")} sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
              </figure>
            )}
            {faces.map(({ slot, alt }) => (
              <figure key={slot} className="relative h-[130px] overflow-hidden rounded-[18px] sm:h-[240px]">
                <SectionPhoto src={photos[slot]} fallback={PEOPLE_PHOTOS[slot]} alt={photos[slot] ? "" : t(alt)} sizes="(min-width: 1024px) 380px, 33vw" className="object-cover" />
              </figure>
            ))}
          </div>
        )}

        <div
          className={`relative mt-6 flex items-end overflow-hidden rounded-[28px] text-white lg:mt-8 ${
            team ? "min-h-[360px] lg:min-h-[460px]" : "bg-navy"
          }`}
        >
          {team && (
            <>
              <SectionPhoto src={photos.team} fallback={teamImg} alt={photos.team ? "" : t("people.teamAlt")} sizes="(min-width: 1280px) 1150px, 100vw" className="object-cover object-[center_35%]" />
              <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,rgb(10_31_68/0.9))]" aria-hidden="true" />
            </>
          )}
          <div className="relative max-w-3xl px-6 py-7 lg:px-12 lg:py-10">
            <Eyebrow tone="dark">{text("teamEyebrow")}</Eyebrow>
            <h2 className="mt-2.5 text-[clamp(1.75rem,3.4vw,2.5rem)] font-extrabold leading-tight tracking-tight">
              {text("teamHeading")}
            </h2>
            <p className="mt-3 text-[17px] text-[#d6e2f5]">{text("teamText")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
