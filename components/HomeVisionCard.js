import { IconChevronDown } from "@tabler/icons-react";
import { Eyebrow } from "@/components/HomeSectionHead";
import SectionPhoto from "@/components/SectionPhoto";
import riverImg from "@/public/images/home/aerial-barishal-river.webp";

function blocks(body) {
  return (body || "")
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);
}

// Home "Vision & Mission" as one navy card: the heading, the first paragraph, and the rest of the
// admin's text (Admin → Vision & Mission) folded away behind "Read our full vision", so the home
// page shows the idea in a few lines instead of the whole document. The photo is the one uploaded
// there, or Barishal and the river from the clinic film.
export default function HomeVisionCard({ id, data, eyebrow, t, sectionMaxW, style }) {
  const [first, ...rest] = blocks(data.body);
  return (
    <section id={id} className="py-10 lg:py-14" style={style}>
      <div className={`mx-auto ${sectionMaxW} px-4 sm:px-6`}>
        <div className="grid overflow-hidden rounded-[28px] bg-navy text-white lg:grid-cols-[1.1fr_1fr]">
          <div className="px-6 py-8 sm:px-10 lg:p-14">
            <Eyebrow tone="dark">{eyebrow}</Eyebrow>
            {data.heading && (
              <h2 className="mt-2.5 text-[clamp(1.75rem,3.4vw,2.5rem)] font-extrabold leading-tight tracking-tight">
                {data.heading}
              </h2>
            )}
            {first && <p className="mt-4 whitespace-pre-line leading-relaxed text-[#c3d0e8]">{first}</p>}
            {rest.length > 0 && (
              <details className="group mt-6">
                <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full bg-accent px-6 py-3 text-[15px] font-bold text-accent-foreground hover:brightness-95 [&::-webkit-details-marker]:hidden">
                  {t("vision.readMore")}
                  <IconChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="mt-6 space-y-4 leading-relaxed text-[#c3d0e8]">
                  {rest.map((block, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {block}
                    </p>
                  ))}
                </div>
              </details>
            )}
          </div>
          <div className="relative min-h-[240px] lg:min-h-full">
            <SectionPhoto src={data.image} fallback={riverImg} alt={data.image ? data.heading || "" : t("vision.photoAlt")} sizes="(min-width: 1024px) 540px, 100vw" className="object-cover" />
          </div>
        </div>
      </div>
    </section>
  );
}
