import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/scrollSetup";
import { sceneState, setCanvasActive } from "@/components/three/sceneStore";
import { cn } from "@/lib/utils";
import { DEPARTMENT_COUNT } from "@/data/departments";

interface Chapter {
  numeral: string;
  title: string;
  body: string;
  targetProgress: number;
}

const CHAPTERS: Chapter[] = [
  {
    numeral: "01",
    title: "We read it.",
    body: "Your words are broken down and the filler is set aside.",
    targetProgress: 0.1,
  },
  {
    numeral: "02",
    title: "We find the details.",
    body: "Places, dates and numbers are picked out.",
    targetProgress: 0.43,
  },
  {
    numeral: "03",
    title: "We route it.",
    body: `Your complaint is matched to one of ${DEPARTMENT_COUNT} documented central routes.`,
    targetProgress: 0.62,
  },
  {
    numeral: "04",
    title: "You get an answer.",
    body: "Department, urgency, time and policy, together.",
    targetProgress: 0.79,
  },
];

const RING_LABELS = [
  { key: "Department", value: "Ministry of Agriculture and Farmers Welfare", accent: true },
  { key: "Urgency", value: "High", accent: true },
  { key: "Expected time", value: "8 to 30 days", accent: false },
  { key: "Policy", value: "Policy found", accent: false },
];

interface StorySectionProps {
  enable3D: boolean;
  onJumpTo?: (target: string | number) => void;
}

