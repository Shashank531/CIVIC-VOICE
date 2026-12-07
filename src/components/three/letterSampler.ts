import * as THREE from "three";
import { sampleDomePoints } from "./domeGeometry";
import { DEPARTMENT_COUNT } from "@/data/departments";

export interface ParticleStoryBuffers {
  count: number;
  startPos: Float32Array;
  liftPos: Float32Array;
  clusterPos: Float32Array;
  ringCtrl: Float32Array;
  ringEnd: Float32Array;
  domePos: Float32Array;
  roles: Float32Array; // 0 = filler, 1 = Place, 2 = Time, 3 = Problem
  delays: Float32Array;
  sizes: Float32Array;
  isDomeAccent: Float32Array;
  ringMarkers: THREE.Vector3[];
  targetMarkerIndex: number;
}

const SHEET_W = 3.0;
const SHEET_H = 4.24;

/**
 * Generates all particle attributes for the 500vh pinned complaint story:
 * 1) Points sampled directly from rendered letter glyphs on the complaint sheet
 * 2) Lifted word separation (0.2 - 1.2 units forward)
 * 3) Three semantic clusters (Place, Time, Problem)
 * 4) Curved routing streams into the first marker on a 93-route ring
 * 5) Rising into the Civic Voice dome sampled from geometry
 */
