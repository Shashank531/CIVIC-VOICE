import { useRef } from "react";
import { PrimaryButton } from "@/components/PrimaryButton";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";
import { gsap, SplitText, useGSAP } from "@/lib/scrollSetup";
import { sceneState } from "@/components/three/sceneStore";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface HeroSectionProps {
  onOpenComingSoon: (payload: ComingSoonPayload) => void;
  showStaticSheet: boolean;
}

function StaticHeroSheet() {
  return (
    <figure
      aria-label="Sample complaint paper sheet"
      className="relative w-full max-w-[175px] sm:max-w-[205px] lg:max-w-[230px] xl:max-w-[260px] aspect-[3/4.24] rounded-[3px] bg-[var(--paper)] text-[var(--paper-ink)] border border-[var(--rule-strong)] shadow-[0_22px_50px_-24px_rgba(12,18,12,0.22)] p-4 sm:p-5 lg:p-6 flex flex-col justify-between select-none"
    >
      <div className="flex items-center justify-between border-b border-black/12 pb-2 text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.12em] text-black/55">
        <span>Citizen Submission</span>
        <span>Plain text</span>
      </div>

      <blockquote className="my-auto py-2 font-display text-[0.875rem] sm:text-[1rem] lg:text-[1.0625rem] leading-[1.35] tracking-[-0.015em] text-[#0c120c]">
        &ldquo;There has been no water supply in{" "}
        <span className="underline decoration-[#c20114]/65 decoration-1 underline-offset-4">
          Ward 14, Indore
        </span>{" "}
        for{" "}
        <span className="underline decoration-[#c20114]/65 decoration-1 underline-offset-4">
          6 days
        </span>
        . The main pipeline near the school is broken.&rdquo;
      </blockquote>

      <div className="space-y-1.5 border-t border-black/12 pt-2.5">
        <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-black/60">
          <span>Routing target</span>
          <span className="font-medium text-[#c20114]">Dept. 03 / 40</span>
        </div>
        <div className="h-[2px] w-full bg-black/8 overflow-hidden">
          <div className="h-full w-3/4 bg-[#c20114]" />
        </div>
      </div>
    </figure>
  );
}

export function HeroSection({
  onOpenComingSoon,
  showStaticSheet,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const supportRef = useRef<HTMLDivElement>(null);
  const footerCueRef = useRef<HTMLDivElement>(null);
  const lineLoopRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (!sectionRef.current) return;

      gsap.to(sceneState, {
        heroExit: 1,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      if (reducedMotion) return;

      let split: SplitText | undefined;
      let cancelled = false;

      document.fonts.ready.then(() => {
        if (cancelled || !headingRef.current) return;
        split = SplitText.create(headingRef.current, {
          type: "lines",
          mask: "lines",
        });

        const tl = gsap.timeline({ delay: 0.12 });
        tl.from(
          split.lines,
          {
            yPercent: 108,
            duration: 0.85,
            stagger: 0.07,
            ease: "power3.out",
            clearProps: "transform",
          },
          0,
        );

        if (supportRef.current) {
          tl.from(
            supportRef.current,
            {
              opacity: 0,
              y: 14,
              duration: 0.6,
              ease: "power2.out",
              clearProps: "transform,opacity",
            },
            0.42,
          );
        }

        if (footerCueRef.current) {
          tl.from(
            footerCueRef.current,
            {
              opacity: 0,
              duration: 0.5,
              ease: "power2.out",
              clearProps: "opacity",
            },
            0.55,
          );
        }
      });

      if (lineLoopRef.current) {
        gsap.fromTo(
          lineLoopRef.current,
          { scaleY: 0, transformOrigin: "top center", opacity: 0.9 },
          {
            scaleY: 1,
            opacity: 1,
            duration: 1.5,
            ease: "power2.inOut",
            repeat: -1,
            repeatDelay: 0.45,
          },
        );
      }

      return () => {
        cancelled = true;
        split?.revert();
      };
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-labelledby="hero-heading"
      className="relative z-10 flex min-h-[100svh] flex-col justify-between pt-[76px] md:pt-[88px] pb-4 md:pb-5"
    >
      <div className="civic-container flex flex-1 flex-col justify-between gap-4 md:gap-5">
        <div className="civic-grid items-start pt-1 md:pt-2 min-h-[250px] sm:min-h-[285px] md:min-h-[240px]">
          <div className="col-span-4 md:col-start-7 md:col-span-6 lg:col-start-8 lg:col-span-5 flex justify-center">
            {showStaticSheet ? (
              <StaticHeroSheet />
            ) : (
              <div
                aria-hidden="true"
                className="w-full max-w-[175px] sm:max-w-[205px] lg:max-w-[230px] aspect-[3/4.24]"
              />
            )}
          </div>
        </div>

        <div className="civic-grid items-end gap-y-5 pb-1">
          <div className="col-span-4 md:col-span-7 lg:col-span-8">
            <h1
              ref={headingRef}
              id="hero-heading"
              className="font-display text-[clamp(3rem,7.2vw,7.5rem)] leading-[0.95] tracking-[-0.03em] text-[var(--text)]"
              style={{
                fontVariationSettings: '"opsz" 144, "wght" 450',
              }}
            >
              <span className="block">Say it plainly.</span>
              <span className="block">
                We&apos;ll find who&apos;s{" "}
                <em className="italic font-normal text-[var(--accent)]">
                  responsible.
                </em>
              </span>
            </h1>
          </div>

          <div
            ref={supportRef}
            className="col-span-4 md:col-start-8 md:col-span-5 lg:col-start-9 lg:col-span-4 flex flex-col gap-4 pb-0.5"
          >
            <p className="text-[0.9rem] md:text-base leading-[1.52] text-[var(--muted)] max-w-[38ch]">
              Describe the problem in your own words. See which department
              handles it, how urgent it looks, how long it may take, and what
              the policy says.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
              <PrimaryButton
                onClick={() =>
                  onOpenComingSoon({
                    actionLabel: "File a complaint",
                    targetPath: "/file",
                  })
                }
                className="w-full sm:w-auto"
              >
                File a complaint
              </PrimaryButton>

              <a
                href="#how-it-works"
                className="inline-flex min-h-[40px] items-center justify-center sm:justify-start text-[0.9375rem] font-medium text-[var(--text)] underline decoration-[var(--rule-strong)] underline-offset-[6px] transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
              >
                See how it works
              </a>
            </div>
          </div>
        </div>
      </div>

      <div ref={footerCueRef} className="civic-container mt-4 md:mt-5">
        <div className="border-t border-[var(--rule)] pt-3 flex items-start justify-between gap-4 text-xs sm:text-[0.8125rem] text-[var(--muted)]">
          <span>40 departments</span>

          <div className="flex items-start gap-3 text-right">
            <span>Scroll to follow one complaint</span>
            <span
              aria-hidden="true"
              className="mt-0.5 relative inline-block h-[40px] w-px bg-[var(--rule-strong)] shrink-0 overflow-hidden"
            >
              <span
                ref={lineLoopRef}
                className="absolute inset-0 bg-[var(--accent)] block"
              />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
