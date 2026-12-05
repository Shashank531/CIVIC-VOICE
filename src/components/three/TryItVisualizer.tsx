import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { WebGLErrorBoundary } from "@/components/three/WebGLErrorBoundary";
import { cn } from "@/lib/utils";

const LazyTryItRingCanvas = lazy(() =>
  import("@/components/three/TryItRingCanvas").then((mod) => ({
    default: mod.TryItRingCanvas,
  })),
);

interface TryItVisualizerProps {
  activeDeptId: number;
  activeDeptName: string;
  urgency: string;
  expectedTime: string;
  hasMatch: boolean;
  pulseKey: number;
  isDark: boolean;
  enable3D: boolean;
}

function StaticRingFallback({
  activeDeptId,
}: {
  activeDeptId: number;
}) {
  return (
    <svg
      viewBox="0 0 220 180"
      className="h-full w-full max-w-[260px]"
      aria-hidden="true"
    >
      <circle
        cx="110"
        cy="90"
        r="64"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="1"
      />
      <circle
        cx="110"
        cy="90"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="1"
      />
      {Array.from({ length: 40 }, (_, idx) => {
        const angle = (idx / 40) * Math.PI * 2 - Math.PI / 2;
        const x = 110 + Math.cos(angle) * 64;
        const y = 90 + Math.sin(angle) * 64;
        const isActive = idx + 1 === activeDeptId;
        return (
          <g key={idx}>
            {isActive && (
              <>
                <line
                  x1="110"
                  y1="90"
                  x2={x}
                  y2={y}
                  stroke="var(--accent)"
                  strokeWidth="1.2"
                  strokeOpacity="0.7"
                />
                <circle
                  cx={x}
                  cy={y}
                  r="7"
                  fill="none"
                  stroke="var(--accent)"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />
              </>
            )}
            <circle
              cx={x}
              cy={y}
              r={isActive ? 3.2 : 1.3}
              fill={isActive ? "var(--accent)" : "currentColor"}
              fillOpacity={isActive ? 1 : 0.35}
            />
          </g>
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setPointerOffset({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setPointerOffset({ x: 0, y: 0, active: false });
  };

  const show3D = enable3D && localWebglOk;
  const deptTag = String(activeDeptId).padStart(2, "0");

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "relative flex flex-col justify-between border border-[var(--rule-strong)] bg-[var(--surface)]/70 p-4 sm:p-5",
        "min-h-[300px] sm:min-h-[340px] transition-colors duration-200",
      )}
    >
      {/* Top architectural bar */}
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
        <span>{hasMatch ? "Live route match" : "Routing ring"}</span>
        <span className="font-mono text-[var(--accent)]">
          DEPT {deptTag} / 40
        </span>
      </div>

      {/* 3D Canvas or clean SVG ring fallback */}
      <div className="relative my-2 flex flex-1 items-center justify-center min-h-[190px]">
        {show3D ? (
          <WebGLErrorBoundary onError={() => setLocalWebglOk(false)}>
            <Suspense fallback={<StaticRingFallback activeDeptId={activeDeptId} />}>
              <div className="h-[205px] w-full">
                <LazyTryItRingCanvas
                  activeDeptId={activeDeptId}
                  pulseKey={pulseKey}
                  isDark={isDark}
                  isVisible={isVisible}
                  pointerOffset={pointerOffset}
                />
              </div>
            </Suspense>
          </WebGLErrorBoundary>
        ) : (
          <StaticRingFallback activeDeptId={activeDeptId} />
        )}
      </div>

      {/* Matched output readout strip */}
      <div className="border-t border-[var(--rule)] pt-3 space-y-1.5">
        <p
          className="font-display text-lg leading-snug tracking-[-0.015em] text-[var(--text)]"
          style={{ fontVariationSettings: '"opsz" 72, "wght" 460' }}
        >
          {activeDeptName}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
          <span>
            Urgency:{" "}
            <strong className="font-medium text-[var(--accent)]">
              {urgency}
            </strong>
          </span>
          <span>Window: {expectedTime}</span>
        </div>
      </div>
    </div>
  );
}
