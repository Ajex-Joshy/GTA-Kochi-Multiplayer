// Procedural models for the traffic you actually see on Kochi roads.
// Local frame: +Z forward, +X left, +Y up. Origin on the ground under the centre.

import * as THREE from 'three';
import { loftBody } from './carBody.js';
import { SURF, box, roundBox, cyl, sphere, capsule, torus, tube, decal, merge, part, xf } from './parts.js';

const HALF_PI = Math.PI / 2;

// ------------------------------------------------------------------------------ wheel
/** Unit wheel: radius 1, width 1, axle along X, outer face toward +X. */
export function buildWheel() {
  const pts = [
    [0.6, -0.5],
    [0.84, -0.5],
    [0.965, -0.4],
    [1.0, -0.2],
    [1.0, 0.2],
    [0.965, 0.4],
    [0.84, 0.5],
    [0.6, 0.5],
  ].map((p) => new THREE.Vector2(p[0], p[1]));
  const tire = part(new THREE.LatheGeometry(pts, 14), 'rubber', xf(0, 0, 0, 0, 0, -HALF_PI));
  const parts = [tire];
  parts.push(cyl(0.61, 0.61, 0.72, 10, 'black', xf(0, 0, 0, 0, 0, -HALF_PI)));
  // Rim lip and dish.
  parts.push(torus(0.6, 0.035, 'alloy', xf(0.4, 0, 0, 0, HALF_PI, 0), Math.PI * 2, 4, 14));
  parts.push(cyl(0.57, 0.5, 0.06, 12, 'steel', xf(0.33, 0, 0, 0, 0, -HALF_PI)));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    parts.push(box(0.07, 0.5, 0.13, 'alloy', xf(0.4, Math.cos(a) * 0.3, Math.sin(a) * 0.3, a, 0, 0)));
  }
  parts.push(cyl(0.15, 0.13, 0.1, 8, 'alloy', xf(0.43, 0, 0, 0, 0, -HALF_PI)));
  const g = merge(parts);
  g.userData.unit = true;
  return g;
}

// -------------------------------------------------------------------------------- cars
function carDetails(parts, shape, f, o, rects, plate) {
  const zF = shape.top[shape.top.length - 1][0];
  const zR = shape.top[0][0];
  const hoodY = f.top(zF - 0.17);
  const wF = f.width(zF - 0.17) * 0.86;
  const wR = f.width(zR + 0.17) * 0.86;
  const beltA = f.belt(shape.zones.windshield[1]);

  // Headlights wrap the front corners.
  const zh = zF - 0.17;
  const wH = f.width(zh) * 0.98;
  for (const s of [1, -1]) {
    parts.push(roundBox(o.headW ?? 0.34, o.headH ?? 0.1, 0.1, 0.03, 'head', xf(s * (wH - (o.headW ?? 0.34) / 2 - 0.04), hoodY - 0.1, zh + 0.04, 0, s * 0.42, 0)));
    parts.push(box(0.1, 0.05, 0.05, 'indicator', xf(s * (wH - 0.1), hoodY - 0.19, zh + 0.03, 0, s * 0.6, 0)));
    // Fog lamps.
    parts.push(cyl(0.05, 0.05, 0.05, 8, 'head', xf(s * (wF - 0.2), f.under(zF) + 0.14, zF - 0.03, HALF_PI, 0, 0)));
  }
  // Bumper lips front and rear.
  parts.push(roundBox(wF * 2 + 0.04, 0.15, 0.24, 0.05, 'black', xf(0, f.under(zF - 0.17) + 0.1, zF - 0.09)));
  parts.push(roundBox(wR * 2 + 0.04, 0.15, 0.24, 0.05, 'black', xf(0, f.under(zR + 0.17) + 0.1, zR + 0.09)));
  // Grille, lower intake, badge.
  parts.push(roundBox(o.grilleW ?? 0.78, o.grilleH ?? 0.13, 0.06, 0.03, 'black', xf(0, hoodY - 0.07, zF - 0.005)));
  parts.push(box((o.grilleW ?? 0.78) * 0.96, 0.018, 0.02, 'chrome', xf(0, hoodY - 0.005, zF + 0.02)));
  parts.push(roundBox(0.95, 0.15, 0.06, 0.03, 'black', xf(0, f.under(zF) + 0.13, zF - 0.01)));
  parts.push(cyl(0.045, 0.045, 0.02, 12, 'chrome', xf(0, hoodY - 0.07, zF + 0.03, HALF_PI, 0, 0)));
  // Plates.
  parts.push(decal(0.46, 0.115, plate, xf(0, f.under(zF) + 0.29, zF + 0.036)));
  parts.push(decal(0.46, 0.115, plate, xf(0, o.rearPlateY ?? 0.62, zR - 0.036, 0, Math.PI, 0)));
  // Tail lamps sit flush in the rear corners.
  const zt = zR + 0.17;
  const wT = f.width(zt) * 0.98;
  for (const s of [1, -1]) {
    parts.push(roundBox(o.tailW ?? 0.2, o.tailH ?? 0.26, 0.1, 0.03, 'tail', xf(s * (wT - (o.tailW ?? 0.2) / 2 - 0.04), o.tailY ?? 0.9, zt - 0.04, 0, -s * 0.4, 0)));
    parts.push(box(0.1, 0.06, 0.05, 'indicator', xf(s * (wT - 0.14), (o.tailY ?? 0.9) - (o.tailH ?? 0.26) / 2 - 0.05, zt - 0.05, 0, -s * 0.4, 0)));
    // Reflectors low in the bumper.
    parts.push(box(0.14, 0.035, 0.02, 'tail', xf(s * (wR - 0.25), f.under(zR) + 0.12, zR - 0.02)));
  }
  parts.push(box(0.9, 0.03, 0.02, 'chrome', xf(0, (o.rearPlateY ?? 0.62) + 0.1, zR - 0.03)));
  // Mirrors and door handles.
  const zm = shape.zones.windshield[1] - 0.14;
  const wm = f.width(zm);
  for (const s of [1, -1]) {
    parts.push(roundBox(0.1, 0.11, 0.17, 0.035, 'paint', xf(s * (wm + 0.085), beltA + 0.07, zm, 0, s * 0.15, 0)));
    parts.push(box(0.1, 0.03, 0.04, 'black', xf(s * (wm + 0.02), beltA + 0.04, zm)));
    for (const hz of o.handles) parts.push(roundBox(0.025, 0.035, 0.15, 0.01, 'chrome', xf(s * (f.width(hz) * 0.988 + 0.004), f.belt(hz) - 0.11, hz)));
    // Door seams as thin dark strips.
    for (const dz of o.seams) {
      const w = f.width(dz);
      parts.push(box(0.012, f.belt(dz) - f.under(dz) - 0.2, 0.014, 'black', xf(s * (w * 0.992 + 0.001), (f.belt(dz) + f.under(dz)) / 2 + 0.04, dz)));
    }
    // Wheel arch trims.
    for (const wz of o.axles) {
      parts.push(torus(o.wheelR + 0.06, 0.032, 'black', xf(s * (f.width(wz) - 0.012), o.wheelR - 0.01, wz, 0, HALF_PI, 0), Math.PI, 4, 10));
    }
  }
  // Exhaust tip and antenna.
  parts.push(cyl(0.028, 0.028, 0.14, 8, 'chrome', xf(-wR * 0.55, f.under(zR) + 0.03, zR + 0.03, HALF_PI, 0, 0)));
  parts.push(tube([0, f.top(-0.9) + 0.02, -0.95], [0, f.top(-0.9) + 0.2, -1.15], 0.008, 'black', 5));
  if (o.roofRails) {
    for (const s of [1, -1]) {
      parts.push(tube([s * 0.58, f.top(-1.2) + 0.06, -1.35], [s * 0.58, f.top(0) + 0.06, 0.15], 0.02, 'steel', 6));
      for (const z of [-1.3, -0.6, 0.1]) parts.push(tube([s * 0.58, f.top(z) - 0.01, z], [s * 0.58, f.top(z) + 0.06, z], 0.016, 'steel', 5));
    }
  }
}

function carWheels(f, o) {
  const wheels = [];
  for (const [i, z] of o.axles.entries()) {
    for (const s of [1, -1]) {
      wheels.push({ x: s * (f.width(z) - o.wheelW / 2 + 0.035), y: o.wheelR, z, r: o.wheelR, w: o.wheelW, side: s, steer: i === 0 });
    }
  }
  return wheels;
}

const SHAPES = {
  hatchback: {
    shape: {
      top: [[-1.92, 0.98], [-1.8, 1.0], [-1.74, 1.04], [-1.3, 1.49], [-0.55, 1.525], [0.12, 1.5], [0.95, 1.0], [1.45, 0.93], [1.76, 0.86], [1.92, 0.84]],
      belt: [[-1.92, 0.93], [-1.2, 0.99], [0.95, 0.94], [1.92, 0.8]],
      width: [[-1.92, 0.8], [-1.6, 0.835], [-0.6, 0.85], [0.9, 0.85], [1.5, 0.84], [1.92, 0.8]],
      roofWidth: [[-1.92, 0.72], [-1.74, 0.72], [-1.3, 0.63], [0.12, 0.61], [0.95, 0.73], [1.92, 0.7]],
      under: [[-1.92, 0.3], [-1.5, 0.22], [-0.9, 0.19], [0.9, 0.19], [1.5, 0.22], [1.92, 0.29]],
      zones: { windshield: [0.14, 0.93], rear: [-1.72, -1.32], side: [-1.24, 0.66], pillars: [-0.36], pillarWidth: 0.1 },
    },
    o: { axles: [1.22, -1.23], wheelR: 0.292, wheelW: 0.2, handles: [0.0, -0.78], seams: [0.62, -0.36, -1.12], tailY: 0.9, tailH: 0.24, tailW: 0.15, rearPlateY: 0.78 },
    size: { length: 3.84, width: 1.7, height: 1.52 },
    seat: { x: -0.36, y: 0.55, z: 0.05 },
  },
  sedan: {
    shape: {
      top: [[-2.2, 0.97], [-1.5, 1.03], [-1.3, 1.06], [-0.72, 1.45], [-0.2, 1.485], [0.36, 1.455], [1.16, 0.99], [1.7, 0.92], [2.04, 0.85], [2.2, 0.83]],
      belt: [[-2.2, 0.92], [-1.3, 0.98], [1.16, 0.93], [2.2, 0.8]],
      width: [[-2.2, 0.8], [-1.8, 0.84], [-0.6, 0.86], [1.1, 0.86], [1.7, 0.85], [2.2, 0.8]],
      roofWidth: [[-2.2, 0.72], [-1.3, 0.72], [-0.72, 0.62], [0.36, 0.61], [1.16, 0.74], [2.2, 0.7]],
      under: [[-2.2, 0.3], [-1.7, 0.21], [-1.0, 0.18], [1.1, 0.18], [1.7, 0.21], [2.2, 0.29]],
      zones: { windshield: [0.38, 1.14], rear: [-1.28, -0.74], side: [-0.98, 0.88], pillars: [-0.06], pillarWidth: 0.1 },
    },
    o: { axles: [1.4, -1.28], wheelR: 0.3, wheelW: 0.205, handles: [0.3, -0.5], seams: [0.86, -0.06, -0.96], tailY: 0.9, tailH: 0.14, tailW: 0.3, rearPlateY: 0.7, grilleW: 0.86 },
    size: { length: 4.4, width: 1.72, height: 1.49 },
    seat: { x: -0.37, y: 0.52, z: 0.2 },
  },
  suv: {
    shape: {
      top: [[-2.2, 1.14], [-2.03, 1.2], [-1.7, 1.665], [-0.6, 1.72], [0.36, 1.68], [1.1, 1.18], [1.7, 1.1], [2.04, 1.04], [2.2, 1.02]],
      belt: [[-2.2, 1.08], [-1.6, 1.13], [1.1, 1.1], [2.2, 0.98]],
      width: [[-2.2, 0.86], [-1.8, 0.895], [-0.6, 0.91], [1.1, 0.91], [1.7, 0.895], [2.2, 0.86]],
      roofWidth: [[-2.2, 0.8], [-2.03, 0.8], [-1.7, 0.7], [0.36, 0.68], [1.1, 0.8], [2.2, 0.76]],
      under: [[-2.2, 0.4], [-1.7, 0.3], [-1.0, 0.26], [1.1, 0.26], [1.7, 0.3], [2.2, 0.4]],
      zones: { windshield: [0.38, 1.08], rear: [-2.01, -1.72], side: [-1.62, 0.8], pillars: [-0.12, -1.02], pillarWidth: 0.1 },
      crown: 0.02,
    },
    o: { axles: [1.36, -1.34], wheelR: 0.355, wheelW: 0.235, handles: [0.25, -0.62], seams: [0.78, -0.12, -1.05], tailY: 1.12, tailH: 0.3, tailW: 0.15, rearPlateY: 0.95, grilleW: 0.98, grilleH: 0.2, headH: 0.15, roofRails: true },
    size: { length: 4.4, width: 1.82, height: 1.74 },
    seat: { x: -0.39, y: 0.72, z: 0.2 },
  },
};

function buildCar(kind, rects, plateIndex) {
  const def = SHAPES[kind];
  const body = loftBody(def.shape);
  const f = body.userData.fn;
  const parts = [body];
  carDetails(parts, def.shape, f, def.o, rects, rects.plates[plateIndex % rects.plates.length]);
  return { geometry: merge(parts), wheels: carWheels(f, def.o), size: def.size, seat: def.seat };
}

