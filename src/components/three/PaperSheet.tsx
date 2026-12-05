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
const SEG_X = 80;
const SEG_Y = 112;

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 18; i++) {
    const pad = 28 + i * 2.2;
    const alpha = 0.032 * (1 - i / 20);
    ctx.fillStyle = `rgba(12, 18, 12, ${alpha.toFixed(4)})`;
    ctx.beginPath();
    ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, 16);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function PaperSheet({
  isDark,
  isMobile,
  onTextureReady,
}: PaperSheetProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const edgeRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const edgeMatRef = useRef<THREE.MeshStandardMaterial>(null);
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

  useFrame((state, delta) => {
    const group = groupRef.current;
    const mesh = meshRef.current;
    const mat = matRef.current;
    const edgeMat = edgeMatRef.current;
    const shadowMat = shadowMatRef.current;
    if (!group || !mesh || !mat || !edgeMat || !shadowMat) return;

    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }
    const elapsed = state.clock.elapsedTime - startTimeRef.current;
    // Hero entrance settles smoothly from 12 degrees of tilt over 1.2s
    const settleT = Math.min(1, elapsed / 1.2);
    const easeOut = 1 - Math.pow(1 - settleT, 3);
    sceneState.heroSettled = easeOut;

    const storyBlend = sceneState.storyBlend;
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

    // Only apply pointer tilt when cursor is actually near the sheet
    const pointerLocalDist = Math.hypot(
      sceneState.pointerX * (viewport.width * 0.5) - group.position.x,
      sceneState.pointerY * (viewport.height * 0.5) - group.position.y,
    );
    const isNearSheet = sceneState.pointerActive > 0.1 && pointerLocalDist < 2.2;
    const dt = Math.min(delta, 0.05);
    hoverStrengthRef.current = THREE.MathUtils.lerp(
      hoverStrengthRef.current,
      isNearSheet ? 1 : 0,
      1 - Math.exp(-7 * dt),
    );
    const h = hoverStrengthRef.current;

    let targetX = 0;
    let targetY = 0;
    let targetZ = 0;
    let targetScale = 1;
    let rotZ = 0;
    let rotY = 0;
    let rotX = 0;
    let opacity = 1;

    if (storyBlend < 0.03) {
      // Hero / Problem exit phase: sheet drifts up smoothly as you scroll into Section 2
      const driftY = exit * 4.2;
      const idleHoverY = Math.sin(state.clock.elapsedTime * 0.85) * 0.03;
      targetX = heroX;
      targetY = heroY + driftY + idleHoverY;
      targetZ = 0;
      targetScale = heroScale;
      rotZ = heroTiltZ;
      rotY = heroTiltY + sceneState.pointerX * 0.06 * h;
      rotX = heroTiltX - sceneState.pointerY * 0.045 * h;
      opacity = Math.max(0, 1 - Math.max(0, exit - 0.35) / 0.35);
    } else {
      // Section 3 Story entrance: rises smoothly forward out of depth (never jumps down from top!)
      const enterT = THREE.MathUtils.smoothstep(storyBlend, 0.03, 0.72);
      const enterEase = 1 - Math.pow(1 - enterT, 3);
      targetX = 0;
      targetY = THREE.MathUtils.lerp(-0.45, 0, enterEase);
      targetZ = THREE.MathUtils.lerp(-1.8, 0, enterEase);
      targetScale = THREE.MathUtils.lerp(0.84, 1.0, enterEase);
      rotZ = THREE.MathUtils.lerp(THREE.MathUtils.degToRad(3.5), 0, enterEase);
      rotY = sceneState.pointerX * 0.03 * h;
      rotX = THREE.MathUtils.lerp(THREE.MathUtils.degToRad(6), 0, enterEase) - sceneState.pointerY * 0.025 * h;
      // Fades cleanly over 0.16..0.24 as letters lift off as particles
      opacity = enterEase * (1 - THREE.MathUtils.smoothstep(p, 0.16, 0.24));
    }

    const damp = 1 - Math.exp(-10 * dt);
    group.position.x = THREE.MathUtils.lerp(group.position.x, targetX, damp);
    group.position.y = THREE.MathUtils.lerp(group.position.y, targetY, damp);
    group.position.z = THREE.MathUtils.lerp(group.position.z, targetZ, damp);
    group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, targetScale, damp));

    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, rotZ, damp);
    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, rotY, damp);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, rotX, damp);

    group.visible = opacity > 0.01;
    mat.opacity = opacity;
    edgeMat.opacity = opacity;
    shadowMat.opacity = (isDark ? 0.38 : 0.22) * opacity;

    const curlAmp = THREE.MathUtils.lerp(
      0.06,
      0.2,
      storyBlend * (1 - Math.min(1, p / 0.22)),
    );
    if (group.visible && curlAmp > 0.002) {
      const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = basePositions[i];
        const by = basePositions[i + 1];
        const u = (bx + SHEET_W * 0.5) / SHEET_W;
        const v = (by + SHEET_H * 0.5) / SHEET_H;
        const cornerCurl = Math.pow(u, 2.2) * Math.pow(v, 1.6) * curlAmp;
        const wave = Math.sin(u * 2.4 + by * 0.65) * 0.018 * curlAmp * 4.0;
        arr[i + 2] = Math.max(0.0, cornerCurl + wave);
      }
      posAttr.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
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
          normalScale={new THREE.Vector2(0.04, 0.04)}
          roughness={0.9}
          metalness={0.0}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh ref={edgeRef} position={[0, 0, -0.022]}>
        <boxGeometry args={[SHEET_W * 0.996, SHEET_H * 0.996, 0.018]} />
        <meshStandardMaterial
          ref={edgeMatRef}
          color={isDark ? "#D2D1DA" : "#EFECE5"}
          roughness={0.92}
          metalness={0.0}
          transparent
        />
      </mesh>

      <mesh position={[0.18, -0.22, -0.32]}>
        <planeGeometry args={[SHEET_W * 1.48, SHEET_H * 1.38]} />
        <meshBasicMaterial
          ref={shadowMatRef}
          map={shadowTex}
          transparent
          depthWrite={false}
          opacity={0.22}
        />
      </mesh>
    </group>
  );
}
