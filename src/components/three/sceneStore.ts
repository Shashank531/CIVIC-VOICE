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
  /** Blend factor: 0 = Hero stage, 1 = Section 3 story stage */
  storyBlend: 0,
  /** Normalized cursor position -1..1 for subtle parallax & particle repulsion */
  pointerX: 0,
  pointerY: 0,
  /** Smoothly projected 2D coordinates for the 4 ring answer labels (.72 - .86) */
  labels: [
    { x: 0, y: 0, visible: false, anchorX: 0, anchorY: 0 },
    { x: 0, y: 0, visible: false, anchorX: 0, anchorY: 0 },
    { x: 0, y: 0, visible: false, anchorX: 0, anchorY: 0 },
    { x: 0, y: 0, visible: false, anchorX: 0, anchorY: 0 },
  ] as ProjectedLabel[],
};