// ------------------------------------------------------------------------ auto rickshaw
function buildAuto(rects, plateIndex) {
  const shape = {
    top: [[-1.3, 1.6], [-1.2, 1.64], [-0.95, 1.73], [0.35, 1.72], [0.6, 1.66], [0.93, 1.04], [1.12, 0.98], [1.34, 0.92]],
    belt: [[-1.3, 0.98], [0.93, 0.99], [1.34, 0.86]],
    width: [[-1.3, 0.65], [0.2, 0.66], [0.6, 0.6], [0.95, 0.46], [1.2, 0.32], [1.34, 0.26]],
    roofWidth: [[-1.3, 0.6], [0.35, 0.6], [0.93, 0.44], [1.34, 0.24]],
    under: [[-1.3, 0.3], [-1.0, 0.27], [0.7, 0.27], [1.1, 0.36], [1.34, 0.46]],
    zones: { windshield: [0.62, 0.92], rear: [-1.19, -1.0], side: [-0.98, 0.6], pillars: [-0.18, 0.56], pillarWidth: 0.07 },
    roofSurface: 'canvasYellow',
    lowerSurface: 'black',
    openSides: true,
    pillarSurface: 'black',
    edgeDrop: 0.1,
    roofInset: 0.8,
    bumper: 0.1,
    crown: 0.05,
    nose: 0.1,
    capSurface: 'black',
  };
  const body = loftBody(shape);
  const parts = [body];
  // Yellow waist band - the Kerala auto look.
  for (const s of [1, -1]) {
    parts.push(box(0.012, 0.09, 1.9, 'yellow', xf(s * 0.662, 0.86, -0.25)));
  }
  parts.push(box(1.1, 0.09, 0.012, 'yellow', xf(0, 0.86, -1.268)));
  // Single headlamp, indicators, front mudguard.
  parts.push(cyl(0.1, 0.1, 0.1, 14, 'chrome', xf(0, 0.82, 1.28, HALF_PI, 0, 0)));
  parts.push(cyl(0.085, 0.085, 0.02, 14, 'head', xf(0, 0.82, 1.335, HALF_PI, 0, 0)));
  for (const s of [1, -1]) {
    parts.push(sphere(0.04, 'indicator', xf(s * 0.3, 0.86, 1.14)));
    parts.push(box(0.12, 0.1, 0.04, 'tail', xf(s * 0.5, 0.7, -1.31)));
    parts.push(box(0.08, 0.06, 0.04, 'indicator', xf(s * 0.5, 0.6, -1.31)));
    parts.push(tube([s * 0.55, 1.12, 1.0], [s * 0.74, 1.2, 0.98], 0.012, 'black', 5));
    parts.push(roundBox(0.03, 0.14, 0.1, 0.012, 'black', xf(s * 0.76, 1.22, 0.98)));
  }
  parts.push(torus(0.26, 0.05, 'black', xf(0, 0.22, 0.98, 0, HALF_PI, 0), Math.PI, 4, 10));
  // Passenger bench and driver seat visible through the open sides.
  parts.push(roundBox(1.1, 0.14, 0.42, 0.04, 'seat', xf(0, 0.62, -0.72)));
  parts.push(roundBox(1.1, 0.5, 0.1, 0.04, 'seat', xf(0, 0.9, -0.95, -0.15, 0, 0)));
  parts.push(roundBox(0.5, 0.12, 0.36, 0.04, 'seat', xf(0, 0.64, 0.12)));
  parts.push(tube([0, 0.95, 0.62], [0, 0.66, 0.85], 0.02, 'black', 6));
  parts.push(tube([-0.24, 0.97, 0.6], [0.24, 0.97, 0.6], 0.018, 'black', 6));
  // Flat rear panel: black body below, yellow hood above.
  parts.push(roundBox(1.26, 0.62, 0.06, 0.03, 'black', xf(0, 0.7, -1.27)));
  parts.push(roundBox(1.2, 0.72, 0.06, 0.03, 'canvasYellow', xf(0, 1.32, -1.24, 0.08, 0, 0)));
  parts.push(box(0.62, 0.22, 0.02, 'glass', xf(0, 1.5, -1.275, 0.08, 0, 0)));
  // Rear panel artwork and commercial (yellow) plates.
  parts.push(decal(0.62, 0.3, rects.autoRear, xf(0, 1.18, -1.285, -0.08, Math.PI, 0)));
  const plate = rects.platesYellow[plateIndex % rects.platesYellow.length];
  parts.push(decal(0.4, 0.1, plate, xf(0, 0.62, -1.31, 0, Math.PI, 0)));
  parts.push(decal(0.34, 0.085, plate, xf(0, 0.62, 1.2, -0.25, 0, 0)));
  const wheels = [
    { x: 0, y: 0.2, z: 0.98, r: 0.2, w: 0.11, side: 1, steer: true },
    { x: 0.6, y: 0.2, z: -0.86, r: 0.2, w: 0.12, side: 1, steer: false },
    { x: -0.6, y: 0.2, z: -0.86, r: 0.2, w: 0.12, side: -1, steer: false },
  ];
  return { geometry: merge(parts), wheels, size: { length: 2.65, width: 1.34, height: 1.76 }, seat: { x: 0, y: 0.7, z: 0.12 } };
}

// ---------------------------------------------------------------------------------- bus
function buildBus(rects, livery, index) {
  const L = 10.4;
  const zF = L / 2;
  const zR = -L / 2;
  const ksrtc = livery === 'ksrtc';
  const shape = {
    top: [[zR, 3.08], [zR + 0.7, 3.14], [zF - 0.7, 3.14], [zF, 3.08]],
    belt: [[zR, 1.42], [zF, 1.42]],
    width: [[zR, 1.25], [zF, 1.25]],
    roofWidth: [[zR, 1.2], [zF, 1.2]],
    under: [[zR, 0.5], [zR + 1.2, 0.4], [zF - 1.2, 0.4], [zF, 0.5]],
    zones: {
      side: [zR + 0.5, zF - 0.55],
      pillars: [],
      pillarWidth: 0.12,
    },
    nose: 0.22,
    capSurface: ksrtc ? 'ksrtcRed' : 'paint',
    edgeDrop: 0.52,
    roofInset: 0.9,
    sill: 0.06,
    crown: 0.06,
    bumper: 0.12,
    roofSurface: ksrtc ? 'cream' : null,
    lowerSurface: ksrtc ? 'ksrtcRed' : null,
    stripe: ksrtc ? 'ksrtcRed' : null,
    pillarSurface: ksrtc ? 'ksrtcRed' : 'paint',
  };
  for (let z = zR + 1.1; z < zF - 0.9; z += 1.12) shape.zones.pillars.push(z);
  const body = loftBody(shape);
  const parts = [body];
  const sideY = 1.12;
  if (ksrtc) {
    // Cream band under the windows with the corporation's name.
    for (const s of [1, -1]) {
      parts.push(box(0.014, 0.2, L - 1.2, 'cream', xf(s * 1.254, 1.27, 0)));
      parts.push(decal(3.4, 0.5, rects.ksrtcSide, xf(s * 1.262, sideY - 0.28, 0.6, 0, s * HALF_PI, 0)));
      parts.push(decal(2.4, 0.36, rects.ksrtcType, xf(s * 1.262, sideY - 0.28, -2.9, 0, s * HALF_PI, 0)));
    }
  } else {
    const name = rects.privateNames[index % rects.privateNames.length];
    for (const s of [1, -1]) {
      parts.push(decal(L - 2.6, 0.62, name, xf(s * 1.262, sideY - 0.26, -0.1, 0, s * HALF_PI, 0)));
      parts.push(box(0.014, 0.1, L - 1.2, 'chrome', xf(s * 1.256, 1.36, 0)));
    }
  }
  // Flat glazed front and rear with the destination board above the windscreen.
  parts.push(roundBox(2.2, 1.35, 0.06, 0.05, 'glass', xf(0, 1.98, zF - 0.02)));
  parts.push(roundBox(2.2, 0.36, 0.06, 0.03, 'black', xf(0, 2.86, zF - 0.015)));
  parts.push(roundBox(2.1, 0.95, 0.06, 0.05, 'glass', xf(0, 2.1, zR + 0.02)));
  const board = rects.boards[index % rects.boards.length];
  parts.push(decal(1.95, 0.27, board, xf(0, 2.73, zF + 0.02)));
  parts.push(decal(1.5, 0.2, board, xf(0, 2.72, zR - 0.02, 0, Math.PI, 0)));
  // Lamps, grille, bumpers, plates.
  for (const s of [1, -1]) {
    parts.push(roundBox(0.34, 0.2, 0.1, 0.05, 'head', xf(s * 0.82, 0.98, zF - 0.02)));
    parts.push(box(0.14, 0.12, 0.06, 'indicator', xf(s * 1.06, 0.98, zF - 0.05, 0, s * 0.4, 0)));
    parts.push(box(0.16, 0.36, 0.06, 'tail', xf(s * 0.98, 1.3, zR + 0.0)));
    parts.push(box(0.16, 0.14, 0.06, 'indicator', xf(s * 0.98, 1.04, zR + 0.0)));
    // Big mirrors on stalks.
    parts.push(tube([s * 1.2, 2.3, zF - 0.4], [s * 1.5, 2.1, zF - 0.18], 0.02, 'black', 6));
    parts.push(roundBox(0.06, 0.42, 0.22, 0.03, 'black', xf(s * 1.52, 1.95, zF - 0.16)));
    // Entry door outline on the left, as in every Kerala bus.
    parts.push(box(0.016, 1.9, 0.03, 'black', xf(s * 1.256, 1.4, zF - 1.3)));
  }
  parts.push(roundBox(1.2, 0.34, 0.06, 0.04, 'black', xf(0, 0.98, zF - 0.0)));
  parts.push(roundBox(2.5, 0.24, 0.2, 0.05, 'darkGrey', xf(0, 0.6, zF - 0.06)));
  parts.push(roundBox(2.5, 0.24, 0.2, 0.05, 'darkGrey', xf(0, 0.62, zR + 0.06)));
  const plate = rects.platesYellow[index % rects.platesYellow.length];
  parts.push(decal(0.6, 0.15, plate, xf(0, 0.62, zF + 0.05)));
  parts.push(decal(0.6, 0.15, plate, xf(0, 0.95, zR - 0.03, 0, Math.PI, 0)));
  // Roof luggage rail and vents.
  for (const s of [1, -1]) parts.push(tube([s * 0.95, 3.26, zR + 1.2], [s * 0.95, 3.26, zF - 2.2], 0.02, 'steel', 5));
  for (const z of [-3, 0, 3]) parts.push(roundBox(0.7, 0.1, 0.9, 0.04, 'darkGrey', xf(0, 3.22, z)));
  // Wheel arches.
  const axles = [zF - 2.0, zR + 2.7];
  for (const s of [1, -1]) for (const z of axles) parts.push(torus(0.56, 0.05, 'black', xf(s * 1.245, 0.48, z, 0, HALF_PI, 0), Math.PI, 4, 10));
  const wheels = [];
  for (const [i, z] of axles.entries()) for (const s of [1, -1]) wheels.push({ x: s * 1.1, y: 0.5, z, r: 0.5, w: 0.3, side: s, steer: i === 0 });
  return { geometry: merge(parts), wheels, size: { length: L, width: 2.5, height: 3.2 }, seat: { x: -0.7, y: 1.4, z: zF - 1.0 } };
}

