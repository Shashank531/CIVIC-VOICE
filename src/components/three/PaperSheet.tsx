import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createSheetTexture } from "./paperTexture";
import { sceneState } from "./sceneStore";

interface PaperSheetProps {
  isDark: boolean;
  isMobile: boolean;
  onTextureReady?: (textCanvas: HTMLCanvasElement) => void;
}

const SHEET_W = 3.0;
const SHEET_H = 4.24;
const SEG_X = 56;
const SEG_Y = 78;

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, size, size);
  const steps = 36;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const pad = 18 + t * 44;
    const alpha = 0.018 * Math.pow(1 - t, 1.5);
    ctx.fillStyle = `rgba(8, 12, 10, ${alpha.toFixed(4)})`;
    ctx.beginPath();
    ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, 24);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function applyAnalyticalCurl(
  posAttr: THREE.BufferAttribute,
  normAttr: THREE.BufferAttribute,
  basePositions: Float32Array,
  curlAmp: number,
  zBias = 0,
) {
  const pArr = posAttr.array as Float32Array;
  const nArr = normAttr.array as Float32Array;
  const eps = 0.02;

  for (let i = 0; i < pArr.length; i += 3) {
    const bx = basePositions[i];
    const by = basePositions[i + 1];
    const u = (bx + SHEET_W * 0.5) / SHEET_W;
    const v = (by + SHEET_H * 0.5) / SHEET_H;

    const curl = (cu: number, cv: number, ry: number) => {
      const c = Math.pow(Math.max(0, cu), 2.15) * Math.pow(Math.max(0, cv), 1.55) * curlAmp;
      const wave = Math.sin(cu * 2.3 + ry * 0.6) * 0.055 * curlAmp;
      return Math.max(0.0, c + wave);
    };

    const z0 = curl(u, v, by);
    const zx = curl(u + eps / SHEET_W, v, by);
    const zy = curl(u, v + eps / SHEET_H, by + eps);

    pArr[i + 2] = z0 + zBias;

    const dzdx = (zx - z0) / eps;
    const dzdy = (zy - z0) / eps;
    const invLen = 1 / Math.hypot(-dzdx, -dzdy, 1);
    nArr[i] = -dzdx * invLen;
    nArr[i + 1] = -dzdy * invLen;
    nArr[i + 2] = invLen;
  }

  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
}

