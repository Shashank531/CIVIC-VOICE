import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/scrollSetup";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

function FortyDotRing() {
  const count = 40;
  const cx = 24;
  const cy = 24;
  const r = 18;
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 48 48"
      role="img"
      aria-label="Department 3 of 40 highlighted"
      className="shrink-0"
    >
      {Array.from({ length: count }).map((_, i) => {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        const isTarget = i === 2;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={isTarget ? 2.8 : 1.35}
            fill={isTarget ? "var(--accent)" : "var(--muted)"}
            opacity={isTarget ? 1 : 0.62}
            data-ring-target={isTarget ? "true" : undefined}
          />
        );
      })}
    </svg>
  );
}

export function AnswerSlipSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current) return;

      const segments = sectionRef.current.querySelectorAll<HTMLElement>(
        "[data-urgency-seg]",
      );
      const ruler = sectionRef.current.querySelector<HTMLElement>("[data-day-ruler]");
      const highlight = sectionRef.current.querySelector<HTMLElement>(
        "[data-policy-highlight]",
      );
      const targetDot = sectionRef.current.querySelector<SVGCircleElement>(
        "[data-ring-target]",
      );

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 68%",
          once: true,
        },
      });

      if (targetDot) {
        tl.from(
          targetDot,
          {
            scale: 0.4,
            transformOrigin: "center",
            duration: 0.45,
            ease: "back.out(2)",
          },
          0,
        );
      }

      if (segments.length) {
        tl.from(
          segments,
          {
            scaleX: 0,
            transformOrigin: "left center",
            stagger: 0.1,
            duration: 0.4,
            ease: "power2.out",
          },
          0.15,
        );
      }

      if (ruler) {
        tl.from(
          ruler,
          {
            scaleX: 0,
            transformOrigin: "left center",
            duration: 0.65,
            ease: "power3.out",
          },
          0.3,
        );
      }

      if (highlight) {
        tl.from(
          highlight,
          {
            backgroundSize: "0% 100%",
            duration: 0.75,
            ease: "power2.out",
          },
          0.48,
        );
      }
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      ref={sectionRef}
      id="answer-slip"
      aria-labelledby="answer-slip-heading"
      className="section-spacer relative z-10"
    >
      <div className="civic-container">
        <div className="civic-grid">
          <div className="col-span-4 md:col-start-3 md:col-span-9">
            <h2
              id="answer-slip-heading"
              className="font-display text-[clamp(2rem,4vw,3.75rem)] leading-[1.06] tracking-[-0.025em] text-[var(--text)] mb-10 md:mb-14"
              style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
            >
              One complaint in. Four answers out.
            </h2>

            <div className="border border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--text)]">
              <div className="flex items-center justify-between border-b border-[var(--rule)] px-6 py-4 sm:px-9">
                <span className="text-xs text-[var(--muted)]">
                  Routing slip · Ref. Indore-W14
                </span>
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
                  Sample result
                </span>
              </div>

              {/* Row 1: Department */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-8 sm:px-9 sm:py-11 border-b border-[var(--rule)] items-center">
                <div className="md:col-span-3 text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                  Department
                </div>
                <div className="md:col-span-9 flex items-center justify-between gap-6">
                  <p
                    className="font-display text-[clamp(1.625rem,3vw,2.625rem)] leading-[1.1] tracking-[-0.02em] text-[var(--text)]"
                    style={{ fontVariationSettings: '"opsz" 96, "wght" 460' }}
                  >
                    Water Supply &amp; Sanitation
                  </p>
                  <FortyDotRing />
                </div>
              </div>

              {/* Row 2: Urgency */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-5 sm:px-9 sm:py-6 border-b border-[var(--rule)] items-center">
                <div className="md:col-span-3 text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                  Urgency
                </div>
                <div className="md:col-span-9 flex flex-wrap items-center justify-between gap-4">
                  <p
                    className="font-display text-[clamp(1.5rem,2.6vw,2.25rem)] leading-[1.1] tracking-[-0.02em] text-[var(--accent)]"
                    style={{ fontVariationSettings: '"opsz" 72, "wght" 480' }}
                  >
                    High
                  </p>
                  <div
                    className="flex items-center gap-2"
                    role="img"
                    aria-label="Urgency level 3 of 4"
                  >
                    {[1, 2, 3, 4].map((seg) => (
                      <span
                        key={seg}
                        data-urgency-seg={seg <= 3 ? "true" : undefined}
                        className={
                          seg <= 3
                            ? "h-2.5 w-9 bg-[var(--accent)]"
                            : "h-2.5 w-9 border border-[var(--rule-strong)] bg-transparent"
                        }
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 3: Expected time */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-7 sm:px-9 sm:py-9 border-b border-[var(--rule)] items-center">
                <div className="md:col-span-3 text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                  Expected time
                </div>
                <div className="md:col-span-9 space-y-4">
                  <p
                    className="font-display text-[clamp(1.5rem,2.6vw,2.25rem)] leading-[1.1] tracking-[-0.02em] text-[var(--text)]"
                    style={{ fontVariationSettings: '"opsz" 72, "wght" 460' }}
                  >
                    8 to 30 days
                  </p>

                  <div className="max-w-[440px]" aria-hidden="true">
                    <div className="relative h-5 border-b border-[var(--rule-strong)] flex items-end justify-between text-[11px] tabular-nums text-[var(--muted)] pb-1">
                      <span>0d</span>
                      <span>8d</span>
                      <span>30d</span>
                      <span>45d</span>
                    </div>
                    <div className="relative h-3">
                      <div
                        data-day-ruler
                        className="absolute top-0 h-1.5 bg-[var(--accent)]"
                        style={{
                          left: `${(8 / 45) * 100}%`,
                          width: `${((30 - 8) / 45) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 4: Policy */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-10 sm:px-9 sm:py-14 items-start">
                <div className="md:col-span-3 pt-1 text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                  Policy
                </div>
                <div className="md:col-span-9">
                  <p
                    className="font-display text-[clamp(1.375rem,2.3vw,2rem)] leading-[1.35] tracking-[-0.015em] text-[var(--text)] max-w-[34ch]"
                    style={{ fontVariationSettings: '"opsz" 48, "wght" 430' }}
                  >
                    The local water authority is expected to{" "}
                    <mark
                      data-policy-highlight
                      className="text-[var(--text)] px-1 py-0.5 rounded-[2px] bg-no-repeat"
                      style={{
                        backgroundImage:
                          "linear-gradient(var(--tint), var(--tint))",
                        backgroundSize: "100% 100%",
                        backgroundColor: "transparent",
                      }}
                    >
                      inspect damaged mains
                    </mark>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
