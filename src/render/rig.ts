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
import { smoothPath, type World } from '../sim/world';
import { box, cyl, drawn, DISPLAY, fitText, Kit } from './kit';

/** The blower he stands on. */
export function makeFan(x: number, z: number, gold: boolean): THREE.Group {
  const k = new Kit();
  const main = gold ? 0xe0a83a : 0xffc91f;
  const fin = gold ? ('metal' as const) : ('gloss' as const);
  k.add(cyl(0.47, 0.56, 0.5, 28), main, { at: [0, 0.68, 0] }, fin).add(cyl(0.62, 0.62, 0.36, 28), 0x23262e, { at: [0, 0.34, 0] });
  k.add(new THREE.TorusGeometry(0.47, 0.045, 10, 32), 0x23262e, { at: [0, 0.93, 0], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; k.add(box(0.03, 0.3, 0.05), 0x9aa0a8, { at: [Math.cos(a) * 0.62, 0.34, Math.sin(a) * 0.62], rot: [0, -a, 0] }, 'metal'); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; k.add(box(0.12, 0.2, 0.44, 0.03), 0x23262e, { at: [Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62], rot: [0, -a + Math.PI / 2, 0] }); }
  k.add(box(0.44, 0.3, 0.26, 0.05), 0x23262e, { at: [0, 0.42, 0.64] }).add(cyl(0.05, 0.05, 0.05, 12), 0x3fff7a, { at: [0.12, 0.45, 0.78], rot: [Math.PI / 2, 0, 0] }, 'glow', 2);
  const g = k.build();
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.24), new THREE.MeshStandardMaterial({ roughness: 0.5, map: drawn(288, 96, (c, w, h) => {
    c.fillStyle = gold ? '#3a1512' : '#ff3b1f';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6e0';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitText(c, gold ? 'THE CHAIR' : 'WWW-ITM', w / 2, h * 0.54, w * 0.88, h * 0.72, DISPLAY);
  }) }));
  plate.position.set(0, 0.74, 0.56);
  plate.rotation.x = -0.16;
  g.add(plate);
  g.position.set(x, 0, z);
  return g;
}

const SEG = 90;
const RAD = 6;

/** An orange extension cord that jumps when someone hauls on it, and the plug working loose. */
export class Cord {
  readonly group = new THREE.Group();
  private readonly geo = new THREE.BufferGeometry();
  private readonly pos = new Float32Array((SEG + 1) * RAD * 3);
  private readonly nor = new Float32Array((SEG + 1) * RAD * 3);
  private readonly path: Float64Array;
  private readonly plug: THREE.Group;
  private readonly ex: number;
  private readonly ez: number;
  private readonly dx: number;
  private readonly dz: number;
  /** World position of the socket. */
  readonly socket: THREE.Vector3;
  private readonly lamp: THREE.MeshBasicMaterial;