// ------------------------------------------------------------------------- komban tourist bus
export function buildKomban(rects, variant = 0) {
  const L = 11.4;
  const zF = L / 2; // 5.7
  const zR = -L / 2; // -5.7
  const W = 2.60;
  const H = 3.65;

  // Variant 0: Komban Dawood ("Rise of a Don") - Black/Red camo, Union Jack, red neon accents
  // Variant 1: Komban Bombay ("History of Darkness") - Flame graphics, amber/orange neon accents
  const haloColor = variant === 0 ? 'neonRed' : 'neonAmber';
  const grillNeon = variant === 0 ? 'neonRed' : 'neonAmber';
  const cabinNeon = variant === 0 ? 'neonRed' : 'neonBlue';
  const underglowCol = variant === 0 ? 'neonRed' : 'neonBlue';

  const shape = {
    top: [
      [zR, 3.52],
      [zR + 0.8, 3.62],
      [zF - 1.2, 3.64],
      [zF - 0.4, 3.58], // aerodynamic front visor slope
      [zF, 3.48],
    ],
    belt: [
      [zR, 1.45],
      [zF, 1.45],
    ],
    width: [
      [zR, 1.28],
      [zF - 0.8, 1.28],
      [zF, 1.24],
    ],
    roofWidth: [
      [zR, 1.24],
      [zF, 1.22],
    ],
    under: [
      [zR, 0.52],
      [zR + 1.2, 0.44],
      [zF - 1.2, 0.44],
      [zF, 0.50],
    ],
    zones: {
      side: [zR + 0.6, zF - 0.6],
      pillars: [],
      pillarWidth: 0.08,
    },
    nose: 0.28,
    capSurface: 'black',
    edgeDrop: 0.55,
    roofInset: 0.94,
    sill: 0.06,
    crown: 0.05,
    bumper: 0.15,
  };
  for (let z = zR + 1.1; z < zF - 0.9; z += 1.15) shape.zones.pillars.push(z);

  const body = loftBody(shape);
  const parts = [body];

  // 1. FRONT VISOR, 8 ROOF PROJECTORS & KOMBAN LOGO
  // Giant curved one-piece front coach windshield
  parts.push(roundBox(2.36, 1.60, 0.08, 0.06, 'glass', xf(0, 2.30, zF - 0.02, -0.06, 0, 0)));
  // Aerodynamic upper roof visor cap
  parts.push(roundBox(2.44, 0.42, 0.35, 0.08, 'black', xf(0, 3.42, zF - 0.18, 0.12, 0, 0)));

  // Giant Metallic 3D Gothic/Graffiti "Komban" Windshield Header Logo
  parts.push(decal(2.28, 0.44, rects.kombanLogo, xf(0, 3.08, zF + 0.03, -0.06, 0, 0)));

  // 8 Roof Projector Spotlights with Glowing Neon Halo Rings (Signature Komban Feature!)
  for (let i = 0; i < 8; i++) {
    const rx = -1.05 + (i / 7) * 2.10;
    // Aerodynamic black pod bucket
    parts.push(cyl(0.10, 0.10, 0.16, 14, 'black', xf(rx, 3.52, zF - 0.08, HALF_PI, 0, 0)));
    // Chrome dish
    parts.push(cyl(0.08, 0.06, 0.04, 12, 'chrome', xf(rx, 3.52, zF - 0.01, HALF_PI, 0, 0)));
    // Center high-beam projector lens
    parts.push(sphere(0.038, 'head', xf(rx, 3.52, zF + 0.01)));
    // Glowing Neon Halo Ring around the perimeter
    parts.push(torus(0.09, 0.018, haloColor, xf(rx, 3.52, zF, 0, 0, 0), Math.PI * 2, 6, 16));
  }

  // 2. WINDSHIELD INTERIOR DJ CABIN (Visible through the glass!)
  // Glowing neon dashboard ribbon outline tracing the instrument console
  parts.push(roundBox(1.90, 0.04, 0.70, 0.02, 'darkGrey', xf(0, 1.48, zF - 0.75)));
  parts.push(torus(0.75, 0.018, cabinNeon, xf(0, 1.51, zF - 0.65, HALF_PI, 0, 0), Math.PI, 4, 16));
  parts.push(tube([-0.85, 1.51, zF - 0.4], [0.85, 1.51, zF - 0.4], 0.02, cabinNeon, 6));
  // Driver steering wheel & seat
  parts.push(torus(0.24, 0.025, 'black', xf(-0.68, 1.76, zF - 0.65, 0.5, 0, 0), Math.PI * 2, 6, 14));
  parts.push(cyl(0.04, 0.04, 0.4, 8, 'steel', xf(-0.68, 1.62, zF - 0.75, 0.5, 0, 0)));
  parts.push(roundBox(0.48, 0.65, 0.45, 0.06, 'seat', xf(-0.68, 1.55, zF - 1.15)));
  // Ceiling DJ disco light domes (pulsing RGB strobe effect!)
  parts.push(sphere(0.12, 'discoLight', xf(0, 3.32, zF - 1.2)));
  parts.push(sphere(0.12, 'discoLight', xf(0, 3.32, 0.0)));
  parts.push(sphere(0.12, 'discoLight', xf(0, 3.32, zR + 1.5)));

  // 3. FRONT FASCIA, GRILLE & QUAD HALO HEADLIGHTS
  // Glowing Neon Outline Frame tracing the lower front grille and bumper
  parts.push(roundBox(2.28, 0.03, 0.03, 0.015, grillNeon, xf(0, 1.34, zF + 0.01)));
  parts.push(roundBox(2.28, 0.03, 0.03, 0.015, grillNeon, xf(0, 0.72, zF + 0.01)));
  parts.push(tube([-1.14, 0.72, zF + 0.01], [-1.14, 1.34, zF + 0.01], 0.016, grillNeon, 6));
  parts.push(tube([1.14, 0.72, zF + 0.01], [1.14, 1.34, zF + 0.01], 0.016, grillNeon, 6));

  // Front center black honeycomb grille
  parts.push(roundBox(1.36, 0.42, 0.08, 0.04, 'black', xf(0, 1.04, zF + 0.01)));
  parts.push(box(1.28, 0.02, 0.02, 'steel', xf(0, 1.16, zF + 0.05)));
  parts.push(box(1.28, 0.02, 0.02, 'steel', xf(0, 0.94, zF + 0.05)));

  // Center Front Grill Badge: Dawood or Bombay
  const frontBadge = variant === 0 ? rects.kombanDawoodFront : rects.kombanBombayFront;
  parts.push(decal(1.08, 0.28, frontBadge, xf(0, 1.04, zF + 0.06)));

  // Bombay special windshield visor badge if variant 1
  if (variant === 1) {
    parts.push(decal(0.96, 0.18, rects.kombanBombayVisor, xf(0, 1.62, zF + 0.04)));
  }

  // Quad Halo Projector Headlights
  for (const s of [1, -1]) {
    // Outer cluster housing
    parts.push(roundBox(0.48, 0.24, 0.10, 0.04, 'black', xf(s * 0.88, 1.04, zF)));
    // Dual halo projector rings per side
    for (const [offset, ringCol] of [[-0.12, 'head'], [0.12, grillNeon]]) {
      parts.push(torus(0.065, 0.014, ringCol, xf(s * (0.88 + offset), 1.04, zF + 0.04), Math.PI * 2, 6, 14));
      parts.push(sphere(0.038, 'head', xf(s * (0.88 + offset), 1.04, zF + 0.045)));
    }
    // High-mounted eyebrow LED DRL light ribbon
    parts.push(box(0.46, 0.02, 0.03, grillNeon, xf(s * 0.88, 1.18, zF + 0.04)));
    // Swept indicator
    parts.push(box(0.12, 0.04, 0.03, 'indicator', xf(s * 1.14, 1.04, zF + 0.02, 0, s * 0.4, 0)));
  }

  // 4. HEAVY-DUTY FRONT CRASH GUARD ("FUSION" BULL BAR)
  const barMat = 'darkGrey';
  parts.push(tube([-0.90, 0.42, zF + 0.12], [0.90, 0.42, zF + 0.12], 0.032, barMat, 8));
  parts.push(tube([-0.75, 0.72, zF + 0.14], [0.75, 0.72, zF + 0.14], 0.028, barMat, 8));
  for (const s of [1, -1]) {
    parts.push(tube([s * 0.75, 0.42, zF + 0.12], [s * 0.75, 0.72, zF + 0.14], 0.028, barMat, 8));
    parts.push(tube([s * 0.90, 0.42, zF + 0.12], [s * 0.95, 0.65, zF + 0.08], 0.028, barMat, 8));
  }
  // Central chrome "FUSION" badge plate
  parts.push(roundBox(0.68, 0.11, 0.04, 0.02, 'steel', xf(0, 0.72, zF + 0.155)));
  parts.push(decal(0.64, 0.09, rects.kombanFusion, xf(0, 0.72, zF + 0.178)));

  // 4 Massive Auxiliary Fog/Spot Lights on Bull Bar (Amber & Red)
  const fogConfigs = [
    { x: -0.52, y: 0.58, col: 'neonAmber' },
    { x: -0.20, y: 0.58, col: 'neonRed' },
    { x: 0.20, y: 0.58, col: 'neonRed' },
    { x: 0.52, y: 0.58, col: 'neonAmber' },
  ];
  for (const f of fogConfigs) {
    // Heavy black bucket
    parts.push(cyl(0.09, 0.09, 0.10, 12, 'black', xf(f.x, f.y, zF + 0.14, HALF_PI, 0, 0)));
    // Chrome dish
    parts.push(cyl(0.075, 0.06, 0.03, 10, 'chrome', xf(f.x, f.y, zF + 0.19, HALF_PI, 0, 0)));
    // Bright center bulb
    parts.push(sphere(0.035, 'head', xf(f.x, f.y, zF + 0.205)));
    // Heavy glowing halo ring
    parts.push(torus(0.08, 0.016, f.col, xf(f.x, f.y, zF + 0.20, 0, 0, 0), Math.PI * 2, 6, 14));
  }

  // Front yellow Kerala number plate (KL-51 for Dawood, KL-57 for Bombay)
  const kPlate = rects.platesYellow[(variant === 0 ? 0 : 1) % rects.platesYellow.length];
  parts.push(decal(0.56, 0.14, kPlate, xf(0, 0.44, zF + 0.155)));

  // 5. SIDES, PASSENGER GLASS & LIVERY
  const sideLivery = variant === 0 ? rects.kombanDawoodSide : rects.kombanBombaySide;
  for (const s of [1, -1]) {
    // Continuous dark passenger glass side panels
    parts.push(box(0.02, 1.45, L - 1.2, 'glass', xf(s * 1.295, 2.30, 0)));
    // Full-length Komban side livery graphic
    parts.push(decal(L - 1.6, 1.15, sideLivery, xf(s * 1.305, 1.05, 0, 0, s * HALF_PI, 0)));
    // Roofline LED clearance lights (amber along sides)
    for (let z = zR + 1.2; z <= zF - 1.2; z += 1.8) {
      parts.push(box(0.03, 0.03, 0.06, 'indicator', xf(s * 1.27, 3.52, z)));
    }
    // Aerodynamic curved luxury coach mirrors on swan stalks
    parts.push(tube([s * 1.22, 2.50, zF - 0.4], [s * 1.60, 2.35, zF - 0.12], 0.025, 'black', 6));
    parts.push(roundBox(0.08, 0.52, 0.26, 0.04, 'black', xf(s * 1.62, 2.15, zF - 0.10, 0, s * 0.12, 0)));
    // LED arrow repeater light on mirror back
    parts.push(box(0.018, 0.14, 0.04, 'indicator', xf(s * 1.65, 2.15, zF - 0.10)));
    // Passenger entrance door on left side
    if (s === -1) {
      parts.push(box(0.015, 2.2, 0.02, 'steel', xf(s * 1.298, 1.45, zF - 1.5)));
      parts.push(box(0.015, 2.2, 0.02, 'steel', xf(s * 1.298, 1.45, zF - 2.5)));
      parts.push(roundBox(0.02, 0.14, 0.04, 0.01, 'chrome', xf(s * 1.305, 1.25, zF - 1.6)));
    }
    // Underglow neon strips under chassis!
    parts.push(box(0.04, 0.04, L - 3.2, underglowCol, xf(s * 1.05, 0.38, 0)));
    // Luggage bay seams and chrome latches
    for (let z = -2.8; z <= 2.2; z += 1.6) {
      parts.push(box(0.015, 0.65, 0.015, 'darkGrey', xf(s * 1.296, 0.85, z)));
      parts.push(roundBox(0.015, 0.04, 0.08, 0.01, 'chrome', xf(s * 1.302, 0.85, z)));
    }
  }

  // 6. REAR FASCIA & AERODYNAMICS
  // Rear roof spoiler wing
  parts.push(roundBox(2.48, 0.10, 0.45, 0.04, 'black', xf(0, 3.65, zR + 0.22)));
  // Integrated full-width high-mount LED stop light bar
  parts.push(box(1.80, 0.035, 0.03, 'tail', xf(0, 3.62, zR - 0.02)));
  // Tinted rear glass window
  parts.push(roundBox(2.25, 1.10, 0.06, 0.04, 'glass', xf(0, 2.45, zR + 0.02)));
  // Vertical LED taillight clusters
  for (const s of [1, -1]) {
    parts.push(roundBox(0.18, 0.95, 0.08, 0.03, 'black', xf(s * 1.08, 1.35, zR)));
    parts.push(roundBox(0.12, 0.22, 0.03, 0.015, 'tail', xf(s * 1.08, 1.65, zR - 0.04))); // Stop/tail
    parts.push(roundBox(0.12, 0.22, 0.03, 0.015, 'indicator', xf(s * 1.08, 1.40, zR - 0.04))); // Indicator
    parts.push(roundBox(0.12, 0.16, 0.03, 0.015, 'head', xf(s * 1.08, 1.18, zR - 0.04))); // Reverse
    parts.push(roundBox(0.12, 0.12, 0.03, 0.015, 'tail', xf(s * 1.08, 1.00, zR - 0.04))); // Reflector
  }
  // Rear bumper with heavy steel protection
  parts.push(roundBox(2.56, 0.26, 0.24, 0.05, 'darkGrey', xf(0, 0.58, zR - 0.08)));
  parts.push(decal(0.56, 0.14, kPlate, xf(0, 0.65, zR - 0.21, 0, Math.PI, 0)));
  // Quad chrome exhaust tips
  for (const s of [1, -1]) {
    parts.push(cyl(0.045, 0.045, 0.18, 10, 'chrome', xf(s * 0.82, 0.42, zR - 0.12, HALF_PI, 0, 0)));
    parts.push(cyl(0.045, 0.045, 0.18, 10, 'chrome', xf(s * 0.94, 0.42, zR - 0.12, HALF_PI, 0, 0)));
  }

  // 7. WHEEL ARCHES & HEAVY-DUTY WHEELS
  const axles = [zF - 2.1, zR + 2.5];
  for (const s of [1, -1]) {
    for (const z of axles) {
      parts.push(torus(0.58, 0.05, 'black', xf(s * 1.25, 0.52, z, 0, HALF_PI, 0), Math.PI, 4, 12));
    }
  }

  // 6 Heavy-duty wheels (front single, rear dual wheels)
  const wheels = [
    { x: 1.14, y: 0.52, z: axles[0], r: 0.52, w: 0.32, side: 1, steer: true },
    { x: -1.14, y: 0.52, z: axles[0], r: 0.52, w: 0.32, side: -1, steer: true },
    { x: 1.10, y: 0.52, z: axles[1], r: 0.52, w: 0.44, side: 1, steer: false },
    { x: -1.10, y: 0.52, z: axles[1], r: 0.52, w: 0.44, side: -1, steer: false },
  ];

  return {
    geometry: merge(parts),
    wheels,
    size: { length: L, width: W, height: H },
    seat: { x: -0.68, y: 1.55, z: zF - 1.15 },
  };
}

