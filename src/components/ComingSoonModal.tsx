import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

export interface ComingSoonPayload {
  actionLabel: string;
  targetPath: string;
  draftText?: string;
}

interface ComingSoonModalProps {
  payload: ComingSoonPayload | null;
  onClose: () => void;
}

export function ComingSoonModal({ payload, onClose }: ComingSoonModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (payload) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [payload]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    // Light dismiss fallback for browsers without native closedby="any"
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      aria-describedby={descId}
      className="civic-dialog m-auto w-[calc(100%-2rem)] max-w-[480px] rounded-2xl border border-[var(--rule-strong)] bg-[var(--surface)] p-6 md:p-8 text-[var(--text)] shadow-xl"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--rule)] pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
            {payload?.targetPath ?? "/coming-soon"}
          </p>
          <h1
            id={titleId}
            className="mt-1 font-display text-2xl md:text-3xl font-medium tracking-[-0.02em] text-[var(--text)]"
          >
            Coming soon
          </h1>
        </div>
        <form method="dialog">
          <button
            type="submit"
            aria-label="Close dialog"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rule)] text-[var(--text)] transition-colors hover:bg-[var(--tint)]/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      <div id={descId} className="mt-5 space-y-4 text-[0.9375rem] leading-relaxed text-[var(--muted)]">
        <p>
          <span className="font-medium text-[var(--text)]">
            {payload?.actionLabel ?? "This page"}
          </span>{" "}
          is not built yet. This student prototype currently covers only the
          Civic Voice landing page.
        </p>

        {payload?.draftText && payload.draftText.trim().length > 0 && (
          <div className="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--muted)]">
              Complaint carried to {payload.targetPath}
            </p>
            <p className="mt-2 font-display text-base text-[var(--text)] leading-snug">
              &ldquo;{payload.draftText.trim()}&rdquo;
            </p>
          </div>
        )}
      </div>

      <form method="dialog" className="mt-6 flex justify-end">
        <button
          type="submit"
          autoFocus
          className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[var(--rule-strong)] px-5 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--tint)]/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Back to page
        </button>
      </form>
    </dialog>
  );
}
