import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/scrollSetup";
import { DEPARTMENTS, DEPARTMENT_COUNT } from "@/data/departments";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { cn } from "@/lib/utils";

interface SlipPreset {
  id: string;
  label: string;
  refCode: string;
  deptId: number;
  department: string;
  urgencyLabel: string;
  urgencyLevel: number;
  minDays: number;
  maxDays: number;
  expectedTime: string;
  policyPrefix: string;
  policyHighlight: string;
  policySuffix: string;
}

const SLIP_PRESETS: SlipPreset[] = [
  {
    id: "crop-insurance",
    label: "Crop insurance",
    refCode: "Ref. Agri-CI01",
    deptId: 1,
    department: "Ministry of Agriculture and Farmers Welfare",
    urgencyLabel: "High",
    urgencyLevel: 3,
    minDays: 8,
    maxDays: 30,
    expectedTime: "8 to 30 days",
    policyPrefix: "The agriculture grievance route may review ",
    policyHighlight: "a delayed crop insurance claim",
    policySuffix: ".",
  },
  {
    id: "rural-water",
    label: "Rural water",
    refCode: "Ref. JalShakti-J26",
    deptId: 26,
    department: "Ministry of Jal Shakti",
    urgencyLabel: "Medium",
    urgencyLevel: 2,
    minDays: 15,
    maxDays: 30,
    expectedTime: "15 to 30 days",
    policyPrefix: "A central drinking-water programme may review ",
    policyHighlight: "a delayed rural water scheme",
    policySuffix: ".",
  },
  {
    id: "pension",
    label: "Pension delay",
    refCode: "Ref. Pension-P58",
    deptId: 58,
    department: "Department of Pension and Pensioners Welfare",
    urgencyLabel: "Medium",
    urgencyLevel: 2,
    minDays: 15,
    maxDays: 42,
    expectedTime: "15 to 42 days",
    policyPrefix: "The pension grievance route may review ",
    policyHighlight: "a delayed pension disbursement",
    policySuffix: ".",
  },
];