// ------------------------------------------------------------------------------- rider
function rider(parts, o) {
  const { hipY, hipZ, handY, handZ, handX, footY, footZ, footX, shirt = 'cloth' } = o;
  const hip = [0, hipY, hipZ];
  const shoulderY = hipY + 0.5;
  const shoulderZ = hipZ + 0.14;
  // Torso, leaning into the bars.
  parts.push(capsule(0.15, 0.34, shirt, xf(0, hipY + 0.27, hipZ + 0.07, 0.26, 0, 0, 1.18, 1, 0.82)));
  parts.push(sphere(0.105, 'skin', xf(0, shoulderY + 0.2, shoulderZ + 0.06)));
  parts.push(sphere(0.135, 'helmet', xf(0, shoulderY + 0.24, shoulderZ + 0.05, 0, 0, 0, 1, 1.02, 1.12), 10, 8));
  parts.push(box(0.2, 0.07, 0.02, 'glass', xf(0, shoulderY + 0.23, shoulderZ + 0.195)));
  for (const s of [1, -1]) {
    const sh = [s * 0.2, shoulderY, shoulderZ];
    const el = [s * (handX + 0.06), (shoulderY + handY) / 2 - 0.04, (shoulderZ + handZ) / 2 - 0.02];
    const hand = [s * handX, handY, handZ];
    parts.push(tube(sh, el, 0.052, shirt, 7, 0.045));
    parts.push(tube(el, hand, 0.042, 'skin', 7, 0.036));
    parts.push(sphere(0.045, 'skin', xf(hand[0], hand[1], hand[2])));
    const knee = [s * (footX + 0.02), hipY - 0.02, (hipZ + footZ) / 2 + 0.22];
    const foot = [s * footX, footY, footZ];
    parts.push(tube([s * 0.1, hip[1], hip[2]], knee, 0.085, 'trouser', 8, 0.068));
    parts.push(tube(knee, [foot[0], foot[1] + 0.08, foot[2]], 0.064, 'trouser', 8, 0.05));
    parts.push(roundBox(0.09, 0.08, 0.25, 0.03, 'black', xf(foot[0], foot[1] + 0.03, foot[2] + 0.06)));
  }
}

// -------------------------------------------------------------------------- motorcycle
function buildMotorcycle(rects, plateIndex, withRider) {
  const parts = [];
  const R = 0.31;
  const zf = 0.7;
  const zr = -0.66;
  // Engine, frame and tank.
  parts.push(roundBox(0.26, 0.3, 0.38, 0.05, 'darkGrey', xf(0, 0.43, 0.06)));
  parts.push(cyl(0.11, 0.1, 0.22, 10, 'steel', xf(0, 0.6, 0.12, 0.35, 0, 0)));
  parts.push(tube([0, 0.88, 0.46], [0, 0.34, 0.34], 0.025, 'black', 6));
  parts.push(tube([0, 0.62, -0.18], [0, 0.34, 0.34], 0.022, 'black', 6));
  parts.push(tube([0, 0.78, -0.2], [0, 0.72, -0.78], 0.025, 'black', 6));
  parts.push(sphere(0.2, 'paint', xf(0, 0.84, 0.2, 0, 0, 0, 0.8, 0.66, 1.5), 12, 8));
  parts.push(roundBox(0.27, 0.09, 0.64, 0.04, 'seat', xf(0, 0.82, -0.36, 0.04, 0, 0)));
  for (const s of [1, -1]) {
    parts.push(roundBox(0.03, 0.2, 0.36, 0.015, 'paint', xf(s * 0.13, 0.66, -0.3)));
    // Swing arm and rear shock.
    parts.push(tube([s * 0.08, 0.36, -0.12], [s * 0.08, R, zr], 0.022, 'steel', 6));
    parts.push(tube([s * 0.11, 0.72, -0.5], [s * 0.1, R + 0.03, zr + 0.05], 0.022, 'chrome', 6));
    // Fork legs.
    parts.push(tube([s * 0.085, R, zf], [s * 0.085, 1.0, 0.44], 0.024, 'chrome', 6));
    parts.push(tube([s * 0.12, 0.3, -0.05], [s * 0.2, 0.3, -0.05], 0.014, 'black', 5));
    parts.push(tube([s * 0.3, 1.06, 0.4], [s * 0.34, 1.2, 0.36], 0.008, 'black', 4));
    parts.push(roundBox(0.11, 0.07, 0.02, 0.01, 'black', xf(s * 0.35, 1.23, 0.35)));
    parts.push(sphere(0.03, 'indicator', xf(s * 0.16, 0.94, 0.56)));
    parts.push(sphere(0.03, 'indicator', xf(s * 0.15, 0.78, -0.86)));
  }
  // Tail, fenders, exhaust.
  parts.push(roundBox(0.2, 0.12, 0.34, 0.04, 'paint', xf(0, 0.8, -0.8, 0.22, 0, 0)));
  parts.push(roundBox(0.12, 0.06, 0.04, 0.015, 'tail', xf(0, 0.8, -0.985)));
  parts.push(torus(R + 0.045, 0.04, 'paint', xf(0, R, zf, 0, HALF_PI, 0, 1, 1, 2.2), Math.PI * 0.62, 5, 12));
  parts.push(torus(R + 0.05, 0.04, 'black', xf(0, R, zr, 0, HALF_PI, 0, 1, 1, 2.4), Math.PI * 0.5, 5, 12));
  parts.push(tube([-0.13, 0.34, 0.2], [-0.16, 0.3, -0.3], 0.024, 'chrome', 6));
  parts.push(tube([-0.16, 0.3, -0.3], [-0.19, 0.42, -0.95], 0.042, 'chrome', 8, 0.05));
  // Handlebar, clocks, headlamp.
  parts.push(tube([-0.33, 1.06, 0.4], [0.33, 1.06, 0.4], 0.016, 'black', 6));
  for (const s of [1, -1]) parts.push(tube([s * 0.24, 1.06, 0.4], [s * 0.36, 1.06, 0.38], 0.022, 'rubber', 6));
  parts.push(roundBox(0.2, 0.2, 0.16, 0.06, 'paint', xf(0, 0.96, 0.58)));
  parts.push(cyl(0.08, 0.08, 0.04, 14, 'head', xf(0, 0.95, 0.665, HALF_PI, 0, 0)));
  parts.push(roundBox(0.16, 0.06, 0.08, 0.02, 'black', xf(0, 1.08, 0.5, -0.5, 0, 0)));
  parts.push(decal(0.2, 0.1, rects.plates[plateIndex % rects.plates.length], xf(0, 0.62, -1.0, 0.2, Math.PI, 0)));
  if (withRider) rider(parts, { hipY: 0.9, hipZ: -0.3, handY: 1.06, handZ: 0.39, handX: 0.3, footY: 0.3, footZ: -0.05, footX: 0.19 });
  const wheels = [
    { x: 0, y: R, z: zf, r: R, w: 0.1, side: 1, steer: true },
    { x: 0, y: R, z: zr, r: R, w: 0.12, side: 1, steer: false },
  ];
  return { geometry: merge(parts), wheels, size: { length: 2.05, width: 0.75, height: 1.25 }, seat: { x: 0, y: 0.86, z: -0.3 }, twoWheeler: true };
}

// ----------------------------------------------------------------------------- scooter
function buildScooter(rects, plateIndex, withRider) {
  const parts = [];
  const R = 0.225;
  const zf = 0.62;
  const zr = -0.6;
  // Front apron and floorboard.
  parts.push(roundBox(0.46, 0.62, 0.1, 0.05, 'paint', xf(0, 0.66, 0.42, -0.18, 0, 0)));
  parts.push(roundBox(0.4, 0.06, 0.5, 0.025, 'black', xf(0, 0.3, 0.1)));
  // Rear body shell.
  parts.push(sphere(0.3, 'paint', xf(0, 0.52, -0.5, 0, 0, 0, 0.8, 0.82, 1.5), 12, 8));
  parts.push(roundBox(0.36, 0.26, 0.3, 0.05, 'paint', xf(0, 0.48, -0.16)));
  parts.push(roundBox(0.32, 0.1, 0.74, 0.04, 'seat', xf(0, 0.79, -0.42)));
  parts.push(roundBox(0.14, 0.08, 0.04, 0.02, 'tail', xf(0, 0.64, -0.945)));
  parts.push(tube([-0.18, 0.76, -0.78], [0.18, 0.76, -0.78], 0.014, 'steel', 5));
  // Steering column, handlebar cowl with the headlamp.
  parts.push(tube([0, R, zf], [0, 1.0, 0.36], 0.03, 'black', 6));
  parts.push(roundBox(0.5, 0.14, 0.18, 0.05, 'paint', xf(0, 1.02, 0.36)));
  parts.push(roundBox(0.2, 0.09, 0.04, 0.02, 'head', xf(0, 0.98, 0.455)));
  parts.push(torus(R + 0.04, 0.045, 'paint', xf(0, R, zf, 0, HALF_PI, 0, 1, 1, 2.2), Math.PI * 0.7, 5, 12));
  for (const s of [1, -1]) {
    parts.push(tube([s * 0.22, 1.03, 0.35], [s * 0.34, 1.03, 0.33], 0.022, 'rubber', 6));
    parts.push(tube([s * 0.2, 1.08, 0.36], [s * 0.3, 1.22, 0.33], 0.008, 'black', 4));
    parts.push(roundBox(0.1, 0.07, 0.02, 0.01, 'black', xf(s * 0.31, 1.25, 0.32)));
    parts.push(sphere(0.028, 'indicator', xf(s * 0.2, 0.76, 0.475)));
    parts.push(sphere(0.028, 'indicator', xf(s * 0.17, 0.62, -0.9)));
  }
  parts.push(tube([-0.18, 0.3, -0.25], [-0.2, 0.32, -0.85], 0.04, 'steel', 8));
  parts.push(decal(0.2, 0.1, rects.plates[plateIndex % rects.plates.length], xf(0, 0.5, -0.96, 0.15, Math.PI, 0)));
  if (withRider) rider(parts, { hipY: 0.87, hipZ: -0.36, handY: 1.04, handZ: 0.34, handX: 0.29, footY: 0.33, footZ: 0.12, footX: 0.12 });
  const wheels = [
    { x: 0, y: R, z: zf, r: R, w: 0.1, side: 1, steer: true },
    { x: 0, y: R, z: zr, r: R, w: 0.11, side: 1, steer: false },
  ];
  return { geometry: merge(parts), wheels, size: { length: 1.85, width: 0.7, height: 1.15 }, seat: { x: 0, y: 0.84, z: -0.4 }, twoWheeler: true };
}

