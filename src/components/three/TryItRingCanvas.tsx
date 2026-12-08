import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sampleDomePoints } from "./domeGeometry";
import { DEPARTMENT_COUNT } from "@/data/departments";
import { useIsMobile } from "@/hooks/useMediaPreferences";

interface TryItSceneProps {
  activeDeptId: number;
  activeDeptName: string;
  urgency: "Critical" | "High" | "Medium" | "Low";
  complaintText: string;
  hasMatch: boolean;
  pulseKey: number;
  isDark: boolean;
  isVisible: boolean;
  pointerOffset: { x: number; y: number; active: boolean; dragging: boolean };
}

const CARD_W = 1.44;
const CARD_H = 1.96;
const DOME_POINTS = 2600;
const SPLINE_BEADS = 28;
const FLOOR_DOTS = 40;

const DOME_VERTEX = /* glsl */ `
  attribute float aAccent;
  attribute float aSeed;
  uniform float uTime;
  uniform float uMatched;
  uniform float uPulse;
  uniform float uPixelRatio;

  varying float vAccent;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    // Gentle architectural breath
    float wave = sin(uTime * 1.1 + aSeed * 6.2831 + p.y * 1.4) * 0.014;
    p.x += wave * (0.35 + uPulse * 0.8);
    p.z += cos(uTime * 0.9 + aSeed * 6.2831) * 0.012;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float pt = (aAccent > 0.5 ? 2.75 : 1.75) + uPulse * 0.65;
    gl_PointSize = clamp(pt * uPixelRatio * (5.2 / max(1.5, -mvPos.z)), 1.5, 6.2);
    vAccent = aAccent * mix(0.68, 1.0, uMatched);
    vAlpha = mix(0.48, 0.98, aAccent * max(uMatched, 0.65) + 0.35);
  }
`;

const DOME_FRAGMENT = /* glsl */ `
  uniform vec3 uInkColor;
  uniform vec3 uAccentColor;
  varying float vAccent;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float edge = smoothstep(0.5, 0.28, dist);
    vec3 col = mix(uInkColor, uAccentColor, vAccent);
    gl_FragColor = vec4(col, edge * vAlpha);
  }
`;

const BEAD_VERTEX = /* glsl */ `
  attribute float aPhase;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uMatched;
  uniform float uPulse;
  uniform float uPixelRatio;
  uniform vec3 uStart;
  uniform vec3 uCtrl;
  uniform vec3 uEnd;

  varying float vStrength;

  void main() {
    float t = fract(aPhase + uTime * uSpeed);
    float inv = 1.0 - t;
    vec3 pos = inv * inv * uStart + 2.0 * inv * t * uCtrl + t * t * uEnd;

    // Slight spiral sheen while travelling
    float arcWeight = sin(t * 3.14159265);
    pos.z += sin(aPhase * 12.56 + uTime * 2.0) * 0.035 * arcWeight;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float beadSize = mix(2.2, 4.4, arcWeight) + uPulse * 1.5;
    gl_PointSize = clamp(beadSize * uPixelRatio * (5.5 / max(1.5, -mvPos.z)), 1.8, 9.0);
    vStrength = arcWeight * mix(0.28, 1.0, uMatched + uPulse * 0.45);
  }
`;

const BEAD_FRAGMENT = /* glsl */ `
  uniform vec3 uIdleColor;
  uniform vec3 uAccentColor;
  uniform float uMatched;
  varying float vStrength;

  void main() {
    if (vStrength < 0.02) discard;
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float core = smoothstep(0.5, 0.14, dist);
    vec3 col = mix(uIdleColor, uAccentColor, mix(0.18, 1.0, uMatched));
    gl_FragColor = vec4(col, core * vStrength * 0.92);
  }
`;

