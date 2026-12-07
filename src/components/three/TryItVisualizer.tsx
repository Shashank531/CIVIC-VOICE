import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { WebGLErrorBoundary } from "@/components/three/WebGLErrorBoundary";
import { cn } from "@/lib/utils";
import { DEPARTMENT_COUNT } from "@/data/departments";

const LazyTryItRingCanvas = lazy(() =>
  import("@/components/three/TryItRingCanvas").then((mod) => ({
    default: mod.TryItRingCanvas,
  })),
);

interface TryItVisualizerProps {
  activeDeptId: number;
  activeDeptName: string;
  urgency: "Critical" | "High" | "Medium" | "Low";
  expectedTime: string;
  complaintText: string;
  hasMatch: boolean;
  pulseKey: number;
  isDark: boolean;
  enable3D: boolean;
}

function StaticRouteSchematic({
  hasMatch,
  activeDeptId,
}: {
  hasMatch: boolean;
  activeDeptId: number;
}) {
  return (
    <svg
      viewBox="0 0 320 220"
      className="h-full w-full max-w-[340px]"
      aria-hidden="true"
    >
      {/* Citizen sheet */}
      <rect
        x="24"
        y="76"
        width="74"
        height="104"
        rx="2"
        fill="var(--paper)"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
      <line x1="36" y1="98" x2="86" y2="98" stroke="currentColor" strokeOpacity="0.22" />
      <line x1="36" y1="114" x2="82" y2="114" stroke="currentColor" strokeOpacity="0.22" />
      <line x1="36" y1="130" x2="72" y2="130" stroke="currentColor" strokeOpacity="0.22" />
      <line x1="36" y1="162" x2="86" y2="162" stroke={hasMatch ? "var(--accent)" : "currentColor"} strokeWidth="2" />

      {/* Curved trajectory arc */}
      <path
        d="M 98 112 Q 160 22 216 92"
        fill="none"
        stroke={hasMatch ? "var(--accent)" : "currentColor"}
        strokeOpacity={hasMatch ? 0.85 : 0.3}
        strokeWidth="1.6"
        strokeDasharray={hasMatch ? undefined : "4 4"}
      />

      {/* Simplified architectural dome */}
      <path
        d="M 218 112 L 292 112 M 224 112 A 31 31 0 0 1 286 112 M 255 81 L 255 68 M 220 120 L 255 104 L 290 120 M 228 124 L 228 164 M 246 124 L 246 164 M 264 124 L 264 164 M 282 124 L 282 164 M 216 166 L 294 166"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.65"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="282"
        cy="154"
        r="9"
        fill={hasMatch ? "var(--accent)" : "currentColor"}
        fillOpacity={hasMatch ? 1 : 0.25}
      />

      {/* Bottom dept calibration dots */}
      {Array.from({ length: 20 }, (_, idx) => {
        const t = idx / 19;
        const x = 40 + t * 240;
        const y = 198 + Math.sin(t * Math.PI) * 8;
        const isSel =
          hasMatch &&
          Math.round(t * (DEPARTMENT_COUNT - 1)) + 1 === activeDeptId;
        return (
          <circle
            key={idx}
            cx={x}
            cy={y}
            r={isSel ? 3.2 : 1.4}
            fill={isSel ? "var(--accent)" : "currentColor"}
            fillOpacity={isSel ? 1 : 0.3}
          />
        );
      })}
    </svg>
  );
}

export function TryItVisualizer({
  activeDeptId,
  activeDeptName,
  urgency,
  expectedTime,
  complaintText,
  hasMatch,
  pulseKey,
  isDark,
  enable3D,
}: TryItVisualizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [localWebglOk, setLocalWebglOk] = useState(true);
  const [pointerOffset, setPointerOffset] = useState({
    x: 0,
    y: 0,
    active: false,
    dragging: false,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const updatePointer = (
    e: React.PointerEvent<HTMLDivElement>,
    dragging: boolean,
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setPointerOffset({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
      dragging,
    });
  };

  const show3D = enable3D && localWebglOk;
  const deptTag = String(activeDeptId).padStart(2, "0");

  return (
    <div ref={containerRef} className="flex flex-col">
      {/* Subtle architectural header rule above open 3D stage */}
      <div className="flex items-center justify-between border-b border-[var(--rule)] pb-2.5 text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
        <span>{hasMatch ? "Live route trajectory" : "Complaint -> Department"}</span>
        <span className="font-mono text-[var(--accent)]">
          {hasMatch
            ? `DEPT ${deptTag} / ${DEPARTMENT_COUNT}`
            : "AWAITING INPUT"}
        </span>
      </div>

      {/* Open, unboxed interactive Three.js sculpture stage */}
      <div
        onPointerDown={(e) => updatePointer(e, true)}
        onPointerMove={(e) =>
          updatePointer(e, e.buttons === 1 || pointerOffset.dragging)
        }
        onPointerUp={(e) => updatePointer(e, false)}
        onPointerLeave={() =>
          setPointerOffset({ x: 0, y: 0, active: false, dragging: false })
        }
        className={cn(
          "relative flex items-center justify-center h-[280px] sm:h-[320px] w-full select-none",
          show3D && (pointerOffset.dragging ? "cursor-grabbing" : "cursor-grab"),
        )}
      >
        {show3D ? (
          <WebGLErrorBoundary onError={() => setLocalWebglOk(false)}>
            <Suspense
              fallback={
                <StaticRouteSchematic
                  hasMatch={hasMatch}
                  activeDeptId={activeDeptId}
                />
              }
            >
              <LazyTryItRingCanvas
                activeDeptId={activeDeptId}
                activeDeptName={activeDeptName}
                urgency={urgency}
                complaintText={complaintText}
                hasMatch={hasMatch}
                pulseKey={pulseKey}
                isDark={isDark}
                isVisible={isVisible}
                pointerOffset={pointerOffset}
              />
            </Suspense>
          </WebGLErrorBoundary>
        ) : (
          <StaticRouteSchematic hasMatch={hasMatch} activeDeptId={activeDeptId} />
        )}
      </div>

      {/* Hairline result readout anchored beneath sculpture */}
      <div className="border-t border-[var(--rule-strong)] pt-3.5 space-y-2">
        <div className="flex items-baseline justify-between gap-4">
          <p
            className="font-display text-lg sm:text-xl leading-snug tracking-[-0.015em] text-[var(--text)]"
            style={{ fontVariationSettings: '"opsz" 72, "wght" 460' }}
          >
            {hasMatch
              ? activeDeptName
              : "Example: Ministry of Agriculture and Farmers Welfare"}
          </p>
          <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--muted)] shrink-0">
            {show3D ? "Drag to orbit" : ""}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
          {hasMatch ? (
            <>
              <span>
                Preview urgency:{" "}
                <strong className="font-medium text-[var(--accent)]">
                  {urgency}
                </strong>
              </span>
              <span>Estimated window: {expectedTime}</span>
            </>
          ) : (
            <span>Try one of the sample complaints to see a demo route.</span>
          )}
        </div>
      </div>
    </div>
  );
}