// ------------------------------------------------------------------------- defender
export function buildDefender(rects, variant = 0) {
  const shape = {
    top: [
      [-2.38, 1.30],
      [-2.34, 1.94],
      [-1.80, 1.96],
      [-0.40, 1.96],
      [0.40, 1.95],
      [0.72, 1.28],
      [1.50, 1.25],
      [2.22, 1.22],
      [2.34, 1.18],
    ],
    belt: [
      [-2.38, 1.26],
      [-1.80, 1.26],
      [0.72, 1.25],
      [2.34, 1.14],
    ],
    width: [
      [-2.38, 0.98],
      [-1.80, 1.01],
      [0.0, 1.01],
      [1.50, 1.01],
      [2.34, 0.96],
    ],
    roofWidth: [
      [-2.38, 0.90],
      [-2.34, 0.90],
      [-1.80, 0.88],
      [0.40, 0.86],
      [0.72, 0.90],
      [2.34, 0.90],
    ],
    under: [
      [-2.38, 0.48],
      [-1.80, 0.38],
      [0.0, 0.36],
      [1.50, 0.38],
      [2.34, 0.46],
    ],
    zones: {
      windshield: [0.42, 0.70],
      rear: [-2.32, -2.15],
      side: [-2.05, 0.40],
      pillars: [-0.35, -1.25],
      pillarWidth: 0.12,
    },
    roofSurface: variant === 2 ? 'white' : 'black',
    lowerSurface: 'black',
    pillarSurface: 'black',
    capSurface: 'black',
    crown: 0.02,
    nose: 0.14,
    sill: 0.12,
  };

  const body = loftBody(shape);
  const parts = [body];
  const plate = rects.plates[variant % rects.plates.length];

  // 1. FRONT FASCIA & LIGHTING
  // Signature Halo LED DRLs (circular rings) and bi-LED projectors
  for (const s of [1, -1]) {
    // Recessed headlight housing
    parts.push(roundBox(0.26, 0.22, 0.08, 0.03, 'black', xf(s * 0.72, 1.08, 2.30, 0, s * 0.08, 0)));
    // Circular halo DRL ring (lit with LIGHT.HEAD)
    parts.push(torus(0.08, 0.016, 'head', xf(s * 0.72, 1.08, 2.33, 0, s * 0.08, 0), Math.PI * 2, 6, 16));
    // Center projector bulb
    parts.push(sphere(0.045, 'head', xf(s * 0.72, 1.08, 2.32)));
    // Amber corner indicator
    parts.push(box(0.06, 0.04, 0.02, 'indicator', xf(s * 0.88, 1.08, 2.27, 0, s * 0.4, 0)));
    // Lower fog lamp pods
    parts.push(roundBox(0.12, 0.08, 0.06, 0.02, 'darkGrey', xf(s * 0.80, 0.64, 2.30)));
    parts.push(box(0.06, 0.04, 0.02, 'head', xf(s * 0.80, 0.64, 2.33)));
  }

  // Upper narrow grille bar
  parts.push(roundBox(0.88, 0.10, 0.06, 0.02, 'black', xf(0, 1.08, 2.33)));
  parts.push(box(0.84, 0.02, 0.02, 'darkGrey', xf(0, 1.08, 2.35)));
  // Land Rover oval badge (offset to driver side)
  parts.push(cyl(0.032, 0.032, 0.015, 12, 'steel', xf(0.24, 1.08, 2.35, HALF_PI, 0, 0)));

  // Clamshell hood with raised power dome
  const hoodColor = (variant === 0 || variant === 3 || variant === 4) ? 'black' : 'paint';
  parts.push(roundBox(0.70, 0.025, 1.35, 0.02, hoodColor, xf(0, 1.28, 1.48, -0.02, 0, 0)));
  // Checkerplate rubber treadplate styling on hood shoulders
  for (const s of [1, -1]) {
    parts.push(box(0.16, 0.012, 0.52, 'black', xf(s * 0.62, 1.26, 1.55, -0.02, 0, 0)));
  }
  // "DEFENDER" chrome lettering spread across the front nose
  parts.push(box(0.64, 0.018, 0.015, 'steel', xf(0, 1.205, 2.325, 0.1, 0, 0)));

  // Bumper structure and massive lower air intake
  parts.push(roundBox(2.02, 0.28, 0.22, 0.06, 'black', xf(0, 0.68, 2.24)));
  parts.push(roundBox(1.08, 0.24, 0.08, 0.03, 'black', xf(0, 0.68, 2.32)));
  parts.push(box(0.96, 0.02, 0.02, 'darkGrey', xf(0, 0.64, 2.34)));
  parts.push(box(0.96, 0.02, 0.02, 'darkGrey', xf(0, 0.72, 2.34)));

  // Aluminum front skid plate
  parts.push(roundBox(0.84, 0.18, 0.26, 0.04, 'steel', xf(0, 0.44, 2.22, 0.28, 0, 0)));
  for (const s of [1, -1]) {
    const loopColor = variant === 4 ? 'indicator' : 'black';
    parts.push(torus(0.04, 0.014, loopColor, xf(s * 0.35, 0.44, 2.28, HALF_PI, 0, 0)));
  }

  // Front number plate
  parts.push(decal(0.46, 0.115, plate, xf(0, 0.54, 2.365)));

  // 2. REAR TAILGATE & FULL-SIZE SPARE WHEEL
  // Tailgate mount
  parts.push(roundBox(0.26, 0.36, 0.20, 0.04, 'black', xf(0, 1.16, -2.38)));
  if (variant === 2) {
    // Heritage Hard Spare Wheel Cover (Fuji White matching roof)
    parts.push(cyl(0.39, 0.39, 0.25, 20, 'white', xf(0, 1.16, -2.54, HALF_PI, 0, 0)));
    parts.push(cyl(0.24, 0.24, 0.02, 14, 'darkGrey', xf(0, 1.16, -2.67, HALF_PI, 0, 0)));
  } else {
    // Full-size exposed rugged off-road spare wheel
    parts.push(cyl(0.38, 0.38, 0.24, 18, 'rubber', xf(0, 1.16, -2.54, HALF_PI, 0, 0)));
    parts.push(torus(0.33, 0.065, 'rubber', xf(0, 1.16, -2.54), Math.PI * 2, 6, 20));
    const rimMat = variant === 3 ? 'black' : 'alloy';
    parts.push(cyl(0.27, 0.23, 0.08, 14, rimMat, xf(0, 1.16, -2.64, HALF_PI, 0, 0)));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      parts.push(box(0.06, 0.24, 0.06, rimMat, xf(0, 1.16 + Math.cos(a) * 0.14, -2.65 + Math.sin(a) * 0.14, a, 0, 0)));
    }
    parts.push(cyl(0.07, 0.07, 0.05, 12, 'black', xf(0, 1.16, -2.67, HALF_PI, 0, 0)));
  }

  // Tailgate door handle & shutline
  parts.push(box(0.012, 1.30, 0.02, 'black', xf(-0.72, 1.25, -2.38)));
  parts.push(roundBox(0.028, 0.04, 0.16, 0.012, 'black', xf(0.58, 1.16, -2.40)));

  // Signature Vertical LED Cube Taillights (stacked dual cubes)
  for (const s of [1, -1]) {
    parts.push(roundBox(0.14, 0.44, 0.08, 0.025, 'black', xf(s * 0.94, 1.25, -2.36)));
    parts.push(roundBox(0.09, 0.09, 0.035, 0.02, 'tail', xf(s * 0.94, 1.36, -2.395)));
    parts.push(roundBox(0.09, 0.09, 0.035, 0.02, 'tail', xf(s * 0.94, 1.16, -2.395)));
    parts.push(box(0.08, 0.025, 0.025, 'indicator', xf(s * 0.94, 1.26, -2.395)));
    parts.push(box(0.12, 0.03, 0.02, 'tail', xf(s * 0.72, 0.62, -2.37)));
  }

  // High-mounted center stop lamp
  parts.push(box(0.32, 0.025, 0.04, 'tail', xf(0, 1.94, -2.34)));

  // Rear bumper & skid plate
  parts.push(roundBox(2.02, 0.24, 0.18, 0.05, 'black', xf(0, 0.62, -2.33)));
  parts.push(roundBox(0.92, 0.16, 0.22, 0.04, 'steel', xf(0, 0.46, -2.30, -0.25, 0, 0)));
  parts.push(decal(0.46, 0.115, plate, xf(0, 0.72, -2.43, 0, Math.PI, 0)));

  // Exhaust tips
  if (variant === 3) {
    // Quad exhaust tips for V8 Stealth spec
    for (const s of [1, -1]) {
      parts.push(cyl(0.032, 0.032, 0.12, 8, 'steel', xf(s * 0.68, 0.48, -2.30, HALF_PI, 0, 0)));
      parts.push(cyl(0.032, 0.032, 0.12, 8, 'steel', xf(s * 0.76, 0.48, -2.30, HALF_PI, 0, 0)));
    }
  } else {
    // Dual twin large chrome exhaust tips
    for (const s of [1, -1]) {
      parts.push(cyl(0.038, 0.038, 0.12, 8, 'steel', xf(s * 0.72, 0.48, -2.30, HALF_PI, 0, 0)));
    }
  }

  // 3. SIDES, ROOF & SIGNATURE ELEMENTS
  for (const s of [1, -1]) {
    // Iconic Defender C-Pillar Floating Square Graphic
    parts.push(roundBox(0.025, 0.36, 0.38, 0.035, 'paint', xf(s * 0.975, 1.54, -0.92)));
    // Alpine roof edge glass windows
    parts.push(box(0.02, 0.07, 0.42, 'glass', xf(s * 0.86, 1.93, -0.85)));
    // Flared muscular wheel arch trims
    parts.push(torus(0.44, 0.045, 'black', xf(s * 0.985, 0.38, 1.48, 0, HALF_PI, 0), Math.PI, 4, 12));
    parts.push(torus(0.44, 0.045, 'black', xf(s * 0.985, 0.38, -1.54, 0, HALF_PI, 0), Math.PI, 4, 12));
    // Black side rock sliders / sills
    parts.push(box(0.06, 0.10, 2.80, 'black', xf(s * 0.97, 0.42, -0.03)));
    // Flush door handles
    for (const hz of [0.25, -0.65]) {
      parts.push(roundBox(0.025, 0.035, 0.15, 0.01, 'darkGrey', xf(s * 0.995, 1.15, hz)));
    }
    // Door shut seams
    for (const dz of [0.72, -0.15, -1.10]) {
      parts.push(box(0.012, 0.75, 0.014, 'black', xf(s * 0.995, 0.82, dz)));
    }
    // Heavy-duty side mirrors
    parts.push(box(0.12, 0.035, 0.04, 'black', xf(s * 0.98, 1.28, 0.68)));
    parts.push(roundBox(0.12, 0.14, 0.19, 0.035, 'black', xf(s * 1.08, 1.34, 0.68, 0, s * 0.12, 0)));
    parts.push(box(0.02, 0.02, 0.12, 'indicator', xf(s * 1.13, 1.34, 0.68, 0, s * 0.12, 0)));
    // Sleek roof rails
    parts.push(tube([s * 0.74, 1.99, -2.15], [s * 0.74, 1.99, 0.35], 0.018, 'black', 6));
    for (const z of [-2.0, -1.0, 0.2]) {
      parts.push(tube([s * 0.74, 1.94, z], [s * 0.74, 1.99, z], 0.016, 'black', 5));
    }
  }

  // Aerodynamic Sharkfin antenna
  parts.push(roundBox(0.05, 0.08, 0.16, 0.02, 'black', xf(0, 2.01, -2.05, 0.3, 0, 0)));

  // 4. VARIANT-SPECIFIC AUTHENTIC LAND ROVER ACCESSORIES
  if (variant === 1) {
    // Variant 1: Fuji White Explorer Pack
    // Exterior Side-Mounted Gear Carrier Box on right rear pillar
    parts.push(roundBox(0.24, 0.36, 0.52, 0.035, 'darkGrey', xf(1.08, 1.54, -0.92)));
    parts.push(box(0.02, 0.05, 0.12, 'black', xf(1.21, 1.54, -0.92)));
    // Heavy-duty Expedition Roof Platform Rack
    parts.push(tube([0.76, 2.07, -2.1], [0.76, 2.07, 0.35], 0.018, 'black', 6));
    parts.push(tube([-0.76, 2.07, -2.1], [-0.76, 2.07, 0.35], 0.018, 'black', 6));
    parts.push(tube([-0.76, 2.07, 0.35], [0.76, 2.07, 0.35], 0.018, 'black', 6));
    parts.push(tube([-0.76, 2.07, -2.1], [0.76, 2.07, -2.1], 0.018, 'black', 6));
    for (const z of [-1.7, -1.2, -0.7, -0.2, 0.15]) {
      parts.push(tube([-0.74, 2.06, z], [0.74, 2.06, z], 0.014, 'black', 5));
    }
  } else if (variant === 2) {
    // Variant 2: Pangea Green Heritage Spec
    // Raised Air Intake / Expedition Snorkel on right A-pillar
    parts.push(box(0.04, 0.08, 0.12, 'black', xf(0.98, 1.28, 0.85)));
    parts.push(tube([0.98, 1.28, 0.85], [0.98, 1.96, 0.40], 0.032, 'black', 6));
    parts.push(roundBox(0.10, 0.12, 0.15, 0.025, 'black', xf(0.98, 2.01, 0.40)));
    parts.push(box(0.08, 0.09, 0.02, 'darkGrey', xf(0.98, 2.01, 0.475)));
  } else if (variant === 3) {
    // Variant 3: Santorini Black Stealth V8
    // Front Rugged A-Frame Protection Bar / Bull Bar
    parts.push(tube([-0.42, 0.50, 2.30], [-0.38, 0.94, 2.28], 0.032, 'black', 6));
    parts.push(tube([0.42, 0.50, 2.30], [0.38, 0.94, 2.28], 0.032, 'black', 6));
    parts.push(tube([-0.38, 0.94, 2.28], [0.38, 0.94, 2.28], 0.032, 'black', 6));
    parts.push(tube([-0.38, 0.65, 2.30], [0.38, 0.65, 2.30], 0.024, 'black', 6));
  } else if (variant === 4) {
    // Variant 4: Gondwana Stone Safari Spec
    // Exterior Deployable Roof Ladder on left side
    parts.push(tube([-1.06, 1.20, -1.05], [-1.06, 2.04, -1.05], 0.016, 'black', 5));
    parts.push(tube([-1.06, 1.20, -0.80], [-1.06, 2.04, -0.80], 0.016, 'black', 5));
    for (const y of [1.35, 1.55, 1.75, 1.95]) {
      parts.push(tube([-1.06, y, -1.05], [-1.06, y, -0.80], 0.014, 'steel', 4));
    }
  }

  // 4 Wheels (r = 0.38m, w = 0.26m, wheelbase = 3.02m)
  const wheels = [
    { x: 0.88, y: 0.38, z: 1.48, r: 0.38, w: 0.26, side: 1, steer: true },
    { x: -0.88, y: 0.38, z: 1.48, r: 0.38, w: 0.26, side: -1, steer: true },
    { x: 0.88, y: 0.38, z: -1.54, r: 0.38, w: 0.26, side: 1, steer: false },
    { x: -0.88, y: 0.38, z: -1.54, r: 0.38, w: 0.26, side: -1, steer: false },
  ];

  return {
    geometry: merge(parts),
    wheels,
    size: { length: 5.02, width: 2.02, height: 1.96 },
    seat: { x: -0.44, y: 0.85, z: 0.30 },
  };
}

