import { useState } from "react";
import { cn } from "@/lib/utils";

interface Chapter {
  numeral: string;
  title: string;
  body: string;
}

const CHAPTERS: Chapter[] = [
  {
    numeral: "01",
    title: "We read it.",
    body: "Your words are broken down and the filler is set aside.",
  },
  {
    numeral: "02",
    title: "We find the details.",
    body: "Places, dates and numbers are picked out.",
  },
  {
    numeral: "03",
    title: "We route it.",
    body: "Your complaint is matched against 40 departments.",
  },
  {
    numeral: "04",
    title: "You get an answer.",
    body: "Department, urgency, time and policy, together.",
  },
];

function ChapterVisual({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="rounded-lg border border-[var(--rule-strong)] bg-[var(--paper)] text-[var(--paper-ink)] p-6 sm:p-8">
        <p className="font-display text-xl sm:text-2xl leading-[1.5] tracking-[-0.015em]">
          <span className="opacity-25">There has been no </span>
          <span className="font-medium opacity-100 underline decoration-[#c20114]/60 underline-offset-4">
            water
          </span>
          <span className="opacity-25"> supply in </span>
          <span className="font-medium opacity-100 underline decoration-[#c20114]/60 underline-offset-4">
            Ward 14, Indore
          </span>
          <span className="opacity-25"> for </span>
          <span className="font-medium opacity-100 underline decoration-[#c20114]/60 underline-offset-4">
            6 days
          </span>
          <span className="opacity-25">. The main </span>
          <span className="font-medium opacity-100 underline decoration-[#c20114]/60 underline-offset-4">
            pipeline
          </span>
          <span className="opacity-25"> near the school is broken.</span>
        </p>
      </div>
    );
  }

  if (index === 1) {
    const clusters = [
      { label: "Place", tokens: "Ward 14, Indore" },
      { label: "Time", tokens: "6 days" },
      { label: "Problem", tokens: "water · pipeline" },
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
    const total = 40;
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
          aria-label="40 department markers on a tilted ring with complaint stream routing to department 3"
        >
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            stroke="var(--rule)"
            strokeWidth="1"
            fill="none"
          />
          {Array.from({ length: total }).map((_, i) => {
            const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
            const x = cx + Math.cos(angle) * rx;
            const y = cy + Math.sin(angle) * ry;
            const isTarget = i === 2;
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
          <text
            x={cx}
            y={cy + 68}
            textAnchor="middle"
            className="fill-[var(--muted)] text-[10px]"
          >
            Cluster signal → Dept 03 · Water Supply &amp; Sanitation
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {[
        { label: "Department", value: "Water Supply & Sanitation", accent: true },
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

/**
 * Section 3: Follow one complaint.
 * Stage 1 renders all 4 chapters in a static editorial narrative with working left progress rail
 * and "Skip the story" anchor. This layout also acts as the reduced-motion / no-WebGL fallback.
 */
export function StorySection() {
  const [activeChapter, setActiveChapter] = useState(0);

  return (
    <section
      id="follow-complaint"
      aria-labelledby="story-heading"
      className="section-spacer"
    >
      <div className="civic-container">
        {/* Section header + skip link */}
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
              className="inline-flex min-h-[40px] items-center text-sm font-medium text-[var(--muted)] underline decoration-[var(--rule-strong)] underline-offset-4 transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
            >
              Skip the story
            </a>
          </div>
        </div>

        {/* Left 4-part rail + sequential static chapters */}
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
                      "group flex items-center gap-3 py-1.5 pr-3 text-xs font-medium tracking-[0.08em] transition-colors",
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
                  <ChapterVisual index={idx} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
