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
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ball, box, clean, cyl } from './kit';
import { Batch, Shape } from './parts';

export type CarKind = 'sedan' | 'suv' | 'pickup' | 'hatch';
interface Spec { len: number; h: number; cab: [number, number, number, number]; roof: number; nose: number; tail: number; wheel: number; ride: number }
const SPEC: Record<CarKind, Spec> = {
  sedan: { len: 4.6, h: 0.92, cab: [-1.65, -0.95, 0.35, 1.15], roof: 1.45, nose: 0.74, tail: 0.88, wheel: 0.34, ride: 0.28 },
  suv: { len: 4.7, h: 1.1, cab: [-2.15, -1.8, 0.35, 1.05], roof: 1.82, nose: 0.98, tail: 1.08, wheel: 0.4, ride: 0.36 },
  pickup: { len: 5.3, h: 1.08, cab: [-0.75, -0.55, 0.65, 1.25], roof: 1.8, nose: 1.0, tail: 1.08, wheel: 0.42, ride: 0.4 },
  hatch: { len: 3.9, h: 0.95, cab: [-1.8, -1.35, 0.25, 1.05], roof: 1.52, nose: 0.78, tail: 0.95, wheel: 0.33, ride: 0.27 },
};
export const CAR_SIZE = (k: CarKind) => ({ hx: SPEC[k].len / 2, hz: 0.92, h: SPEC[k].roof * 0.8 });

/** Side profile extruded across the width. Length runs along x, nose toward +x. */
function bodyShell(s: Spec): THREE.BufferGeometry {
  const L = s.len / 2;
  const w = s.wheel + 0.06;
  const ax = L * 0.62;
  const sh = new THREE.Shape();
  sh.moveTo(-L + 0.06, s.ride);
  sh.lineTo(-ax - w, s.ride);
  sh.absarc(-ax, s.ride, w, Math.PI, 0, true);
  sh.lineTo(ax - w, s.ride);
  sh.absarc(ax, s.ride, w, Math.PI, 0, true);
  sh.lineTo(L - 0.04, s.ride);
  sh.quadraticCurveTo(L + 0.04, s.ride + 0.2, L - 0.02, s.nose - 0.14);
  sh.quadraticCurveTo(L - 0.1, s.nose, L - 0.4, s.nose + 0.03);
  sh.lineTo(s.cab[3], s.h);
  sh.lineTo(s.cab[0], s.h + 0.02);
  sh.lineTo(-L + 0.14, s.tail);
  sh.quadraticCurveTo(-L, s.tail - 0.03, -L, s.tail - 0.2);
  sh.closePath();
  const d = 1.56;
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.13, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -d / 2);
  return g;
}
function cabin(s: Spec, grow: number, y0: number, y1: number): THREE.BufferGeometry {
  const [r0, r1, f1, f0] = s.cab;
  const sh = new THREE.Shape();
  const at = (a: number, b: number, y: number) => a + (b - a) * ((y - s.h) / (s.roof - s.h));
  sh.moveTo(at(r0, r1, y0) - grow, y0);
  sh.lineTo(at(r0, r1, y1) - grow, y1);
  sh.lineTo(at(f0, f1, y1) + grow, y1);
  sh.lineTo(at(f0, f1, y0) + grow, y0);
  sh.closePath();
  const d = 1.4;
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.06, bevelSegments: 1 });
  g.translate(0, 0, -d / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, (p.getY(i) - s.h) / (s.roof - s.h));
    p.setZ(i, p.getZ(i) * (1.09 + grow - 0.2 * t));
  }
  g.computeVertexNormals();
  return g;
}

