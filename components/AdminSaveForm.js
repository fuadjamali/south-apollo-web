"use client";

import { useActionState } from "react";

// A form for one admin save: runs the server action and shows its answer under the button.
export default function AdminSaveForm({ action, submitLabel = "Save", className = "", children }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
        >
          {pending ? "Saving..." : submitLabel}
        </button>
        {state?.success && <p role="status" className="text-sm text-green-600 dark:text-green-400">{state.success}</p>}
        {state?.error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
      </div>
    </form>
  );
}
