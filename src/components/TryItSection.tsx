import { useId, useState } from "react";
import { PrimaryButton } from "@/components/PrimaryButton";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";
import { cn } from "@/lib/utils";

interface TryItSectionProps {
  onOpenComingSoon: (payload: ComingSoonPayload) => void;
}

const SAMPLE_CHIPS = [
  "No water for 6 days",
  "Fallen electric wire",
  "Pension not credited",
] as const;

export function TryItSection({ onOpenComingSoon }: TryItSectionProps) {
  const [complaintText, setComplaintText] = useState("");
  const textareaId = useId();
  const hintId = useId();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onOpenComingSoon({
      actionLabel: "Analyse complaint",
      targetPath: "/file",
      draftText: complaintText,
    });
  };

  return (
    <section
      id="try-it"
      aria-labelledby="try-it-heading"
      className="section-spacer min-h-[75vh] md:min-h-[90vh] flex items-center"
    >
      <div className="civic-container">
        <div className="civic-grid">
          <div className="col-span-4 md:col-start-2 md:col-span-10">
            <h2
              id="try-it-heading"
              className="font-display text-[clamp(2.25rem,4.8vw,4.5rem)] leading-[1.02] tracking-[-0.03em] text-[var(--text)]"
              style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
            >
              What&apos;s wrong?
            </h2>

            <form onSubmit={handleSubmit} className="mt-8 md:mt-10">
              <label htmlFor={textareaId} className="sr-only">
                Describe your complaint in plain English
              </label>
              <span id={hintId} className="sr-only">
                Type your complaint or choose one of the three sample issues
                below.
              </span>

              <textarea
                id={textareaId}
                aria-describedby={hintId}
                rows={4}
                value={complaintText}
                onChange={(e) => setComplaintText(e.target.value)}
                placeholder="Write it as you would explain it to a neighbour."
                className={cn(
                  "w-full resize-y border-y border-[var(--rule-strong)] bg-transparent py-1",
                  "font-display text-xl sm:text-2xl leading-[3rem] tracking-[-0.015em] text-[var(--text)]",
                  "placeholder:text-[var(--muted)]/75",
                  "bg-[linear-gradient(to_bottom,transparent_calc(3rem-1px),var(--rule)_calc(3rem-1px))] bg-[length:100%_3rem]",
                  "focus:outline-none focus-visible:border-[var(--accent)]",
                )}
              />

              <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div
                  className="flex flex-wrap items-center gap-2.5"
                  role="group"
                  aria-label="Sample complaints"
                >
                  {SAMPLE_CHIPS.map((chip) => {
                    const isSelected = complaintText.trim() === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setComplaintText(chip)}
                        className={cn(
                          "min-h-[40px] rounded-full border px-4 py-2 text-sm transition-all duration-150 cursor-pointer active:scale-[0.97]",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--tint)] text-[var(--text)] font-medium"
                            : "border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
                        )}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>

                <PrimaryButton type="submit" className="w-full sm:w-auto shrink-0">
                  Analyse complaint
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
