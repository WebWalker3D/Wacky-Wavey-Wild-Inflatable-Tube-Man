/*
 * The contents of this file are subject to the Common Public Attribution License
 * Version 1.0 (the "License"); you may not use this file except in compliance with
 * the License. You may obtain a copy of the License at
 * https://github.com/WebWalker3D/Wacky-Wavey-Wild-Inflatable-Tube-Man/blob/main/LICENSE. The License is
 * based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been
 * added to cover use of software over a computer network and provide for limited
 * attribution for the Original Developer. In addition, Exhibit A has been modified
 * to be consistent with Exhibit B.
 *
 * Software distributed under the License is distributed on an "AS IS" basis,
 * WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the
 * specific language governing rights and limitations under the License.
 *
 * The Original Code is Wacky Wavey Wild Inflatable Tube Man.
 * The Initial Developer of the Original Code is Blaine Bouvier. All portions of the
 * code written by Blaine Bouvier are Copyright (c) 2026. All Rights Reserved.
 */
/**
 * An office worker is fifteen joints. While on their feet the joints come from a small walking
 * routine; once walloped, the very same joints become a ragdoll. The renderer only ever draws
 * limbs between joints, so it does not care which of the two is running.
 */
export const J = {
  pelvis: 0, neck: 1, head: 2,
  elbowL: 3, handL: 4, elbowR: 5, handR: 6,
  kneeL: 7, footL: 8, kneeR: 9, footR: 10,
  shoulderL: 11, shoulderR: 12, hipL: 13, hipR: 14,
} as const;
export const JOINTS = 15;

export type Anim = 'walk' | 'tug' | 'confused' | 'shield' | 'throw' | 'chute' | 'sit' | 'blow' | 'snip' | 'snipWind' | 'stagger' | 'cheer' | 'club' | 'stand' | 'talk';

/** Something bodies bounce off, such as a parked car. */
export interface Box {
  x: number; z: number; hx: number; hz: number; h: number; yaw: number; car?: number;
}

const REST: [number, number, number][] = [
  [0, 0.84, 0], [0, 1.36, 0], [0, 1.66, 0.02],
  [-0.34, 1.08, 0], [-0.36, 0.82, 0.05], [0.34, 1.08, 0], [0.36, 0.82, 0.05],
  [-0.13, 0.45, 0.03], [-0.13, 0.07, 0], [0.13, 0.45, 0.03], [0.13, 0.07, 0],
  [-0.25, 1.32, 0], [0.25, 1.32, 0], [-0.12, 0.82, 0], [0.12, 0.82, 0],
];

const LINKS: [number, number][] = [
  [J.pelvis, J.neck], [J.neck, J.head], [J.neck, J.shoulderL], [J.neck, J.shoulderR], [J.shoulderL, J.shoulderR],
  [J.pelvis, J.hipL], [J.pelvis, J.hipR], [J.hipL, J.hipR], [J.shoulderL, J.hipL], [J.shoulderR, J.hipR],
  [J.shoulderL, J.hipR], [J.shoulderR, J.hipL], [J.pelvis, J.shoulderL], [J.pelvis, J.shoulderR], [J.pelvis, J.head],
  [J.shoulderL, J.head], [J.shoulderR, J.head],
  [J.shoulderL, J.elbowL], [J.elbowL, J.handL], [J.shoulderR, J.elbowR], [J.elbowR, J.handR],
  [J.hipL, J.kneeL], [J.kneeL, J.footL], [J.hipR, J.kneeR], [J.kneeR, J.footR],
];
const LEN = LINKS.map(([a, b]) => Math.hypot(REST[a]![0] - REST[b]![0], REST[a]![1] - REST[b]![1], REST[a]![2] - REST[b]![2]));
const RADIUS = REST.map((_, i) => (i === J.head ? 0.24 : i === J.pelvis || i === J.neck ? 0.17 : i >= J.shoulderL ? 0.12 : 0.08));

const L = new Float64Array(JOINTS * 3);
const put = (j: number, x: number, y: number, z: number): void => {
  L[j * 3] = x;
  L[j * 3 + 1] = y;
  L[j * 3 + 2] = z;
};
const mid = (out: number, a: number, b: number, bx: number, by: number, bz: number): void =>
  put(out, (L[a * 3]! + L[b * 3]!) / 2 + bx, (L[a * 3 + 1]! + L[b * 3 + 1]!) / 2 + by, (L[a * 3 + 2]! + L[b * 3 + 2]!) / 2 + bz);

