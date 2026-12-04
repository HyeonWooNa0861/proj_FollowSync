"use client";

import { useRef } from "react";
import Guide from "./Guide";
import { useSettings } from "../settings/SettingsContext";
import { useOverlayDialog } from "../layout/useOverlayDialog";

export default function GuideModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings } = useSettings();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const isKorean = settings.language === "ko";

  useOverlayDialog({
    open,
    onClose,
    dialogRef,
    initialFocusRef: closeButtonRef,
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center overflow-y-auto bg-black/40 p-3 backdrop-blur-md sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        id="guide-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
        className="relative mx-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-background shadow-xl sm:max-h-[calc(100dvh-3rem)]"
      >
        <div className="flex min-h-14 shrink-0 items-center justify-between border-b border-[var(--card-border)] px-4 sm:px-5">
          <h2 id="guide-title" className="text-base font-semibold">
            {isKorean ? "사용 가이드" : "Guide"}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-lg px-3 text-sm text-[var(--muted-fg)] hover:bg-muted hover:text-[var(--fg)]"
          >
            {isKorean ? "닫기" : "Close"}
          </button>
        </div>
        <div className="min-h-0 overflow-hidden p-3 sm:p-5">
          <Guide totalSteps={11} />
        </div>
      </div>
    </div>
  );
}