function StaticChapterVisual({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="rounded-lg border border-[var(--rule-strong)] bg-[var(--paper)] text-[var(--paper-ink)] p-6 sm:p-8">
        <p className="font-display text-xl sm:text-2xl leading-[1.5] tracking-[-0.015em]">
          <span className="opacity-25">My </span>
          <span className="font-medium opacity-100 underline decoration-[#c20114]/60 underline-offset-4">
            crop insurance claim
          </span>
          <span className="opacity-25"> has been pending for </span>
          <span className="font-medium opacity-100 underline decoration-[#c20114]/60 underline-offset-4">
            45 days
          </span>
          <span className="opacity-25"> after crop damage in </span>
          <span className="font-medium opacity-100 underline decoration-[#c20114]/60 underline-offset-4">
            Nashik district
          </span>
          <span className="opacity-25">.</span>
        </p>
      </div>
    );
  }

  if (index === 1) {
    const clusters = [
      { label: "Place", tokens: "Nashik district" },
      { label: "Time", tokens: "45 days" },
      { label: "Problem", tokens: "crop insurance claim" },
    ];
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {clusters.map((cluster) => (
          <div
            key={cluster.label}
            className="border-t-2 border-[var(--accent)] bg-[var(--surface)] px-5 py-5 border-x border-b border-x-[var(--rule)] border-b-[var(--rule)]"
          >
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              {cluster.label}
            </p>
            <p className="mt-3 font-display text-xl sm:text-[1.35rem] leading-snug text-[var(--text)]">
              {cluster.tokens}
            </p>
          </div>
        ))}
      </div>
    );
  }

  if (index === 2) {
    const total = DEPARTMENT_COUNT;
    const cx = 180;
    const cy = 96;
    const rx = 148;
    const ry = 66;
    return (
      <div className="rounded-lg border border-[var(--rule)] bg-[var(--surface)] p-5 sm:p-6">
        <svg
          viewBox="0 0 360 192"
          className="w-full h-auto max-h-[210px]"
          role="img"
          aria-label={`${DEPARTMENT_COUNT} central routes on a tilted ring, highlighting the Ministry of Agriculture and Farmers Welfare`}
        >
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} stroke="var(--rule)" strokeWidth="1" fill="none" />
          {Array.from({ length: total }).map((_, i) => {
            const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
            const x = cx + Math.cos(angle) * rx;
            const y = cy + Math.sin(angle) * ry;
            const isTarget = i === 0;
            return (
              <g key={i}>
                {isTarget && (
                  <path
                    d={`M ${cx} ${cy + 50} Q ${cx + 22} ${cy - 4} ${x} ${y}`}
                    stroke="var(--accent)"
                    strokeWidth="2"
                    fill="none"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isTarget ? 5.5 : 2.5}
                  fill={isTarget ? "var(--accent)" : "var(--muted)"}
                  opacity={isTarget ? 1 : 0.48}
                />
              </g>
            );
          })}
          <circle cx={cx} cy={cy + 50} r="4" fill="var(--text)" />
          <text x={cx} y={cy + 68} textAnchor="middle" className="fill-[var(--muted)] text-[10px]">
            Cluster signal → Dept 01 · Agriculture
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {[
        { label: "Department", value: "Ministry of Agriculture and Farmers Welfare", accent: true },
        { label: "Urgency", value: "High", accent: false },
        { label: "Expected time", value: "8 to 30 days", accent: false },
        { label: "Policy", value: "Policy found", accent: false },
      ].map((item) => (
        <div
          key={item.label}
          className="flex items-baseline justify-between gap-4 border-b border-[var(--rule)] bg-[var(--surface)] px-4 py-3.5"
        >
          <span className="text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
            {item.label}
          </span>
          <span
            className={cn(
              "font-display text-base sm:text-lg text-right",
              item.accent ? "text-[var(--accent)]" : "text-[var(--text)]",
            )}
          >
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}

function StaticFallbackStory({
  onJumpTo,
}: {
  onJumpTo?: (target: string | number) => void;
}) {
  const [activeChapter, setActiveChapter] = useState(0);

  return (
    <section
      id="follow-complaint"
      aria-labelledby="story-heading"
      className="section-spacer relative z-10"
    >
      <div className="civic-container">
        <div className="civic-grid items-end border-b border-[var(--rule)] pb-6 mb-12 md:mb-16 gap-y-4">
          <div className="col-span-4 md:col-span-8">
            <h2
              id="story-heading"
              className="font-display text-[clamp(2rem,3.8vw,3.5rem)] leading-[1.05] tracking-[-0.025em] text-[var(--text)]"
              style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
            >
              Follow one complaint
            </h2>
          </div>
          <div className="col-span-4 md:col-span-4 md:text-right">
            <a
              href="#answer-slip"
              onClick={(e) => {
                if (onJumpTo) {
                  e.preventDefault();
                  onJumpTo("#answer-slip");
                }
              }}
              className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--muted)] underline decoration-[var(--rule-strong)] underline-offset-4 transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
            >
              Skip the story
            </a>
          </div>
        </div>

        <div className="civic-grid items-start gap-y-10">
          <aside className="col-span-4 md:col-span-2 md:sticky md:top-24">
            <nav aria-label="Complaint story chapters" className="flex md:flex-col gap-2">
              {CHAPTERS.map((chapter, idx) => {
                const isActive = activeChapter === idx;
                return (
                  <a
                    key={chapter.numeral}
                    href={`#story-chapter-${chapter.numeral}`}
                    onClick={() => setActiveChapter(idx)}
                    aria-current={isActive ? "step" : undefined}
                    className={cn(
                      "group flex min-h-11 items-center gap-3 py-1.5 pr-3 text-xs font-medium tracking-[0.08em] transition-colors",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm",
                      isActive ? "text-[var(--accent)]" : "text-[var(--muted)] hover:text-[var(--text)]",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "block h-5 w-[2px] transition-colors",
                        isActive ? "bg-[var(--accent)]" : "bg-[var(--rule-strong)]",
                      )}
                    />
                    <span>{chapter.numeral}</span>
                  </a>
                );
              })}
            </nav>
          </aside>

          <div className="col-span-4 md:col-span-10 space-y-12 md:space-y-16">
            {CHAPTERS.map((chapter, idx) => (
              <article
                key={chapter.numeral}
                id={`story-chapter-${chapter.numeral}`}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start border-b border-[var(--rule)] pb-12 last:border-b-0 last:pb-0"
              >
                <div className="lg:col-span-5 max-w-[360px]">
                  <span className="text-xs font-medium tracking-[0.12em] text-[var(--accent)]">
                    {chapter.numeral}
                  </span>
                  <h3
                    className="mt-2 font-display text-2xl sm:text-[1.875rem] leading-[1.12] tracking-[-0.02em] text-[var(--text)]"
                    style={{ fontVariationSettings: '"opsz" 72, "wght" 460' }}
                  >
                    {chapter.title}
                  </h3>
                  <p className="mt-3 text-[0.9375rem] leading-[1.55] text-[var(--muted)]">
                    {chapter.body}
                  </p>
                </div>

                <div className="lg:col-span-7">
                  <StaticChapterVisual index={idx} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function StorySection({ enable3D, onJumpTo }: StorySectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const pinnedRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const storyProgressRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);

  useGSAP(
    () => {
      if (!enable3D || !sectionRef.current || !pinnedRef.current) return;

      ScrollTrigger.create({
        trigger: sectionRef.current,
        pin: pinnedRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          sceneState.storyProgress = p;
          if (storyProgressRef.current) {
            storyProgressRef.current.style.width = `${Math.round(p * 100)}%`;
          }

          const next = p < 0.28 ? 0 : p < 0.52 ? 1 : p < 0.72 ? 2 : 3;
          setActiveChapter((prev) => (prev !== next ? next : prev));
        },
      });

      gsap.fromTo(
        sceneState,
        { storyBlend: 0 },
        {
          storyBlend: 1,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 85%",
            end: "top top",
            scrub: true,
          },
        },
      );

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top bottom",
        end: "bottom 75%",
        onLeave: () => {
          setCanvasActive(false);
        },
        onEnterBack: () => {
          setCanvasActive(true);
        },
      });
    },
    { scope: sectionRef, dependencies: [enable3D] },
  );

  useEffect(() => {
    if (!enable3D) return;
    const onScroll = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      setCanvasActive(rect.bottom > window.innerHeight * 0.76);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [enable3D]);

  useEffect(() => {
    if (!enable3D) return;
    let rafId = 0;
    let isVisible = false;
    const smoothPos = Array.from({ length: 4 }, () => ({ x: 0, y: 0, init: false }));

    const updateLabels = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      for (let i = 0; i < 4; i++) {
        const el = labelRefs.current[i];
        const slot = sceneState.labels[i];
        if (!el || !slot) continue;
        if (!slot.visible) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          smoothPos[i].init = false;
        } else {
          const clampedX = Math.max(
            vw < 768 ? 16 : 430,
            Math.min(vw - 235, slot.x),
          );
          const clampedY = Math.max(
            78,
            Math.min(vw < 768 ? vh * 0.52 : vh - 72, slot.y - 22),
          );
          if (!smoothPos[i].init) {
            smoothPos[i].x = clampedX;
            smoothPos[i].y = clampedY;
            smoothPos[i].init = true;
          } else {
            smoothPos[i].x += (clampedX - smoothPos[i].x) * 0.25;
            smoothPos[i].y += (clampedY - smoothPos[i].y) * 0.25;
          }
          el.style.opacity = "1";
          el.style.transform = `translate3d(${smoothPos[i].x.toFixed(1)}px, ${smoothPos[i].y.toFixed(1)}px, 0)`;
        }
      }
      rafId = requestAnimationFrame(updateLabels);
    };

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible && !rafId) {
        rafId = requestAnimationFrame(updateLabels);
      } else if (!isVisible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    if (sectionRef.current) observer.observe(sectionRef.current);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enable3D]);

  if (!enable3D) {
    return <StaticFallbackStory onJumpTo={onJumpTo} />;
  }

  const jumpToChapter = (targetProgress: number) => {
    if (!sectionRef.current) return;
    const sectionTop = sectionRef.current.offsetTop;
    const scrollable = Math.max(
      1,
      sectionRef.current.offsetHeight - window.innerHeight,
    );
    const destY = sectionTop + scrollable * targetProgress;
    if (onJumpTo) {
      onJumpTo(destY);
    } else {
      window.scrollTo({ top: destY, behavior: "smooth" });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="follow-complaint"
      aria-labelledby="story-heading-3d"
      className="section-spacer relative z-10 h-[350vh] md:h-[500vh]"
    >
      <div
        ref={pinnedRef}
        className="relative h-[100svh] w-full overflow-hidden"
      >
        <h2 id="story-heading-3d" className="sr-only">
          Follow one complaint
        </h2>

        {/* Projected 4 hairline labels joining Marker #1 (.72 - .86) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
        >
          {RING_LABELS.map((item, idx) => (
            <div
              key={item.key}
              ref={(el) => {
                labelRefs.current[idx] = el;
              }}
              style={{ opacity: 0 }}
              className="absolute top-0 left-0 border border-[var(--rule-strong)] border-l-2 border-l-[var(--accent)] bg-[var(--surface)]/98 px-3.5 py-2 shadow-sm transition-opacity duration-300"
            >
              <span className="block text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                {item.key}
              </span>
              <span
                className={cn(
                  "block font-display text-sm leading-tight mt-0.5",
                  item.accent ? "text-[var(--accent)]" : "text-[var(--text)]",
                )}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>

        {/* Left 4-part clickable progress rail (Desktop) */}
        <aside className="hidden md:flex absolute left-6 lg:left-8 top-1/2 -translate-y-1/2 z-20 flex-col gap-3">
          <nav aria-label="Story chapters" className="flex flex-col gap-2.5">
            {CHAPTERS.map((ch, idx) => {
              const isActive = activeChapter === idx;
              const isPast = idx < activeChapter;
              return (
                <button
                  key={ch.numeral}
                  type="button"
                  onClick={() => jumpToChapter(ch.targetProgress)}
                  aria-label={`Chapter ${ch.numeral}: ${ch.title}`}
                  aria-current={isActive ? "step" : undefined}
                  className="group flex min-h-11 min-w-11 items-center gap-2.5 py-1 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                >
                  <span
                    className={cn(
                      "block w-[2px] transition-all duration-300",
                      isActive
                        ? "h-8 bg-[var(--accent)]"
                        : isPast
                          ? "h-5 bg-[var(--text)]/55"
                          : "h-4 bg-[var(--rule-strong)] group-hover:bg-[var(--text)]",
                    )}
                  />
                  <span
                    className={cn(
                      "text-[11px] font-medium tracking-[0.1em] tabular-nums transition-colors",
                      isActive
                        ? "text-[var(--accent)]"
                        : "text-[var(--muted)] group-hover:text-[var(--text)]",
                    )}
                  >
                    {ch.numeral}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Smooth layered chapter text stack (zero overlap with 3D subject) */}
        <div className="civic-container relative z-20 h-full flex flex-col justify-end md:justify-center pb-6 md:pb-0">
          <div className="md:hidden h-[56%]" aria-hidden="true" />

          <div className="w-full md:ml-10 lg:ml-12 md:w-[360px] bg-[var(--bg)]/88 md:bg-transparent backdrop-blur-xs md:backdrop-blur-none border-t md:border-t-0 border-[var(--rule)] pt-4 md:pt-0">
            <div className="flex md:hidden items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                {CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.numeral}
                    type="button"
                    onClick={() => jumpToChapter(ch.targetProgress)}
                    aria-label={`Chapter ${ch.numeral}: ${ch.title}`}
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 before:block before:h-1.5 before:rounded-full before:content-[''] before:transition-all",
                      activeChapter === idx
                        ? "before:w-8 before:bg-[var(--accent)]"
                        : "before:w-4 before:bg-[var(--rule-strong)]",
                    )}
                  />
                ))}
              </div>
              <a
                href="#answer-slip"
                onClick={(e) => {
                  if (onJumpTo) {
                    e.preventDefault();
                    onJumpTo("#answer-slip");
                  }
                }}
                className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--muted)] underline underline-offset-4"
              >
                Skip the story
              </a>
            </div>

            {/* Layered chapter crossfade (no abrupt pop) */}
            <div className="relative min-h-[145px] md:min-h-[175px]">
              {CHAPTERS.map((ch, idx) => {
                const isActive = idx === activeChapter;
                return (
                  <div
                    key={ch.numeral}
                    aria-hidden={!isActive}
                    className={cn(
                      "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      isActive
                        ? "relative opacity-100 translate-y-0"
                        : "pointer-events-none absolute inset-0 opacity-0 translate-y-3",
                    )}
                  >
                    <span className="text-xs font-medium tracking-[0.14em] text-[var(--accent)] tabular-nums">
                      {ch.numeral} / 04
                    </span>

                    <h3
                      className="mt-2 font-display text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.08] tracking-[-0.025em] text-[var(--text)]"
                      style={{ fontVariationSettings: '"opsz" 96, "wght" 460' }}
                    >
                      {ch.title}
                    </h3>

                    <p className="mt-3 text-[0.9375rem] md:text-base leading-[1.55] text-[var(--muted)] max-w-[32ch]">
                      {ch.body}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 hidden md:flex items-center justify-between gap-4 border-t border-[var(--rule)] pt-4">
              <div className="h-px flex-1 bg-[var(--rule)] overflow-hidden">
                <div
                  ref={storyProgressRef}
                  className="h-full bg-[var(--accent)] transition-[width] duration-150 ease-out"
                  style={{ width: "0%" }}
                />
              </div>

              <a
                href="#answer-slip"
                onClick={(e) => {
                  if (onJumpTo) {
                    e.preventDefault();
                    onJumpTo("#answer-slip");
                  }
                }}
                className="text-xs font-medium text-[var(--muted)] underline decoration-[var(--rule-strong)] underline-offset-4 transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm whitespace-nowrap"
              >
                Skip the story
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
