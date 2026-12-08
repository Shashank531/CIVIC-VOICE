import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { BenchmarkEntry } from "@/data/analyticsData";
import { useIsMobile } from "@/hooks/useMediaPreferences";

interface ModelBenchmarks3DProps {
  entries: BenchmarkEntry[];
  selectedId: string;
  onSelect: (entry: BenchmarkEntry) => void;
  isDark: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  storyCaption?: string;
}

interface OrbitState {
  azimuth: number;
  polar: number;
  dragging: boolean;
  lastX: number;
  lastY: number;
  userInteracted: boolean;
  elapsed: number;
}

function createTextTexture({
  text,
  bgColor,
  borderColor,
  textColor,
  fontSize = 34,
  paddingX = 24,
  paddingY = 12,
  bold = true,
}: {
  text: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  fontSize?: number;
  paddingX?: number;
  paddingY?: number;
  bold?: boolean;
}) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    return { texture: fallback, aspect: 2.5 };
  }

  const font = `${bold ? "600" : "500"} ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.font = font;
  const metrics = ctx.measureText(text);
  const width = Math.max(96, Math.ceil(metrics.width + paddingX * 2));
  const height = Math.ceil(fontSize + paddingY * 2);

  canvas.width = width;
  canvas.height = height;

  ctx.font = font;
  const radius = Math.min(18, height / 2);

  // Rounded pill background
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(2, 2, width - 4, height - 4, radius);
  ctx.fill();

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  return { texture, aspect: width / height };
}

function SpriteBadge({
  text,
  position,
  scaleHeight,
  bgColor,
  borderColor,
  textColor,
  fontSize = 34,
  bold = true,
}: {
  text: string;
  position: [number, number, number];
  scaleHeight: number;
  bgColor: string;
  borderColor: string;
  textColor: string;
  fontSize?: number;
  bold?: boolean;
}) {
  const { texture, aspect } = useMemo(
    () =>
      createTextTexture({
        text,
        bgColor,
        borderColor,
        textColor,
        fontSize,
        bold,
      }),
    [text, bgColor, borderColor, textColor, fontSize, bold],
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <sprite
      position={position}
      scale={[scaleHeight * aspect, scaleHeight, 1]}
      renderOrder={2}
    >
      <spriteMaterial map={texture} transparent depthWrite={false} depthTest={false} />
    </sprite>
  );
}

function BarColumn({
  entry,
  index,
  total,
  maxValue,
  isSelected,
  isHovered,
  isDark,
  reducedMotion,
  onHover,
  onSelect,
}: {
  entry: BenchmarkEntry;
  index: number;
  total: number;
  maxValue: number;
  isSelected: boolean;
  isHovered: boolean;
  isDark: boolean;
  reducedMotion: boolean;
  onHover: (id: string | null) => void;
  onSelect: (entry: BenchmarkEntry) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const spacing = total > 6 ? 1.45 : 1.65;
  const x = (index - (total - 1) / 2) * spacing;
  const maxHeight = 3.5;
  const targetHeight = Math.max(0.28, (entry.value / maxValue) * maxHeight);
  const active = isSelected || isHovered;

  const color = useMemo(() => {
    if (active) {
      return isDark ? "#ff4d5a" : "#c20114";
    }
    if (entry.accent) {
      return isDark ? "#d93848" : "#9c1420";
    }
    return isDark ? "#b9c0c4" : "#1d241d";
  }, [active, entry.accent, isDark]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const targetScaleY = active ? 1.04 : 1;
    const targetScaleXZ = active ? 1.12 : 1;
    if (reducedMotion) {
      meshRef.current.scale.set(targetScaleXZ, targetScaleY, targetScaleXZ);
      return;
    }
    const factor = 1 - Math.exp(-10 * Math.min(delta, 0.05));
    meshRef.current.scale.x = THREE.MathUtils.lerp(
      meshRef.current.scale.x,
      targetScaleXZ,
      factor,
    );
    meshRef.current.scale.y = THREE.MathUtils.lerp(
      meshRef.current.scale.y,
      targetScaleY,
      factor,
    );
    meshRef.current.scale.z = THREE.MathUtils.lerp(
      meshRef.current.scale.z,
      targetScaleXZ,
      factor,
    );
  });

  const valueText = `${entry.value.toFixed(1)}%`;

  return (
    <group position={[x, 0, 0]}>
      {/* Value pill directly above each column */}
      <SpriteBadge
        text={valueText}
        position={[0, targetHeight + 0.44, 0]}
        scaleHeight={0.34}
        bgColor={
          active
            ? isDark
              ? "#ff4d5a"
              : "#c20114"
            : isDark
              ? "rgba(18, 25, 18, 0.94)"
              : "rgba(255, 255, 255, 0.96)"
        }
        borderColor={
          active
            ? isDark
              ? "#ff8089"
              : "#8b000e"
            : isDark
              ? "rgba(236, 235, 243, 0.25)"
              : "rgba(12, 18, 12, 0.22)"
        }
        textColor={
          active ? "#ffffff" : isDark ? "#ecebf3" : "#0c120c"
        }
        fontSize={32}
      />

      {/* Base marker pad */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[0.84, 0.04, 0.84]} />
        <meshStandardMaterial
          color={isDark ? "#232b23" : "#d8d6df"}
          roughness={0.8}
        />
      </mesh>

      {/* Main 3D bar column */}
      <mesh
        ref={meshRef}
        position={[0, targetHeight / 2, 0]}
        castShadow
        receiveShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(entry.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(null);
          document.body.style.cursor = "";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(entry);
        }}
      >
        <boxGeometry args={[0.68, targetHeight, 0.68]} />
        <meshStandardMaterial
          color={color}
          emissive={active ? (isDark ? "#6b0a14" : "#3b040a") : "#000000"}
          emissiveIntensity={active ? 0.35 : 0}
          roughness={active ? 0.24 : 0.44}
          metalness={active ? 0.16 : 0.08}
        />
      </mesh>

      {/* Clear short-label badge in front of every column */}
      <SpriteBadge
        text={entry.shortLabel}
        position={[0, 0.14, 1.75]}
        scaleHeight={0.32}
        bgColor={
          active
            ? isDark
              ? "rgba(255, 77, 90, 0.26)"
              : "rgba(194, 1, 20, 0.14)"
            : isDark
              ? "rgba(18, 25, 18, 0.94)"
              : "rgba(255, 255, 255, 0.96)"
        }
        borderColor={
          active
            ? isDark
              ? "#ff4d5a"
              : "#c20114"
            : isDark
              ? "rgba(236, 235, 243, 0.22)"
              : "rgba(12, 18, 12, 0.2)"
        }
        textColor={
          active
            ? isDark
              ? "#ff8089"
              : "#c20114"
            : isDark
              ? "#e4e7ea"
              : "#1d241d"
        }
        fontSize={28}
        bold={active}
      />
    </group>
  );
}

function ScaleBackdrop({
  width,
  maxHeight,
  isDark,
}: {
  width: number;
  maxHeight: number;
  isDark: boolean;
}) {
  const ticks = [25, 50, 75, 100];
  const lineColor = isDark ? "#2d382d" : "#c9c6d4";

  return (
    <group position={[0, 0, -1.05]}>
      {ticks.map((pct) => {
        const y = (pct / 100) * maxHeight;
        return (
          <group key={pct} position={[0, y, 0]}>
            <mesh>
              <boxGeometry args={[width, 0.018, 0.018]} />
              <meshBasicMaterial color={lineColor} />
            </mesh>
            <SpriteBadge
              text={`${pct}%`}
              position={[-width / 2 - 0.62, 0, 0]}
              scaleHeight={0.30}
              bgColor={isDark ? "rgba(18, 25, 18, 0.92)" : "rgba(255, 255, 255, 0.95)"}
              borderColor={isDark ? "rgba(236,235,243,0.18)" : "rgba(12,18,12,0.18)"}
              textColor={isDark ? "#cbd2d6" : "#3a4042"}
              fontSize={26}
              bold={false}
            />
          </group>
        );
      })}
    </group>
  );
}

function BenchmarksRig({
  entries,
  selectedId,
  hoveredId,
  isDark,
  autoRotate,
  reducedMotion,
  orbitRef,
  onHover,
  onSelect,
}: {
  entries: BenchmarkEntry[];
  selectedId: string;
  hoveredId: string | null;
  isDark: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  orbitRef: React.MutableRefObject<OrbitState>;
  onHover: (id: string | null) => void;
  onSelect: (entry: BenchmarkEntry) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const maxHeight = 3.5;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    orbitRef.current.elapsed += dt;

    let targetRotY = orbitRef.current.azimuth;
    if (
      autoRotate &&
      !orbitRef.current.dragging &&
      !orbitRef.current.userInteracted &&
      !reducedMotion
    ) {
      targetRotY = 0.06 + Math.sin(orbitRef.current.elapsed * 0.55) * 0.16;
      orbitRef.current.azimuth = targetRotY;
    }

    if (groupRef.current) {
      const targetRotX = orbitRef.current.polar;
      const damp = reducedMotion ? 1 : 1 - Math.exp(-8 * dt);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        damp,
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        damp,
      );
    }
  });

  const spacing = entries.length > 6 ? 1.45 : 1.65;
  const plinthWidth = Math.max(8.8, entries.length * spacing + 1.1);

  return (
    <group ref={groupRef} position={[0, -1.38, 0]}>
      {/* Architectural plinth */}
      <mesh position={[0, -0.14, 0.15]} receiveShadow>
        <boxGeometry args={[plinthWidth, 0.22, 2.9]} />
        <meshStandardMaterial
          color={isDark ? "#151d15" : "#e3e1ea"}
          roughness={0.85}
          metalness={0.05}
        />
      </mesh>

      {/* Hairline reference grid planes */}
      <gridHelper
        args={[
          plinthWidth,
          12,
          isDark ? "#2e382e" : "#c7c5d0",
          isDark ? "#1e261e" : "#d8d6e0",
        ]}
        position={[0, 0.005, 0]}
      />

      {/* Back-wall 25% / 50% / 75% / 100% scale guide */}
      <ScaleBackdrop
        width={plinthWidth - 0.6}
        maxHeight={maxHeight}
        isDark={isDark}
      />

      {entries.map((entry, idx) => (
        <BarColumn
          key={entry.id}
          entry={entry}
          index={idx}
          total={entries.length}
          maxValue={100}
          isSelected={entry.id === selectedId}
          isHovered={entry.id === hoveredId}
          isDark={isDark}
          reducedMotion={reducedMotion}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

export function ModelBenchmarks3D({
  entries,
  selectedId,
  onSelect,
  isDark,
  autoRotate,
  reducedMotion,
  storyCaption,
}: ModelBenchmarks3DProps) {
  const isMobile = useIsMobile();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const orbitRef = useRef<OrbitState>({
    azimuth: 0.08,
    polar: 0.11,
    dragging: false,
    lastX: 0,
    lastY: 0,
    userInteracted: false,
    elapsed: 0,
  });

  const activeEntry =
    entries.find((e) => e.id === (hoveredId ?? selectedId)) ?? entries[0];

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
      <div
        className="relative h-[330px] sm:h-[400px] w-full select-none touch-pan-y"
        onPointerDown={(e) => {
          orbitRef.current.dragging = true;
          orbitRef.current.userInteracted = true;
          orbitRef.current.lastX = e.clientX;
          orbitRef.current.lastY = e.clientY;
        }}
        onPointerMove={(e) => {
          if (!orbitRef.current.dragging) return;
          const dx = e.clientX - orbitRef.current.lastX;
          const dy = e.clientY - orbitRef.current.lastY;
          orbitRef.current.lastX = e.clientX;
          orbitRef.current.lastY = e.clientY;
          orbitRef.current.azimuth += dx * 0.008;
          orbitRef.current.polar = THREE.MathUtils.clamp(
            orbitRef.current.polar + dy * 0.004,
            -0.18,
            0.45,
          );
        }}
        onPointerUp={() => {
          orbitRef.current.dragging = false;
        }}
        onPointerLeave={() => {
          orbitRef.current.dragging = false;
          document.body.style.cursor = "";
        }}
      >
        {storyCaption && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[calc(100%-24px)] rounded-full border border-[var(--rule)] bg-[var(--surface)]/92 px-3 py-1 text-[11px] font-medium text-[var(--text)] backdrop-blur-xs">
            {storyCaption}
          </div>
        )}

        <Canvas
          shadows
          dpr={isMobile ? [1, 1.25] : [1, 2]}
          camera={{ position: [0, 2.3, 13.2], fov: 37 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={isDark ? 0.9 : 1.1} />
          <directionalLight
            position={[6, 9, 7]}
            intensity={isDark ? 1.35 : 1.25}
            castShadow
          />
          <directionalLight
            position={[-5, 4, -4]}
            intensity={0.45}
            color={isDark ? "#ff4d5a" : "#c7d6d5"}
          />

          <BenchmarksRig
            entries={entries}
            selectedId={selectedId}
            hoveredId={hoveredId}
            isDark={isDark}
            autoRotate={autoRotate}
            reducedMotion={reducedMotion}
            orbitRef={orbitRef}
            onHover={setHoveredId}
            onSelect={onSelect}
          />
        </Canvas>

        <div className="pointer-events-none absolute bottom-2.5 right-3 text-[11px] text-[var(--muted)]">
          Drag to orbit · Hover or click any 3D bar
        </div>
      </div>

      {/* Unobstructed docked readout strip below the 3D viewport */}
      {activeEntry && (
        <div className="border-t border-[var(--rule)] bg-[var(--surface)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--text)]">
              {activeEntry.label}
            </p>
            <p className="text-xs text-[var(--muted)]">
              {activeEntry.subtext} — {activeEntry.details}
            </p>
          </div>
          <span className="font-display text-2xl font-medium tabular-nums text-[var(--accent)] shrink-0">
            {activeEntry.value.toFixed(2)} {activeEntry.unit}
          </span>
        </div>
      )}
    </div>
  );
}
