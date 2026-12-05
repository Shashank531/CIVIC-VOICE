import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/scrollSetup";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

const LINE_1 = "You file a complaint.";
const LINE_2 = "Then silence.";
const LINE_3 = "Who has it? Is it urgent? How long should you wait?";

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
      if (!words.length) return;

      gsap.fromTo(
        words,
        { opacity: 0.12 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            end: "center 38%",
            scrub: 0.45,
          },
        },
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby="problem-heading"
      className="section-spacer relative z-10 min-h-[110svh] md:min-h-[120vh] flex items-center"
    >
      <div className="civic-container">
        <div className="civic-grid">
          <div className="col-span-4 md:col-start-2 md:col-span-10">
            <h2 id="problem-heading" className="sr-only">
              The problem with filing a complaint
            </h2>
            <div
              className="font-display text-[clamp(2.125rem,4.6vw,4.25rem)] leading-[1.12] tracking-[-0.025em] max-w-[24ch]"
              style={{
                fontVariationSettings: '"opsz" 144, "wght" 430',
              }}
            >
              <p>
                <WordSpans text={LINE_1} />
              </p>
              <p className="my-12 md:my-20">
                <WordSpans text={LINE_2} accent />
              </p>
              <p>
                <WordSpans text={LINE_3} />
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
