import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface TryItRingCanvasProps {
  activeDeptId: number;
  pulseKey: number;
  isDark: boolean;
  isVisible: boolean;
  pointerOffset: { x: number; y: number; active: boolean };
}

const NODE_COUNT = 40;
const ORBIT_PARTICLES = 1200;
const RING_RADIUS = 1.95;

const NODE_VERTEX = /* glsl */ `
  attribute float aSize;
  varying float vAlpha;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aSize * (105.0 / -mvPos.z), 2.5, 10.5);
    vAlpha = clamp(0.45 + (-mvPos.z * 0.04), 0.28, 0.95);
  }
`;

const NODE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float edge = smoothstep(0.5, 0.34, dist);
    gl_FragColor = vec4(uColor, edge * uOpacity * vAlpha);
  }
`;

const CLOUD_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform vec3 uTarget;

  attribute float aPhase;
  attribute float aRadius;
  attribute float aSpeed;

  varying float vGlow;

  void main() {
    float angle = aPhase + uTime * aSpeed;
    float r = aRadius + sin(uTime * 0.8 + aPhase * 3.0) * 0.08;
    vec3 ringPos = vec3(
      cos(angle) * r,
      sin(aPhase * 5.0 + uTime * 0.6) * 0.14,
      sin(angle) * r
    );

    // Subtly stream a subset toward the active department node on pulse
    float affinity = smoothstep(0.65, 1.0, sin(aPhase * 2.0 + 0.5));
    float pull = (0.14 + uPulse * 0.36) * affinity;
    vec3 finalPos = mix(ringPos, uTarget + vec3(cos(aPhase * 9.0), sin(aPhase * 7.0), sin(aPhase * 5.0)) * 0.18, pull);

    vec4 mvPos = modelViewMatrix * vec4(finalPos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp((1.6 + uPulse * 1.1) * (95.0 / -mvPos.z), 1.2, 4.8);
    vGlow = pull;
  }
`;

const CLOUD_FRAGMENT = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uAccentColor;
  varying float vGlow;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float alpha = smoothstep(0.5, 0.32, dist) * mix(0.24, 0.85, vGlow);
    vec3 col = mix(uBaseColor, uAccentColor, vGlow);
    gl_FragColor = vec4(col, alpha);
  }
