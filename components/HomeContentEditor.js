// Shared parts of the admin screens for the built-in home sections (lib/homeContentShape.js):
// English and Bangla boxes that show the built-in text as a hint, and one card per photo.
import AdminSaveForm from "@/components/AdminSaveForm";
import ImageFileInput from "@/components/ImageFileInput";
import { savePhotoAction, saveSectionTextAction } from "@/app/admin/(protected)/home-content/actions";
import { LOCALES, TEXT_FIELDS, ownText } from "@/lib/homeContentShape";
import { translate } from "@/lib/i18n/translate";

export const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

const LANGUAGE = { en: "English", bn: "বাংলা" };

export function AdminCard({ title, hint, children }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-6 shadow-sm">
      {title && <h2 className="text-base font-bold text-foreground">{title}</h2>}
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      {children}
    </section>
  );
}

export function AdminScreen({ title, intro, children }) {
  return (
    <div className="grid w-full max-w-4xl gap-5 px-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted">{intro}</p>
      </div>
      {children}
    </div>
  );
}

// One row of boxes, English beside Bangla. `name(locale)` is the input's name.
export function LanguagePair({ label, name, values, hints, rows = 1 }) {
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {LOCALES.map((locale) => {
        const props = {
          name: name(locale),
          lang: locale,
          defaultValue: values?.[locale] || "",
          placeholder: hints?.[locale] || "",
          className: fieldClass,
        };
        return (
          <label key={locale} className="block text-sm font-medium text-foreground">
            {label} <span className="font-normal text-muted">({LANGUAGE[locale]})</span>
            {rows > 1 ? <textarea rows={rows} {...props} /> : <input type="text" {...props} />}
          </label>
        );
      })}
    </div>
  );
}

export function SectionTextCard({ section, data }) {
  return (
    <AdminCard title="Text" hint="An empty box shows the original text (in grey). Each language is separate.">
      <AdminSaveForm action={saveSectionTextAction} submitLabel="Save text">
        <input type="hidden" name="section" value={section} />
        {Object.entries(TEXT_FIELDS[section]).map(([field, [label, key, rows]]) => (
          <LanguagePair
            key={field}
            label={label}
            rows={rows}
            name={(locale) => `text.${field}.${locale}`}
            values={{ en: ownText(data, field, "en"), bn: ownText(data, field, "bn") }}
            hints={{ en: translate("en", key), bn: translate("bn", key) }}
          />
        ))}
      </AdminSaveForm>
    </AdminCard>
  );
}

const previewClass = "mt-2 h-32 w-full rounded-lg border border-border object-cover";

// One photo with its own Save. `original` is the built-in picture's static import.
export function PhotoCard({ section, slot, label, data, original, canHide = false }) {
  const uploaded = data.photos?.[slot];
  const shown = !data.hidden?.includes(slot);
  return (
    <AdminSaveForm action={savePhotoAction} className="rounded-lg border border-border p-4">
      <input type="hidden" name="section" value={section} />
      <input type="hidden" name="slot" value={slot} />
      <ImageFileInput
        key={uploaded || "original"}
        name="photoFile"
        label={label}
        currentImage={uploaded || original.src}
        previewClassName={previewClass}
        helpText={uploaded ? "Your photo." : "The original photo."}
      />
      {uploaded && (
        <label className="mt-2 flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" name="useOriginal" className="h-4 w-4 rounded border-border" />
          Go back to the original photo
        </label>
      )}
      {canHide && (
        <label className="mt-2 flex items-center gap-2 text-sm font-medium text-foreground">
          <input key={String(shown)} type="checkbox" name="show" defaultChecked={shown} className="h-4 w-4 rounded border-border" />
          Show on the website
        </label>
      )}
    </AdminSaveForm>
  );
}