export function PaperSheet({
  isDark,
  isMobile,
  onTextureReady,
}: PaperSheetProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const backRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const backMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const shadowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const { gl, viewport } = useThree();
  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  const textures = useMemo(() => {
    return createSheetTexture(isDark, maxAnisotropy);
  }, [isDark, maxAnisotropy]);

  const shadowTex = useMemo(() => createSoftShadowTexture(), []);

  useEffect(() => {
    if (onTextureReady) {
      onTextureReady(textures.letterBounds.textCanvas);
    }
    return () => {
      textures.map.dispose();
      textures.normalMap.dispose();
    };
  }, [textures, onTextureReady]);

  useEffect(() => {
    return () => shadowTex.dispose();
  }, [shadowTex]);

  const basePositions = useMemo(() => {
    const geo = new THREE.PlaneGeometry(SHEET_W, SHEET_H, SEG_X, SEG_Y);
    const arr = new Float32Array(geo.attributes.position.array);
    geo.dispose();
    return arr;
  }, []);

  const startTimeRef = useRef<number | null>(null);
  const hoverStrengthRef = useRef(0);
  const lastCurlRef = useRef(-1);
  const wasHiddenBetweenSectionsRef = useRef(false);

  useFrame((state, delta) => {
    const group = groupRef.current;
    const mesh = meshRef.current;
    const back = backRef.current;
    const mat = matRef.current;
    const backMat = backMatRef.current;
    const shadowMat = shadowMatRef.current;
    if (!group || !mesh || !back || !mat || !backMat || !shadowMat) return;

    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }
    const elapsed = state.clock.elapsedTime - startTimeRef.current;
    // Hero entrance settles smoothly from 12 degrees of tilt over 1.2s
    const settleT = Math.min(1, elapsed / 1.2);
    const easeOut = 1 - Math.pow(1 - settleT, 3);
    sceneState.heroSettled = easeOut;

    const blend = sceneState.dampedBlend;
    const p = sceneState.dampedProgress;
    const exit = sceneState.heroExit;

    const maxScaleDesktop = Math.min(
      0.74,
      (viewport.height * 0.56) / SHEET_H,
      (viewport.width * 0.36) / SHEET_W,
    );
    const maxScaleMobile = Math.min(
      0.41,
      (viewport.height * 0.33) / SHEET_H,
      (viewport.width * 0.56) / SHEET_W,
    );
    const heroScale = isMobile ? maxScaleMobile : maxScaleDesktop;
    const heroX = isMobile ? 0.0 : viewport.width * 0.25;
    const heroY = isMobile
      ? viewport.height * 0.23
      : viewport.height * 0.02;

    const heroTiltZ = THREE.MathUtils.lerp(
      THREE.MathUtils.degToRad(12),
      THREE.MathUtils.degToRad(-2.0),
      easeOut,
    );
    const heroTiltY = THREE.MathUtils.lerp(
      THREE.MathUtils.degToRad(-12),
      THREE.MathUtils.degToRad(-5.0),
      easeOut,
    );
    const heroTiltX = THREE.MathUtils.lerp(
      THREE.MathUtils.degToRad(6),
      THREE.MathUtils.degToRad(1.8),
      easeOut,
    );

    // Localized cursor tilt strictly within sheet footprint, fading to zero before particle lift
    const pointerLocalDist = Math.hypot(
      sceneState.pointerX * (viewport.width * 0.5) - group.position.x,
      sceneState.pointerY * (viewport.height * 0.5) - group.position.y,
    );
    const allowStoryHover = 1 - THREE.MathUtils.smoothstep(p, 0.09, 0.15);
    const isNearSheet =
      sceneState.pointerActive > 0.1 &&
      pointerLocalDist < 2.15 &&
      (blend < 0.05 || allowStoryHover > 0.05);

    const dt = Math.min(delta, 0.05);
    hoverStrengthRef.current = THREE.MathUtils.lerp(
      hoverStrengthRef.current,
      isNearSheet ? 1 : 0,
      1 - Math.exp(-7 * dt),
    );
    const h = hoverStrengthRef.current;

    const inStoryPhase = blend > 0.005;
    let targetX = 0;
    let targetY = 0;
    let targetZ = 0;
    let targetScale = 1;
    let rotZ = 0;
    let rotY = 0;
    let rotX = 0;
    let opacity = 1;

    if (!inStoryPhase && exit < 0.72) {
      // Hero / Problem exit phase
      const driftY = exit * 4.0;
      const idleHoverY = Math.sin(state.clock.elapsedTime * 0.85) * 0.026;
      targetX = heroX;
      targetY = heroY + driftY + idleHoverY;
      targetZ = 0;
      targetScale = heroScale;
      rotZ = heroTiltZ;
      rotY = heroTiltY + sceneState.pointerX * 0.055 * h;
      rotX = heroTiltX - sceneState.pointerY * 0.04 * h;
      opacity = Math.max(0, 1 - Math.max(0, exit - 0.34) / 0.36);
      wasHiddenBetweenSectionsRef.current = false;
    } else if (!inStoryPhase) {
      // Quietly park at Story entry pose while invisible in Section 2 -> zero jump into Section 3
      targetX = 0;
      targetY = -0.52;
      targetZ = -1.45;
      targetScale = 0.88;
      rotZ = THREE.MathUtils.degToRad(2.8);
      rotY = 0;
      rotX = THREE.MathUtils.degToRad(5.2);
      opacity = 0;
      if (!wasHiddenBetweenSectionsRef.current) {
        group.position.set(targetX, targetY, targetZ);
        group.rotation.set(rotX, rotY, rotZ);
        group.scale.setScalar(targetScale);
        wasHiddenBetweenSectionsRef.current = true;
      }
    } else {
      // Section 3 Story entrance & fade-out handoff to particles
      const enterT = THREE.MathUtils.smoothstep(blend, 0.0, 0.85);
      const enterEase = 1 - Math.pow(1 - enterT, 3);
      targetX = 0;
      targetY = THREE.MathUtils.lerp(-0.52, 0, enterEase);
      targetZ = THREE.MathUtils.lerp(-1.45, 0, enterEase);
      targetScale = THREE.MathUtils.lerp(0.88, 1.0, enterEase);
      rotZ = THREE.MathUtils.lerp(THREE.MathUtils.degToRad(2.8), 0, enterEase);
      rotY = sceneState.pointerX * 0.024 * h * allowStoryHover;
      rotX =
        THREE.MathUtils.lerp(THREE.MathUtils.degToRad(5.2), 0, enterEase) -
        sceneState.pointerY * 0.02 * h * allowStoryHover;
      opacity =
        THREE.MathUtils.smoothstep(blend, 0.02, 0.45) *
        (1 - THREE.MathUtils.smoothstep(p, 0.16, 0.24));
    }

    const damp = 1 - Math.exp(-11 * dt);
    group.position.x = THREE.MathUtils.lerp(group.position.x, targetX, damp);
    group.position.y = THREE.MathUtils.lerp(group.position.y, targetY, damp);
    group.position.z = THREE.MathUtils.lerp(group.position.z, targetZ, damp);
    group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, targetScale, damp));

    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, rotZ, damp);
    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, rotY, damp);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, rotX, damp);

    // Publish synced sheet transform so StoryParticles lift from exact glyph positions
    sceneState.sheetPos.x = group.position.x;
    sceneState.sheetPos.y = group.position.y;
    sceneState.sheetPos.z = group.position.z;
    sceneState.sheetRot.x = group.rotation.x;
    sceneState.sheetRot.y = group.rotation.y;
    sceneState.sheetRot.z = group.rotation.z;
    sceneState.sheetScale = group.scale.x;

    group.visible = opacity > 0.008;
    mat.opacity = opacity;
    backMat.opacity = opacity * 0.96;
    shadowMat.opacity = (isDark ? 0.42 : 0.2) * opacity;

    // Smooth paper curl settling to flat right before particles lift off (0.13..0.17)
    const curlFadeOut = 1 - THREE.MathUtils.smoothstep(p, 0.13, 0.17);
    const curlAmp = THREE.MathUtils.lerp(0.055, 0.16, blend * curlFadeOut);

    if (Math.abs(curlAmp - lastCurlRef.current) > 0.0005) {
      applyAnalyticalCurl(
        mesh.geometry.attributes.position as THREE.BufferAttribute,
        mesh.geometry.attributes.normal as THREE.BufferAttribute,
        basePositions,
        curlAmp,
        0,
      );
      applyAnalyticalCurl(
        back.geometry.attributes.position as THREE.BufferAttribute,
        back.geometry.attributes.normal as THREE.BufferAttribute,
        basePositions,
        curlAmp,
        -0.012,
      );
      lastCurlRef.current = curlAmp;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={meshRef}>
        <planeGeometry args={[SHEET_W, SHEET_H, SEG_X, SEG_Y]} />
        <meshStandardMaterial
          ref={matRef}
          map={textures.map}
          normalMap={textures.normalMap}
          normalScale={new THREE.Vector2(0.075, 0.075)}
          roughness={0.88}
          metalness={0.0}
          transparent
        />
      </mesh>

      {/* Matched curving subtle backing thickness */}
      <mesh ref={backRef}>
        <planeGeometry args={[SHEET_W * 0.998, SHEET_H * 0.998, SEG_X, SEG_Y]} />
        <meshStandardMaterial
          ref={backMatRef}
          color={isDark ? "#C6C5CF" : "#E8E4DB"}
          roughness={0.94}
          metalness={0.0}
          transparent
          side={THREE.BackSide}
        />
      </mesh>

      {/* Ultra-soft diffused shadow card behind paper */}
      <mesh position={[0.14, -0.18, -0.26]}>
        <planeGeometry args={[SHEET_W * 1.54, SHEET_H * 1.44]} />
        <meshBasicMaterial
          ref={shadowMatRef}
          map={shadowTex}
          transparent
          depthWrite={false}
          opacity={0.2}
        />
      </mesh>
    </group>
  );
}
