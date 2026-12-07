import AdminSaveForm from "@/components/AdminSaveForm";
import DeleteButton from "@/components/DeleteButton";
import ImageFileInput from "@/components/ImageFileInput";
import { AdminCard, AdminScreen, LanguagePair, SectionTextCard } from "@/components/HomeContentEditor";
import { SERVICE_PHOTOS } from "@/components/HomeServices";
import { getHomeContent } from "@/lib/homeContent";
import { MAX_TILES, TILE_FIELDS, tilesOf, tileIsShown, tileText } from "@/lib/homeContentShape";
import { makeT, translate } from "@/lib/i18n/translate";
import {
  addTileAction,
  moveTileAction,
  removeTileAction,
  restoreTilesAction,
  saveTileAction,
} from "../home-content/actions";

export const dynamic = "force-dynamic";

const smallButton =
  "rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-alt disabled:opacity-40";
const LABELS = { title: "Name", text: "One line about it", tag: "Small tag" };
const KEYS = {
  title: (tile) => `services.${tile.builtin}`,
  text: (tile) => `services.${tile.builtin}Text`,
  tag: (tile) => `services.${tile.tagKey}`,
};

function Tile({ tile, index, count }) {
  const original = SERVICE_PHOTOS[tile.builtin];
  const name = tileText(tile, "en", makeT("en")).title || "New tile";
  const waiting = !tile.hidden && !tileIsShown(tile);
  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-foreground">
          {index + 1}. {name}
          {tile.hidden && <span className="ml-2 text-xs font-medium text-muted">Hidden</span>}
        </h3>
        <div className="flex gap-2">
          {["up", "down"].map((step) => (
            <form key={step} action={moveTileAction}>
              <input type="hidden" name="id" value={tile.id} />
              <input type="hidden" name="step" value={step} />
              <button
                type="submit"
                aria-label={`Move ${name} ${step}`}
                disabled={step === "up" ? index === 0 : index === count - 1}
                className={smallButton}
              >
                {step === "up" ? "↑" : "↓"}
              </button>
            </form>
          ))}
          <form action={removeTileAction}>
            <input type="hidden" name="id" value={tile.id} />
            <DeleteButton
              confirmMessage={`Remove the “${name}” tile?`}
              className={`${smallButton} text-red-600 dark:text-red-400`}
            >
              Remove
            </DeleteButton>
          </form>
        </div>
      </div>
      {waiting && (
        <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
          Not on the website yet: it needs a name and a photo.
        </p>
      )}

      <AdminSaveForm action={saveTileAction} className="mt-2" submitLabel="Save tile">
        <input type="hidden" name="id" value={tile.id} />
        <ImageFileInput
          key={tile.photo || "original"}
          name="photoFile"
          label="Photo"
          currentImage={tile.photo || original?.src}
          previewClassName="mt-2 h-32 w-48 rounded-lg border border-border object-cover"
          helpText={tile.photo ? "Your photo." : original ? "The original photo." : "Needed."}
        />
        {tile.photo && original && (
          <label className="mt-2 flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" name="useOriginal" className="h-4 w-4 rounded border-border" />
            Go back to the original photo
          </label>
        )}
        {TILE_FIELDS.map((field) => (
          <LanguagePair
            key={field}
            label={LABELS[field]}
            name={(locale) => `${field}.${locale}`}
            values={tile[field]}
            hints={
              tile.builtin
                ? { en: translate("en", KEYS[field](tile)), bn: translate("bn", KEYS[field](tile)) }
                : undefined
            }
          />
        ))}
        <label className="mt-3 flex items-center gap-2 text-sm font-medium text-foreground">
          <input key={String(!tile.hidden)} type="checkbox" name="show" defaultChecked={!tile.hidden} className="h-4 w-4 rounded border-border" />
          Show on the website
        </label>
      </AdminSaveForm>
    </div>
  );
}

export default async function AdminDiagnosticsPage() {
  const { services } = await getHomeContent();
  const tiles = tilesOf(services);
  return (
    <AdminScreen title="Diagnostics" intro="The home page's photo tiles of what the clinic does.">
      <SectionTextCard section="services" data={services} />
      <AdminCard title="Tiles" hint={`Up to ${MAX_TILES}. Each tile saves on its own; moving and removing apply at once.`}>
        <div className="mt-4 grid gap-4">
          {tiles.map((tile, index) => (
            <Tile key={tile.id} tile={tile} index={index} count={tiles.length} />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <form action={addTileAction}>
            <button type="submit" disabled={tiles.length >= MAX_TILES} className={smallButton}>
              + Add tile
            </button>
          </form>
          <form action={restoreTilesAction}>
            <DeleteButton
              confirmMessage="Restore the six original tiles? Added tiles and uploaded tile photos will be deleted."
              className={smallButton}
            >
              Restore the six original tiles
            </DeleteButton>
          </form>
        </div>
      </AdminCard>
    </AdminScreen>
  );
}
