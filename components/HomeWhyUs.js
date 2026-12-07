import { IconBarcode, IconMicroscope, IconReceipt, IconUsers } from "@tabler/icons-react";
import { Eyebrow } from "@/components/HomeSectionHead";
import SectionPhoto from "@/components/SectionPhoto";
import { sectionText } from "@/lib/homeContentShape";
import handoverImg from "@/public/images/home/report-handover.webp";
import barcodeImg from "@/public/images/home/barcode-scan.webp";

export const WHY_US_PHOTOS = { first: handoverImg, second: barcodeImg };

const POINTS = [
  { key: "barcode", Icon: IconBarcode },
  { key: "equipment", Icon: IconMicroscope },
  { key: "prices", Icon: IconReceipt },
  { key: "comfort", Icon: IconUsers },
];

// Home "Why South Apollo": two photos and four short reasons, in place of a long block of text.
// The full story stays in About Us. Text and photos: Admin → Why Us.
export default function HomeWhyUs({ t, locale, content = {}, sectionMaxW, style }) {
  const text = sectionText(content, "whyUs", locale, t);
  const photos = content.photos || {};
  return (
    <section id="why-us" className="bg-surface-alt py-16 lg:py-[88px]" style={style}>
      <div className={`mx-auto grid ${sectionMaxW} items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16`}>
        <div className="grid grid-cols-2 gap-4">
          <div className="relative mt-6 aspect-[3/4] overflow-hidden rounded-[18px] lg:mt-12">
            <SectionPhoto src={photos.first} fallback={handoverImg} alt={photos.first ? "" : t("why.handoverAlt")} sizes="(min-width: 1024px) 280px, 50vw" className="object-cover" />
          </div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-[18px]">
            <SectionPhoto src={photos.second} fallback={barcodeImg} alt={photos.second ? "" : t("why.barcodeAlt")} sizes="(min-width: 1024px) 280px, 50vw" className="object-cover" />
          </div>
        </div>
        <div>
          <Eyebrow>{text("eyebrow")}</Eyebrow>
          <h2 className="mt-2.5 text-[clamp(1.75rem,3.4vw,2.5rem)] font-extrabold leading-tight tracking-tight">
            {text("heading")}
          </h2>
          <p className="mt-3 text-[17px] text-muted">{text("lead")}</p>
          <ul className="mt-8 grid gap-6">
            {POINTS.map(({ key, Icon }) => (
              <li key={key} className="flex gap-4">
                <span className="grid h-[50px] w-[50px] shrink-0 place-items-center rounded-[14px] bg-primary/10 text-primary">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <span>
                  <b className="block text-[17px]">{text(key)}</b>
                  <span className="text-[15px] text-muted">{text(`${key}Text`)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
