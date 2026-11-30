import { IconPhone } from "@tabler/icons-react";

// Shown in place of the doctors when JafzBiz cannot give the list (or is not connected yet): the website keeps no copy
// of its own, so what a visitor gets is the number to call.
export default function DoctorsUnavailable({ t, phone }) {
  return (
    <div role="status" className="mx-auto max-w-xl rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
      <h2 className="text-xl font-bold">{t("doctors.unavailableTitle")}</h2>
      <p className="mt-2 text-muted">{t("doctors.unavailableBody")}</p>
      {phone && (
        <a
          href={`tel:${phone.replace(/[^\d+]/g, "")}`}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:brightness-90"
        >
          <IconPhone size={16} aria-hidden="true" />
          {t("doctors.callHotline", { number: phone })}
        </a>
      )}
    </div>
  );
}
