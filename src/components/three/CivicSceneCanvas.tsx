import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PaperSheet } from "./PaperSheet";
import { StoryParticles } from "./StoryParticles";
import { sceneState } from "./sceneStore";

interface CivicSceneCanvasProps {
  isDark: boolean;
  isMobile: boolean;
  onReady?: () => void;
  onWebGLError?: () => void;
}

function SceneDirector({
  isDark,
  isMobile,
}: {
  isDark: boolean;
  isMobile: boolean;
}) {
  const { camera, size } = useThree();
  const posVec = useMemoVector(0, 0, 8);
  const lookVec = useMemoVector(0, 0, 0);
  const currentLookVec = useMemoVector(0, 0, 0);

  useEffect(() => {
    return () => {
      (camera as THREE.PerspectiveCamera).clearViewOffset();
    };
  }, [camera]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const camDamp = 1 - Math.exp(-9 * dt);
    const progDamp = 1 - Math.exp(-11 * dt);

    // Smoothly damp both progress and section blend for buttery wheel & scrollbar motion
    sceneState.dampedProgress = THREE.MathUtils.lerp(
      sceneState.dampedProgress,
      sceneState.storyProgress,
      progDamp,
    );
    sceneState.dampedBlend = THREE.MathUtils.lerp(
      sceneState.dampedBlend,
      sceneState.storyBlend,
      progDamp,
    );

    const cam = camera as THREE.PerspectiveCamera;
    const p = sceneState.dampedProgress;
    const blend = sceneState.dampedBlend;

    let tx = 0;
    let ty = 0;
    let tz = 8;
    let ly = 0;

    if (blend > 0.002) {
      if (p < 0.18) {
        tx = 0;
        ty = 0;
        tz = 8;
        ly = 0;
      } else if (p < 0.35) {
        const t = THREE.MathUtils.smoothstep(p, 0.18, 0.35);
        tx = THREE.MathUtils.lerp(0, -1.2, t);
        ty = THREE.MathUtils.lerp(0, 0.3, t);
        tz = THREE.MathUtils.lerp(8, 7, t);
        ly = 0;
      } else if (p < 0.52) {
        const t = THREE.MathUtils.smoothstep(p, 0.35, 0.52);
        tx = THREE.MathUtils.lerp(-1.2, 0, t);
        ty = THREE.MathUtils.lerp(0.3, 0.5, t);
        tz = THREE.MathUtils.lerp(7, 10, t);
        ly = 0;
      } else if (p < 0.72) {
        const t = THREE.MathUtils.smoothstep(p, 0.52, 0.72);
        tx = 0;
        ty = THREE.MathUtils.lerp(0.5, 4.9, t);
        tz = THREE.MathUtils.lerp(10, 10.6, t);
        ly = THREE.MathUtils.lerp(0, 0.1, t);
      } else if (p < 0.86) {
        tx = 0;
        ty = 4.9;
        tz = 10.6;
        ly = 0.1;
      } else {
        const t = THREE.MathUtils.smoothstep(p, 0.86, 1.0);
        tx = 0;
        ty = THREE.MathUtils.lerp(4.9, -1.0, t);
        tz = THREE.MathUtils.lerp(10.6, 11.2, t);
        ly = THREE.MathUtils.lerp(0.1, 0.85, t);
      }
    }

    posVec.set(
      THREE.MathUtils.lerp(0, tx, blend),
      THREE.MathUtils.lerp(0, ty, blend),
      THREE.MathUtils.lerp(8, tz, blend),
    );
    lookVec.set(0, THREE.MathUtils.lerp(0, ly, blend), 0);

    cam.position.lerp(posVec, camDamp);
    currentLookVec.lerp(lookVec, camDamp);
    cam.lookAt(currentLookVec);

    // Smooth continuous viewOffset ramp with zero binary pop
    const offsetEase = THREE.MathUtils.smoothstep(blend, 0.0, 0.65);
    if (offsetEase > 0.001) {
      const offX = isMobile ? 0 : -size.width * 0.185 * offsetEase;
      const offY = isMobile ? size.height * 0.2 * offsetEase : 0;
      cam.setViewOffset(size.width, size.height, offX, offY, size.width, size.height);
    } else {
      cam.clearViewOffset();
    }
    cam.updateProjectionMatrix();
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.92 : 1.55} />
      <directionalLight
        position={[-4.8, 6.2, 6.8]}
        intensity={isDark ? 1.85 : 2.15}
        color={isDark ? "#F5F4FB" : "#FFFDF9"}
      />
      <directionalLight
        position={[5.5, -2.5, 4.5]}
        intensity={isDark ? 0.45 : 0.62}
        color="#D7E6F0"
      />
    </>
  );
}

function useMemoVector(x: number, y: number, z: number) {
  const ref = useRef<THREE.Vector3>(null);
  if (!ref.current) {
    ref.current = new THREE.Vector3(x, y, z);
  }
  return ref.current;
}

export default function CivicSceneCanvas({
  isDark,
  isMobile,
  onReady,
  onWebGLError,
}: CivicSceneCanvasProps) {
  const [fontsReady, setFontsReady] = useState(false);
  const [textCanvas, setTextCanvas] = useState<HTMLCanvasElement | null>(null);
  const [active, setActive] = useState(true);

  useEffect(() => {
    let alive = true;
    document.fonts.ready.then(() => {
      if (alive) setFontsReady(true);
    });

    const onPointerMove = (e: PointerEvent) => {
      sceneState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = -(e.clientY / window.innerHeight) * 2 + 1;
      sceneState.pointerActive = 1;
    };
    const onPointerLeave = () => {
      sceneState.pointerActive = 0;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);

    let rafId = 0;
    const checkActive = () => {
      setActive((prev) =>
        prev !== sceneState.canvasActive ? sceneState.canvasActive : prev,
      );
      rafId = requestAnimationFrame(checkActive);
    };
    rafId = requestAnimationFrame(checkActive);

    return () => {
      alive = false;
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const handleTextureReady = useCallback(
    (canvasEl: HTMLCanvasElement) => {
      setTextCanvas(canvasEl);
      onReady?.();
    },
    [onReady],
  );

  if (!fontsReady) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[5] transition-opacity duration-500 ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      <Canvas
        dpr={[1, 1.75]}
        frameloop={active ? "always" : "demand"}
        camera={{ fov: 35, position: [0, 0, 8], near: 0.1, far: 60 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
        onError={() => onWebGLError?.()}
      >
        <SceneDirector isDark={isDark} isMobile={isMobile} />
        <PaperSheet
          isDark={isDark}
          isMobile={isMobile}
          onTextureReady={handleTextureReady}
        />
        {textCanvas && (
          <StoryParticles
            textCanvas={textCanvas}
            isDark={isDark}
            isMobile={isMobile}
          />
        )}
      </Canvas>
    </div>
  );
}