function drawMiniCardCanvas(
  canvas: HTMLCanvasElement,
  complaintText: string,
  deptId: number,
  hasMatch: boolean,
  isDark: boolean,
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d")!;

  const paperBg = isDark ? "#E6E5EE" : "#FFFDF9";
  ctx.fillStyle = paperBg;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient gradient across card
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "rgba(255,255,255,0.28)");
  grad.addColorStop(1, "rgba(12,18,12,0.06)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const pad = 42;
  const contentW = w - pad * 2;

  // Faint ruled lines
  ctx.strokeStyle = "rgba(12, 18, 12, 0.06)";
  ctx.lineWidth = 2;
  for (let y = 160; y < h - 120; y += 52) {
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
    ctx.stroke();
  }

  // Top label
  ctx.fillStyle = "rgba(12, 18, 12, 0.52)";
  ctx.font = '600 18px "Inter Variable", system-ui, sans-serif';
  ctx.textBaseline = "top";
  ctx.fillText("COMPLAINT INPUT", pad, 44);

  const tag = hasMatch
    ? `DEPT ${String(deptId).padStart(2, "0")} / ${DEPARTMENT_COUNT}`
    : "STANDBY";
  ctx.fillStyle = hasMatch ? "#C20114" : "rgba(12, 18, 12, 0.42)";
  const tw = ctx.measureText(tag).width;
  ctx.fillText(tag, w - pad - tw, 44);

  ctx.strokeStyle = "rgba(12, 18, 12, 0.14)";
  ctx.beginPath();
  ctx.moveTo(pad, 84);
  ctx.lineTo(w - pad, 84);
  ctx.stroke();

  // Live typed text or clean placeholder wrapped onto ruled lines
  const displayText = complaintText.trim()
    ? complaintText.trim().slice(0, 140)
    : "Type your problem in plain English to trace its civic route.";
  ctx.fillStyle = complaintText.trim()
    ? "#0C120C"
    : "rgba(12, 18, 12, 0.36)";
  ctx.font = '450 36px "Fraunces Variable", Georgia, serif';
  ctx.textBaseline = "alphabetic";

  const words = displayText.split(/\s+/);
  let line = "";
  let lineY = 152;
  const maxLines = 6;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > contentW && line) {
      ctx.fillText(line, pad, lineY);
      line = words[i];
      lineY += 52;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        if (i < words.length - 1) line += "...";
        break;
      }
    } else {
      line = testLine;
    }
  }
  if (line && lineCount < maxLines) {
    ctx.fillText(line, pad, lineY);
  }

  // Bottom hairline & indicator bar
  ctx.strokeStyle = "rgba(12, 18, 12, 0.14)";
  ctx.beginPath();
  ctx.moveTo(pad, h - 78);
  ctx.lineTo(w - pad, h - 78);
  ctx.stroke();

  ctx.fillStyle = hasMatch ? "#C20114" : "rgba(12, 18, 12, 0.16)";
  ctx.fillRect(pad, h - 48, hasMatch ? contentW * 0.72 : contentW * 0.25, 5);

  // Soft premultiplied-safe outer edge feather
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = "#000000";
  ctx.beginPath();
  ctx.roundRect(2, 2, w - 4, h - 4, 10);
  ctx.fill();
  ctx.restore();
}

