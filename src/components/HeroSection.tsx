import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart3 } from "lucide-react";
import { GitHubIcon } from "@/components/GitHubIcon";
import { PrimaryButton } from "@/components/PrimaryButton";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";
import { gsap, SplitText, useGSAP } from "@/lib/scrollSetup";
import { sceneState } from "@/components/three/sceneStore";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { DEPARTMENT_COUNT } from "@/data/departments";

interface HeroSectionProps {
  onOpenComingSoon: (payload: ComingSoonPayload) => void;
  showStaticSheet: boolean;
}

function StaticHeroSheet() {
  return (
    <figure
      aria-label="Sample complaint paper sheet"
      className="relative w-full max-w-[175px] sm:max-w-[205px] lg:max-w-[260px] aspect-[3/4.24] rounded-[3px] bg-[var(--paper)] text-[var(--paper-ink)] border border-[var(--rule-strong)] shadow-[0_22px_50px_-24px_rgba(12,18,12,0.22)] p-4 sm:p-5 lg:p-6 flex flex-col justify-between select-none"
    >
      <div className="flex items-center justify-between border-b border-black/12 pb-2 text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.12em] text-black/55">
        <span>Citizen Submission</span>
        <span>Plain text</span>
      </div>

      <blockquote className="my-auto py-2 font-display text-[0.875rem] sm:text-[1rem] lg:text-[1.0625rem] leading-[1.35] tracking-[-0.015em] text-[#0c120c]">
        &ldquo;My crop insurance claim has been pending for 45 days after crop damage in{" "}
        <span className="underline decoration-[#c20114]/65 decoration-1 underline-offset-4">
          Nashik
        </span>
        .&rdquo;
      </blockquote>

      <div className="space-y-1.5 border-t border-black/12 pt-2.5">
        <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-black/60">
          <span>Routing target</span>
          <span className="font-medium text-[#c20114]">
            Dept. 01 / {DEPARTMENT_COUNT}
          </span>
        </div>
        <div className="h-[2px] w-full bg-black/8 overflow-hidden">
          <div className="h-full w-3/4 bg-[#c20114]" />
        </div>
      </div>
    </figure>
  );
}

/**
 * Hero layout:
 * - Desktop: Minimalist asymmetric balance — Headline + Support + CTAs cleanly in the upper-left / left column (eliminating the empty top-left void), 3D paper sheet balanced on the right.
 * - Mobile: Sheet in the top 42%, headline + support + full-width button below.
 */
export function HeroSection({
  onOpenComingSoon: _onOpenComingSoon,
  showStaticSheet,
}: HeroSectionProps) {
  const navigate = useNavigate();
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

        const tl = gsap.timeline({ delay: 0.1 });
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
            0.38,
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
            0.52,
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
      className="relative z-10 flex min-h-[100svh] flex-col justify-between pt-[84px] md:pt-[104px] pb-4 md:pb-6"
    >
      <div className="civic-container flex flex-1 flex-col justify-center">
        <div className="civic-grid items-center gap-y-6">
          {/* Mobile top sheet slot; Desktop right slot (cols 8-12) */}
          <div className="col-span-4 md:col-start-8 md:col-span-5 md:order-2 flex justify-center md:justify-end">
            {showStaticSheet ? (
              <StaticHeroSheet />
            ) : (
              <div
                aria-hidden="true"
                className="w-full max-w-[175px] sm:max-w-[205px] lg:max-w-[260px] aspect-[3/4.24]"
              />
            )}
          </div>

          {/* Minimalist upper/left editorial stack (cols 1-7) */}
          <div className="col-span-4 md:col-start-1 md:col-span-7 md:order-1 flex flex-col gap-6 md:gap-8">
            <h1
              ref={headingRef}
              id="hero-heading"
              className="font-display text-[clamp(3rem,6.6vw,6.8rem)] leading-[0.95] tracking-[-0.03em] text-[var(--text)]"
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

            <div
              ref={supportRef}
              className="flex flex-col gap-5 max-w-[44ch]"
            >
              <p className="text-[0.9375rem] md:text-base leading-[1.58] text-[var(--muted)]">
                Describe a central-government service complaint in your own
                words. See the likely ministry or department, urgency, expected
                resolution window, and a plain-language policy summary.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-3.5">
                <PrimaryButton
                  onClick={() => navigate("/file")}
                  className="w-full sm:w-auto"
                >
                  File a complaint
                </PrimaryButton>

                <Link
                  to="/analytics"
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-5 py-2.5 text-[0.9375rem] font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
                >
                  <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Benchmarks</span>
                </Link>

                <a
                  href="https://github.com/Shashank531/CIVIC-VOICE"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-5 py-2.5 text-[0.9375rem] font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
                >
                  <GitHubIcon className="h-4 w-4 shrink-0" />
                  <span>GitHub</span>
                </a>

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
      </div>

      <div ref={footerCueRef} className="civic-container mt-4 md:mt-6">
        <div className="border-t border-[var(--rule)] pt-3.5 flex items-start justify-between gap-4 text-xs sm:text-[0.8125rem] text-[var(--muted)]">
          <span>{DEPARTMENT_COUNT} central routes</span>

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