// -------------------------------------------------------------------------- porsche 911
export function buildPorsche(rects, variant = 0) {
  const shape = {
    top: [
      [-2.38, 0.82], // rear ducktail / spoiler lip
      [-2.05, 0.96], // rear engine decklid
      [-1.40, 1.18], // steep fastback rear glass
      [-0.45, 1.28], // rear roof
      [-0.10, 1.29], // roof crest
      [0.35, 1.26],  // windshield header
      [0.68, 0.90],  // cowl / base of windshield
      [1.45, 0.78],  // sloping hood
      [1.95, 0.72],  // hood front edge
      [2.12, 0.68],  // nose tip / front bumper
    ],
    belt: [
      [-2.38, 0.80],
      [-1.40, 0.88],
      [0.68, 0.86],
      [2.12, 0.65],
    ],
    width: [
      [-2.38, 0.86],
      [-1.30, 0.96], // wide flared rear haunches (1.92m wide rear!)
      [0.0, 0.89],
      [1.20, 0.89],
      [1.95, 0.84],
      [2.12, 0.80],
    ],
    roofWidth: [
      [-2.38, 0.66],
      [-1.40, 0.68],
      [-0.10, 0.66],
      [0.35, 0.66],
      [0.68, 0.72],
      [2.12, 0.72],
    ],
    under: [
      [-2.38, 0.26],
      [-1.30, 0.17],
      [0.0, 0.15],
      [1.20, 0.16],
      [2.12, 0.20],
    ],
    zones: {
      windshield: [0.36, 0.67],
      rear: [-1.45, -0.42], // iconic 911 fastback glass
      side: [-1.15, 0.35],
      pillars: [-0.05],
      pillarWidth: 0.08,
    },
    crown: 0.02,
    edgeDrop: 0.05,
    roofInset: 0.78,
    nose: 0.12,
    sill: 0.06,
  };

  const body = loftBody(shape);
  const parts = [body];
  const plate = rects.plates[variant % rects.plates.length];

  // 1. FRONT FASCIA & LIGHTING
  // Iconic Oval / Teardrop Headlamps with 4-point LED DRLs
  for (const s of [1, -1]) {
    // Slanted headlight housing / bucket
    parts.push(roundBox(0.24, 0.14, 0.28, 0.05, 'black', xf(s * 0.66, 0.78, 1.82, -0.32, s * 0.08, 0)));
    // Clear outer aerodynamic lens
    parts.push(sphere(0.12, 'glass', xf(s * 0.66, 0.80, 1.84, -0.32, 0, 0, 0.8, 0.6, 1.2)));
    // Bi-LED center projector bulb
    parts.push(sphere(0.045, 'head', xf(s * 0.66, 0.80, 1.85)));
    // Signature 4-point LED DRL dots in quad pattern around the projector
    const drlDist = 0.045;
    for (const [dx, dy] of [[-drlDist, -drlDist], [drlDist, -drlDist], [-drlDist, drlDist], [drlDist, drlDist]]) {
      parts.push(box(0.016, 0.016, 0.016, 'head', xf(s * 0.66 + dx, 0.80 + dy, 1.87)));
    }
  }

  // Front Hood details & Gold/Red Porsche Crest
  // Subtle twin hood contour creases
  for (const s of [1, -1]) {
    parts.push(box(0.014, 0.012, 1.10, 'darkGrey', xf(s * 0.28, 0.79, 1.35, -0.12, 0, 0)));
  }
  // Porsche Crest emblem
  parts.push(cyl(0.022, 0.022, 0.008, 8, 'alloy', xf(0, 0.71, 2.06, HALF_PI, 0, 0)));
  parts.push(box(0.012, 0.016, 0.006, 'ksrtcRed', xf(0, 0.71, 2.065)));

  // Three-Section Front Bumper Air Dam & Splitter
  // Center radiator intake opening
  parts.push(roundBox(0.72, 0.14, 0.12, 0.03, 'black', xf(0, 0.32, 2.06)));
  parts.push(box(0.68, 0.015, 0.02, 'darkGrey', xf(0, 0.32, 2.10)));
  // Side radiator air intakes with integrated LED indicator/DRL light blades
  for (const s of [1, -1]) {
    parts.push(roundBox(0.36, 0.14, 0.12, 0.03, 'black', xf(s * 0.68, 0.32, 2.02)));
    // Ultra-slim horizontal LED blade
    parts.push(box(0.26, 0.018, 0.02, 'head', xf(s * 0.68, 0.40, 2.07)));
    parts.push(box(0.06, 0.018, 0.02, 'indicator', xf(s * 0.82, 0.40, 2.06)));
  }
  // Low satin black front chin splitter
  parts.push(roundBox(1.82, 0.04, 0.24, 0.015, 'black', xf(0, 0.21, 2.04)));
  // Front license plate
  parts.push(decal(0.42, 0.105, plate, xf(0, 0.46, 2.135)));

  // 2. REAR FASCIA & LIGHTING
  // Signature Full-Width Continuous LED Taillight Bar (defining 992 trait!)
  parts.push(box(1.58, 0.022, 0.03, 'tail', xf(0, 0.84, -2.32)));
  // High-mounted glass panel recess with chrome "P O R S C H E" script
  parts.push(box(0.55, 0.018, 0.012, 'chrome', xf(0, 0.80, -2.325)));
  // Model designation emblem
  parts.push(box(0.24, 0.012, 0.01, 'darkGrey', xf(0, 0.76, -2.325)));

  // Engine decklid vertical louvers / cooling slats
  parts.push(box(0.68, 0.015, 0.52, 'black', xf(0, 0.98, -1.88, -0.22, 0, 0)));
  for (let i = -4; i <= 4; i++) {
    parts.push(box(0.012, 0.02, 0.50, 'darkGrey', xf(i * 0.07, 0.99, -1.88, -0.22, 0, 0)));
  }
  // Integrated vertical third brake light strip
  parts.push(box(0.18, 0.02, 0.02, 'tail', xf(0, 1.01, -1.88, -0.22, 0, 0)));

  // Rear bumper & lower aerodynamic diffuser
  parts.push(roundBox(1.90, 0.28, 0.24, 0.06, 'paint', xf(0, 0.58, -2.26)));
  parts.push(roundBox(1.68, 0.16, 0.20, 0.04, 'black', xf(0, 0.34, -2.28)));
  parts.push(decal(0.46, 0.115, plate, xf(0, 0.48, -2.36, 0, Math.PI, 0)));
  for (const s of [1, -1]) {
    parts.push(box(0.12, 0.025, 0.02, 'tail', xf(s * 0.72, 0.44, -2.32)));
  }

  // 3. SIDES, FLYLINE & MIRRORS
  for (const s of [1, -1]) {
    // Aerodynamic sports door mirrors on twin stalks
    parts.push(tube([s * 0.82, 0.88, 0.52], [s * 0.96, 0.94, 0.52], 0.016, 'black', 6));
    parts.push(roundBox(0.12, 0.10, 0.18, 0.03, 'paint', xf(s * 0.98, 0.94, 0.52, 0, s * 0.12, 0)));
    parts.push(box(0.015, 0.018, 0.11, 'indicator', xf(s * 1.03, 0.94, 0.52, 0, s * 0.12, 0)));
    // Flush door handles
    parts.push(roundBox(0.02, 0.028, 0.14, 0.008, 'darkGrey', xf(s * 0.90, 0.86, -0.12)));
    // Door shut seams
    parts.push(box(0.012, 0.65, 0.012, 'black', xf(s * 0.895, 0.55, 0.58)));
    parts.push(box(0.012, 0.65, 0.012, 'black', xf(s * 0.905, 0.55, -0.52)));
    // Low sports side rocker skirts in satin black
    parts.push(box(0.05, 0.08, 2.20, 'black', xf(s * 0.88, 0.20, -0.05)));
  }

  // 4. VARIANT-SPECIFIC PACKAGES
  if (variant === 0) {
    // Variant 0: 911 Carrera GTS (Guards Red) - Sleek ducktail spoiler & dual central sports exhausts
    parts.push(roundBox(1.10, 0.04, 0.16, 0.02, 'paint', xf(0, 0.89, -2.26, 0.2, 0, 0)));
    // Twin circular sports exhausts
    for (const s of [1, -1]) {
      parts.push(cyl(0.042, 0.042, 0.12, 10, 'darkGrey', xf(s * 0.16, 0.32, -2.34, HALF_PI, 0, 0)));
    }
  } else if (variant === 1) {
    // Variant 1: 911 Turbo S - Widebody rear haunches with intercooler air scoops, active rear wing, quad exhausts
    // Rear fender intercooler air intakes
    for (const s of [1, -1]) {
      parts.push(box(0.04, 0.22, 0.18, 'black', xf(s * 0.945, 0.65, -0.85, 0, s * 0.15, 0)));
      parts.push(box(0.015, 0.20, 0.02, 'darkGrey', xf(s * 0.95, 0.65, -0.85)));
    }
    // Raised active Turbo S rear wing
    parts.push(roundBox(1.42, 0.03, 0.26, 0.015, 'paint', xf(0, 1.02, -2.28, 0.12, 0, 0)));
    for (const s of [1, -1]) {
      parts.push(box(0.04, 0.14, 0.12, 'black', xf(s * 0.36, 0.94, -2.24)));
      parts.push(roundBox(0.02, 0.08, 0.24, 0.01, 'paint', xf(s * 0.71, 1.02, -2.28)));
    }
    // Quad rectangular exhaust tips
    for (const s of [1, -1]) {
      parts.push(box(0.065, 0.04, 0.12, 'chrome', xf(s * 0.55, 0.30, -2.34)));
      parts.push(box(0.065, 0.04, 0.12, 'chrome', xf(s * 0.64, 0.30, -2.34)));
    }
  } else if (variant === 2) {
    // Variant 2: 911 GT3 - Front hood dual nostrils, massive swan-neck rear wing, center-exit titanium exhaust
    for (const s of [1, -1]) {
      parts.push(box(0.14, 0.02, 0.24, 'black', xf(s * 0.22, 0.78, 1.62, -0.22, 0, 0)));
    }
    // Swan-neck hanging wing struts
    for (const s of [1, -1]) {
      parts.push(tube([s * 0.28, 0.88, -2.15], [s * 0.28, 1.28, -2.10], 0.02, 'black', 6));
      parts.push(tube([s * 0.28, 1.28, -2.10], [s * 0.28, 1.26, -2.26], 0.02, 'black', 6));
    }
    // Carbon aerofoil blade & endplates
    parts.push(roundBox(1.58, 0.035, 0.32, 0.015, 'black', xf(0, 1.25, -2.26, 0.16, 0, 0)));
    for (const s of [1, -1]) {
      parts.push(box(0.02, 0.16, 0.34, 'black', xf(s * 0.79, 1.25, -2.26)));
    }
    // Center-exit dual titanium exhaust pipes
    parts.push(cyl(0.045, 0.045, 0.14, 10, 'steel', xf(-0.065, 0.32, -2.34, HALF_PI, 0, 0)));
    parts.push(cyl(0.045, 0.045, 0.14, 10, 'steel', xf(0.065, 0.32, -2.34, HALF_PI, 0, 0)));
  } else if (variant === 3) {
    // Variant 3: 911 Targa 4S - Iconic brushed aluminum Targa hoop & wrap-around glass dome
    parts.push(roundBox(1.54, 0.34, 0.18, 0.05, 'alloy', xf(0, 1.15, -0.42)));
    for (const s of [1, -1]) {
      parts.push(box(0.01, 0.02, 0.08, 'black', xf(s * 0.78, 1.05, -0.42)));
    }
    // Curved wrap-around rear glass canopy
    parts.push(sphere(0.68, 'glass', xf(0, 0.98, -0.92, 0, 0, 0, 1.05, 0.55, 1.2)));
    // Quad exhaust tips
    for (const s of [1, -1]) {
      parts.push(cyl(0.038, 0.038, 0.12, 8, 'steel', xf(s * 0.58, 0.32, -2.34, HALF_PI, 0, 0)));
      parts.push(cyl(0.038, 0.038, 0.12, 8, 'steel', xf(s * 0.67, 0.32, -2.34, HALF_PI, 0, 0)));
    }
  } else if (variant === 4) {
    // Variant 4: 911 Heritage / Clubsport - Black "PORSCHE" script side door stripes
    for (const s of [1, -1]) {
      parts.push(box(0.012, 0.08, 1.60, 'black', xf(s * 0.925, 0.32, -0.05)));
    }
    // Ducktail lip spoiler
    parts.push(roundBox(1.10, 0.04, 0.16, 0.02, 'paint', xf(0, 0.89, -2.26, 0.2, 0, 0)));
    // Twin oval sports exhausts
    for (const s of [1, -1]) {
      parts.push(cyl(0.045, 0.035, 0.12, 10, 'steel', xf(s * 0.58, 0.32, -2.34, HALF_PI, 0, 0)));
    }
  }

  // Red Porsche Brake Calipers (visible through wheels)
  const redBrakes = [
    { x: 0.80, y: 0.325, z: 1.18, side: 1 },
    { x: -0.80, y: 0.325, z: 1.18, side: -1 },
    { x: 0.84, y: 0.335, z: -1.27, side: 1 },
    { x: -0.84, y: 0.335, z: -1.27, side: -1 },
  ];
  for (const b of redBrakes) {
    parts.push(roundBox(0.06, 0.12, 0.07, 0.02, 'ksrtcRed', xf(b.x, b.y + 0.10, b.z)));
  }

  // Staggered Sports Wheels
  // Wheelbase: 1.18 - (-1.27) = 2.45 m (exact 2,450 mm 911 wheelbase)
  const wheels = [
    { x: 0.84, y: 0.325, z: 1.18, r: 0.325, w: 0.23, side: 1, steer: true },
    { x: -0.84, y: 0.325, z: 1.18, r: 0.325, w: 0.23, side: -1, steer: true },
    { x: 0.88, y: 0.335, z: -1.27, r: 0.335, w: 0.28, side: 1, steer: false },
    { x: -0.88, y: 0.335, z: -1.27, r: 0.335, w: 0.28, side: -1, steer: false },
  ];

  return {
    geometry: merge(parts),
    wheels,
    size: { length: 4.52, width: 1.90, height: 1.29 },
    seat: { x: -0.38, y: 0.48, z: -0.05 },
  };
}

