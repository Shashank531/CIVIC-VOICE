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
          />
        );
      })}
    </svg>
  );
}

export function AnswerSlipSection() {
  return (
    <section
      id="answer-slip"
      aria-labelledby="answer-slip-heading"
      className="section-spacer"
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

            {/* Tall sheet-like panel */}
            <div className="border border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--text)]">
              {/* Top corner bar */}
              <div className="flex items-center justify-between border-b border-[var(--rule)] px-6 py-4 sm:px-9">
                <span className="text-xs text-[var(--muted)]">
                  Routing slip · Ref. Indore-W14
                </span>
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
                  Sample result
                </span>
              </div>

              {/* Row 1: Department (tall) */}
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

              {/* Row 2: Urgency (compact) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-6 sm:px-9 sm:py-7 border-b border-[var(--rule)] items-center">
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

              {/* Row 3: Expected time (medium + calibrated day ruler) */}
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

                  {/* Day ruler 0..45d with 8..30 range bar */}
                  <div className="max-w-[440px]" aria-hidden="true">
                    <div className="relative h-5 border-b border-[var(--rule-strong)] flex items-end justify-between text-[11px] tabular-nums text-[var(--muted)] pb-1">
                      <span>0d</span>
                      <span>8d</span>
                      <span>30d</span>
                      <span>45d</span>
                    </div>
                    <div className="relative h-3">
                      <div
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

              {/* Row 4: Policy (tallest prose + highlighter sweep) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-9 sm:px-9 sm:py-12 items-start">
                <div className="md:col-span-3 pt-1 text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                  Policy
                </div>
                <div className="md:col-span-9">
                  <p
                    className="font-display text-[clamp(1.375rem,2.3vw,2rem)] leading-[1.32] tracking-[-0.015em] text-[var(--text)] max-w-[34ch]"
                    style={{ fontVariationSettings: '"opsz" 48, "wght" 430' }}
                  >
                    The local water authority is expected to{" "}
                    <mark className="bg-[var(--tint)] text-[var(--text)] px-1 py-0.5 rounded-[2px]">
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
