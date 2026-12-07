import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { BenchmarkEntry } from "@/data/analyticsData";

interface ModelBenchmarks3DProps {
  entries: BenchmarkEntry[];
  selectedId: string;
  onSelect: (entry: BenchmarkEntry) => void;
  isDark: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
}

interface OrbitState {
  azimuth: number;
  polar: number;
  dragging: boolean;
  lastX: number;
  lastY: number;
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
  const spacing = total > 6 ? 1.15 : 1.45;
  const x = (index - (total - 1) / 2) * spacing;
  const maxHeight = 3.6;
  const targetHeight = Math.max(0.28, (entry.value / maxValue) * maxHeight);

  const color = useMemo(() => {
    if (isSelected || isHovered || entry.accent) {
      return isDark ? "#ff4d5a" : "#c20114";
    }
    return isDark ? "#c8ccd0" : "#1d241d";
  }, [isSelected, isHovered, entry.accent, isDark]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const targetScaleY = isSelected || isHovered ? 1.06 : 1;
    const targetScaleXZ = isSelected || isHovered ? 1.12 : 1;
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

  return (
    <group position={[x, 0, 0]}>
      {/* Base marker pad */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[0.78, 0.04, 0.78]} />
        <meshStandardMaterial
          color={isDark ? "#232a23" : "#d8d6df"}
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
        <boxGeometry args={[0.64, targetHeight, 0.64]} />
        <meshStandardMaterial
          color={color}
          roughness={isSelected || isHovered ? 0.25 : 0.45}
          metalness={isSelected || isHovered ? 0.18 : 0.08}
        />
      </mesh>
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
  const maxValue = useMemo(
    () => Math.max(...entries.map((e) => e.value), 1),
    [entries],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (autoRotate && !orbitRef.current.dragging && !reducedMotion) {
      orbitRef.current.azimuth += dt * 0.26;
    }
    if (groupRef.current) {
      const targetRotY = orbitRef.current.azimuth;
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

  const plinthWidth = Math.max(7.5, entries.length * 1.28);

  return (
    <group ref={groupRef} position={[0, -1.65, 0]}>
      {/* Architectural plinth */}
      <mesh position={[0, -0.14, 0]} receiveShadow>
        <boxGeometry args={[plinthWidth, 0.22, 2.5]} />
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

      {entries.map((entry, idx) => (
        <BarColumn
          key={entry.id}
          entry={entry}
          index={idx}
          total={entries.length}
          maxValue={maxValue}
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
}: ModelBenchmarks3DProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const orbitRef = useRef<OrbitState>({
    azimuth: -0.28,
    polar: 0.14,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const activeEntry =
    entries.find((e) => e.id === (hoveredId ?? selectedId)) ?? entries[0];

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
      <div
        className="relative h-[290px] sm:h-[360px] w-full select-none touch-pan-y"
        onPointerDown={(e) => {
          orbitRef.current.dragging = true;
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
            -0.2,
            0.48,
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
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 2.35, 10.6], fov: 40 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={isDark ? 0.85 : 1.05} />
          <directionalLight
            position={[6, 9, 7]}
            intensity={isDark ? 1.4 : 1.25}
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
          Drag to orbit · Click any bar to inspect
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
