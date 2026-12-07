import { useId, useRef } from "react";
import { useScroll } from "framer-motion";
import { LinePath } from "@/components/skiper/skiper19";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

export function HowItWorksSection() {
  const sampleFieldId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 0.85", "end 0.96"],
  });

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="section-spacer relative z-10 overflow-x-clip pt-8 md:pt-16 pb-20 md:pb-28 min-h-[160vh] md:min-h-[210vh] border-b border-[var(--rule)]"
    >
      {/* Background scroll-drawn red line reaching continuously to the bottom border rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex justify-center z-0"
      >
        <LinePath
          scrollYProgress={scrollYProgress}
          staticComplete={reducedMotion}
          className="h-full w-full max-w-[1280px] opacity-30 md:opacity-40"
        />
      </div>

      <div className="civic-container relative z-10">
        <h2 id="how-it-works-heading" className="sr-only">
          How Civic Voice works
        </h2>

        <div className="space-y-24 md:space-y-44">
          {/* Step 01 — Left */}
          <article className="civic-grid items-start gap-y-6">
            <div className="col-span-4 md:col-span-6">
              <p aria-hidden="true" className="outlined-numeral text-[clamp(5.5rem,12vw,10.5rem)]">
                01
              </p>
              <h3
                className="mt-2 font-display text-[clamp(2rem,3.6vw,3.25rem)] leading-[1.06] tracking-[-0.025em] text-[var(--text)]"
                style={{ fontVariationSettings: '"opsz" 144, "wght" 460' }}
              >
                Write.
              </h3>
              <p className="mt-3 text-base md:text-lg text-[var(--muted)] max-w-[34ch]">
                Describe a central-government service issue in everyday language.
              </p>

              <div className="mt-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-5 sm:p-6">
                <label
                  htmlFor={sampleFieldId}
                  className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]"
                >
                  Citizen complaint draft
                </label>
                <textarea
                  id={sampleFieldId}
                  readOnly
                  rows={3}
                  aria-label="Example plain English complaint draft"
                  value="My crop insurance claim has been pending for 45 days after crop damage in Nashik district."
                  className="mt-3 w-full resize-none border-0 border-t border-[var(--rule)] bg-transparent pt-3 font-display text-lg leading-[1.45] text-[var(--text)] focus:outline-none"
                />
              </div>
            </div>
          </article>

          {/* Step 02 — Right */}
          <article className="civic-grid items-start gap-y-6">
            <div className="col-span-4 md:col-start-6 md:col-span-7 lg:col-start-7 lg:col-span-6">
              <p aria-hidden="true" className="outlined-numeral text-[clamp(5.5rem,12vw,10.5rem)]">
                02
              </p>
              <h3
                className="mt-2 font-display text-[clamp(2rem,3.6vw,3.25rem)] leading-[1.06] tracking-[-0.025em] text-[var(--text)]"
                style={{ fontVariationSettings: '"opsz" 144, "wght" 460' }}
              >
                Analyse.
              </h3>
              <p className="mt-3 text-base md:text-lg text-[var(--muted)] max-w-[36ch]">
                NLP identifies the issue, place, dates and named organizations.
              </p>

              <div className="mt-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                  Extracted signals
                </p>
                <p className="font-display text-lg sm:text-xl leading-[1.65] text-[var(--text)]">
                  <span className="border-b-2 border-[var(--accent)] pb-0.5">
                    Crop insurance claim &hellip; pending
                  </span>{" "}
                  outside the{" "}
                  <span className="border-b-2 border-[var(--text)] pb-0.5">
                    Nashik district
                  </span>{" "}
                  <span className="border-b-2 border-[var(--muted)] pb-0.5">
                    for 45 days
                  </span>
                  .
                </p>
                <div className="flex flex-wrap gap-3 pt-2 border-t border-[var(--rule)] text-xs text-[var(--muted)]">
                  <span>
                    <strong className="font-medium text-[var(--accent)]">Problem:</strong>{" "}
                    Crop insurance claim
                  </span>
                  <span>
                    <strong className="font-medium text-[var(--text)]">Place:</strong>{" "}
                    Nashik district
                  </span>
                  <span>
                    <strong className="font-medium text-[var(--text)]">Delay:</strong>{" "}
                    45 days
                  </span>
                </div>
                <p className="border-t border-[var(--rule)] pt-3 text-xs leading-relaxed text-[var(--muted)]">
                  Text features combine word patterns with POS and named-entity signals.
                </p>
              </div>
            </div>
          </article>

          {/* Step 03 — Left */}
          <article className="civic-grid items-start gap-y-6">
            <div className="col-span-4 md:col-span-6">
              <p aria-hidden="true" className="outlined-numeral text-[clamp(5.5rem,12vw,10.5rem)]">
                03
              </p>
              <h3
                className="mt-2 font-display text-[clamp(2rem,3.6vw,3.25rem)] leading-[1.06] tracking-[-0.025em] text-[var(--text)]"
                style={{ fontVariationSettings: '"opsz" 144, "wght" 460' }}
              >
                Know.
              </h3>
              <p className="mt-3 text-base md:text-lg text-[var(--muted)] max-w-[34ch]">
                The planned pipeline uses three classifiers for the route, urgency and resolution band; policy text adds context.
              </p>

              <div className="mt-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-5 sm:p-6">
                <dl className="divide-y divide-[var(--rule)] text-sm">
                  <div className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                      Department
                    </dt>
                    <dd className="font-display text-base sm:text-lg text-[var(--accent)] text-right">
                      Ministry of Agriculture and Farmers Welfare
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                      Urgency
                    </dt>
                    <dd className="font-medium text-[var(--text)] text-right">
                      Medium
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                      Expected time
                    </dt>
                    <dd className="font-medium text-[var(--text)] text-right">
                      15 to 30 days
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