  constructor(points: [number, number][], color = 0xff6a13, gold = false) {
    this.path = smoothPath(points, SEG);
    const idx: number[] = [];
    for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) {
      const a = i * RAD + j;
      const b = i * RAD + ((j + 1) % RAD);
      idx.push(a, b, a + RAD, b, b + RAD, a + RAD);
    }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setIndex(idx);
    const m = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: color, emissiveIntensity: 0.18 }));
    m.castShadow = true;
    m.frustumCulled = false;
    this.group.add(m);
    const n = this.path.length / 2 - 1;
    this.ex = this.path[n * 2]!;
    this.ez = this.path[n * 2 + 1]!;
    const bx = this.path[(n - 4) * 2]!;
    const bz = this.path[(n - 4) * 2 + 1]!;
    const l = Math.hypot(this.ex - bx, this.ez - bz) || 1;
    this.dx = (this.ex - bx) / l;
    this.dz = (this.ez - bz) / l;
    const yaw = Math.atan2(this.dx, this.dz);
    this.lamp = new THREE.MeshBasicMaterial({ color: 0x40ff80 });
    // outlet box on a stubby post
    const k = new Kit();
    k.add(box(0.7, 0.86, 0.26, 0.05), gold ? 0x3a1512 : 0x8b93a0, { at: [0, 0.5, 0.5] }).add(box(0.56, 0.6, 0.05, 0.03), 0xf6f2e6, { at: [0, 0.5, 0.36] }).add(box(0.8, 0.12, 0.4, 0.03), gold ? 0xe0a83a : 0xffc91f, { at: [0, 0.99, 0.48] });
    for (const s of [-1, 1]) k.add(box(0.05, 0.16, 0.02), 0x15161a, { at: [s * 0.09, 0.56, 0.33] });
    k.add(cyl(0.04, 0.04, 0.02, 10), 0x15161a, { at: [0, 0.4, 0.33], rot: [Math.PI / 2, 0, 0] });
    const o = k.build();
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), this.lamp);
    lamp.position.set(0.2, 0.72, 0.32);
    o.add(lamp);
    o.position.set(this.ex, 0, this.ez);
    o.rotation.y = yaw;
    this.group.add(o);
    this.socket = new THREE.Vector3(this.ex + this.dx * 0.3, 0.5, this.ez + this.dz * 0.3);
    const p = new Kit();
    p.add(box(0.26, 0.26, 0.3, 0.06), color, { at: [0, 0, -0.02] }).add(cyl(0.06, 0.09, 0.16, 10), color, { at: [0, 0, -0.22], rot: [-Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) p.add(box(0.035, 0.1, 0.2), 0xf2d58a, { at: [s * 0.09, 0.04, 0.2] }, 'metal');
    this.plug = p.build();
    this.plug.rotation.y = yaw;
    this.group.add(this.plug);
  }

  update(t: number, frac: number, tug: { x: number; z: number }[], shock: number): void {
    const out = (1 - frac) * 0.3 + (frac <= 0 ? 0.55 : 0);
    const px = this.ex + this.dx * (0.1 - out);
    const pz = this.ez + this.dz * (0.1 - out);
    const jit = tug.length ? 0.025 : 0;
    this.plug.position.set(px + Math.sin(t * 40) * jit, frac <= 0 ? 0.14 : 0.52 + Math.sin(t * 33) * jit, pz);
    this.lamp.color.setRGB(frac < 0.35 ? 4 : 0.3, frac < 0.35 ? (Math.sin(t * 12) > 0 ? 0.4 : 0) : 3, 0.4);
    const n = SEG;
    const P = this.path;
    let lx = 0;
    let lz = 1;
    for (let i = 0; i <= n; i++) {
      let x = P[i * 2]!;
      let z = P[i * 2 + 1]!;
      let y = 0.05;
      const s = i / n;
      if (s < 0.04) y += (1 - s / 0.04) * 0.36;
      if (s > 0.94) {
        const f = (s - 0.94) / 0.06;
        y += f * f * ((frac <= 0 ? 0.14 : 0.5) - 0.05);
        x += (px - this.dx * 0.28 - this.ex) * f;
        z += (pz - this.dz * 0.28 - this.ez) * f;
      }
      for (const g of tug) {
        const d = Math.hypot(x - g.x, z - g.z);
        if (d < 1.3) y += (0.5 + Math.sin(t * 9) * 0.1) * (1 - d / 1.3) ** 2;
      }
      const w = (Math.sin(s * 30 - t * 24) * 0.09 + Math.sin(s * 17 + t * 15) * 0.05) * shock * Math.sin(s * Math.PI);
      y += Math.abs(w);
      const i2 = Math.min(n, i + 1);
      const i0 = Math.max(0, i - 1);
      const tx = P[i2 * 2]! - P[i0 * 2]!;
      const tz = P[i2 * 2 + 1]! - P[i0 * 2 + 1]!;
      const l = Math.hypot(tx, tz) || 1;
      lx = -tz / l;
      lz = tx / l;
      x += lx * w;
      z += lz * w;
      for (let j = 0; j < RAD; j++) {
        const a = (j / RAD) * Math.PI * 2;
        const c = Math.cos(a);
        const u = Math.sin(a);
        const k = (i * RAD + j) * 3;
        this.pos[k] = x + lx * c * 0.05;
        this.pos[k + 1] = y + u * 0.05;
        this.pos[k + 2] = z + lz * c * 0.05;
        this.nor[k] = lx * c;
        this.nor[k + 1] = u;
        this.nor[k + 2] = lz * c;
      }
    }
    this.geo.getAttribute('position').needsUpdate = true;
    this.geo.getAttribute('normal').needsUpdate = true;
  }
}

/** Marks on the ground: where you are aiming, and where the Chairman is about to land. */
export class Marks {
  readonly group = new THREE.Group();
  private readonly aim: THREE.Mesh;
  private readonly danger: THREE.Mesh;
  constructor() {
    const mk = (r0: number, r1: number, c: THREE.Color, o: number) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.layers.set(1);
      this.group.add(m);
      return m;
    };
    this.aim = mk(0.42, 0.52, new THREE.Color(1.6, 1.5, 0.4), 0.85);
    this.danger = mk(0.2, 1.5, new THREE.Color(3, 0.2, 0.15), 0.5);
    this.danger.visible = false;
  }
  update(w: World | null, ax: number, az: number, fold: number, t: number, show: boolean): void {
    this.aim.visible = show && fold > 0.35;
    this.aim.position.set(ax, 0.03, az);
    this.aim.rotation.z = t;
    const r = w?.rival;
    this.danger.visible = !!r && r.state === 'windup';
    if (r && this.danger.visible) {
      this.danger.position.set(r.tx, 0.035, r.tz);
      this.danger.scale.setScalar(1.25 - Math.min(0.5, r.t * 0.42));
      (this.danger.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.3 * Math.sin(t * 24);
    }
  }
}