`;

function getNodePosition(deptIndexZeroBased: number): THREE.Vector3 {
  const theta = (deptIndexZeroBased / NODE_COUNT) * Math.PI * 2;
  return new THREE.Vector3(
    Math.cos(theta) * RING_RADIUS,
    0,
    Math.sin(theta) * RING_RADIUS,
  );
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function TryItScene({
  activeDeptId,
  pulseKey,
  isDark,
  pointerOffset,
}: Omit<TryItRingCanvasProps, "isVisible">) {
  const rootGroupRef = useRef<THREE.Group>(null);
  const pulseMeshRef = useRef<THREE.Mesh>(null);
  const activePointRef = useRef<THREE.Mesh>(null);
  const pulseStartRef = useRef<number>(-10);
  const lastPulseKeyRef = useRef<number>(pulseKey);

  const clampedIndex = Math.max(0, Math.min(NODE_COUNT - 1, activeDeptId - 1));
  const activeLocalPos = useMemo(
    () => getNodePosition(clampedIndex),
    [clampedIndex],
  );

  // Target rotation around Y so the active node faces toward front (+Z axis)
  const targetYaw = useMemo(() => {
    const theta = (clampedIndex / NODE_COUNT) * Math.PI * 2;
    return Math.PI * 0.5 - theta;
  }, [clampedIndex]);

  // Pre-build 40 node point cloud
  const { nodesGeo, nodesMat, ringTrack, spokeObj, cloudGeo, cloudMat } =
    useMemo(() => {
      const nPos = new Float32Array(NODE_COUNT * 3);
      const nSizes = new Float32Array(NODE_COUNT);
      const trackPts: THREE.Vector3[] = [];

      for (let i = 0; i < NODE_COUNT; i++) {
        const p = getNodePosition(i);
        nPos[i * 3] = p.x;
        nPos[i * 3 + 1] = p.y;
        nPos[i * 3 + 2] = p.z;
        nSizes[i] = i % 5 === 0 ? 1.3 : 0.95;
      }

      const trackSegments = 120;
      for (let i = 0; i < trackSegments; i++) {
        const a = (i / trackSegments) * Math.PI * 2;
        trackPts.push(
          new THREE.Vector3(
            Math.cos(a) * RING_RADIUS,
            0,
            Math.sin(a) * RING_RADIUS,
          ),
        );
      }

      const nGeo = new THREE.BufferGeometry();
      nGeo.setAttribute("position", new THREE.BufferAttribute(nPos, 3));
      nGeo.setAttribute("aSize", new THREE.BufferAttribute(nSizes, 1));

      const nMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: NODE_VERTEX,
        fragmentShader: NODE_FRAGMENT,
        uniforms: {
          uColor: { value: new THREE.Color("#565B5E") },
          uOpacity: { value: 0.72 },
        },
      });

      const tGeo = new THREE.BufferGeometry().setFromPoints(trackPts);
      const tMat = new THREE.LineBasicMaterial({
        color: "#565B5E",
        transparent: true,
        opacity: 0.22,
      });
      const rTrack = new THREE.LineLoop(tGeo, tMat);

      // Spoke line from origin to active node (updated per dept change)
      const sGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(RING_RADIUS, 0, 0),
      ]);
      const sMat = new THREE.LineBasicMaterial({
        color: "#C20114",
        transparent: true,
        opacity: 0.72,
      });
      const sLine = new THREE.Line(sGeo, sMat);

      // Orbital particles
      const cPos = new Float32Array(ORBIT_PARTICLES * 3);
      const cPhase = new Float32Array(ORBIT_PARTICLES);
      const cRadius = new Float32Array(ORBIT_PARTICLES);
      const cSpeed = new Float32Array(ORBIT_PARTICLES);

      for (let i = 0; i < ORBIT_PARTICLES; i++) {
        // Deterministic pseudo-random distribution without Math.random in render
        const s1 = Math.sin(i * 12.9898) * 43758.5453;
        const s2 = Math.sin(i * 78.233) * 24634.6345;
        const r1 = s1 - Math.floor(s1);
        const r2 = s2 - Math.floor(s2);
        const theta = r1 * Math.PI * 2;
        const rad = 0.55 + r2 * (RING_RADIUS - 0.58);
        cPhase[i] = theta;
        cRadius[i] = rad;
        cSpeed[i] = (0.08 + r2 * 0.14) * (i % 2 === 0 ? 1 : -1);
        cPos[i * 3] = Math.cos(theta) * rad;
        cPos[i * 3 + 1] = 0;
        cPos[i * 3 + 2] = Math.sin(theta) * rad;
      }

      const cGeo = new THREE.BufferGeometry();
      cGeo.setAttribute("position", new THREE.BufferAttribute(cPos, 3));
      cGeo.setAttribute("aPhase", new THREE.BufferAttribute(cPhase, 1));
      cGeo.setAttribute("aRadius", new THREE.BufferAttribute(cRadius, 1));
      cGeo.setAttribute("aSpeed", new THREE.BufferAttribute(cSpeed, 1));

      const cMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: CLOUD_VERTEX,
        fragmentShader: CLOUD_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uPulse: { value: 0 },
          uTarget: { value: new THREE.Vector3(RING_RADIUS, 0, 0) },
          uBaseColor: { value: new THREE.Color("#565B5E") },
          uAccentColor: { value: new THREE.Color("#C20114") },
        },
      });

      return {
        nodesGeo: nGeo,
        nodesMat: nMat,
        ringTrack: rTrack,
        spokeObj: sLine,
        cloudGeo: cGeo,
        cloudMat: cMat,
      };
    }, []);

  // Update theme colors and spoke geometry when props change
  useEffect(() => {
    const baseHex = isDark ? "#9BA3A6" : "#565B5E";
    const accentHex = isDark ? "#FF4D5A" : "#C20114";

    nodesMat.uniforms.uColor.value.set(baseHex);
    (ringTrack.material as THREE.LineBasicMaterial).color.set(baseHex);
    (spokeObj.material as THREE.LineBasicMaterial).color.set(accentHex);

    cloudMat.uniforms.uBaseColor.value.set(baseHex);
    cloudMat.uniforms.uAccentColor.value.set(accentHex);
    cloudMat.uniforms.uTarget.value.copy(activeLocalPos);

    spokeObj.geometry.setFromPoints([
      new THREE.Vector3(0, 0, 0),
      activeLocalPos,
    ]);
  }, [isDark, activeLocalPos, nodesMat, ringTrack, spokeObj, cloudMat]);

  useEffect(() => {
    return () => {
      nodesGeo.dispose();
      nodesMat.dispose();
      ringTrack.geometry.dispose();
      (ringTrack.material as THREE.Material).dispose();
      spokeObj.geometry.dispose();
      (spokeObj.material as THREE.Material).dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
    };
  }, [nodesGeo, nodesMat, ringTrack, spokeObj, cloudGeo, cloudMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (lastPulseKeyRef.current !== pulseKey) {
      lastPulseKeyRef.current = pulseKey;
      pulseStartRef.current = t;
    }

    const pulseElapsed = t - pulseStartRef.current;
    const pulseStrength =
      pulseElapsed >= 0 && pulseElapsed < 1.1
        ? Math.sin((pulseElapsed / 1.1) * Math.PI)
        : 0;

    cloudMat.uniforms.uTime.value = t;
    cloudMat.uniforms.uPulse.value = pulseStrength;

    if (rootGroupRef.current) {
      const hoverX = pointerOffset.active ? pointerOffset.y * 0.14 : 0;
      const hoverZ = pointerOffset.active ? -pointerOffset.x * 0.12 : 0;
      const baseTiltX = 0.56 + hoverX;

      rootGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.x,
        baseTiltX,
        1 - Math.exp(-5 * dt),
      );
      rootGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.z,
        hoverZ,
        1 - Math.exp(-5 * dt),
      );

      // Orbit gently around the target yaw for tactile stillness without spinning endlessly
      const idleDrift = Math.sin(t * 0.35) * 0.06;
      const diffY = shortestAngleDiff(
        rootGroupRef.current.rotation.y,
        targetYaw + idleDrift,
      );
      rootGroupRef.current.rotation.y += diffY * (1 - Math.exp(-4.5 * dt));
    }

    if (pulseMeshRef.current) {
      pulseMeshRef.current.position.copy(activeLocalPos);
      const idleBreath = 1 + Math.sin(t * 2.2) * 0.12;
      const shock = 1 + pulseStrength * 1.45;
      pulseMeshRef.current.scale.setScalar(idleBreath * shock);
      const mat = pulseMeshRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.55 - pulseStrength * 0.2 + Math.sin(t * 2.2) * 0.12;
    }

    if (activePointRef.current) {
      activePointRef.current.position.copy(activeLocalPos);
    }
  });

  const accentHex = isDark ? "#FF4D5A" : "#C20114";
  const ringCoreColor = isDark ? "#ECEBF3" : "#0C120C";

  return (
    <group ref={rootGroupRef} rotation={[0.56, targetYaw, 0]}>
      <primitive object={ringTrack} />
      <primitive object={spokeObj} />

      <points geometry={nodesGeo} material={nodesMat} />
      <points geometry={cloudGeo} material={cloudMat} />

      {/* Center origin reticle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.14, 0.165, 32]} />
        <meshBasicMaterial
          color={ringCoreColor}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Active department core sphere */}
      <mesh ref={activePointRef} position={activeLocalPos}>
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshBasicMaterial color={accentHex} />
      </mesh>

      {/* Active department pulse halo */}
      <mesh
        ref={pulseMeshRef}
        position={activeLocalPos}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.15, 0.19, 32]} />
        <meshBasicMaterial
          color={accentHex}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

export function TryItRingCanvas({
  activeDeptId,
  pulseKey,
  isDark,
  isVisible,
  pointerOffset,
}: TryItRingCanvasProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={isVisible ? "always" : "never"}
      camera={{ position: [0, 1.15, 5.1], fov: 36, near: 0.1, far: 30 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      }}
      onCreated={({ camera }) => {
        camera.lookAt(0, -0.05, 0);
      }}
      className="h-full w-full pointer-events-none"
    >
      <TryItScene
        activeDeptId={activeDeptId}
        pulseKey={pulseKey}
        isDark={isDark}
        pointerOffset={pointerOffset}
      />
    </Canvas>
  );
}
