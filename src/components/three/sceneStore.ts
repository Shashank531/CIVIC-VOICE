/**
 * Lightweight mutable store read inside R3F useFrame without triggering React re-renders on scroll.
 */
export interface ProjectedLabel {
  x: number;
  y: number;
  visible: boolean;
  anchorX: number;
  anchorY: number;
}

export const sceneState = {
  /** Hero entrance progress 0..1 */
  heroSettled: 0,
  /** Hero scroll exit progress (0 at top, 1 when scrolled into Problem section) */
  heroExit: 0,
  /** Whether Hero or Story section is currently active on screen */
  canvasActive: true,
  /** Section 3 story progress 0..1 */
  storyProgress: 0,
  /** Smoothly damped Section 3 progress rendered in shaders/camera */
  dampedProgress: 0,
  /** Blend factor: 0 = Hero/Problem stage, 1 = Section 3 story stage */
  storyBlend: 0,
  /** Smoothly damped Section 3 camera/stage entrance blend */
  dampedBlend: 0,
  /** Live Sheet transform synced to StoryParticles during lift-off handoff */
  sheetPos: { x: 0, y: 0, z: 0 },
  sheetRot: { x: 0, y: 0, z: 0 },
  sheetScale: 1,
  /** Normalized cursor coordinates -1..1 (viewport space) */
  pointerX: 0,
  pointerY: 0,
  /** 1 only when pointer is actively over the viewport & near 3D subject, else 0 */
  pointerActive: 0,
  /** Smoothly projected 2D coordinates for the 4 ring answer labels (.72 - .86) */
  labels: [
    { x: 0, y: 0, visible: false, anchorX: 0, anchorY: 0 },
    { x: 0, y: 0, visible: false, anchorX: 0, anchorY: 0 },
    { x: 0, y: 0, visible: false, anchorX: 0, anchorY: 0 },
    { x: 0, y: 0, visible: false, anchorX: 0, anchorY: 0 },
  ] as ProjectedLabel[],
};

const canvasActiveListeners = new Set<(active: boolean) => void>();

export function setCanvasActive(active: boolean) {
  if (sceneState.canvasActive === active) return;
  sceneState.canvasActive = active;
  canvasActiveListeners.forEach((listener) => listener(active));
}

export function subscribeCanvasActive(listener: (active: boolean) => void) {
  canvasActiveListeners.add(listener);
  listener(sceneState.canvasActive);
  return () => {
    canvasActiveListeners.delete(listener);
  };
}