// ------------------------------------------------------------------------ bugatti chiron
export function buildBugatti(rects, variant = 0) {
  // Exact Bugatti Chiron dimensions: Length 4.54m, Width 2.04m, Height 1.21m, Wheelbase 2.71m
  const zF = 2.27;  // front nose tip
  const zR = -2.27; // rear diffuser edge
  const shape = {
    top: [
      [-2.27, 0.74], // rear active diffuser / taillight level
      [-2.05, 0.88], // rear deck / spoiler shelf
      [-1.40, 1.04], // rear engine deck & glass cowl
      [-0.45, 1.18], // roof rear / B-pillar junction
      [-0.05, 1.21], // roof crest
      [0.45, 1.17],  // raked windshield top header
      [0.78, 0.84],  // base of windshield cowl
      [1.48, 0.72],  // muscular sloping hood
      [2.05, 0.62],  // hood front crease
      [2.27, 0.54],  // nose / horseshoe grille apex
    ],
    belt: [
      [-2.27, 0.72],
      [-1.40, 0.82],
      [0.78, 0.78],
      [2.27, 0.52],
    ],
    width: [
      [-2.27, 0.86], // tapered rear diffuser
      [-1.355, 1.02], // massive flared rear haunches (2.04m width!)
      [0.0, 0.93],   // pinched waist around the iconic C-line side air scoop
      [1.355, 0.98], // muscular front fender arches
      [2.05, 0.88],  // tapered nose
      [2.27, 0.78],  // front horseshoe nose
    ],
    roofWidth: [
      [-2.27, 0.60],
      [-1.40, 0.66],
      [-0.05, 0.65],
      [0.45, 0.65],
      [0.78, 0.70],
      [2.27, 0.70],
    ],
    under: [
      [-2.27, 0.22],
      [-1.355, 0.11],
      [0.0, 0.10],
      [1.355, 0.11],
      [2.27, 0.14],
    ],
    zones: {
      windshield: [0.46, 0.77],
      rear: [-1.42, -0.44], // rear engine viewing deck glass
      side: [-1.10, 0.44],
      pillars: [-0.05],
      pillarWidth: 0.08,
    },
    capSurface: 'bugattiBlue', // French Racing Blue main shell
    crown: 0.02,
    edgeDrop: 0.05,
    roofInset: 0.80,
    nose: 0.10,
    sill: 0.05,
  };

  const body = loftBody(shape);
  const parts = [body];
  const plate = rects.plates[variant % rects.plates.length];

  // 1. TWO-TONE LIVERY: ATLANTIC DEEP CARBON BLUE REAR HAUNCHES & COCKPIT
  // Massive flared rear haunches & quarter panels in Atlantic Deep Blue
  for (const s of [1, -1]) {
    // Rear muscular quarter panels
    parts.push(roundBox(0.24, 0.52, 1.55, 0.08, 'bugattiDarkBlue', xf(s * 0.90, 0.58, -1.35)));
    // Rear deck shoulder panels flanking the engine
    parts.push(roundBox(0.38, 0.18, 1.35, 0.06, 'bugattiDarkBlue', xf(s * 0.54, 0.92, -1.30, -0.08, 0, 0)));
    // Roof quarter section behind the C-pillar
    parts.push(roundBox(0.28, 0.08, 0.65, 0.04, 'bugattiDarkBlue', xf(s * 0.42, 1.16, -0.25)));
    // Front muscular fender flare peaks in French Racing Blue
    parts.push(roundBox(0.20, 0.40, 1.25, 0.08, 'bugattiBlue', xf(s * 0.88, 0.60, 1.35)));
  }
  // Rear bumper fascia shell
  parts.push(roundBox(1.94, 0.28, 0.38, 0.08, 'bugattiDarkBlue', xf(0, 0.64, -2.18)));

  // 2. THE LEGENDARY BUGATTI C-LINE (POLISHED ALUMINUM SWEEP)
  // Continuous gleaming polished aluminum ribbon curving from A-pillar, over roof,
  // cascading behind door, and swooping forward along door sill to front wheel well!
  for (const s of [1, -1]) {
    const cPoints = [
      [s * 0.94, 0.22, 0.72],  // sill front near wheel arch
      [s * 0.94, 0.19, 0.00],  // sill bottom center
      [s * 0.95, 0.21, -0.58], // sill rear corner
      [s * 0.96, 0.44, -0.72], // lower C-curve ascending behind door
      [s * 0.94, 0.74, -0.68], // mid C-curve
      [s * 0.88, 1.00, -0.54], // upper C-curve towards roof
      [s * 0.76, 1.16, -0.32], // rear roof curve
      [s * 0.72, 1.19, 0.05],  // roof crest
      [s * 0.72, 1.13, 0.42],  // windshield header corner
      [s * 0.76, 0.96, 0.65],  // mid A-pillar descending
      [s * 0.83, 0.80, 0.82],  // base of A-pillar / cowl
      [s * 0.90, 0.50, 0.80],  // curving down front fender
      [s * 0.94, 0.22, 0.72],  // closing the loop!
    ];
    for (let i = 0; i < cPoints.length - 1; i++) {
      parts.push(tube(cPoints[i], cPoints[i + 1], 0.022, 'chrome', 7));
    }

    // Cavernous Recessed Side Air Intake Scoop (feeding the quad-turbo W16)
    // Deep dark recessed chamber framed inside the C-loop
    parts.push(roundBox(0.12, 0.42, 0.58, 0.03, 'black', xf(s * 0.88, 0.56, -0.32, 0, s * 0.12, 0)));
    // Aerodynamic carbon splitter vane inside the scoop
    parts.push(box(0.015, 0.38, 0.48, 'carbon', xf(s * 0.885, 0.56, -0.32, 0, s * 0.12, 0)));
  }

  // 3. FRONT FASCIA: HORSESHOE GRILLE & BUGATTI MACARON EMBLEM
  // Iconic Bugatti Horseshoe center grille
  parts.push(roundBox(0.48, 0.46, 0.08, 0.04, 'black', xf(0, 0.43, 2.25))); // dense honeycomb mesh
  // Polished chrome horseshoe border surround
  parts.push(torus(0.24, 0.022, 'chrome', xf(0, 0.54, 2.27, 0, 0, 0), Math.PI, 6, 16));
  parts.push(tube([-0.24, 0.20, 2.27], [-0.24, 0.54, 2.27], 0.022, 'chrome', 6));
  parts.push(tube([0.24, 0.20, 2.27], [0.24, 0.54, 2.27], 0.022, 'chrome', 6));
  parts.push(tube([-0.24, 0.20, 2.27], [0.24, 0.20, 2.27], 0.022, 'chrome', 6));

  // Red Enamel Bugatti Macaron Oval Badge with Chrome surround & white lettering
  parts.push(cyl(0.046, 0.046, 0.014, 14, 'bugattiBadgeRed', xf(0, 0.60, 2.288, HALF_PI, 0, 0)));
  parts.push(torus(0.046, 0.006, 'chrome', xf(0, 0.60, 2.292), Math.PI * 2, 4, 14));
  parts.push(box(0.052, 0.014, 0.010, 'white', xf(0, 0.60, 2.296))); // "BUGATTI" lettering bar

  // Flanking Lower Radiator Intakes with Horizontal Chrome Splitters (matching reference photo!)
  for (const s of [1, -1]) {
    // Black air intake duct
    parts.push(roundBox(0.48, 0.20, 0.14, 0.03, 'black', xf(s * 0.58, 0.30, 2.20)));
    // Horizontal chrome splitter fin (exact Trait from Image 1!)
    parts.push(box(0.44, 0.018, 0.12, 'chrome', xf(s * 0.58, 0.32, 2.22)));
    // Outer air curtain slot for front wheel aerodynamics
    parts.push(box(0.04, 0.18, 0.12, 'carbon', xf(s * 0.88, 0.30, 2.16)));
  }

  // Front Carbon Fiber Chin Splitter & Corner Winglets
  parts.push(roundBox(1.94, 0.035, 0.32, 0.015, 'carbon', xf(0, 0.15, 2.18)));
  for (const s of [1, -1]) {
    parts.push(box(0.028, 0.10, 0.24, 'carbon', xf(s * 0.98, 0.19, 2.15)));
  }

  // 4. QUAD SQUARE "EIGHT-EYE" LED HEADLIGHTS (8 INDIVIDUAL LED CUBES!)
  // 4 square projector LED cubes per headlight housing (8 eyes total - signature Chiron look!)
  for (const s of [1, -1]) {
    // Sculpted aerodynamic carbon headlight socket
    parts.push(roundBox(0.48, 0.12, 0.22, 0.03, 'carbon', xf(s * 0.68, 0.60, 2.05, -0.15, s * 0.16, 0)));
    // 4 square projector LED cubes
    for (let k = 0; k < 4; k++) {
      const kx = (k - 1.5) * 0.092;
      const cubeX = s * (0.68 + kx * 0.86);
      const cubeY = 0.61 - k * 0.008;
      const cubeZ = 2.08 + kx * s * 0.14;
      // Square glowing outer LED halo bezel
      parts.push(roundBox(0.068, 0.056, 0.018, 0.012, 'head', xf(cubeX, cubeY, cubeZ, -0.15, s * 0.16, 0)));
      // Center high-intensity LED projector crystal
      parts.push(sphere(0.018, 'head', xf(cubeX, cubeY, cubeZ + 0.008)));
      // Dark reflector backing
      parts.push(box(0.052, 0.042, 0.012, 'black', xf(cubeX, cubeY, cubeZ - 0.006)));
    }
    // High-transparency aerodynamic protective lens
    parts.push(box(0.46, 0.09, 0.014, 'glass', xf(s * 0.68, 0.61, 2.10, -0.15, s * 0.16, 0)));
    // Slim horizontal LED turn indicator blade
    parts.push(box(0.38, 0.014, 0.02, 'indicator', xf(s * 0.68, 0.54, 2.11, -0.15, s * 0.16, 0)));
  }

  // 5. CENTRAL DORSAL SPINE / FIN (TRIBUTE TO TYPE 57 SC ATLANTIC)
  // Razor-sharp continuous dorsal fin running down the car's centerline
  parts.push(box(0.018, 0.024, 1.20, 'chrome', xf(0, 0.72, 1.55, -0.10, 0, 0))); // down hood
  parts.push(box(0.020, 0.028, 0.95, 'bugattiDarkBlue', xf(0, 1.22, -0.05)));    // across roof
  parts.push(box(0.022, 0.038, 1.35, 'chrome', xf(0, 0.95, -1.35, -0.14, 0, 0))); // down engine deck

  // 6. EXPOSED 8.0L QUAD-TURBO W16 ENGINE BAY
  // Carbon engine bay shroud
  parts.push(roundBox(0.88, 0.08, 1.10, 0.03, 'carbon', xf(0, 0.88, -1.25, -0.12, 0, 0)));
  // Twin massive polished aluminum intake runners / plenum chambers (W16 architecture!)
  for (const s of [1, -1]) {
    parts.push(cyl(0.075, 0.075, 0.76, 14, 'alloy', xf(s * 0.19, 0.94, -1.25, HALF_PI - 0.12, 0, 0)));
    parts.push(cyl(0.082, 0.082, 0.06, 12, 'chrome', xf(s * 0.19, 0.98, -0.92, HALF_PI - 0.12, 0, 0))); // intake throttle bellmouth
  }
  // Central W16 / 1500 PS carbon badge plate
  parts.push(box(0.24, 0.016, 0.36, 'black', xf(0, 0.94, -1.25, -0.12, 0, 0)));
  parts.push(box(0.16, 0.022, 0.016, 'alloy', xf(0, 0.95, -1.25, -0.12, 0, 0)));
  // Heat dissipation louvers flanking the engine
  for (let i = -3; i <= 3; i++) {
    for (const s of [1, -1]) {
      parts.push(box(0.18, 0.012, 0.035, 'black', xf(s * 0.38, 0.92, -1.25 + i * 0.09, -0.12, 0, 0)));
    }
  }

  // 7. FULL-WIDTH 1.6M CONTINUOUS HORIZONTAL RED LED TAILLIGHT BLADE
  // Deep dark carbon horizontal rear recess slot
  parts.push(roundBox(1.74, 0.10, 0.12, 0.02, 'carbon', xf(0, 0.76, -2.23)));
  // Single continuous unbroken glowing red LED blade (iconic Chiron trait!)
  parts.push(box(1.64, 0.026, 0.03, 'tail', xf(0, 0.76, -2.255)));
  // Polished chrome "B U G A T T I" badge script above taillight
  parts.push(box(0.34, 0.016, 0.012, 'chrome', xf(0, 0.81, -2.245)));

  // 8. ACTIVE REAR WING / AIRBRAKE
  if (variant === 0) {
    // Variant 0: Recessed carbon spoiler cradle well & hydraulic ram sockets (Dynamic Active Wing is rendered live!)
    parts.push(roundBox(1.60, 0.024, 0.30, 0.012, 'carbon', xf(0, 0.815, -2.12, 0.06, 0, 0)));
    for (const s of [1, -1]) {
      // Hydraulic ram cylinder mount wells
      parts.push(cyl(0.040, 0.040, 0.04, 10, 'black', xf(s * 0.35, 0.805, -2.10)));
      parts.push(torus(0.038, 0.006, 'titanium', xf(s * 0.35, 0.822, -2.10)));
    }
  } else {
    // Variant 1: Chiron Pur Sport / Super Sport elevated carbon track wing
    parts.push(roundBox(1.68, 0.036, 0.36, 0.015, 'carbon', xf(0, 1.15, -2.16, 0.18, 0, 0)));
    for (const s of [1, -1]) {
      parts.push(tube([s * 0.32, 0.82, -2.05], [s * 0.32, 1.15, -2.14], 0.024, 'titanium', 6));
      parts.push(box(0.018, 0.22, 0.36, 'carbon', xf(s * 0.84, 1.15, -2.16, 0.18, 0, 0))); // large endplates
    }
  }

  // 9. LOWER CARBON DIFFUSER & QUAD TITANIUM EXHAUSTS
  // Aggressive ground-effect carbon diffuser undertray
  parts.push(roundBox(1.80, 0.18, 0.38, 0.04, 'carbon', xf(0, 0.29, -2.18)));
  // 4 vertical aerodynamic diffuser strakes / fins
  for (const fx of [-0.65, -0.26, 0.26, 0.65]) {
    parts.push(box(0.02, 0.16, 0.34, 'carbon', xf(fx, 0.25, -2.18, 0.12, 0, 0)));
  }
  // Central Quad Titanium Exhaust Outlets
  parts.push(roundBox(0.38, 0.14, 0.10, 0.03, 'carbon', xf(0, 0.42, -2.26))); // heat shield bezel
  for (const tx of [-0.12, -0.04, 0.04, 0.12]) {
    parts.push(cyl(0.032, 0.032, 0.10, 12, 'titanium', xf(tx, 0.42, -2.28, HALF_PI, 0, 0)));
    parts.push(cyl(0.025, 0.025, 0.04, 10, 'black', xf(tx, 0.42, -2.31, HALF_PI, 0, 0)));
  }
  // Rear registration plate
  parts.push(decal(0.42, 0.105, plate, xf(0, 0.58, -2.27, 0, Math.PI, 0)));

  // 10. COCKPIT INTERIOR & AERODYNAMIC MIRRORS
  // Luxury dashboard & Bugatti illuminated center arch
  parts.push(roundBox(1.30, 0.12, 0.45, 0.03, 'black', xf(0, 0.72, 0.45)));
  parts.push(torus(0.55, 0.016, 'alloy', xf(0, 0.75, 0.0, HALF_PI, 0, 0), Math.PI, 4, 16));
  // Flat-bottom Bugatti sport steering wheel
  parts.push(torus(0.18, 0.020, 'black', xf(-0.38, 0.76, 0.35, 0.35, 0, 0), Math.PI * 2, 6, 14));
  // Carbon sport bucket seats
  parts.push(roundBox(0.46, 0.60, 0.45, 0.05, 'seat', xf(-0.38, 0.55, -0.15)));
  parts.push(roundBox(0.46, 0.60, 0.45, 0.05, 'seat', xf(0.38, 0.55, -0.15)));

  // Aerodynamic wing mirrors on carbon stalks
  for (const s of [1, -1]) {
    parts.push(tube([s * 0.82, 0.84, 0.60], [s * 0.98, 0.90, 0.60], 0.016, 'carbon', 6));
    parts.push(roundBox(0.14, 0.09, 0.20, 0.03, 'bugattiBlue', xf(s * 1.02, 0.90, 0.60, 0, s * 0.12, 0)));
    parts.push(box(0.015, 0.016, 0.12, 'indicator', xf(s * 1.08, 0.90, 0.60, 0, s * 0.12, 0)));
  }

  // 11. FRENCH RACING BLUE 8-PISTON BRAKE CALIPERS
  // Visible through the wheels
  for (const s of [1, -1]) {
    parts.push(roundBox(0.08, 0.15, 0.09, 0.02, 'bugattiBlue', xf(s * 0.88, 0.42, 1.355)));
    parts.push(roundBox(0.08, 0.14, 0.09, 0.02, 'bugattiBlue', xf(s * 0.92, 0.43, -1.355)));
  }

  // 12. STAGGERED WHEELS
  // Wheelbase: 1.355 - (-1.355) = 2.71 m (exact 2,711 mm Chiron wheelbase)
  const wheels = [
    { x: 0.92, y: 0.34, z: 1.355, r: 0.34, w: 0.26, side: 1, steer: true },
    { x: -0.92, y: 0.34, z: 1.355, r: 0.34, w: 0.26, side: -1, steer: true },
    { x: 0.96, y: 0.35, z: -1.355, r: 0.35, w: 0.32, side: 1, steer: false },
    { x: -0.96, y: 0.35, z: -1.355, r: 0.35, w: 0.32, side: -1, steer: false },
  ];

  return {
    geometry: merge(parts),
    wheels,
    size: { length: 4.54, width: 2.04, height: 1.21 },
    seat: { x: -0.38, y: 0.45, z: -0.15 },
  };
}