function SculptureScene({
  activeDeptId,
  urgency,
  complaintText,
  hasMatch,
  pulseKey,
  isDark,
  pointerOffset,
}: Omit<TryItSceneProps, "isVisible" | "activeDeptName">) {
  const stageGroupRef = useRef<THREE.Group>(null);
  const cardGroupRef = useRef<THREE.Group>(null);
  const domeGroupRef = useRef<THREE.Group>(null);
  const domeMatRef = useRef<THREE.ShaderMaterial>(null);
  const beadMatRef = useRef<THREE.ShaderMaterial>(null);
  const floorDotsRef = useRef<THREE.InstancedMesh>(null);
  const coreBeaconRef = useRef<THREE.Mesh>(null);

  const pulseStartRef = useRef(-10);
  const lastPulseKeyRef = useRef(pulseKey);

  // Pre-build live card canvas texture
  const { cardCanvas, cardTexture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 696;
    drawMiniCardCanvas(c, "", 3, false, isDark);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return { cardCanvas: c, cardTexture: tex };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-paint mini complaint card live whenever user types, picks chip, or toggles theme
  useEffect(() => {
    drawMiniCardCanvas(cardCanvas, complaintText, activeDeptId, hasMatch, isDark);
    cardTexture.needsUpdate = true;
  }, [cardCanvas, cardTexture, complaintText, activeDeptId, hasMatch, isDark]);

  // Pre-build miniature Dome geometry, trajectory spline tube, and floor 40-node arc
  const {
    domeGeo,
    domeUniforms,
    splineLine,
    beadGeo,
    beadUniforms,
    floorArcLine,
  } = useMemo(() => {
    const sample = sampleDomePoints(DOME_POINTS);
    const seeds = new Float32Array(DOME_POINTS);
    for (let i = 0; i < DOME_POINTS; i++) {
      seeds[i] = ((Math.sin(i * 19.37) * 43758.54) % 1 + 1) % 1;
    }

    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute("position", new THREE.BufferAttribute(sample.positions, 3));
    dGeo.setAttribute("aAccent", new THREE.BufferAttribute(sample.isAccent, 1));
    dGeo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

    const dUni = {
      uTime: { value: 0 },
      uMatched: { value: 0 },
      uPulse: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
      uInkColor: { value: new THREE.Color(isDark ? "#ECEBF3" : "#0C120C") },
      uAccentColor: { value: new THREE.Color(isDark ? "#FF4D5A" : "#C20114") },
    };

    const start = new THREE.Vector3(-0.42, 0.14, 0.56);
    const ctrl = new THREE.Vector3(0.18, 1.15, 0.72);
    const end = new THREE.Vector3(1.12, -0.05, -0.02);

    const curve = new THREE.QuadraticBezierCurve3(start, ctrl, end);
    const sPts = curve.getPoints(64);
    const sGeo = new THREE.BufferGeometry().setFromPoints(sPts);
    const sMat = new THREE.LineBasicMaterial({
      color: isDark ? "#9BA3A6" : "#565B5E",
      transparent: true,
      opacity: 0.35,
    });
    const sLine = new THREE.Line(sGeo, sMat);

    // Beads gliding along spline
    const bPos = new Float32Array(SPLINE_BEADS * 3);
    const bPhase = new Float32Array(SPLINE_BEADS);
    for (let i = 0; i < SPLINE_BEADS; i++) {
      bPhase[i] = i / SPLINE_BEADS;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
    bGeo.setAttribute("aPhase", new THREE.BufferAttribute(bPhase, 1));

    const bUni = {
      uTime: { value: 0 },
      uSpeed: { value: 0.32 },
      uMatched: { value: 0 },
      uPulse: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
      uStart: { value: start },
      uCtrl: { value: ctrl },
      uEnd: { value: end },
      uIdleColor: { value: new THREE.Color(isDark ? "#9BA3A6" : "#565B5E") },
      uAccentColor: { value: new THREE.Color(isDark ? "#FF4D5A" : "#C20114") },
    };

    // Subtle 40-tick architectural floor semi-arc linking card base & dome plinth
    const floorPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = Math.PI * 1.12 - (i / 48) * Math.PI * 1.24;
      floorPts.push(new THREE.Vector3(Math.cos(a) * 1.68, -1.25, Math.sin(a) * 0.55));
    }
    const fGeo = new THREE.BufferGeometry().setFromPoints(floorPts);
    const fMat = new THREE.LineBasicMaterial({
      color: isDark ? "#9BA3A6" : "#565B5E",
      transparent: true,
      opacity: 0.22,
    });
    const fLine = new THREE.Line(fGeo, fMat);

    return {
      domeGeo: dGeo,
      domeUniforms: dUni,
      splineLine: sLine,
      beadGeo: bGeo,
      beadUniforms: bUni,
      floorArcLine: fLine,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update theme / urgency colors dynamically
  useEffect(() => {
    const inkHex = isDark ? "#ECEBF3" : "#0C120C";
    const mutedHex = isDark ? "#9BA3A6" : "#565B5E";
    const accentHex = isDark ? "#FF4D5A" : "#C20114";

    if (domeMatRef.current) {
      domeMatRef.current.uniforms.uInkColor.value.set(inkHex);
      domeMatRef.current.uniforms.uAccentColor.value.set(accentHex);
    }
    if (beadMatRef.current) {
      beadMatRef.current.uniforms.uIdleColor.value.set(mutedHex);
      beadMatRef.current.uniforms.uAccentColor.value.set(accentHex);
    }
    const sMat = splineLine.material as THREE.LineBasicMaterial;
    sMat.color.set(hasMatch ? accentHex : mutedHex);
    sMat.opacity = hasMatch ? 0.55 : 0.28;
    (floorArcLine.material as THREE.LineBasicMaterial).color.set(mutedHex);
  }, [isDark, hasMatch, splineLine, floorArcLine]);

  // Populate 40 crisp floor nodes along subtle calibration arc
  useEffect(() => {
    const mesh = floorDotsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const colMuted = new THREE.Color(isDark ? "#9BA3A6" : "#565B5E");
    const colAccent = new THREE.Color(isDark ? "#FF4D5A" : "#C20114");

    for (let i = 0; i < FLOOR_DOTS; i++) {
      const ratio = i / (FLOOR_DOTS - 1);
      const a = Math.PI * 1.12 - ratio * Math.PI * 1.24;
      dummy.position.set(Math.cos(a) * 1.68, -1.25, Math.sin(a) * 0.55);
      const selectedDotIndex = Math.round(
        ((activeDeptId - 1) / (DEPARTMENT_COUNT - 1)) * (FLOOR_DOTS - 1),
      );
      const isSelected = hasMatch && i === selectedDotIndex;
      dummy.scale.setScalar(isSelected ? 2.1 : i % 5 === 0 ? 1.1 : 0.72);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, isSelected ? colAccent : colMuted);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [activeDeptId, hasMatch, isDark]);

  useEffect(() => {
    return () => {
      cardTexture.dispose();
      domeGeo.dispose();
      splineLine.geometry.dispose();
      (splineLine.material as THREE.Material).dispose();
      beadGeo.dispose();
      floorArcLine.geometry.dispose();
      (floorArcLine.material as THREE.Material).dispose();
    };
  }, [cardTexture, domeGeo, splineLine, beadGeo, floorArcLine]);

  const speedTarget =
    urgency === "Critical"
      ? 0.78
      : urgency === "High"
        ? 0.58
        : urgency === "Medium"
          ? 0.42
          : 0.28;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const damp = 1 - Math.exp(-6 * dt);

    if (lastPulseKeyRef.current !== pulseKey) {
      lastPulseKeyRef.current = pulseKey;
      pulseStartRef.current = t;
    }
    const elapsed = t - pulseStartRef.current;
    const pulse =
      elapsed >= 0 && elapsed < 1.1
        ? Math.sin((elapsed / 1.1) * Math.PI)
        : 0;

    // Interactive orbit & localized gentle hover tilt
    if (stageGroupRef.current) {
      const targetRotY = pointerOffset.active
        ? pointerOffset.x * (pointerOffset.dragging ? 0.55 : 0.22)
        : Math.sin(t * 0.35) * 0.04;
      const targetRotX = pointerOffset.active
        ? pointerOffset.y * (pointerOffset.dragging ? 0.28 : 0.1)
        : 0.02;

      stageGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        stageGroupRef.current.rotation.y,
        targetRotY,
        damp,
      );
      stageGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        stageGroupRef.current.rotation.x,
        targetRotX,
        damp,
      );
    }

    // Gentle floating breath + pulse recoil on Citizen Card
    if (cardGroupRef.current) {
      const cardBreath = Math.sin(t * 1.15) * 0.028;
      cardGroupRef.current.position.y = -0.22 + cardBreath;
      const tiltBoost = pulse * 0.04;
      cardGroupRef.current.rotation.y = 0.28 + tiltBoost;
    }

    // Calm slow rotation on Civic Voice Dome proportional to selected dept
    if (domeGroupRef.current) {
      const deptYaw =
        ((activeDeptId - 1) / (DEPARTMENT_COUNT - 1)) * Math.PI * 0.35;
      const idleSpin = Math.sin(t * 0.42) * 0.14;
      domeGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        domeGroupRef.current.rotation.y,
        -0.25 + deptYaw + idleSpin,
        1 - Math.exp(-4 * dt),
      );
      domeGroupRef.current.position.y = 0.2 + Math.cos(t * 0.9) * 0.025;
    }

    if (domeMatRef.current) {
      const u = domeMatRef.current.uniforms;
      u.uTime.value = t;
      u.uPulse.value = pulse;
      u.uMatched.value = THREE.MathUtils.lerp(
        u.uMatched.value,
        hasMatch ? 1 : 0,
        damp,
      );
    }

    if (beadMatRef.current) {
      const u = beadMatRef.current.uniforms;
      u.uTime.value = t;
      u.uPulse.value = pulse;
      u.uMatched.value = THREE.MathUtils.lerp(
        u.uMatched.value,
        hasMatch ? 1 : 0,
        damp,
      );
      u.uSpeed.value = THREE.MathUtils.lerp(
        u.uSpeed.value,
        hasMatch ? speedTarget : 0.16,
        damp,
      );
    }

    if (coreBeaconRef.current) {
      const baseScale = hasMatch ? 1 + Math.sin(t * 3.0) * 0.14 + pulse * 0.45 : 0.6;
      coreBeaconRef.current.scale.setScalar(baseScale);
      const bMat = coreBeaconRef.current.material as THREE.MeshBasicMaterial;
      bMat.opacity = hasMatch ? 0.85 : 0.22;
    }
  });

  const accentHex = isDark ? "#FF4D5A" : "#C20114";
  const mutedHex = isDark ? "#9BA3A6" : "#565B5E";

  return (
    <>
      <ambientLight intensity={isDark ? 1.1 : 1.7} />
      <directionalLight
        position={[-3.5, 4.5, 5.0]}
        intensity={isDark ? 1.55 : 1.95}
        color={isDark ? "#F5F4FB" : "#FFFDF9"}
      />
      <directionalLight
        position={[4.0, -1.5, 3.0]}
        intensity={0.4}
        color="#D7E6F0"
      />

      <group ref={stageGroupRef}>
        {/* Left: Live Citizen Complaint Card */}
        <group
          ref={cardGroupRef}
          position={[-1.02, -0.22, 0.42]}
          rotation={[0.06, 0.28, -0.03]}
        >
          <mesh>
            <planeGeometry args={[CARD_W, CARD_H]} />
            <meshStandardMaterial
              map={cardTexture}
              roughness={0.86}
              metalness={0}
              transparent
            />
          </mesh>
          {/* Thin crisp backing edge */}
          <mesh position={[0, 0, -0.015]}>
            <planeGeometry args={[CARD_W * 0.996, CARD_H * 0.996]} />
            <meshStandardMaterial
              color={isDark ? "#C4C3CE" : "#E5E1D8"}
              roughness={0.94}
              side={THREE.BackSide}
            />
          </mesh>
        </group>

        {/* Connecting Parabolic Spline + Glowing Routing Beads */}
        <primitive object={splineLine} />
        <points geometry={beadGeo}>
          <shaderMaterial
            ref={beadMatRef}
            vertexShader={BEAD_VERTEX}
            fragmentShader={BEAD_FRAGMENT}
            uniforms={beadUniforms}
            transparent
            depthWrite={false}
          />
        </points>

        {/* Upper-Right: Architectural Civic Voice Dome Monument */}
        <group ref={domeGroupRef} position={[1.05, 0.2, -0.22]} scale={0.56}>
          <points geometry={domeGeo}>
            <shaderMaterial
              ref={domeMatRef}
              vertexShader={DOME_VERTEX}
              fragmentShader={DOME_FRAGMENT}
              uniforms={domeUniforms}
              transparent
              depthWrite={false}
            />
          </points>

          {/* Subtle luminous target beacon inside badge position */}
          <mesh ref={coreBeaconRef} position={[1.88, -0.92, 0.78]}>
            <sphereGeometry args={[0.16, 16, 16]} />
            <meshBasicMaterial
              color={hasMatch ? accentHex : mutedHex}
              transparent
              opacity={0.6}
            />
          </mesh>
        </group>

        {/* Bottom Architectural Calibration Semi-Arc of 40 Nodes */}
        <primitive object={floorArcLine} />
        <instancedMesh ref={floorDotsRef} args={[undefined, undefined, FLOOR_DOTS]}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshBasicMaterial />
        </instancedMesh>
      </group>
    </>
  );
}

export function TryItRingCanvas(props: TryItSceneProps) {
  const isMobile = useIsMobile();

  return (
    <Canvas
      dpr={isMobile ? [1, 1.25] : [1, 1.75]}
      frameloop={props.isVisible ? "always" : "never"}
      camera={{ position: [0, 0.12, 6.0], fov: 35, near: 0.1, far: 30 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
      }}
      onCreated={({ gl, camera }) => {
        gl.setClearColor(0x000000, 0);
        camera.lookAt(0, 0, 0);
      }}
      className="h-full w-full pointer-events-none"
    >
      <SculptureScene
        activeDeptId={props.activeDeptId}
        urgency={props.urgency}
        complaintText={props.complaintText}
        hasMatch={props.hasMatch}
        pulseKey={props.pulseKey}
        isDark={props.isDark}
        pointerOffset={props.pointerOffset}
      />
    </Canvas>
  );
}
