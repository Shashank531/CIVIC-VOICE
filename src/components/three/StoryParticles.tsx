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
  uniform vec3 uPointerWorld;
  uniform float uPointerStrength;

  varying float vAlpha;
  varying float vAccent;

  float staggerStep(float p, float start, float end, float delay) {
    float span = end - start;
    float localStart = start + delay * (span * 0.42);
    float localEnd = localStart + span * 0.58;
    return smoothstep(localStart, localEnd, p);
  }

  void main() {
    float p = uProgress;

    float tLift = staggerStep(p, 0.16, 0.34, aDelay * 0.6);
    float tCluster = staggerStep(p, 0.34, 0.52, aDelay);
    float tRing = staggerStep(p, 0.52, 0.72, aDelay);
    float tDome = staggerStep(p, 0.84, 0.97, aDelay);

    vec3 pos = position;
    pos = mix(pos, aLiftPos, tLift);
    pos = mix(pos, aClusterPos, tCluster);

    // Quadratic Bezier stream into Marker #3
    if (tRing > 0.001 && tDome < 0.999) {
      float u = tRing;
      float inv = 1.0 - u;
      vec3 bez = inv * inv * aClusterPos + 2.0 * inv * u * aRingCtrl + u * u * aRingEnd;
      pos = mix(pos, bez, smoothstep(0.0, 0.18, tRing));
    }

    // Gentle living orbit around Marker #3 during 0.68..0.86
    float holdOrbit = smoothstep(0.66, 0.76, p) * (1.0 - smoothstep(0.84, 0.90, p));
    if (holdOrbit > 0.01) {
      float angle = uTime * 0.65 + aDelay * 6.2831;
      pos.x += cos(angle) * 0.08 * holdOrbit;
      pos.y += sin(angle * 0.8) * 0.045 * holdOrbit;
      pos.z += sin(angle) * 0.08 * holdOrbit;
    }

    // Rise into Civic Voice dome (0.84 - 0.97)
    if (tDome > 0.001) {
      vec3 domeTarget = aDomePos;
      float swirl = (1.0 - tDome) * 0.7;
      float cs = cos(swirl);
      float sn = sin(swirl);
      domeTarget.xz = mat2(cs, -sn, sn, cs) * domeTarget.xz;
      // Gentle living breath once settled
      float settleBreath = smoothstep(0.92, 0.99, p);
      domeTarget.y += sin(uTime * 1.1 + aDelay * 6.28) * 0.018 * settleBreath;
      pos = mix(pos, domeTarget, tDome);
    }

    // Cursor repulsion ONLY when pointer is genuinely hovering over the active 3D geometry
    if (uPointerStrength > 0.005) {
      vec2 delta = pos.xy - uPointerWorld.xy;
      float dist = length(delta);
      float radius = p > 0.84 ? 0.55 : 1.05;
      float maxPush = p > 0.84 ? 0.14 : 0.28;
      float repulse = smoothstep(radius, 0.0, dist) * maxPush * uPointerStrength * smoothstep(0.24, 0.38, p);
      pos.xy += normalize(delta + vec2(0.0001)) * repulse;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float fillerKeep = aRole < 0.5 ? (1.0 - smoothstep(0.18, 0.30, p)) + smoothstep(0.84, 0.95, p) * 0.85 : 1.0;
    float appear = smoothstep(0.17, 0.24, p) * uStoryBlend;

    vAlpha = appear * clamp(fillerKeep, 0.0, 1.0);

    float streamAccent = smoothstep(0.54, 0.72, p) * (1.0 - smoothstep(0.85, 0.91, p));
    float domeAccent = aDomeAccent * smoothstep(0.86, 0.95, p);
    vAccent = clamp(max(streamAccent, domeAccent), 0.0, 1.0);

    float stageScale = mix(4.6, 15.5, smoothstep(0.28, 0.46, p)) * (p > 0.84 ? 0.84 : 1.0);
    float baseSize = aSize * stageScale;
    gl_PointSize = clamp(baseSize * uPixelRatio / max(1.5, -mvPosition.z), 1.2, 12.5);
  }
`;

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
  const trackLineRef = useRef<THREE.LineLoop>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const targetBeamRef = useRef<THREE.Line>(null);

  const { size, camera } = useThree();

  const uniforms = useMemo(
    () => ({
      uProgress: { value: 0 },
      uStoryBlend: { value: 0 },
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
      uPointerWorld: { value: new THREE.Vector3(0, 0, 0) },
      uPointerStrength: { value: 0 },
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

  // 4 leader hairlines radiating from Marker #3
  const labelOffsets = useMemo(
    () => [
      new THREE.Vector3(1.15, 0.98, 0.1),
      new THREE.Vector3(1.5, 0.3, 0.05),
      new THREE.Vector3(1.3, -0.42, 0.1),
      new THREE.Vector3(1.05, -1.12, 0.1),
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

  // Continuous ring track connecting all 40 markers
  const trackGeometry = useMemo(() => {
    const pts = buffers.ringMarkers.map((v) => v.clone());
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [buffers]);

  // Radial spoke line from ring center to Marker #3
  const spokeLineObj = useMemo(() => {
    const target = buffers.ringMarkers[buffers.targetMarkerIndex];
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.15, 0),
      target.clone(),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: isDark ? "#FF4D5A" : "#C20114",
      transparent: true,
      opacity: 0,
    });
    return new THREE.Line(geom, mat);
  }, [buffers, isDark]);

  useEffect(() => {
    (spokeLineObj.material as THREE.LineBasicMaterial).color.set(
      isDark ? "#FF4D5A" : "#C20114",
    );
  }, [isDark, spokeLineObj]);

  useEffect(() => {
    return () => {
      trackGeometry.dispose();
      spokeLineObj.geometry.dispose();
      (spokeLineObj.material as THREE.Material).dispose();
    };
  }, [trackGeometry, spokeLineObj]);

  const tempTarget = useMemo(() => new THREE.Vector3(), []);
  const tempEnd = useMemo(() => new THREE.Vector3(), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndcVec = useMemo(() => new THREE.Vector2(), []);
  const hitPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const rayHit = useMemo(() => new THREE.Vector3(), []);
  const currentRepulseStrength = useRef(0);

  useFrame((state, delta) => {
    const p = sceneState.dampedProgress;
    const blend = sceneState.storyBlend;
    const dt = Math.min(delta, 0.05);

    // Raycast cursor into 3D scene plane (automatically respects camera.setViewOffset!)
    let targetStrength = 0;
    if (sceneState.pointerActive > 0.1 && blend > 0.1) {
      ndcVec.set(sceneState.pointerX, sceneState.pointerY);
      raycaster.setFromCamera(ndcVec, camera);
      if (raycaster.ray.intersectPlane(hitPlane, rayHit)) {
        // Only activate repulsion when cursor is actually hovering over the active 3D cluster/ring/dome
        const activeRadius = p > 0.84 ? 2.45 : 3.2;
        const centerDist = Math.hypot(rayHit.x, rayHit.y);
        if (centerDist < activeRadius) {
          targetStrength = 1;
        }
      }
    }

    currentRepulseStrength.current = THREE.MathUtils.lerp(
      currentRepulseStrength.current,
      targetStrength,
      1 - Math.exp(-8 * dt),
    );

    if (shaderRef.current) {
      shaderRef.current.uniforms.uProgress.value = p;
      shaderRef.current.uniforms.uStoryBlend.value = blend;
      shaderRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      shaderRef.current.uniforms.uPointerWorld.value.copy(rayHit);
      shaderRef.current.uniforms.uPointerStrength.value =
        currentRepulseStrength.current;
    }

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
          m.opacity = ringAlpha * 0.5;
        }
      });
    }

    if (trackLineRef.current) {
      (trackLineRef.current.material as THREE.LineBasicMaterial).opacity =
        ringAlpha * 0.25;
    }

    if (targetBeamRef.current) {
      const spokeOpacity =
        blend *
        THREE.MathUtils.smoothstep(p, 0.64, 0.74) *
        (1 - THREE.MathUtils.smoothstep(p, 0.85, 0.9));
      (targetBeamRef.current.material as THREE.LineBasicMaterial).opacity =
        spokeOpacity * 0.48;
    }

    if (pulseRingRef.current) {
      const pulse = (state.clock.elapsedTime * 0.7) % 1;
      const pulseVisible =
        blend *
        THREE.MathUtils.smoothstep(p, 0.68, 0.75) *
        (1 - THREE.MathUtils.smoothstep(p, 0.85, 0.9));
      pulseRingRef.current.visible = pulseVisible > 0.02;
      pulseRingRef.current.scale.setScalar(1 + pulse * 3.8);
      (pulseRingRef.current.material as THREE.MeshBasicMaterial).opacity =
        pulseVisible * (1 - pulse) * 0.55;
    }

    const labelAlpha =
      blend *
      THREE.MathUtils.smoothstep(p, 0.71, 0.75) *
      (1 - THREE.MathUtils.smoothstep(p, 0.84, 0.88));
    if (leaderLinesRef.current) {
      leaderLinesRef.current.visible = labelAlpha > 0.02;
      (leaderLinesRef.current.material as THREE.LineBasicMaterial).opacity =
        labelAlpha * 0.78;
    }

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

  const targetMarkerPos = buffers.ringMarkers[buffers.targetMarkerIndex];

  return (
    <>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[buffers.startPos, 3]} />
          <bufferAttribute attach="attributes-aLiftPos" args={[buffers.liftPos, 3]} />
          <bufferAttribute attach="attributes-aClusterPos" args={[buffers.clusterPos, 3]} />
          <bufferAttribute attach="attributes-aRingCtrl" args={[buffers.ringCtrl, 3]} />
          <bufferAttribute attach="attributes-aRingEnd" args={[buffers.ringEnd, 3]} />
          <bufferAttribute attach="attributes-aDomePos" args={[buffers.domePos, 3]} />
          <bufferAttribute attach="attributes-aRole" args={[buffers.roles, 1]} />
          <bufferAttribute attach="attributes-aDelay" args={[buffers.delays, 1]} />
          <bufferAttribute attach="attributes-aSize" args={[buffers.sizes, 1]} />
          <bufferAttribute attach="attributes-aDomeAccent" args={[buffers.isDomeAccent, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={shaderRef}
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </points>

      <group ref={ringGroupRef} visible={false}>
        {/* Architectural circular ring guide connecting all 40 markers */}
        <lineLoop ref={trackLineRef} geometry={trackGeometry}>
          <lineBasicMaterial
            color={isDark ? "#9BA3A6" : "#565B5E"}
            transparent
            opacity={0.25}
          />
        </lineLoop>

        {/* Subtle spoke line connecting ring origin to Marker #3 */}
        <primitive ref={targetBeamRef} object={spokeLineObj} />

        {/* Subtle beacon ripple around Marker #3 */}
        <mesh
          ref={pulseRingRef}
          position={targetMarkerPos}
          rotation={[-Math.PI / 2 - 0.36, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.12, 0.145, 36]} />
          <meshBasicMaterial
            color={isDark ? "#FF4D5A" : "#C20114"}
            transparent
            opacity={0}
            side={THREE.DoubleSide}
          />
        </mesh>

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

        <lineSegments ref={leaderLinesRef} visible={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[leaderPositions, 3]} />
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