// --------------------------------------------------------------------- water metro
export function buildWaterMetro(rects, variant = 0) {
  const parts = [];
  // 1. Dual catamaran demi-hulls (12.5m length, 4.4m overall beam)
  for (const s of [1, -1]) {
    const hx = s * 1.6;
    // Main cylindrical demi-hull tube
    parts.push(cyl(0.55, 0.55, 10.6, 12, 'kwmTurquoise', xf(hx, 0.45, 0.2, HALF_PI, 0, 0)));
    // Wave-piercing bow cone
    parts.push(cyl(0.12, 0.55, 1.8, 12, 'kwmTurquoise', xf(hx, 0.45, 6.1, HALF_PI, 0, 0)));
    // Lower keel fin
    parts.push(box(0.18, 0.22, 9.8, 'kwmDarkTeal', xf(hx, 0.12, 0.2)));
    // Transom stern cap
    parts.push(roundBox(0.95, 0.75, 0.4, 0.1, 'kwmTurquoise', xf(hx, 0.5, -5.2)));
    // Stern azimuthing electric pod thruster
    parts.push(box(0.12, 0.45, 0.25, 'steel', xf(hx, 0.1, -5.3)));
    parts.push(cyl(0.16, 0.16, 0.65, 10, 'steel', xf(hx, -0.15, -5.3, HALF_PI, 0, 0)));
    // Bronze propeller blades
    parts.push(box(0.42, 0.08, 0.03, 'alloy', xf(hx, -0.15, -5.65)));
    parts.push(box(0.08, 0.42, 0.03, 'alloy', xf(hx, -0.15, -5.65)));
  }

  // 2. Central bridge deck platform
  parts.push(roundBox(4.35, 0.24, 11.2, 0.12, 'marineHull', xf(0, 0.85, 0.2)));
  // Heavy black rubber fendering rub rail around deck edge
  parts.push(roundBox(4.45, 0.12, 11.3, 0.06, 'black', xf(0, 0.85, 0.2)));

  // 3. Passenger Superstructure & Panoramic Cabin
  parts.push(roundBox(3.85, 1.65, 8.8, 0.22, 'white', xf(0, 1.75, 0.1)));
  // Raked forward captain bridge nose
  parts.push(roundBox(3.5, 1.5, 2.4, 0.35, 'white', xf(0, 1.7, 4.2, -0.18, 0, 0)));
  // Panoramic ribbon glazing
  parts.push(box(3.2, 0.88, 0.1, 'glass', xf(0, 1.85, 4.65, -0.22, 0, 0)));
  parts.push(box(0.08, 0.82, 8.0, 'glass', xf(1.93, 1.80, 0.1)));
  parts.push(box(0.08, 0.82, 8.0, 'glass', xf(-1.93, 1.80, 0.1)));
  parts.push(box(3.2, 0.8, 0.08, 'glass', xf(0, 1.80, -4.3)));

  // KWML Official Turquoise Brand Band along cabin beltline
  parts.push(box(3.92, 0.26, 8.9, 'kwmTurquoise', xf(0, 1.15, 0.1)));

  // 4. Roof Deck & Photovoltaic Solar Array
  parts.push(roundBox(3.75, 0.16, 9.2, 0.14, 'marineHull', xf(0, 2.62, 0.1)));
  // 10 rooftop solar photovoltaic panels
  for (let k = -2; k <= 2; k++) {
    for (const s of [1, -1]) {
      parts.push(box(1.5, 0.04, 1.6, 'solarPanel', xf(s * 0.95, 2.73, k * 1.7 + 0.1)));
      parts.push(box(1.54, 0.02, 1.64, 'alloy', xf(s * 0.95, 2.71, k * 1.7 + 0.1)));
    }
  }

  // 5. Radar, Comms Mast & Navigation Lights
  parts.push(cyl(0.04, 0.06, 0.95, 8, 'steel', xf(0, 3.15, 2.4)));
  parts.push(sphere(0.24, 'white', xf(0, 3.5, 2.4)));
  parts.push(cyl(0.015, 0.015, 0.75, 6, 'steel', xf(0.5, 3.3, 2.1)));
  parts.push(cyl(0.015, 0.015, 0.75, 6, 'steel', xf(-0.5, 3.3, 2.1)));

  // Port and Starboard navigation lights
  parts.push(cyl(0.04, 0.04, 0.08, 8, 'neonRed', xf(1.95, 2.25, 3.4, 0, 0, HALF_PI)));
  parts.push(cyl(0.04, 0.04, 0.08, 8, 'neonGreen', xf(-1.95, 2.25, 3.4, 0, 0, HALF_PI)));
  parts.push(cyl(0.035, 0.035, 0.06, 8, 'white', xf(0, 2.72, -4.4)));

  // 6. LED Destination Sign Box above Windshield
  parts.push(box(2.4, 0.24, 0.12, 'black', xf(0, 2.38, 4.15, -0.15, 0, 0)));
  parts.push(box(2.28, 0.18, 0.02, 'neonAmber', xf(0, 2.38, 4.22, -0.15, 0, 0)));

  // 7. Aft Deck Safety & Lifebuoys
  for (const s of [1, -1]) {
    parts.push(torus(0.26, 0.06, 'neonAmber', xf(s * 1.35, 1.55, -4.36), Math.PI * 2, 6, 14));
    parts.push(box(0.08, 0.08, 0.28, 'chrome', xf(s * 1.85, 1.02, -4.8)));
    parts.push(box(0.08, 0.08, 0.28, 'chrome', xf(s * 1.85, 1.02, 5.0)));
  }

  // 8. Captain Console & Passenger Interior
  parts.push(box(1.4, 0.45, 0.5, 'darkGrey', xf(0, 1.35, 3.8)));
  parts.push(roundBox(0.48, 0.6, 0.45, 0.08, 'seat', xf(0, 1.45, 3.2)));
  for (let z = -3.2; z <= 2.0; z += 1.3) {
    for (const s of [1, -1]) {
      parts.push(roundBox(0.9, 0.55, 0.4, 0.06, 'kwmTurquoise', xf(s * 1.15, 1.35, z)));
    }
  }

  return {
    geometry: merge(parts),
    wheels: [],
    size: { length: 12.5, width: 4.4, height: 3.4 },
    seat: { x: 0, y: 1.45, z: 3.2 },
  };
}

// --------------------------------------------------------------------- kerala speedboat
export function buildSpeedboat(rects, variant = 0) {
  const parts = [];
  // 1. Planing Deep-V Monohull (7.2m length, 2.3m beam)
  parts.push(part(new THREE.ConeGeometry(1.15, 3.2, 4), 'paint', xf(0, 0.42, 1.8, HALF_PI, Math.PI / 4, 0)));
  parts.push(roundBox(2.2, 0.78, 5.2, 0.16, 'paint', xf(0, 0.52, -0.6)));
  parts.push(roundBox(2.28, 0.22, 5.8, 0.1, 'marineHull', xf(0, 0.92, -0.3)));
  parts.push(roundBox(1.5, 0.08, 1.8, 0.08, 'cream', xf(0, 1.05, 1.5)));

  for (const s of [1, -1]) {
    parts.push(box(0.02, 0.24, 2.1, 'chrome', xf(s * 0.95, 1.12, 1.5)));
    parts.push(cyl(0.015, 0.015, 0.24, 6, 'chrome', xf(s * 0.95, 1.05, 2.4)));
    parts.push(cyl(0.015, 0.015, 0.24, 6, 'chrome', xf(s * 0.95, 1.05, 0.5)));
  }

  // 2. Cockpit Tub & Teak Decking
  parts.push(box(1.82, 0.65, 3.2, 'darkGrey', xf(0, 0.70, -1.0)));
  parts.push(box(1.72, 0.02, 3.0, 'cream', xf(0, 0.40, -1.0)));

  parts.push(roundBox(1.92, 0.52, 0.8, 0.14, 'glass', xf(0, 1.25, 0.35, -0.35, 0, 0)));
  parts.push(box(1.94, 0.024, 0.024, 'chrome', xf(0, 1.46, 0.24)));

  for (const s of [1, -1]) {
    parts.push(roundBox(0.48, 0.52, 0.44, 0.08, 'seat', xf(s * 0.46, 0.72, -0.38)));
  }
  parts.push(roundBox(1.68, 0.52, 0.44, 0.08, 'seat', xf(0, 0.72, -2.1)));

  parts.push(box(0.68, 0.32, 0.26, 'black', xf(-0.46, 0.85, 0.08)));
  parts.push(torus(0.14, 0.018, 'chrome', xf(-0.46, 0.92, -0.05, -0.42, 0, 0)));
  parts.push(box(0.02, 0.12, 0.06, 'chrome', xf(-0.16, 0.85, 0.02)));

  // 3. Dual 250HP Outboard Motors
  for (const s of [1, -1]) {
    const mx = s * 0.58;
    parts.push(roundBox(0.42, 0.64, 0.58, 0.08, 'black', xf(mx, 0.85, -3.45)));
    parts.push(box(0.28, 0.08, 0.02, 'chrome', xf(mx, 1.05, -3.75)));
    parts.push(box(0.18, 0.52, 0.32, 'black', xf(mx, 0.32, -3.45)));
    parts.push(cyl(0.09, 0.09, 0.52, 10, 'steel', xf(mx, -0.06, -3.45, HALF_PI, 0, 0)));
    parts.push(box(0.02, 0.22, 0.26, 'steel', xf(mx, -0.22, -3.48)));
    parts.push(cyl(0.05, 0.05, 0.08, 8, 'chrome', xf(mx, -0.06, -3.74, HALF_PI, 0, 0)));
    parts.push(box(0.28, 0.06, 0.02, 'chrome', xf(mx, -0.06, -3.74)));
    parts.push(box(0.06, 0.28, 0.02, 'chrome', xf(mx, -0.06, -3.74)));
  }

  // 4. Navigation & Marine Hardware
  parts.push(box(0.08, 0.04, 0.05, 'neonRed', xf(-0.06, 1.05, 2.7)));
  parts.push(box(0.08, 0.04, 0.05, 'neonGreen', xf(0.06, 1.05, 2.7)));
  parts.push(cyl(0.025, 0.025, 0.65, 8, 'chrome', xf(0, 1.15, -2.7)));
  parts.push(sphere(0.035, 'white', xf(0, 1.5, -2.7)));
  for (const s of [1, -1]) {
    parts.push(box(0.05, 0.05, 0.18, 'chrome', xf(s * 0.95, 1.04, 2.4)));
    parts.push(box(0.05, 0.05, 0.18, 'chrome', xf(s * 0.95, 1.04, -2.9)));
  }

  return {
    geometry: merge(parts),
    wheels: [],
    size: { length: 7.2, width: 2.3, height: 1.8 },
    seat: { x: -0.46, y: 0.72, z: -0.38 },
  };
}

// --------------------------------------------------------------------------- catalogue

export function buildModel(type, rects, variant = 0) {
  switch (type) {
    case 'hatchback':
    case 'sedan':
    case 'suv':
      return buildCar(type, rects, variant * 3 + { hatchback: 0, sedan: 1, suv: 2 }[type]);
    case 'defender':
      return buildDefender(rects, variant);
    case 'porsche':
      return buildPorsche(rects, variant);
    case 'bugatti':
      return buildBugatti(rects, variant);
    case 'auto':
      return buildAuto(rects, variant);
    case 'ksrtc':
      return buildBus(rects, 'ksrtc', variant);
    case 'bus':
      return buildBus(rects, 'private', variant + 2);
    case 'komban':
      return buildKomban(rects, variant);
    case 'motorcycle':
      return buildMotorcycle(rects, variant + 4, false);
    case 'motorcycle_r':
      return buildMotorcycle(rects, variant + 5, true);
    case 'scooter':
      return buildScooter(rects, variant + 6, false);
    case 'scooter_r':
      return buildScooter(rects, variant + 7, true);
    case 'water_metro':
      return buildWaterMetro(rects, variant);
    case 'speedboat':
      return buildSpeedboat(rects, variant);
    default:
      throw new Error(`unknown vehicle ${type}`);
  }
}

export { SURF };
