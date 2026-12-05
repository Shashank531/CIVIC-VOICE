import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/scrollSetup";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

const LINE_1 = "You file a complaint.";
const LINE_2 = "Then silence.";
const LINE_3 = "Who has it? Is it urgent? How long should you wait?";

const SILENCE_LOG = [
  { day: "Day 01", note: "Submitted in plain text" },
  { day: "Day 04", note: "No department assigned" },
  { day: "Day 09", note: "Priority unknown" },
  { day: "Day 14", note: "Still waiting for a reply" },
];

function WordSpans({ text, accent = false }: { text: string; accent?: boolean }) {
  return (
    <>
      {text.split(" ").map((word, idx, arr) => (
        <span key={`${word}-${idx}`}>
          <span
            data-problem-word
            className={
              accent
                ? "inline-block text-[var(--accent)]"
                : "inline-block text-[var(--text)]"
            }
          >
            {word}
          </span>
          {idx < arr.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

export function ProblemSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current) return;
      const words = sectionRef.current.querySelectorAll<HTMLElement>(
        "[data-problem-word]",
      );
      const logRows = sectionRef.current.querySelectorAll<HTMLElement>(
        "[data-silence-step]",
      );
      const lineFill = sectionRef.current.querySelector<HTMLElement>(
        "[data-silence-stem]",
      );

      if (words.length) {
        gsap.fromTo(
          words,
          { opacity: 0.14 },
          {
            opacity: 1,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 75%",
              end: "center 40%",
              scrub: 0.55,
            },
          },
        );
      }

      if (logRows.length) {
        gsap.fromTo(
          logRows,
          { opacity: 0.18, x: 8 },
          {
            opacity: 1,
            x: 0,
            stagger: 0.25,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 70%",
              end: "center 35%",
              scrub: 0.55,
            },
          },
        );
      }

      if (lineFill) {
        gsap.fromTo(
          lineFill,
          { scaleY: 0, transformOrigin: "top center" },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 70%",
              end: "center 35%",
              scrub: 0.55,
            },
          },
        );
      }
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby="problem-heading"
      className="section-spacer relative z-10 min-h-[85svh] md:min-h-[96vh] flex items-center py-12"
    >
      <div className="civic-container">
        <div className="civic-grid items-center gap-y-12">
          <div className="col-span-4 md:col-start-1 md:col-span-7">
            <h2 id="problem-heading" className="sr-only">
              The problem with filing a complaint
            </h2>
            <div
              className="font-display text-[clamp(2.125rem,4.4vw,4.1rem)] leading-[1.12] tracking-[-0.025em] max-w-[20ch]"
              style={{
                fontVariationSettings: '"opsz" 144, "wght" 430',
              }}
            >
              <p>
                <WordSpans text={LINE_1} />
              </p>
              <p className="my-10 md:my-14">
                <WordSpans text={LINE_2} accent />
              </p>
              <p>
                <WordSpans text={LINE_3} />
              </p>
            </div>
          </div>

          {/* Quiet editorial waiting log filling the right balance column */}
          <div className="col-span-4 md:col-start-9 md:col-span-4">
            <div className="relative pl-6 border-l border-[var(--rule)]">
              <span
                data-silence-stem
                aria-hidden="true"
                className="absolute -left-px top-0 bottom-0 w-px bg-[var(--accent)]"
              />
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)] mb-5">
                Without routing
              </p>
              <ol className="space-y-5">
                {SILENCE_LOG.map((entry, idx) => (
                  <li
                    key={entry.day}
                    data-silence-step
                    className="relative flex items-baseline justify-between gap-4 border-b border-[var(--rule)] pb-3.5 last:border-b-0 last:pb-0"
                  >
                    <span
                      aria-hidden="true"
                      className={
                        idx === SILENCE_LOG.length - 1
                          ? "absolute -left-[27.5px] top-1.5 h-2 w-2 rounded-full bg-[var(--accent)]"
                          : "absolute -left-[26.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--rule-strong)]"
                      }
                    />
                    <span className="font-mono text-xs tabular-nums text-[var(--accent)] shrink-0">
                      {entry.day}
                    </span>
                    <span className="text-sm text-[var(--muted)] text-right">
                      {entry.note}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