function DepartmentDotRing({
  activeDeptId,
  onSelectDot,
}: {
  activeDeptId: number;
  onSelectDot: (deptId: number) => void;
}) {
  const [hoveredDeptId, setHoveredDeptId] = useState<number | null>(null);
  const count = DEPARTMENT_COUNT;
  const cx = 40;
  const cy = 40;
  const r = 31;
  const shownDept = hoveredDeptId
    ? DEPARTMENTS[hoveredDeptId - 1]
    : DEPARTMENTS[activeDeptId - 1];

  return (
    <div className="flex items-center gap-3 shrink-0">
      <div className="hidden sm:block text-right">
        <span className="block text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--muted)]">
          Dept {String(shownDept.id).padStart(2, "0")} / {DEPARTMENT_COUNT}
        </span>
        <span className="block text-xs text-[var(--text)] whitespace-nowrap">
          {hoveredDeptId ? shownDept.name : "Interactive ring"}
        </span>
      </div>
      <svg
        width="80"
        height="80"
        viewBox="0 0 80 80"
        role="img"
        aria-label={`Department ${activeDeptId} of ${DEPARTMENT_COUNT} highlighted`}
        className="shrink-0"
      >
        {Array.from({ length: count }).map((_, i) => {
          const deptId = i + 1;
          const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          const isTarget = deptId === activeDeptId;
          const isHovered = deptId === hoveredDeptId;
          return (
            <g key={deptId}>
              <circle
                cx={x}
                cy={y}
                r={isTarget || isHovered ? 3.2 : 0.9}
                fill={
                  isTarget || isHovered ? "var(--accent)" : "var(--muted)"
                }
                opacity={isTarget || isHovered ? 1 : 0.55}
                data-ring-target={isTarget ? "true" : undefined}
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setHoveredDeptId(deptId)}
                onMouseLeave={() => setHoveredDeptId(null)}
                onClick={() => onSelectDot(deptId)}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function AnswerSlipSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [customDeptId, setCustomDeptId] = useState<number | null>(null);
  const [hoverDay, setHoverDay] = useState<number | null>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  const preset = SLIP_PRESETS[selectedIndex];
  const activeDeptId = customDeptId ?? preset.deptId;
  const activeDeptName = DEPARTMENTS[activeDeptId - 1].name;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (reducedMotion) {
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useGSAP(
    () => {
      if (reducedMotion || !hasEntered || !sectionRef.current) return;

      const segments = sectionRef.current.querySelectorAll<HTMLElement>(
        "[data-urgency-seg]",
      );
      const ruler =
        sectionRef.current.querySelector<HTMLElement>("[data-day-ruler]");
      const highlight = sectionRef.current.querySelector<HTMLElement>(
        "[data-policy-highlight]",
      );
      const targetDot = sectionRef.current.querySelector<SVGCircleElement>(
        "[data-ring-target]",
      );

      const tl = gsap.timeline();

      if (targetDot) {
        tl.fromTo(
          targetDot,
          { scale: 0.4, transformOrigin: "center" },
          { scale: 1, duration: 0.45, ease: "back.out(2)" },
          0,
        );
      }

      if (segments.length) {
        tl.fromTo(
          segments,
          { scaleX: 0, transformOrigin: "left center" },
          { scaleX: 1, stagger: 0.08, duration: 0.35, ease: "power2.out" },
          0.08,
        );
      }

      if (ruler) {
        tl.fromTo(
          ruler,
          { scaleX: 0, transformOrigin: "left center" },
          { scaleX: 1, duration: 0.55, ease: "power3.out" },
          0.18,
        );
      }

      if (highlight) {
        tl.fromTo(
          highlight,
          { backgroundSize: "0% 100%" },
          { backgroundSize: "100% 100%", duration: 0.6, ease: "power2.out" },
          0.28,
        );
      }
    },
    {
      scope: sectionRef,
      dependencies: [reducedMotion, hasEntered, selectedIndex],
      revertOnUpdate: true,
    },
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
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] px-6 py-4 sm:px-9">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 text-xs text-[var(--muted)]">
                    Routing slip · {preset.refCode}
                  </span>
                  {SLIP_PRESETS.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedIndex(idx);
                        setCustomDeptId(null);
                      }}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors cursor-pointer",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                        selectedIndex === idx && customDeptId === null
                          ? "border-[var(--accent)] bg-[var(--tint)] font-medium text-[var(--text)]"
                          : "border-[var(--rule)] text-[var(--muted)] hover:border-[var(--rule-strong)] hover:text-[var(--text)]",
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
                  Sample result
                </span>
              </div>

              {/* Row 1: Department */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-8 sm:px-9 sm:py-10 border-b border-[var(--rule)] items-center">
                <div className="md:col-span-3 text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                  Department
                </div>
                <div className="md:col-span-9 flex items-center justify-between gap-6">
                  <p
                    className="font-display text-[clamp(1.625rem,3vw,2.625rem)] leading-[1.1] tracking-[-0.02em] text-[var(--text)] transition-opacity duration-200"
                    style={{ fontVariationSettings: '"opsz" 96, "wght" 460' }}
                  >
                    {customDeptId ? activeDeptName : preset.department}
                  </p>
                  <DepartmentDotRing
                    activeDeptId={activeDeptId}
                    onSelectDot={(id) => setCustomDeptId(id)}
                  />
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
                    {preset.urgencyLabel}
                  </p>
                  <div
                    className="flex items-center gap-2"
                    role="img"
                    aria-label={`Urgency level ${preset.urgencyLevel} of 4`}
                  >
                    {[1, 2, 3, 4].map((seg) => (
                      <span
                        key={seg}
                        data-urgency-seg={
                          seg <= preset.urgencyLevel ? "true" : undefined
                        }
                        className={
                          seg <= preset.urgencyLevel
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
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                    <p
                      className="font-display text-[clamp(1.5rem,2.6vw,2.25rem)] leading-[1.1] tracking-[-0.02em] text-[var(--text)]"
                      style={{ fontVariationSettings: '"opsz" 72, "wght" 460' }}
                    >
                      {preset.expectedTime}
                    </p>
                    {hoverDay !== null && (
                      <span className="font-mono text-xs text-[var(--accent)] tabular-nums">
                        Day {hoverDay} checkpoint
                      </span>
                    )}
                  </div>

                  <div
                    className="max-w-[440px] cursor-crosshair"
                    onMouseMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(
                        0,
                        Math.min(1, (e.clientX - r.left) / r.width),
                      );
                      setHoverDay(Math.round(ratio * 45));
                    }}
                    onMouseLeave={() => setHoverDay(null)}
                  >
                    <div className="relative h-5 border-b border-[var(--rule-strong)] flex items-end justify-between text-[11px] tabular-nums text-[var(--muted)] pb-1">
                      <span>0d</span>
                      <span>{preset.minDays}d</span>
                      <span>{preset.maxDays}d</span>
                      <span>45d</span>
                    </div>
                    <div className="relative h-3">
                      <div
                        data-day-ruler
                        className="absolute top-0 h-1.5 bg-[var(--accent)]"
                        style={{
                          left: `${(preset.minDays / 45) * 100}%`,
                          width: `${((preset.maxDays - preset.minDays) / 45) * 100}%`,
                        }}
                      />
                      {hoverDay !== null && (
                        <div
                          className="absolute -top-2 h-5 w-px bg-[var(--text)]"
                          style={{ left: `${(hoverDay / 45) * 100}%` }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 4: Policy */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-10 sm:px-9 sm:py-12 items-start">
                <div className="md:col-span-3 pt-1 text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                  Policy
                </div>
                <div className="md:col-span-9">
                  <p
                    className="font-display text-[clamp(1.375rem,2.3vw,2rem)] leading-[1.35] tracking-[-0.015em] text-[var(--text)] max-w-[34ch]"
                    style={{ fontVariationSettings: '"opsz" 48, "wght" 430' }}
                  >
                    {customDeptId ? (
                      <>
                        Assigned directly to{" "}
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
                          {activeDeptName}
                        </mark>
                        : {DEPARTMENTS[activeDeptId - 1].description}
                      </>
                    ) : (
                      <>
                        {preset.policyPrefix}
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
                          {preset.policyHighlight}
                        </mark>
                        {preset.policySuffix}
                      </>
                    )}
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
