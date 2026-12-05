import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { DEPARTMENTS, type Department } from "@/data/departments";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";
import { cn } from "@/lib/utils";

interface DepartmentsSectionProps {
  onOpenComingSoon: (payload: ComingSoonPayload) => void;
}

const ROW_ONE = DEPARTMENTS.slice(0, 20);
const ROW_TWO = DEPARTMENTS.slice(20, 40);

export function DepartmentsSection({
  onOpenComingSoon,
}: DepartmentsSectionProps) {
  const [activeDept, setActiveDept] = useState<Department>(DEPARTMENTS[2]);
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const renderRow = (items: Department[], rowIndex: number) => (
    <div
      role="region"
      aria-label={`Departments row ${rowIndex}`}
      className="w-full overflow-x-auto py-2 [scrollbar-width:thin]"
    >
      <ul
        className={cn(
          "flex w-max items-baseline gap-6 sm:gap-10 px-6 md:px-14",
          rowIndex === 2 && "pl-12 md:pl-28",
        )}
      >
        {items.map((dept) => {
          const isHovered = hoveredId === dept.id;
          const isDimmed = hoveredId !== null && !isHovered;
          const isSelected = activeDept.id === dept.id;

          return (
            <li key={dept.id} className="shrink-0 flex items-baseline gap-6 sm:gap-10">
              <button
                type="button"
                onMouseEnter={() => {
                  setHoveredId(dept.id);
                  setActiveDept(dept);
                }}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => {
                  setHoveredId(dept.id);
                  setActiveDept(dept);
                }}
                onBlur={() => setHoveredId(null)}
                onClick={() => setActiveDept(dept)}
                className={cn(
                  "text-left font-display text-[clamp(2rem,5vw,4.75rem)] leading-[1.08] tracking-[-0.025em] whitespace-nowrap transition-opacity duration-200 cursor-pointer",
                  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm",
                  isDimmed ? "opacity-25" : "opacity-100",
                  isHovered || isSelected
                    ? "text-[var(--accent)]"
                    : "text-[var(--text)]",
                )}
                style={{ fontVariationSettings: '"opsz" 144, "wght" 430' }}
              >
                <span className="mr-2.5 align-super font-sans text-xs font-medium tracking-[0.06em] text-[var(--muted)] tabular-nums">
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
    </div>
  );

  return (
    <section
      id="departments"
      aria-labelledby="departments-heading"
      className="section-spacer min-h-[75vh] md:min-h-[90vh] flex flex-col justify-center overflow-x-clip"
    >
      <div className="civic-container mb-8 md:mb-10 flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--rule)] pb-5">
        <h2
          id="departments-heading"
          className="font-display text-2xl sm:text-3xl tracking-[-0.02em] text-[var(--text)]"
          style={{ fontVariationSettings: '"opsz" 72, "wght" 450' }}
        >
          40 departments
        </h2>

        <button
          type="button"
          onClick={() =>
            onOpenComingSoon({
              actionLabel: "See all 40 departments",
              targetPath: "/departments",
            })
          }
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--text)] underline decoration-[var(--rule-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
        >
          <span>See all 40</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Dual department rows */}
      <div className="space-y-3 sm:space-y-5 border-y border-[var(--rule)] py-6 sm:py-8">
        {renderRow(ROW_ONE, 1)}
        {renderRow(ROW_TWO, 2)}
      </div>

      {/* Live one-line description readout */}
      <div className="civic-container mt-6 md:mt-8">
        <div
          aria-live="polite"
          className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 text-sm sm:text-base"
        >
          <p className="font-medium text-[var(--text)]">
            <span className="mr-2 font-mono text-xs text-[var(--accent)] tabular-nums">
              {String(activeDept.id).padStart(2, "0")}
            </span>
            {activeDept.name}
          </p>
          <p className="text-[var(--muted)] sm:text-right">
            {activeDept.description}
          </p>
        </div>
      </div>
    </section>
  );
}
