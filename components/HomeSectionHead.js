import { IconArrowRight } from "@tabler/icons-react";

// The small uppercase label above a home section heading, with a short red dash before it.
export function Eyebrow({ children, tone = "light", className = "" }) {
  return (
    <p
      className={`inline-flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.08em] before:h-0.5 before:w-[22px] before:bg-accent ${
        tone === "dark" ? "text-[#8fbaff]" : "text-primary"
      } ${className}`}
    >
      {children}
    </p>
  );
}

// A home section's heading row: eyebrow, heading and lead on the left, an optional "see all"
// link on the right (below them on phones).
export default function HomeSectionHead({ eyebrow, heading, lead, linkHref, linkLabel }) {
  return (
    <div className="mb-9 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="max-w-2xl">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {heading && (
          <h2 className="mt-2.5 text-[clamp(1.75rem,3.4vw,2.5rem)] font-extrabold leading-tight tracking-tight">
            {heading}
          </h2>
        )}
        {lead && <p className="mt-3 text-[17px] text-muted">{lead}</p>}
      </div>
      {linkHref && linkLabel && (
        <a href={linkHref} className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline">
          {linkLabel}
          <IconArrowRight size={18} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
