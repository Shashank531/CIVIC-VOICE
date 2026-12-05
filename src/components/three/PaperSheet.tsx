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
  // Soft rounded-rect radial falloff mimicking soft upper-left key contact shadow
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

  // Precompute flat base positions so curl deformation stays allocation-free
  const basePositions = useMemo(() => {
    const geo = new THREE.PlaneGeometry(SHEET_W, SHEET_H, SEG_X, SEG_Y);
    const arr = new Float32Array(geo.attributes.position.array);
    geo.dispose();
    return arr;
  }, []);

  const startTimeRef = useRef<number | null>(null);

  useFrame((state) => {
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
    // Hero entrance: settles from 12 degrees of tilt over 1.2s
    const settleT = Math.min(1, elapsed / 1.2);
    const easeOut = 1 - Math.pow(1 - settleT, 3);
    sceneState.heroSettled = easeOut;

    const storyBlend = sceneState.storyBlend;
    const p = sceneState.storyProgress;
    const exit = sceneState.heroExit;

    const maxScaleDesktop = Math.min(
      0.64,
      (viewport.height * 0.43) / SHEET_H,
      (viewport.width * 0.35) / SHEET_W,
    );
    const maxScaleMobile = Math.min(
      0.41,
      (viewport.height * 0.33) / SHEET_H,
      (viewport.width * 0.56) / SHEET_W,
    );
    const heroScale = isMobile ? maxScaleMobile : maxScaleDesktop;
    const heroX = isMobile ? 0.0 : viewport.width * 0.24;
    const heroY = isMobile
      ? viewport.height * 0.23
      : viewport.height * 0.16;

    const heroTiltZ = THREE.MathUtils.lerp(
      THREE.MathUtils.degToRad(12),
      THREE.MathUtils.degToRad(-2.2),
      easeOut,
    );
    const heroTiltY = THREE.MathUtils.lerp(
      THREE.MathUtils.degToRad(-12),
      THREE.MathUtils.degToRad(-5.5),
      easeOut,
    );
    const heroTiltX = THREE.MathUtils.lerp(
      THREE.MathUtils.degToRad(6),
      THREE.MathUtils.degToRad(2),
      easeOut,
    );

    // Drift up and out when scrolling through Section 2 ("The problem")
    const driftY = exit * 5.2;

    // Position blend between Hero state and Story state (centered at 0,0,0 in story)
    const targetX = THREE.MathUtils.lerp(heroX, 0, storyBlend);
    const targetY = THREE.MathUtils.lerp(heroY + driftY, 0, storyBlend);
    const targetScale = THREE.MathUtils.lerp(heroScale, 1.0, storyBlend);

    const idleHoverY =
      Math.sin(state.clock.elapsedTime * 0.9) * 0.035 * (1 - storyBlend);
    const px = sceneState.pointerX * 0.06 * (1 - storyBlend);
    const py = sceneState.pointerY * 0.04 * (1 - storyBlend);

    group.position.set(targetX + px, targetY + idleHoverY + py, 0);
    group.scale.setScalar(targetScale);

    // Rotation settles smoothly to face camera in Story 0..0.18
    group.rotation.z = THREE.MathUtils.lerp(heroTiltZ, 0, storyBlend);
    group.rotation.y = THREE.MathUtils.lerp(
      heroTiltY + sceneState.pointerX * 0.04,
      sceneState.pointerX * 0.025,
      storyBlend,
    );
    group.rotation.x = THREE.MathUtils.lerp(
      heroTiltX - sceneState.pointerY * 0.03,
      -sceneState.pointerY * 0.02,
      storyBlend,
    );

    // Opacity: crisp during Hero and Story 0..0.16, fades cleanly over 0.16..0.24 before particles lift
    let opacity = 1;
    if (storyBlend < 0.5) {
      opacity = Math.max(0, 1 - Math.max(0, exit - 0.55) / 0.35);
    } else {
      opacity = 1 - THREE.MathUtils.smoothstep(p, 0.16, 0.24);
    }
    opacity *= storyBlend > 0.05 ? Math.min(1, (storyBlend - 0.05) / 0.25) : 1;

    group.visible = opacity > 0.01;
    mat.opacity = opacity;
    edgeMat.opacity = opacity;
    shadowMat.opacity = (isDark ? 0.38 : 0.22) * opacity;

    // Subtle paper curl along 80x112 vertices (skip recompute when invisible)
    const curlAmp = THREE.MathUtils.lerp(0.06, 0.2, storyBlend * (1 - Math.min(1, p / 0.2)));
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
      {/* Main matte paper surface (3 x 4.24, 80x112 segments) */}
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

      {/* Thin paper edge thickness backing placed cleanly behind z=0 */}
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

      {/* Soft upper-left directional contact shadow */}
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
