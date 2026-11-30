"use client";

import { useEffect, useRef } from "react";
import { IconChevronLeft, IconX } from "@tabler/icons-react";
import { useT } from "@/components/LocaleContext";

// A panel from the bottom of a phone screen, in the middle of a wider one. A modal <dialog>, so the browser keeps the focus inside it, Escape (and
// Android's Back) closes it, and the page behind cannot be used. Mounted only while open.
export default function BottomSheet({ title, onClose, onBack, children }) {
  const t = useT();
  const ref = useRef(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    const scroll = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = scroll;
      if (dialog.open) dialog.close();
    };
  }, []);

  // A new step in the same panel starts at its top.
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [title]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // A tap on the shaded page outside the panel closes it.
      onClick={(e) => e.target === ref.current && onClose()}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-hidden rounded-t-3xl border-0 bg-surface p-0 text-foreground backdrop:bg-black/50 md:top-0 md:m-auto md:h-fit md:w-[32rem] md:rounded-3xl md:shadow-2xl"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center gap-2 px-4 pb-2 pt-4">
          {onBack && (
            <button type="button" onClick={onBack} aria-label={t("doctors.phone.back")} className="cursor-pointer rounded-xl border border-border p-2 hover:bg-surface-alt">
              <IconChevronLeft size={18} />
            </button>
          )}
          <h2 className="mr-auto min-w-0 text-base font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t("doctors.phone.close")} className="cursor-pointer rounded-xl border border-border p-2 hover:bg-surface-alt">
            <IconX size={18} />
          </button>
        </div>
        <div ref={bodyRef} className="overflow-y-auto overscroll-contain px-4 pb-6">
          {children}
        </div>
      </div>
    </dialog>
  );
}