/** Write a standing pose into `out` (world space). `phase` is distance-driven, `t` is seconds. */
export function pose(out: Float64Array, anim: Anim, x: number, y: number, z: number, yaw: number, scale: number, phase: number, t: number, pace: number): void {
  const moving = anim === 'walk' || anim === 'shield' || anim === 'club' || anim === 'blow';
  const st = moving ? Math.min(1, pace) : 0;
  let lean = moving ? 0.1 * pace : 0;
  let bob = Math.abs(Math.sin(phase)) * 0.06 * st;
  let sway = Math.sin(phase) * 0.04 * st;
  if (anim === 'tug') {
    lean = -0.42 + Math.sin(t * 9) * 0.16;
    bob = -0.2 + Math.sin(t * 9) * 0.03;
  } else if (anim === 'snipWind') lean = -0.25;
  else if (anim === 'snip') lean = 0.6;
  else if (anim === 'stagger') {
    lean = -0.4 + Math.sin(t * 16) * 0.12;
    sway = Math.sin(t * 13) * 0.16;
  } else if (anim === 'cheer') bob = Math.abs(Math.sin(t * 7)) * 0.22;
  else if (anim === 'sit') bob = -0.28;
  else if (anim === 'chute') sway = Math.sin(t * 2.4) * 0.12;

  const py = 0.84 + bob;
  put(J.pelvis, sway, py, 0);
  const nx = sway * 1.5;
  const ny = py + 0.52 * Math.cos(lean);
  const nz = 0.52 * Math.sin(lean);
  put(J.neck, nx, ny, nz);
  const nod = anim === 'confused' ? Math.sin(t * 3) * 0.1 : 0;
  put(J.head, nx + nod, ny + 0.3, nz + 0.02 + lean * 0.12);
  const tw = Math.sin(phase) * 0.06 * st;
  put(J.shoulderL, nx - 0.25, ny - 0.04, nz + tw);
  put(J.shoulderR, nx + 0.25, ny - 0.04, nz - tw);
  put(J.hipL, sway - 0.12, py - 0.02, 0);
  put(J.hipR, sway + 0.12, py - 0.02, 0);

  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const foot = s === 0 ? J.footL : J.footR;
    const knee = s === 0 ? J.kneeL : J.kneeR;
    const hip = s === 0 ? J.hipL : J.hipR;
    const ph = phase + (s === 0 ? 0 : Math.PI);
    let fx = side * 0.13;
    let fy = 0.07 + Math.max(0, Math.cos(ph)) * 0.2 * st;
    let fz = Math.sin(ph) * 0.36 * st;
    if (anim === 'tug') {
      fz = s === 0 ? 0.34 : 0.1;
      fx = side * 0.2;
    } else if (anim === 'chute') {
      fz = Math.sin(t * 5 + s * Math.PI) * 0.22;
      fy = 0.1 + Math.abs(Math.cos(t * 5 + s)) * 0.08;
    } else if (anim === 'sit') {
      fz = 0.45;
      fy = 0.1;
    } else if (anim === 'snip') fz = side * 0.4;
    else if (anim === 'cheer') fy = 0.07 + Math.max(0, bob - 0.02);
    put(foot, fx, fy, fz);
    mid(knee, hip, foot, side * 0.02, 0, anim === 'sit' ? 0.24 : 0.1 + (0.84 - py) * 0.9 + Math.max(0, Math.cos(ph)) * 0.12 * st);
    if (anim === 'sit') L[knee * 3 + 1] = py - 0.02;
  }

  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const sh = s === 0 ? J.shoulderL : J.shoulderR;
    const el = s === 0 ? J.elbowL : J.elbowR;
    const ha = s === 0 ? J.handL : J.handR;
    const sx = L[sh * 3]!;
    const sy = L[sh * 3 + 1]!;
    const sz = L[sh * 3 + 2]!;
    let hx = sx + side * 0.1;
    let hy = sy - 0.48;
    let hz = sz + Math.sin(phase + (s === 0 ? Math.PI : 0)) * 0.34 * st + 0.06;
    let ex = side * 0.05;
    let ez = -0.08;
    switch (anim) {
      case 'tug':
        hx = side * 0.07;
        hy = 0.62 + Math.sin(t * 9) * 0.05;
        hz = 0.5 + side * 0.06;
        ex = side * 0.12;
        ez = 0;
        break;
      case 'confused':
        if (s === 1) { hx = sx + 0.02; hy = sy + 0.42 + Math.sin(t * 14) * 0.03; hz = sz + 0.05; ex = 0.22; ez = 0.05; }
        else { hx = sx - 0.18; hy = sy - 0.34; hz = sz + 0.28; }
        break;
      case 'shield':
        hx = side * 0.2; hy = sy - 0.18; hz = sz + 0.42; ex = side * 0.12; ez = -0.05;
        break;
      case 'throw': {
        const k = Math.sin(t * 5);
        if (s === 1) { hx = sx + 0.12; hy = sy + 0.25 * k + 0.1; hz = sz + 0.3 - 0.35 * k; ex = 0.12; }
        else { hx = sx - 0.05; hy = sy - 0.2; hz = sz + 0.36; }
        break;
      }
      case 'chute':
        hx = sx + side * 0.16; hy = sy + 0.5; hz = sz; ex = side * 0.1; ez = 0;
        break;
      case 'sit':
        hx = side * 0.2; hy = py + 0.2; hz = sz + 0.42;
        break;
      case 'blow':
        hx = side * 0.1 + 0.06; hy = 0.98; hz = sz + 0.34 + side * -0.1; ex = side * 0.14;
        break;
      case 'snipWind':
        hx = sx + side * 0.2; hy = sy + 0.3; hz = sz + 0.2; ex = side * 0.14;
        break;
      case 'snip':
        hx = side * 0.08; hy = sy - 0.05; hz = sz + 0.46; ex = side * 0.12;
        break;
      case 'stagger':
        hx = sx + side * 0.42; hy = sy + Math.sin(t * 15 + s * 2) * 0.24; hz = sz + 0.1;
        break;
      case 'cheer':
        hx = sx + side * 0.2; hy = sy + 0.46; hz = sz + 0.05;
        break;
      case 'club':
        hx = side * 0.05 + 0.2; hy = sy - 0.16; hz = sz + 0.34;
        break;
      case 'talk':
        if (s === 1) { hx = sx + 0.1; hy = sy + 0.12 + Math.sin(t * 6) * 0.1; hz = sz + 0.32; }
        break;
    }
    put(ha, hx, hy, hz);
    mid(el, sh, ha, ex, -0.05, ez);
  }

  const c = Math.cos(yaw) * scale;
  const s = Math.sin(yaw) * scale;
  for (let j = 0; j < JOINTS; j++) {
    const lx = L[j * 3]!;
    const lz = L[j * 3 + 2]!;
    out[j * 3] = x + lx * c + lz * s;
    out[j * 3 + 1] = y + L[j * 3 + 1]! * scale;
    out[j * 3 + 2] = z - lx * s + lz * c;
  }
}

