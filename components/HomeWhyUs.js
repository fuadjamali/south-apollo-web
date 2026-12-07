import Image from "next/image";
import { IconBarcode, IconMicroscope, IconReceipt, IconUsers } from "@tabler/icons-react";
import { Eyebrow } from "@/components/HomeSectionHead";
import handoverImg from "@/public/images/home/report-handover.webp";
import barcodeImg from "@/public/images/home/barcode-scan.webp";

const POINTS = [
  { key: "barcode", Icon: IconBarcode },
  { key: "equipment", Icon: IconMicroscope },
  { key: "prices", Icon: IconReceipt },
  { key: "comfort", Icon: IconUsers },
];

// Home "Why South Apollo": two photos and four short reasons, in place of a long block of text.
// The full story stays in About Us (admin-edited). Feature Config → "Why South Apollo".
export default function HomeWhyUs({ t, sectionMaxW, style }) {
  return (
    <section id="why-us" className="bg-surface-alt py-16 lg:py-[88px]" style={style}>
      <div className={`mx-auto grid ${sectionMaxW} items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16`}>
        <div className="grid grid-cols-2 gap-4">
          <div className="relative mt-6 aspect-[3/4] overflow-hidden rounded-[18px] lg:mt-12">
            <Image src={handoverImg} alt={t("why.handoverAlt")} fill placeholder="blur" sizes="(min-width: 1024px) 280px, 50vw" className="object-cover" />
          </div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-[18px]">
            <Image src={barcodeImg} alt={t("why.barcodeAlt")} fill placeholder="blur" sizes="(min-width: 1024px) 280px, 50vw" className="object-cover" />
          </div>
        </div>
        <div>
          <Eyebrow>{t("why.eyebrow")}</Eyebrow>
          <h2 className="mt-2.5 text-[clamp(1.75rem,3.4vw,2.5rem)] font-extrabold leading-tight tracking-tight">
            {t("why.heading")}
          </h2>
          <p className="mt-3 text-[17px] text-muted">{t("why.lead")}</p>
          <ul className="mt-8 grid gap-6">
            {POINTS.map(({ key, Icon }) => (
              <li key={key} className="flex gap-4">
                <span className="grid h-[50px] w-[50px] shrink-0 place-items-center rounded-[14px] bg-primary/10 text-primary">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <span>
                  <b className="block text-[17px]">{t(`why.${key}`)}</b>
                  <span className="text-[15px] text-muted">{t(`why.${key}Text`)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