export function carGeometry(kind: CarKind): THREE.BufferGeometry {
  const s = SPEC[kind];
  const L = s.len / 2;
  const g = new Shape();
  g.add(bodyShell(s), 'A');
  g.add(cabin(s, 0, s.h - 0.02, s.roof - 0.05), 0x0d1218);
  g.add(cabin(s, 0.015, s.roof - 0.07, s.roof), 'A');
  const [r0, r1, f1, f0] = s.cab;
  for (const z of [-1, 1]) {
    // window posts
    const post = (x0: number, x1: number, w: number) => {
      const y0 = s.h;
      const y1 = s.roof - 0.04;
      const len = Math.hypot(x1 - x0, y1 - y0);
      g.add(box(w, len, 0.03), 'A', { at: [(x0 + x1) / 2, (y0 + y1) / 2, z * 0.795], rot: [z * -0.31, 0, -Math.atan2(x1 - x0, y1 - y0)] });
    };
    post(r0 + 0.03, r1 + 0.03, 0.09);
    post(f0 - 0.03, f1 - 0.03, 0.07);
    post((r1 + f1) / 2 - 0.05, (r1 + f1) / 2 - 0.05, 0.07);
    for (const x of [-1, 1]) {
      const wx = x * L * 0.62;
      g.add(cyl(s.wheel, s.wheel, 0.24, 16), 0x111215, { at: [wx, s.wheel, z * 0.78], rot: [Math.PI / 2, 0, 0] });
      g.add(cyl(s.wheel * 0.66, s.wheel * 0.66, 0.02, 12), 0xc9ced6, { at: [wx, s.wheel, z * 0.905], rot: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 5; i++) g.add(box(s.wheel * 0.16, s.wheel * 0.6, 0.02), 0x5c626c, { at: [wx + Math.sin(i * 1.2566) * s.wheel * 0.33, s.wheel + Math.cos(i * 1.2566) * s.wheel * 0.33, z * 0.916], rot: [0, 0, -i * 1.2566] });
      g.add(cyl(s.wheel + 0.05, s.wheel + 0.05, 0.1, 12), 0x08090b, { at: [wx, s.ride + 0.02, z * 0.62], rot: [Math.PI / 2, 0, 0] });
    }
    g.add(ball(0.13, 14, 10), 0xfffbe8, { at: [L - 0.1, s.nose - 0.16, z * 0.62], scale: [0.6, 0.75, 1.35] });
    g.add(box(0.06, 0.16, 0.3, 0.02), 0xd01818, { at: [-L - 0.01, s.tail - 0.2, z * 0.64] });
    g.add(box(0.2, 0.12, 0.12, 0.04), 'A', { at: [f0 - 0.1, s.h + 0.08, z * 0.98] });
    g.add(box(0.14, 0.025, 0.03), 0xd5dae0, { at: [0.0, s.h - 0.16, z * 0.915] });
    g.add(box(s.len * 0.34, 0.06, 0.03), 0x15171b, { at: [0, s.ride + 0.06, z * 0.9] });
    g.add(box(0.008, 0.46, 0.012), 0x0a0a0c, { at: [(r1 + f1) / 2 - 0.05, s.h - 0.3, z * 0.912] });
  }
  g.add(box(0.05, 0.2, 0.9, 0.02), 0x14161a, { at: [L + 0.015, s.nose - 0.18, 0] });
  for (let i = 0; i < 3; i++) g.add(box(0.03, 0.02, 0.86), 0xc9ced6, { at: [L + 0.04, s.nose - 0.12 - i * 0.06, 0] });
  g.add(box(0.1, 0.13, 1.66, 0.04), 0x2a2d33, { at: [L - 0.01, s.ride + 0.1, 0] }).add(box(0.1, 0.13, 1.66, 0.04), 0x2a2d33, { at: [-L, s.ride + 0.1, 0] });
  g.add(box(0.012, 0.13, 0.4), 0xf4f0d8, { at: [-L - 0.055, s.ride + 0.12, 0] });
  if (kind === 'pickup') {
    g.add(box(1.75, 0.06, 1.42), 0x101114, { at: [-1.75, s.h + 0.035, 0] });
    for (const z of [-1, 1]) g.add(box(1.85, 0.14, 0.12, 0.03), 'A', { at: [-1.72, s.h + 0.09, z * 0.78] });
    g.add(box(0.12, 0.14, 1.62, 0.03), 'A', { at: [-L + 0.12, s.h + 0.09, 0] });
  }
  if (kind === 'suv') for (const z of [-1, 1]) g.add(box(1.9, 0.04, 0.05, 0.015), 0x2a2d33, { at: [-0.7, s.roof + 0.05, z * 0.6] });
  return g.build();
}

export interface CarSpot { kind: CarKind; x: number; z: number; yaw: number; color: number; price?: string }

/** The lot's stock. Cars that get hit by a flying salesman rock and flash. */
export class CarPark {
  readonly group = new THREE.Group();
  readonly shake: number[];
  readonly alarm: number[];
  private readonly batches = new Map<CarKind, Batch>();
  private readonly lamps: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3(1, 1, 1);
  private settled = false;

  constructor(readonly spots: CarSpot[]) {
    this.shake = spots.map(() => 0);
    this.alarm = spots.map(() => 0);
    for (const k of new Set(spots.map((c) => c.kind))) {
      const b = new Batch(carGeometry(k), spots.filter((c) => c.kind === k).length, true);
      this.batches.set(k, b);
      this.group.add(b.mesh);
    }
    const g = mergeGeometries([-1, 1].flatMap((x) => [-1, 1].map((z) => clean(box(0.1, 0.17, 0.32).translate(x * 2.3, 0.72, z * 0.62)))))!;
    this.lamps = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.5, 0.2) }), Math.max(1, spots.length));
    this.lamps.frustumCulled = false;
    this.group.add(this.lamps);
  }

  update(dt: number, t: number): void {
    const busy = this.shake.some((v) => v > 0) || this.alarm.some((v) => v > 0);
    if (!busy && this.settled) return;
    this.settled = !busy;
    let lit = 0;
    this.spots.forEach((c, i) => {
      this.shake[i] = Math.max(0, this.shake[i]! - dt * 1.4);
      this.alarm[i] = Math.max(0, this.alarm[i]! - dt);
      const k = this.shake[i]!;
      this.e.set(Math.sin(t * 21 + i) * k * 0.06, c.yaw, Math.sin(t * 17) * k * 0.04, 'YXZ');
      this.m.compose(this.p.set(c.x, Math.abs(Math.sin(t * 19)) * k * 0.07, c.z), this.q.setFromEuler(this.e), this.s);
      this.batches.get(c.kind)!.push(this.m, new THREE.Color(c.color));
      if (this.alarm[i]! > 0 && Math.sin(t * 14) > 0) this.lamps.setMatrixAt(lit++, this.m);
    });
    for (const b of this.batches.values()) b.flush();
    this.lamps.count = lit;
    this.lamps.visible = lit > 0;
    this.lamps.instanceMatrix.needsUpdate = true;
  }
}
