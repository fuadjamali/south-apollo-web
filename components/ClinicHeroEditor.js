// Admin → Hero, when the clinic design is on: its words, two photos, the film and the quick links.
import AdminSaveForm from "@/components/AdminSaveForm";
import { AdminCard, PhotoCard, SectionTextCard } from "@/components/HomeContentEditor";
import { HERO_PHOTOS } from "@/components/HomeHero";
import { saveHeroOptionsAction } from "@/app/admin/(protected)/home-content/actions";
import { PHOTO_SLOTS, QUICK_LINKS } from "@/lib/homeContentShape";

const checkbox = "h-4 w-4 rounded border-border";

export default function ClinicHeroEditor({ data }) {
  const film = data.film !== false;
  return (
    <div className="mt-6 grid gap-5">
      <SectionTextCard section="hero" data={data} />
      <AdminCard
        title="Photos"
        hint="On computers the clinic film plays over the main picture. Switch the film off below to show your own picture there."
      >
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {Object.entries(PHOTO_SLOTS.hero).map(([slot, label]) => (
            <PhotoCard key={slot} section="hero" slot={slot} label={label} data={data} original={HERO_PHOTOS[slot]} />
          ))}
        </div>
      </AdminCard>
      <AdminCard title="Film and quick links">
        <AdminSaveForm action={saveHeroOptionsAction} className="mt-3">
          <label className="flex items-center gap-2 text-sm font-medium text-foreground">
            <input key={String(film)} type="checkbox" name="film" defaultChecked={film} className={checkbox} />
            Play the clinic film on computers
          </label>
          <fieldset className="mt-4">
            <legend className="text-sm font-medium text-foreground">Quick link boxes under the hero</legend>
            {Object.entries(QUICK_LINKS).map(([key, label]) => {
              const on = !data.hiddenLinks?.includes(key);
              return (
                <label key={key} className="mt-2 flex items-center gap-2 text-sm text-foreground">
                  <input key={String(on)} type="checkbox" name={`link.${key}`} defaultChecked={on} className={checkbox} />
                  {label}
                </label>
              );
            })}
          </fieldset>
        </AdminSaveForm>
      </AdminCard>
    </div>
  );
}
