const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

export default function StatForm({ action, stat, submitLabel }) {
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-foreground">Value</label>
        <input
          type="text"
          name="value"
          required
          defaultValue={stat?.value}
          placeholder="500+"
          className={fieldClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Label</label>
        <input
          type="text"
          name="label"
          required
          defaultValue={stat?.label}
          placeholder="Happy customers"
          className={fieldClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">
          <span lang="bn">বাংলা</span> value (optional)
        </label>
        <input
          type="text"
          name="valueBn"
          lang="bn"
          defaultValue={stat?.translations?.bn?.value || ""}
          placeholder="Empty shows the same number"
          className={fieldClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">
          <span lang="bn">বাংলা</span> label (optional)
        </label>
        <input
          type="text"
          name="labelBn"
          lang="bn"
          defaultValue={stat?.translations?.bn?.label || ""}
          placeholder="Empty shows the English label"
          className={fieldClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Display order</label>
        <input
          type="number"
          name="displayOrder"
          defaultValue={stat?.display_order ?? 0}
          className={fieldClass}
        />
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          {submitLabel}
        </button>
        <a
          href="/admin/stats"
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-alt"
        >
          Cancel
        </a>
      </div>
    </form>
  );
}
