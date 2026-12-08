import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUpRight, Pause, Play } from "lucide-react";
import {
  DEPARTMENTS,
  DEPARTMENT_COUNT,
  type Department,
} from "@/data/departments";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";
import { gsap, scrollVelocityStore } from "@/lib/scrollSetup";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { cn } from "@/lib/utils";

interface DepartmentsSectionProps {
  onOpenComingSoon: (payload: ComingSoonPayload) => void;
  onTryDepartment?: (dept: Department) => void;
}

const ROW_SPLIT = Math.ceil(DEPARTMENTS.length / 2);
const ROW_ONE = DEPARTMENTS.slice(0, ROW_SPLIT);
const ROW_TWO = DEPARTMENTS.slice(ROW_SPLIT);

export function DepartmentsSection({
  onOpenComingSoon: _onOpenComingSoon,
  onTryDepartment,
}: DepartmentsSectionProps) {
  const navigate = useNavigate();
  const [activeDept, setActiveDept] = useState<Department>(DEPARTMENTS[2]);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [pausedRow, setPausedRow] = useState<number | null>(null);
  const [userPaused, setUserPaused] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const track1Ref = useRef<HTMLDivElement>(null);
  const track2Ref = useRef<HTMLDivElement>(null);

  const reducedMotion = usePrefersReducedMotion();
  const pausedRowRef = useRef<number | null>(null);
  const userPausedRef = useRef(false);

  useEffect(() => {
    pausedRowRef.current = pausedRow;
  }, [pausedRow]);

  useEffect(() => {
    userPausedRef.current = userPaused;
  }, [userPaused]);

  // Slow, calm, velocity-smoothed dual marquees
  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    let offset1 = 0;
    let offset2 = -50;
    let smoothSpeed1 = 1;
    let smoothSpeed2 = 1;
    let smoothVelocity = 0;
    let isVisible = false;

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.01 },
    );
    observer.observe(sectionRef.current);

    const tick = (_time: number, deltaMs: number) => {
      if (!isVisible) return;
      const dt = Math.min(deltaMs, 50) / 1000;
      const damp = 1 - Math.exp(-5 * dt);

      // Gentle scroll velocity smoothing (no jerky spikes)
      const targetVel = Math.min(1.4, Math.abs(scrollVelocityStore.velocity) * 0.025);
      smoothVelocity += (targetVel - smoothVelocity) * damp;
      const basePctPerSec = 0.28 * (1 + smoothVelocity);

      const target1 = userPausedRef.current || pausedRowRef.current === 1 ? 0 : 1;
      const target2 = userPausedRef.current || pausedRowRef.current === 2 ? 0 : 1;
      smoothSpeed1 += (target1 - smoothSpeed1) * damp;
      smoothSpeed2 += (target2 - smoothSpeed2) * damp;

      if (track1Ref.current && smoothSpeed1 > 0.002) {
        offset1 -= basePctPerSec * smoothSpeed1 * dt;
        if (offset1 <= -50) offset1 += 50;
        track1Ref.current.style.transform = `translate3d(${offset1.toFixed(4)}%, 0, 0)`;
      }

      if (track2Ref.current && smoothSpeed2 > 0.002) {
        offset2 += basePctPerSec * smoothSpeed2 * dt;
        if (offset2 >= 0) offset2 -= 50;
        track2Ref.current.style.transform = `translate3d(${offset2.toFixed(4)}%, 0, 0)`;
      }
    };

    gsap.ticker.add(tick);
    return () => {
      observer.disconnect();
      gsap.ticker.remove(tick);
    };
  }, [reducedMotion]);

  const renderGroup = (
    items: Department[],
    rowIndex: number,
    isDuplicate: boolean,
  ) => (
    <ul
      aria-hidden={isDuplicate || undefined}
      className="flex shrink-0 items-baseline gap-6 sm:gap-10 pr-6 sm:pr-10"
    >
      {items.map((dept) => {
        const isHovered = hoveredId === dept.id;
        const isDimmed = hoveredId !== null && !isHovered;
        const isSelected = activeDept.id === dept.id;

        return (
          <li
            key={`${rowIndex}-${isDuplicate ? "dup" : "main"}-${dept.id}`}
            className="shrink-0 flex items-baseline gap-6 sm:gap-10"
          >
            <button
              type="button"
              tabIndex={isDuplicate ? -1 : 0}
              onMouseEnter={() => {
                setHoveredId(dept.id);
                setPausedRow(rowIndex);
                setActiveDept(dept);
              }}
              onMouseLeave={() => {
                setHoveredId(null);
                setPausedRow(null);
              }}
              onFocus={() => {
                setHoveredId(dept.id);
                setPausedRow(rowIndex);
                setActiveDept(dept);
              }}
              onBlur={() => {
                setHoveredId(null);
                setPausedRow(null);
              }}
              onClick={() => setActiveDept(dept)}
              className={cn(
                "text-left font-display text-[clamp(2rem,5vw,4.75rem)] leading-[1.08] tracking-[-0.025em] whitespace-nowrap transition-all duration-300 cursor-pointer",
                "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm",
                isDimmed ? "opacity-25" : "opacity-100",
                isHovered || isSelected
                  ? "text-[var(--accent)]"
                  : "text-[var(--text)]",
              )}
              style={{ fontVariationSettings: '"opsz" 144, "wght" 430' }}
            >
              <span className="mr-2 align-super font-sans text-xs font-medium tracking-[0.06em] text-[var(--muted)] tabular-nums">
                {String(dept.id).padStart(2, "0")}
              </span>
              {dept.name}
            </button>
            <span
              aria-hidden="true"
              className="font-display text-[clamp(1.5rem,3vw,3rem)] text-[var(--rule-strong)] select-none"
            >
              /
            </span>
          </li>
        );
      })}
    </ul>
  );

  return (
    <section
      ref={sectionRef}
      id="departments"
      aria-labelledby="departments-heading"
      className="section-spacer relative z-10 min-h-[75vh] md:min-h-[85vh] flex flex-col justify-center overflow-x-clip"
    >
      <div className="civic-container mb-8 md:mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--rule)] pb-5">
        <div>
          <h2
            id="departments-heading"
            className="font-display text-2xl sm:text-3xl tracking-[-0.02em] text-[var(--text)]"
            style={{ fontVariationSettings: '"opsz" 72, "wght" 450' }}
          >
            {DEPARTMENT_COUNT} central routes
          </h2>
          <p className="mt-1.5 max-w-[58ch] text-xs sm:text-sm text-[var(--muted)]">
            Ministries, departments and offices in the project reference list.
            State and Union Territory services are not included.
          </p>
        </div>

        <div className="flex items-center gap-4">
          {!reducedMotion && (
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? "Play department scroll" : "Pause department scroll"}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--rule-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              {userPaused ? (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Play</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate("/departments")}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--text)] underline decoration-[var(--rule-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
          >
            <span>See all {DEPARTMENT_COUNT}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Dual slow opposite-direction marquee tracks */}
      <div className="space-y-4 sm:space-y-6 border-y border-[var(--rule)] py-7 sm:py-9 overflow-hidden">
        <div
          className={cn(
            "w-full",
            reducedMotion ? "overflow-x-auto [scrollbar-width:thin] px-6" : "overflow-hidden",
          )}
        >
          <div ref={track1Ref} className="flex w-max will-change-transform">
            {renderGroup(ROW_ONE, 1, false)}
            {!reducedMotion && renderGroup(ROW_ONE, 1, true)}
          </div>
        </div>

        <div
          className={cn(
            "w-full",
            reducedMotion ? "overflow-x-auto [scrollbar-width:thin] px-6" : "overflow-hidden",
          )}
        >
          <div ref={track2Ref} className="flex w-max will-change-transform">
            {renderGroup(ROW_TWO, 2, false)}
            {!reducedMotion && renderGroup(ROW_TWO, 2, true)}
          </div>
        </div>
      </div>

      {/* Interactive readout strip with click-to-try link */}
      <div className="civic-container mt-6 md:mt-8">
        <div
          aria-live="polite"
          className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-sm sm:text-base"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-4">
            <p className="font-medium text-[var(--text)] shrink-0">
              <span className="mr-2 font-mono text-xs text-[var(--accent)] tabular-nums">
                {String(activeDept.id).padStart(2, "0")}
              </span>
              {activeDept.name}
            </p>
            <p className="text-[var(--muted)]">{activeDept.description}</p>
          </div>

          {onTryDepartment && (
            <button
              type="button"
              onClick={() => onTryDepartment(activeDept)}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer shrink-0 self-start md:self-auto"
            >
              <span>Test complaint for this dept</span>
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
