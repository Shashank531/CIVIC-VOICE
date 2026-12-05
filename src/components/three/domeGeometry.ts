/**
 * Samples 3D positions for the Civic Voice architectural dome (hemisphere, finial,
 * stepped collar, pitched pediment, fluted classical columns, plinth, and badge arc)
 * purely in code.
 */
export interface DomeSample {
  positions: Float32Array;
  isAccent: Float32Array;
}

export function sampleDomePoints(count: number): DomeSample {
  const positions = new Float32Array(count * 3);
  const isAccent = new Float32Array(count);

  let seed = 9001;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const p = rand();
    let x = 0;
    let y = 0;
    let z = 0;
    let accent = 0;

    if (p < 0.03) {
      // Top finial spire
      const a = rand() * Math.PI * 2;
      const r = 0.07 * Math.sqrt(rand());
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      y = 2.08 + rand() * 0.45;
    } else if (p < 0.42) {
      // Classical hemispherical dome (hollow ribbed shell)
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand()); // 0..PI/2 upper hemisphere
      const radius = 1.38 + (rand() - 0.5) * 0.03;
      x = radius * Math.sin(phi) * Math.cos(theta);
      y = 0.72 + radius * Math.cos(phi) * 0.96;
      z = radius * Math.sin(phi) * Math.sin(theta);
    } else if (p < 0.49) {
      // Stepped circular collar / drum under dome
      const theta = rand() * Math.PI * 2;
      const radius = 1.46 + (rand() - 0.5) * 0.08;
      x = Math.cos(theta) * radius;
      z = Math.sin(theta) * radius;
      y = 0.54 + rand() * 0.2;
    } else if (p < 0.67) {
      // Pitched pediment roof + cornice beam
      const u = rand() * 2 - 1; // -1..1 across pediment span
      const spanX = 2.25;
      const depthZ = 0.85;
      const gableTop = 0.56 - Math.abs(u) * 0.34;
      x = u * spanX;
      z = (rand() - 0.5) * depthZ;
      y = gableTop - rand() * 0.16;
    } else if (p < 0.87) {
      // Classical columns (4 front-facing + rear depth pairs with fluted vertical definition)
      const colCentersX = [-1.65, -0.7, 0.7, 1.65];
      const colCentersZ = [-0.24, 0.24];
      const cx = colCentersX[Math.floor(rand() * colCentersX.length)];
      const cz = colCentersZ[Math.floor(rand() * colCentersZ.length)];
      const fluteStep = Math.floor(rand() * 8) * ((Math.PI * 2) / 8);
      const angle = fluteStep + (rand() - 0.5) * 0.14;
      const r = 0.145 + (rand() - 0.5) * 0.014;
      x = cx + Math.cos(angle) * r;
      z = cz + Math.sin(angle) * r;
      y = -1.25 + rand() * 1.48;
    } else if (p < 0.94) {
      // Two-stepped plinth base
      const step = rand() < 0.5 ? 0 : 1;
      const halfW = step === 0 ? 2.15 : 2.38;
      const depth = step === 0 ? 1.05 : 1.2;
      x = (rand() * 2 - 1) * halfW;
      z = (rand() * 2 - 1) * depth;
      y = (step === 0 ? -1.35 : -1.55) + rand() * 0.12;
    } else if (p < 0.965) {
      // Encircling arc from Civic Voice logo
      const theta = -0.35 + rand() * 4.4;
      const r = 2.55 + (rand() - 0.5) * 0.05;
      x = Math.cos(theta) * r;
      z = Math.sin(theta) * r * 0.48;
      y = -1.38 + Math.sin(theta * 0.7) * 0.2;
    } else {
      // Red verification badge circle on right side of plinth (excluding subtle checkmark arc)
      const a = rand() * Math.PI * 2;
      const r = 0.42 * Math.sqrt(rand());
      const lx = Math.cos(a) * r;
      const ly = Math.sin(a) * r;
      x = 1.88 + lx;
      y = -0.92 + ly;
      z = 0.78 + (rand() - 0.5) * 0.04;
      // Leave crisp checkmark notch un-accented for legibility
      const onTickLeft = Math.abs(ly - (-0.8 * lx - 0.12)) < 0.055 && lx >= -0.18 && lx <= -0.02;
      const onTickRight = Math.abs(ly - (0.95 * lx - 0.08)) < 0.055 && lx >= -0.04 && lx <= 0.22;
      accent = onTickLeft || onTickRight ? 0.0 : 1.0;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    isAccent[i] = accent;
  }

  return { positions, isAccent };
}