export function buildParticleStoryBuffers(
  textCanvas: HTMLCanvasElement,
  count: number,
): ParticleStoryBuffers {
  const ctx = textCanvas.getContext("2d")!;
  const w = textCanvas.width;
  const h = textCanvas.height;
  const imgData = ctx.getImageData(0, 0, w, h).data;

  // Collect ink pixel coordinates tagged by role
  const keyCoords: Array<{ u: number; v: number; role: 1 | 2 | 3 }> = [];
  const fillerCoords: Array<{ u: number; v: number }> = [];

  const step = 3;
  for (let py = 0; py < h; py += step) {
    for (let px = 0; px < w; px += step) {
      const idx = (py * w + px) * 4;
      const alpha = imgData[idx + 3];
      if (alpha > 80) {
        const r = imgData[idx];
        const u = px / w - 0.5;
        const v = 0.5 - py / h;
        if (r > 185) {
          keyCoords.push({ u, v, role: 3 });
        } else if (r > 115) {
          keyCoords.push({ u, v, role: 2 });
        } else if (r > 50) {
          keyCoords.push({ u, v, role: 1 });
        } else {
          fillerCoords.push({ u, v });
        }
      }
    }
  }

  // Deterministic PRNG
  let seed = 4242;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Build the central-route ring (radius 4)
  const ringMarkers: THREE.Vector3[] = [];
  const ringRadius = 4.0;
  const tiltMatrix = new THREE.Matrix4().makeRotationX(-0.36);
  for (let m = 0; m < DEPARTMENT_COUNT; m++) {
    const angle = (m / DEPARTMENT_COUNT) * Math.PI * 2 - Math.PI / 2;
    const vec = new THREE.Vector3(
      Math.cos(angle) * ringRadius,
      0.15,
      Math.sin(angle) * ringRadius,
    ).applyMatrix4(tiltMatrix);
    ringMarkers.push(vec);
  }

  const targetMarkerIndex = 0; // Department #1: Agriculture and Farmers Welfare
  const targetMarker = ringMarkers[targetMarkerIndex];

  const dome = sampleDomePoints(count);

  const startPos = new Float32Array(count * 3);
  const liftPos = new Float32Array(count * 3);
  const clusterPos = new Float32Array(count * 3);
  const ringCtrl = new Float32Array(count * 3);
  const ringEnd = new Float32Array(count * 3);
  const roles = new Float32Array(count);
  const delays = new Float32Array(count);
  const sizes = new Float32Array(count);

  // Cluster centers: Place (left), Time (top center), Problem (right)
  const clusterCenters: Record<1 | 2 | 3, THREE.Vector3> = {
    1: new THREE.Vector3(-1.95, 0.25, 0.65),
    2: new THREE.Vector3(0.05, 1.15, 0.45),
    3: new THREE.Vector3(1.85, -0.2, 0.75),
  };

  const keyFraction = 0.72; // Prioritize readable rich key-word shapes + clusters

  for (let i = 0; i < count; i++) {
    const useKey =
      keyCoords.length > 0 && (i / count < keyFraction || fillerCoords.length === 0);

    let sx = 0;
    let sy = 0;
    let role: 0 | 1 | 2 | 3 = 0;

    if (useKey) {
      const sample = keyCoords[Math.floor(rand() * keyCoords.length)];
      sx = sample.u * SHEET_W + (rand() - 0.5) * 0.0025;
      sy = sample.v * SHEET_H + (rand() - 0.5) * 0.0025;
      role = sample.role;
    } else if (fillerCoords.length > 0) {
      const sample = fillerCoords[Math.floor(rand() * fillerCoords.length)];
      sx = sample.u * SHEET_W + (rand() - 0.5) * 0.003;
      sy = sample.v * SHEET_H + (rand() - 0.5) * 0.003;
      role = 0;
    } else {
      sx = (rand() - 0.5) * 2.2;
      sy = (rand() - 0.5) * 2.4;
      role = 1;
    }

    startPos[i * 3] = sx;
    startPos[i * 3 + 1] = sy;
    startPos[i * 3 + 2] = 0.015 + rand() * 0.006;
    roles[i] = role;

    // Stage 2 lift (.18-.35): uniform parallax depth per semantic group so letterforms stay legible
    const groupLiftZ =
      role === 1 ? 0.92 : role === 2 ? 0.64 : role === 3 ? 1.15 : 0.14;
    liftPos[i * 3] = sx + (rand() - 0.5) * 0.005;
    liftPos[i * 3 + 1] = sy + (role === 0 ? -0.025 : 0.04);
    liftPos[i * 3 + 2] = groupLiftZ + (rand() - 0.5) * 0.018;

    // Stage 3 cluster (.35-.52): swirl into three cohesive organic clusters
    const cRole: 1 | 2 | 3 =
      role === 0 ? ((Math.floor(rand() * 3) + 1) as 1 | 2 | 3) : role;
    const center = clusterCenters[cRole];
    const phi = Math.acos(2 * rand() - 1);
    const theta = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.55) * (role === 0 ? 1.15 : 0.72);
    const cx = center.x + rad * Math.sin(phi) * Math.cos(theta);
    const cy = center.y + rad * Math.cos(phi) * 0.85;
    const cz = center.z + rad * Math.sin(phi) * Math.sin(theta);

    clusterPos[i * 3] = cx;
    clusterPos[i * 3 + 1] = cy;
    clusterPos[i * 3 + 2] = cz;

    // Stage 4 stream (.52-.72): Bezier arc control point + target marker 3 arrival cluster
    const arcLift = 1.1 + rand() * 1.65;
    const arcSide = (rand() - 0.5) * 1.4;
    ringCtrl[i * 3] = (cx + targetMarker.x) * 0.5 + arcSide;
    ringCtrl[i * 3 + 1] = (cy + targetMarker.y) * 0.5 + arcLift;
    ringCtrl[i * 3 + 2] = (cz + targetMarker.z) * 0.5 + (rand() - 0.5) * 0.8;

    // Tight orbital cloud right around marker 3
    const mr = Math.pow(rand(), 0.6) * 0.26;
    const mTheta = rand() * Math.PI * 2;
    const mPhi = Math.acos(2 * rand() - 1);
    ringEnd[i * 3] = targetMarker.x + mr * Math.sin(mPhi) * Math.cos(mTheta);
    ringEnd[i * 3 + 1] = targetMarker.y + mr * Math.cos(mPhi);
    ringEnd[i * 3 + 2] = targetMarker.z + mr * Math.sin(mPhi) * Math.sin(mTheta);

    delays[i] = rand();
    sizes[i] = 0.6 + rand() * 0.8; // 0.6 .. 1.4
  }

  return {
    count,
    startPos,
    liftPos,
    clusterPos,
    ringCtrl,
    ringEnd,
    domePos: dome.positions,
    roles,
    delays,
    sizes,
    isDomeAccent: dome.isAccent,
    ringMarkers,
    targetMarkerIndex,
  };
}