export interface RagHit {
  ground: number;
  car: number;
  speed: number;
}

/** One ragdoll step. Reports the hardest knock against the ground or a parked car. */
export function ragdollStep(p: Float64Array, q: Float64Array, scale: number, dt: number, boxes: readonly Box[], hit: RagHit): void {
  const drag = Math.exp(-dt * 0.25);
  const g = 17 * dt * dt;
  for (let j = 0; j < JOINTS; j++) {
    const k = j * 3;
    for (let c = 0; c < 3; c++) {
      const v = Math.max(-0.4, Math.min(0.4, (p[k + c]! - q[k + c]!) * drag));
      q[k + c] = p[k + c]!;
      p[k + c] = p[k + c]! + v - (c === 1 ? g : 0);
    }
  }
  for (let it = 0; it < 5; it++) {
    for (let i = 0; i < LINKS.length; i++) {
      const a = LINKS[i]![0] * 3;
      const b = LINKS[i]![1] * 3;
      const dx = p[b]! - p[a]!;
      const dy = p[b + 1]! - p[a + 1]!;
      const dz = p[b + 2]! - p[a + 2]!;
      const d = Math.hypot(dx, dy, dz) + 1e-9;
      const f = ((d - LEN[i]! * scale) / d) * 0.5;
      p[a] = p[a]! + dx * f;
      p[a + 1] = p[a + 1]! + dy * f;
      p[a + 2] = p[a + 2]! + dz * f;
      p[b] = p[b]! - dx * f;
      p[b + 1] = p[b + 1]! - dy * f;
      p[b + 2] = p[b + 2]! - dz * f;
    }
    for (let j = 0; j < JOINTS; j++) {
      const k = j * 3;
      const r = RADIUS[j]! * scale;
      for (const b of boxes) {
        if (p[k + 1]! - r > b.h) continue;
        const cx = Math.cos(b.yaw);
        const sx = Math.sin(b.yaw);
        const ox = p[k]! - b.x;
        const oz = p[k + 2]! - b.z;
        const lx = ox * cx - oz * sx;
        const lz = ox * sx + oz * cx;
        const px = b.hx + r - Math.abs(lx);
        const pz = b.hz + r - Math.abs(lz);
        const py = b.h + r - p[k + 1]!;
        if (px <= 0 || pz <= 0 || py <= 0) continue;
        const sp = Math.hypot(p[k]! - q[k]!, p[k + 1]! - q[k + 1]!, p[k + 2]! - q[k + 2]!) / dt;
        if (b.car !== undefined && sp > hit.speed) {
          hit.speed = sp;
          hit.car = b.car;
        }
        if (py < px && py < pz) {
          p[k + 1] = b.h + r;
          q[k + 1] = p[k + 1]! + Math.min(0, (q[k + 1]! - p[k + 1]!) * 0) - 0.25 * Math.max(0, q[k + 1]! - p[k + 1]!);
        } else {
          let nx = 0;
          let nz = 0;
          if (px < pz) nx = Math.sign(lx) * px;
          else nz = Math.sign(lz) * pz;
          p[k] = p[k]! + nx * cx + nz * sx;
          p[k + 2] = p[k + 2]! - nx * sx + nz * cx;
        }
      }
      if (p[k + 1]! < r) {
        const vy = (q[k + 1]! - p[k + 1]!) / dt;
        if (vy > hit.ground) hit.ground = vy;
        const vyKeep = Math.max(0, q[k + 1]! - p[k + 1]!) * 0.3;
        p[k + 1] = r;
        q[k + 1] = r - vyKeep;
        q[k] = q[k]! + (p[k]! - q[k]!) * 0.14;
        q[k + 2] = q[k + 2]! + (p[k + 2]! - q[k + 2]!) * 0.14;
      }
    }
  }
}

export const LINK_TABLE = LINKS;
export const LINK_LENGTHS = LEN;
