import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildParticleStoryBuffers } from "./letterSampler";
import { sceneState } from "./sceneStore";

interface StoryParticlesProps {
  textCanvas: HTMLCanvasElement;
  isDark: boolean;
  isMobile: boolean;
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aLiftPos;
  attribute vec3 aClusterPos;
  attribute vec3 aRingCtrl;
  attribute vec3 aRingEnd;
  attribute vec3 aDomePos;
  attribute float aRole;
  attribute float aDelay;
  attribute float aSize;
  attribute float aDomeAccent;

  uniform float uProgress;
  uniform float uStoryBlend;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uPointer;

  varying float vAlpha;
  varying float vAccent;
  varying float vRole;

  float staggerStep(float p, float start, float end, float delay) {
    float span = end - start;
    float localStart = start + delay * (span * 0.42);
    float localEnd = localStart + span * 0.58;
    return smoothstep(localStart, localEnd, p);
  }

  void main() {
    float p = uProgress;

    // 0.18 - 0.35: words lift 0.2-1.2 units off the sheet
    float tLift = staggerStep(p, 0.16, 0.34, aDelay * 0.6);
    // 0.35 - 0.52: break from letter shapes into 3 semantic clusters
    float tCluster = staggerStep(p, 0.34, 0.52, aDelay);
    // 0.52 - 0.72: stream along Bezier curves to marker 3 on the 40-marker ring
    float tRing = staggerStep(p, 0.52, 0.72, aDelay);
    // 0.86 - 1.00: rise into the Civic Voice logo dome
    float tDome = staggerStep(p, 0.84, 0.99, aDelay);

    vec3 pos = position;
    pos = mix(pos, aLiftPos, tLift);
    pos = mix(pos, aClusterPos, tCluster);

    // Quadratic Bezier curve stream during 0.52..0.72
    if (tRing > 0.001 && tDome < 0.999) {
      float u = tRing;
      float inv = 1.0 - u;
      vec3 bez = inv * inv * aClusterPos + 2.0 * inv * u * aRingCtrl + u * u * aRingEnd;
      pos = mix(pos, bez, smoothstep(0.0, 0.18, tRing));
    }

    // Subtle orbital breathing at marker 3 during 0.72..0.86
    float holdOrbit = smoothstep(0.68, 0.76, p) * (1.0 - smoothstep(0.84, 0.90, p));
    if (holdOrbit > 0.01) {
      float angle = uTime * 0.55 + aDelay * 6.2831;
      pos.x += cos(angle) * 0.06 * holdOrbit;
      pos.z += sin(angle) * 0.06 * holdOrbit;
    }

    // Rise into dome (0.86 - 1.0)
    if (tDome > 0.001) {
      vec3 domeTarget = aDomePos;
      // Gently swirl upward as points assemble
      float swirl = (1.0 - tDome) * 0.7;
      float cs = cos(swirl);
      float sn = sin(swirl);
      domeTarget.xz = mat2(cs, -sn, sn, cs) * domeTarget.xz;
      pos = mix(pos, domeTarget, tDome);
    }

    // Gentle pointer repulsion in view plane
    vec2 pointerWorld = uPointer * 3.4;
    vec2 delta = pos.xy - pointerWorld;
    float dist = length(delta);
    float repulse = smoothstep(1.35, 0.0, dist) * 0.34 * smoothstep(0.24, 0.38, p);
    pos.xy += normalize(delta + vec2(0.0001)) * repulse;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Filler fades away during 0.18..0.34, returns softly during dome assembly
    float fillerKeep = aRole < 0.5 ? (1.0 - smoothstep(0.18, 0.30, p)) + smoothstep(0.84, 0.95, p) * 0.85 : 1.0;

    // Particles appear as sheet fades out (0.17..0.24)
    float appear = smoothstep(0.17, 0.24, p) * uStoryBlend;

    vAlpha = appear * clamp(fillerKeep, 0.0, 1.0);
    // Crisp high-contrast ink for lifted words & dome; vivid accent red on routing stream & dome badge
    float streamAccent = smoothstep(0.54, 0.72, p) * (1.0 - smoothstep(0.85, 0.91, p));
    float domeAccent = aDomeAccent * smoothstep(0.86, 0.95, p);
    vAccent = clamp(max(streamAccent, domeAccent), 0.0, 1.0);
    vRole = aRole;

    // Fine readable letter points during lift, expanding cleanly for clusters & ring
    float stageScale = mix(4.6, 15.5, smoothstep(0.28, 0.46, p)) * (p > 0.84 ? 0.82 : 1.0);
    float baseSize = aSize * stageScale;
    gl_PointSize = clamp(baseSize * uPixelRatio / max(1.5, -mvPosition.z), 1.2, 12.5);
  }
`;

// Inject helper before main cleanly
const FULL_VERTEX_SHADER = VERTEX_SHADER.replace(
  "float staggerStep(",
  `bool isSmallPoint(float p) { return p < 0.35 || p > 0.84; }\n\n  float staggerStep(`,
);

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorInk;
  uniform vec3 uColorAccent;
  varying float vAlpha;
  varying float vAccent;

  void main() {
    if (vAlpha < 0.01) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    float circle = 1.0 - smoothstep(0.28, 0.5, d);
    if (circle < 0.01) discard;

    vec3 col = mix(uColorInk, uColorAccent, vAccent);
    gl_FragColor = vec4(col, circle * vAlpha * 0.92);
  }
`;

export function StoryParticles({
  textCanvas,
  isDark,
  isMobile,
}: StoryParticlesProps) {
  const count = isMobile ? 9000 : 35000;
  const buffers = useMemo(
    () => buildParticleStoryBuffers(textCanvas, count),
    [textCanvas, count],
  );

  const ringGroupRef = useRef<THREE.Group>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  const markerMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const leaderLinesRef = useRef<THREE.LineSegments>(null);

  const { size, camera } = useThree();

  const uniforms = useMemo(
    () => ({
      uProgress: { value: 0 },
      uStoryBlend: { value: 0 },
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uColorInk: { value: new THREE.Color(isDark ? "#ECEBF3" : "#0C120C") },
      uColorAccent: { value: new THREE.Color(isDark ? "#FF4D5A" : "#C20114") },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    if (!shaderRef.current) return;
    shaderRef.current.uniforms.uColorInk.value.set(isDark ? "#ECEBF3" : "#0C120C");
    shaderRef.current.uniforms.uColorAccent.value.set(isDark ? "#FF4D5A" : "#C20114");
  }, [isDark]);

  // Prebuild 4 leader hairline endpoints radiating cleanly from targetMarker (#3)
  const labelOffsets = useMemo(
    () => [
      new THREE.Vector3(1.15, 0.95, 0.1),
      new THREE.Vector3(1.45, 0.28, 0.05),
      new THREE.Vector3(1.25, -0.45, 0.1),
      new THREE.Vector3(1.05, -1.15, 0.1),
    ],
    [],
  );

  const leaderPositions = useMemo(() => {
    const target = buffers.ringMarkers[buffers.targetMarkerIndex];
    const arr = new Float32Array(4 * 2 * 3);
    for (let i = 0; i < 4; i++) {
      const end = target.clone().add(labelOffsets[i]);
      arr[i * 6] = target.x;
      arr[i * 6 + 1] = target.y;
      arr[i * 6 + 2] = target.z;
      arr[i * 6 + 3] = end.x;
      arr[i * 6 + 4] = end.y;
      arr[i * 6 + 5] = end.z;
    }
    return arr;
  }, [buffers, labelOffsets]);

  // Temp vectors for zero-GC projection in useFrame
  const tempTarget = useMemo(() => new THREE.Vector3(), []);
  const tempEnd = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const p = sceneState.storyProgress;
    const blend = sceneState.storyBlend;

    if (shaderRef.current) {
      shaderRef.current.uniforms.uProgress.value = p;
      shaderRef.current.uniforms.uStoryBlend.value = blend;
      shaderRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      shaderRef.current.uniforms.uPointer.value.set(
        sceneState.pointerX,
        sceneState.pointerY,
      );
    }

    // 40 markers on tilted ring visible 0.50 .. 0.88
    const ringAlpha =
      blend *
      THREE.MathUtils.smoothstep(p, 0.5, 0.58) *
      (1 - THREE.MathUtils.smoothstep(p, 0.85, 0.91));
    if (ringGroupRef.current) {
      ringGroupRef.current.visible = ringAlpha > 0.01;
      markerMatRefs.current.forEach((m, idx) => {
        if (!m) return;
        const isTarget = idx === buffers.targetMarkerIndex;
        const redBlend = isTarget ? THREE.MathUtils.smoothstep(p, 0.62, 0.71) : 0;
        if (isTarget && redBlend > 0.05) {
          m.color
            .set(isDark ? "#9BA3A6" : "#565B5E")
            .lerp(new THREE.Color(isDark ? "#FF4D5A" : "#C20114"), redBlend);
          m.opacity = ringAlpha;
        } else {
          m.color.set(isDark ? "#9BA3A6" : "#565B5E");
          m.opacity = ringAlpha * 0.45;
        }
      });
    }

    // Leader lines & 4 HTML labels during 0.72 .. 0.86
    const labelAlpha =
      blend *
      THREE.MathUtils.smoothstep(p, 0.71, 0.75) *
      (1 - THREE.MathUtils.smoothstep(p, 0.84, 0.88));
    if (leaderLinesRef.current) {
      leaderLinesRef.current.visible = labelAlpha > 0.02;
      (leaderLinesRef.current.material as THREE.LineBasicMaterial).opacity =
        labelAlpha * 0.7;
    }

    // Project 4 hairline label anchors cleanly into viewport coordinates
    const target = buffers.ringMarkers[buffers.targetMarkerIndex];
    for (let i = 0; i < 4; i++) {
      const slot = sceneState.labels[i];
      if (labelAlpha <= 0.05) {
        slot.visible = false;
        continue;
      }
      tempTarget.copy(target).project(camera);
      tempEnd.copy(target).add(labelOffsets[i]).project(camera);

      slot.visible = true;
      slot.anchorX = (tempTarget.x * 0.5 + 0.5) * size.width;
      slot.anchorY = (-tempTarget.y * 0.5 + 0.5) * size.height;
      slot.x = (tempEnd.x * 0.5 + 0.5) * size.width;
      slot.y = (-tempEnd.y * 0.5 + 0.5) * size.height;
    }
  });

  return (
    <>
      {/* 35,000 (desktop) / 9,000 (mobile) custom-shader points */}
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[buffers.startPos, 3]}
          />
          <bufferAttribute
            attach="attributes-aLiftPos"
            args={[buffers.liftPos, 3]}
          />
          <bufferAttribute
            attach="attributes-aClusterPos"
            args={[buffers.clusterPos, 3]}
          />
          <bufferAttribute
            attach="attributes-aRingCtrl"
            args={[buffers.ringCtrl, 3]}
          />
          <bufferAttribute
            attach="attributes-aRingEnd"
            args={[buffers.ringEnd, 3]}
          />
          <bufferAttribute
            attach="attributes-aDomePos"
            args={[buffers.domePos, 3]}
          />
          <bufferAttribute attach="attributes-aRole" args={[buffers.roles, 1]} />
          <bufferAttribute
            attach="attributes-aDelay"
            args={[buffers.delays, 1]}
          />
          <bufferAttribute attach="attributes-aSize" args={[buffers.sizes, 1]} />
          <bufferAttribute
            attach="attributes-aDomeAccent"
            args={[buffers.isDomeAccent, 1]}
          />
        </bufferGeometry>
        <shaderMaterial
          ref={shaderRef}
          vertexShader={FULL_VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </points>

      {/* 40 department markers on tilted ring (radius 4) */}
      <group ref={ringGroupRef} visible={false}>
        {buffers.ringMarkers.map((pos, idx) => {
          const isTarget = idx === buffers.targetMarkerIndex;
          return (
            <mesh key={idx} position={pos}>
              <sphereGeometry args={[isTarget ? 0.085 : 0.036, 12, 12]} />
              <meshBasicMaterial
                ref={(el) => {
                  markerMatRefs.current[idx] = el;
                }}
                transparent
                opacity={0}
              />
            </mesh>
          );
        })}

        {/* Hairlines joining marker 3 to the 4 label anchors */}
        <lineSegments ref={leaderLinesRef} visible={false}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[leaderPositions, 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial
            color={isDark ? "#FF4D5A" : "#C20114"}
            transparent
            opacity={0}
          />
        </lineSegments>
      </group>
    </>
  );
}
