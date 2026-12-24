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
import { ball, box, clean, cyl, matrix, type Place } from './kit';

/**
 * Shapes made of up to three recolourable slots plus fixed colours, drawn as instances.
 * A whole office can be on screen for a couple of dozen draw calls.
 */
export type Slot = 'A' | 'B' | 'C';

export class Shape {
  private readonly list: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, paint: Slot | THREE.ColorRepresentation, p: Place = {}): this {
    const g = clean(geo.clone());
    g.applyMatrix4(matrix(p));
    const n = g.getAttribute('position').count;
    const slot = paint === 'A' ? 0 : paint === 'B' ? 1 : paint === 'C' ? 2 : 3;
    const c = new THREE.Color(slot === 3 ? paint : 0xffffff);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('slot', new THREE.BufferAttribute(new Float32Array(n).fill(slot), 1));
    this.list.push(g);
    return this;
  }
  build(): THREE.BufferGeometry {
    return mergeGeometries(this.list, false)!;
  }
}

function partMaterial(rough: number, metal: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float slot; attribute vec3 color, iA, iB, iC; varying vec3 vCol;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCol = slot < 0.5 ? iA : slot < 1.5 ? iB : slot < 2.5 ? iC : color;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vCol;');
  };
  return m;
}
const CLOTH = partMaterial(0.72, 0);
const SHINY = partMaterial(0.3, 0.25);

export class Batch {
  readonly mesh: THREE.InstancedMesh;
  private readonly a: THREE.InstancedBufferAttribute;
  private readonly b: THREE.InstancedBufferAttribute;
  private readonly c: THREE.InstancedBufferAttribute;
  n = 0;
  constructor(geo: THREE.BufferGeometry, readonly max: number, shiny = false) {
    const g = geo.clone();
    const mk = () => {
      const x = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      x.setUsage(THREE.DynamicDrawUsage);
      return x;
    };
    g.setAttribute('iA', (this.a = mk()));
    g.setAttribute('iB', (this.b = mk()));
    g.setAttribute('iC', (this.c = mk()));
    this.mesh = new THREE.InstancedMesh(g, shiny ? SHINY : CLOTH, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }
  push(m: THREE.Matrix4, a: THREE.Color, b: THREE.Color = a, c: THREE.Color = b): void {
    if (this.n >= this.max) return;
    m.toArray(this.mesh.instanceMatrix.array as Float32Array, this.n * 16);
    a.toArray(this.a.array, this.n * 3);
    b.toArray(this.b.array, this.n * 3);
    c.toArray(this.c.array, this.n * 3);
    this.n++;
  }
  flush(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n > 0) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
    }
    this.n = 0;
  }
}

/** A closed body of rounded rings: `rows` of [y, half width, half depth, z offset]. */
export const rings = (rows: [number, number, number, number?][], seg = 14, square = 2.6): THREE.BufferGeometry => ringsOf(rows, seg, square);
function ringsOf(rows: [number, number, number, number?][], seg = 14, square = 2.6): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const pt = (r: [number, number, number, number?], j: number) => {
    const a = (j / seg) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const k = 2 / square;
    return [Math.sign(c) * Math.abs(c) ** k * r[1], r[0], Math.sign(s) * Math.abs(s) ** k * r[2] + (r[3] ?? 0)];
  };
  rows.forEach((r) => {
    for (let j = 0; j < seg; j++) pos.push(...pt(r, j));
  });
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j;
      const b = i * seg + ((j + 1) % seg);
      idx.push(a, a + seg, b, b, a + seg, b + seg);
    }
  const cap = (i: number, flip: boolean) => {
    const c = pos.length / 3;
    pos.push(0, rows[i]![0], rows[i]![3] ?? 0);
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j;
      const b = i * seg + ((j + 1) % seg);
      if (flip) idx.push(c, a, b);
      else idx.push(c, b, a);
    }
  };
  cap(0, true);
  cap(rows.length - 1, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const flat = (pts: [number, number][], depth = 0.012): THREE.BufferGeometry => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
};

const TORSO: [number, number, number, number?][] = [
  [-0.14, 0.15, 0.12], [-0.06, 0.195, 0.145], [0.1, 0.2, 0.15, 0.012], [0.3, 0.245, 0.155, 0.006], [0.44, 0.25, 0.135], [0.52, 0.17, 0.1], [0.56, 0.08, 0.075],
];

export function torsoSuit(): THREE.BufferGeometry {
  return new Shape()
    .add(rings(TORSO), 'A')
    .add(flat([[-0.1, 0.54], [0, 0.16], [0.1, 0.54]]), 'B', { at: [0, 0, 0.145], rot: [-0.02, 0, 0] })
    .add(flat([[-0.028, 0.5], [0.028, 0.5], [0.045, 0.24], [0, 0.18], [-0.045, 0.24]]), 'C', { at: [0, 0, 0.158] })
    .add(flat([[-0.12, 0.55], [-0.16, 0.4], [-0.1, 0.38], [0, 0.14], [-0.05, 0.4]]), 'A', { at: [0, 0, 0.162] })
    .add(flat([[0.12, 0.55], [0.05, 0.4], [0, 0.14], [0.1, 0.38], [0.16, 0.4]]), 'A', { at: [0, 0, 0.162] })
    .add(ball(0.014, 8, 6), 0x111111, { at: [0, 0.09, 0.166] })
    .add(ball(0.014, 8, 6), 0x111111, { at: [0, 0.0, 0.162] })
    .add(flat([[0.12, 0.33], [0.19, 0.345], [0.19, 0.37], [0.12, 0.355]]), 'B', { at: [0, 0, 0.16] })
    .build();
}
export function torsoShirt(): THREE.BufferGeometry {
  return new Shape()
    .add(rings(TORSO), 'A')
    .add(flat([[-0.03, 0.51], [0.03, 0.51], [0.05, 0.14], [0, 0.07], [-0.05, 0.14]]), 'C', { at: [0, 0, 0.158] })
    .add(flat([[-0.1, 0.56], [-0.02, 0.5], [-0.09, 0.45]]), 'A', { at: [0, 0, 0.162] })
    .add(flat([[0.1, 0.56], [0.09, 0.45], [0.02, 0.5]]), 'A', { at: [0, 0, 0.162] })
    .add(box(0.4, 0.05, 0.31, 0.02), 0x1c1410, { at: [0, -0.06, 0] })
    .add(box(0.06, 0.045, 0.02), 0xd8b04a, { at: [0, -0.06, 0.158] })
    .add(box(0.09, 0.11, 0.012), 'B', { at: [0.13, 0.32, 0.158] })
    .build();
}
export function torsoVest(): THREE.BufferGeometry {
  const v = TORSO.slice(1, 6).map((r) => [r[0], r[1] * 1.1, r[2] * 1.12, r[3]] as [number, number, number, number?]);
  return new Shape()
    .add(rings(TORSO), 'B')
    .add(rings(v), 'A')
    .add(rings([[0.1, 0.223, 0.171, 0.012], [0.15, 0.234, 0.173, 0.011]]), 0xf4f6f2)
    .add(rings([[0.25, 0.262, 0.176, 0.006], [0.3, 0.273, 0.176, 0.006]]), 0xf4f6f2)
    .add(box(0.02, 0.5, 0.01), 0x222222, { at: [0, 0.2, 0.178] })
    .build();
}
export function torsoDress(): THREE.BufferGeometry {
  return new Shape()
    .add(rings([[-0.3, 0.24, 0.19], [-0.12, 0.215, 0.165], [0.06, 0.165, 0.13], [0.3, 0.215, 0.15, 0.012], [0.44, 0.225, 0.125], [0.52, 0.15, 0.095], [0.56, 0.07, 0.07]]), 'A')
    .add(flat([[-0.09, 0.54], [0, 0.3], [0.09, 0.54]]), 'B', { at: [0, 0, 0.142] })
    .add(new THREE.TorusGeometry(0.1, 0.014, 6, 16), 'C', { at: [0, 0.5, 0.06], rot: [1.1, 0, 0] })
    .build();
}

export type Hair = 'short' | 'bald' | 'bob' | 'pomp' | 'cap' | 'bun' | 'hard';
export const HAIRS: Hair[] = ['short', 'bald', 'bob', 'pomp', 'cap', 'bun', 'hard'];

/** Round off a stack of rings by adding `k` curved steps between each pair. */
function soften(rows: [number, number, number, number?][], k: number): [number, number, number, number?][] {
  const at = (i: number, c: number) => rows[Math.max(0, Math.min(rows.length - 1, i))]![c] ?? 0;
  const out: [number, number, number, number?][] = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < k; j++) {
    const t = j / k;
    const f = (c: number) => 0.5 * (2 * at(i, c) + (at(i + 1, c) - at(i - 1, c)) * t + (2 * at(i - 1, c) - 5 * at(i, c) + 4 * at(i + 1, c) - at(i + 2, c)) * t * t + (3 * at(i, c) - at(i - 1, c) - 3 * at(i + 1, c) + at(i + 2, c)) * t ** 3);
    out.push([f(0), f(1), f(2), f(3)]);
  }
  out.push(rows[rows.length - 1]!);
  return out;
}

/** Head centred on its joint, facing +z. Slot A skin, B hair or hat, C accent. */
export function headShape(hair: Hair, out: boolean, boss: boolean): THREE.BufferGeometry {
  const s = new Shape();
  const k = boss ? 5 : 2;
  const sg = boss ? 30 : 16;
  const rings = (rows: [number, number, number, number?][], _seg = 0, square = 2.2) => ringsOf(soften(rows, k), sg, square);
  s.add(rings([[-0.24, 0.1, 0.1, 0.02], [-0.2, 0.15, 0.15, 0.02], [-0.08, 0.195, 0.19, 0.01], [0.06, 0.205, 0.2], [0.16, 0.18, 0.18], [0.23, 0.1, 0.11], [0.25, 0.03, 0.03]], 18, 2.35), 'A');
  s.add(cyl(0.07, 0.075, 0.14, 10), 'A', { at: [0, -0.27, 0] });
  s.add(ball(0.045, 10, 8), 'A', { at: [0, -0.03, 0.215], scale: [0.9, 1.1, 1] });
  for (const x of [-1, 1]) s.add(ball(0.045, 8, 6), 'A', { at: [x * 0.205, -0.01, 0], scale: [0.5, 1.1, 0.9] });
  if (out) {
    for (const x of [-1, 1]) for (const r of [-1, 1]) s.add(box(0.11, 0.024, 0.012), 0x111111, { at: [x * 0.082, 0.05, 0.2], rot: [0, x * 0.25, r * 0.785] });
    s.add(ball(0.06, 12, 8), 0x3a0a10, { at: [0, -0.125, 0.165], scale: [1, 1.05, 0.5] });
    s.add(ball(0.04, 10, 6), 0xe0566a, { at: [0.02, -0.155, 0.185], scale: [1, 0.6, 0.6] });
  } else {
    for (const x of [-1, 1]) {
      s.add(ball(0.056, 14, 10), 0xffffff, { at: [x * 0.082, 0.045, 0.172], scale: [1, 1.15, 0.6] });
      s.add(ball(0.026, 10, 8), 0x0c0a10, { at: [x * 0.074, 0.04, 0.205], scale: [1, 1.15, 0.5] });
      s.add(box(0.105, 0.026, 0.03, 0.01), 'B', { at: [x * 0.085, 0.128, 0.187], rot: [0, 0, x * (boss ? 0.42 : 0.24)] });
    }
    if (boss) {
      s.add(box(0.15, 0.06, 0.02, 0.008), 0xffffff, { at: [0, -0.115, 0.183] });
      s.add(box(0.152, 0.008, 0.024), 0x222222, { at: [0, -0.115, 0.184] });
    } else s.add(box(0.1, 0.02, 0.02, 0.006), 0x5a1a1a, { at: [0, -0.115, 0.186] });
  }
  const top: [number, number, number, number?][] = [[0.06, 0.213, 0.208, -0.012], [0.16, 0.197, 0.195, -0.012], [0.235, 0.13, 0.13, -0.01], [0.262, 0.05, 0.05, -0.01]];
  switch (hair) {
    case 'short':
      s.add(rings(top, 16), 'B', { rot: [-0.24, 0, 0], at: [0, 0.01, -0.03] });
      s.add(rings([[-0.08, 0.2, 0.15, -0.07], [0.1, 0.214, 0.17, -0.06]], 14), 'B');
      break;
    case 'bald':
      s.add(rings([[-0.09, 0.2, 0.14, -0.08], [0.03, 0.217, 0.155, -0.07]], 14), 'B');
      break;
    case 'bob':
      s.add(rings([[-0.19, 0.225, 0.15, -0.075], [-0.02, 0.24, 0.17, -0.065], [0.14, 0.225, 0.205, -0.02], [0.24, 0.15, 0.16, -0.01], [0.28, 0.05, 0.06, -0.01]], 16), 'B', { rot: [-0.14, 0, 0] });
      break;
    case 'pomp':
      s.add(rings([[-0.06, 0.204, 0.15, -0.075], [0.12, 0.216, 0.18, -0.045]], 14), 'B');
      s.add(rings([[0.12, 0.19, 0.2, 0.01], [0.24, 0.185, 0.22, 0.03], [0.33, 0.12, 0.15, 0.03], [0.36, 0.04, 0.06, 0.03]], 16), 'B', { rot: [0.06, 0, 0] });
      break;
    case 'cap':
      s.add(rings([[0.08, 0.216, 0.212], [0.19, 0.205, 0.2], [0.27, 0.12, 0.12], [0.29, 0.03, 0.03]], 16), 'B');
      s.add(rings([[0.085, 0.17, 0.15, 0.22], [0.105, 0.165, 0.145, 0.22]], 14), 'C');
      break;
    case 'hard':
      s.add(rings([[0.08, 0.25, 0.26], [0.1, 0.225, 0.225], [0.2, 0.205, 0.205], [0.285, 0.11, 0.11], [0.3, 0.03, 0.03]], 16), 'B');
      s.add(box(0.05, 0.05, 0.4, 0.02), 'B', { at: [0, 0.27, 0] });
      break;
    case 'bun':
      s.add(rings(top, 16), 'B', { rot: [-0.2, 0, 0], at: [0, 0.012, -0.02] });
      s.add(rings([[-0.1, 0.205, 0.15, -0.07], [0.1, 0.216, 0.17, -0.06]], 14), 'B');
      s.add(ball(0.1, 12, 10), 'B', { at: [0, 0.27, -0.12] });
      for (const x of [-1, 1]) s.add(new THREE.TorusGeometry(0.065, 0.009, 6, 18), 'C', { at: [x * 0.082, 0.045, 0.215] });
      break;
  }
  return s.build();
}

/** A limb of unit length along +y. */
export const limb = (r0: number, r1: number): THREE.BufferGeometry =>
  new Shape().add(rings([[-0.12, r0 * 0.55, r0 * 0.55], [-0.04, r0, r0], [0.5, (r0 + r1) / 2, (r0 + r1) / 2], [1.02, r1, r1], [1.1, r1 * 0.55, r1 * 0.55]], 10, 2), 'A').build();
export const shoe = (): THREE.BufferGeometry => new Shape().add(rings([[-0.07, 0.062, 0.14, 0.055], [-0.03, 0.066, 0.145, 0.055], [0.02, 0.055, 0.1, 0.02], [0.05, 0.045, 0.055, -0.01]], 12), 'A').build();
export const hand = (): THREE.BufferGeometry => new Shape().add(ball(0.062, 10, 8), 'A', { scale: [0.85, 1.1, 1] }).build();

export function clipboard(): THREE.BufferGeometry {
  const s = new Shape().add(box(0.62, 0.8, 0.035, 0.015), 'A').add(box(0.54, 0.68, 0.01), 0xfbf8ee, { at: [0, -0.02, 0.022] }).add(box(0.22, 0.07, 0.04, 0.01), 0xb8bcc4, { at: [0, 0.38, 0.02] });
  for (let i = 0; i < 6; i++) s.add(box(0.34 - (i % 3) * 0.05, 0.022, 0.004), 0x6a7384, { at: [0.03, 0.22 - i * 0.1, 0.03] }).add(box(0.04, 0.04, 0.004), 'B', { at: [-0.21, 0.22 - i * 0.1, 0.03] });
  return s.build();
}
export function legalShield(): THREE.BufferGeometry {
  const s = new Shape().add(box(0.78, 1.05, 0.05, 0.02), 'A').add(box(0.7, 0.96, 0.012), 0xf6ecd2, { at: [0, 0, 0.03] }).add(box(0.5, 0.09, 0.006), 0x9c1c1c, { at: [0, 0.34, 0.04] });
  for (let i = 0; i < 7; i++) s.add(box(0.52 - (i % 2) * 0.1, 0.02, 0.004), 0x4a4436, { at: [0, 0.2 - i * 0.075, 0.039] });
  s.add(cyl(0.07, 0.07, 0.02, 16), 0xb51f1f, { at: [0.2, -0.38, 0.045], rot: [Math.PI / 2, 0, 0] });
  return s.build();
}
export function scissors(): THREE.BufferGeometry {
  const s = new Shape();
  for (const x of [-1, 1]) {
    s.add(flat([[0, 0], [0.05, 0.06], [0.03, 0.62], [0, 0.7]], 0.02), 0xdfe5ec, { rot: [0, 0, x * 0.28], scale: [x, 1, 1] });
    s.add(new THREE.TorusGeometry(0.1, 0.032, 8, 16), 'A', { at: [x * 0.12, -0.17, 0.01] });
    s.add(box(0.04, 0.16, 0.03), 'A', { at: [x * 0.045, -0.05, 0.01], rot: [0, 0, x * 0.5] });
  }
  s.add(cyl(0.028, 0.028, 0.05, 10), 0x777777, { at: [0, 0.03, 0.01], rot: [Math.PI / 2, 0, 0] });
  return s.build();
}
export function leafBlower(): THREE.BufferGeometry {
  return new Shape()
    .add(box(0.24, 0.26, 0.36, 0.07), 'A').add(cyl(0.1, 0.1, 0.05, 14), 0x222222, { at: [0.13, 0, 0], rot: [0, 0, Math.PI / 2] })
    .add(cyl(0.055, 0.085, 0.8, 12), 0x1b1b1f, { at: [0, -0.02, 0.55], rot: [Math.PI / 2, 0, 0] })
    .add(cyl(0.085, 0.06, 0.14, 12), 'A', { at: [0, -0.02, 0.98], rot: [Math.PI / 2, 0, 0] })
    .add(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), 0x222222, { at: [0, 0.13, 0], rot: [0, Math.PI / 2, 0] }).build();
}
export function golfClub(): THREE.BufferGeometry {
  return new Shape().add(cyl(0.014, 0.014, 1.15, 8), 0xd6dbe2, { at: [0, 0.45, 0] }).add(cyl(0.024, 0.022, 0.3, 8), 0x181818, { at: [0, -0.05, 0] }).add(box(0.24, 0.12, 0.13, 0.05), 'A', { at: [0.09, 1.04, 0] }).build();
}
export function megaphone(): THREE.BufferGeometry {
  return new Shape().add(cyl(0.05, 0.2, 0.42, 16, true), 'A', { at: [0, 0, 0.2], rot: [-Math.PI / 2, 0, 0] }).add(cyl(0.05, 0.05, 0.1, 12), 0x222222, { rot: [Math.PI / 2, 0, 0] }).add(new THREE.TorusGeometry(0.2, 0.018, 6, 18), 0xffffff, { at: [0, 0, 0.41] }).build();
}
export function briefcase(): THREE.BufferGeometry {
  return new Shape().add(box(0.12, 0.3, 0.42, 0.03), 'A').add(new THREE.TorusGeometry(0.06, 0.014, 6, 10, Math.PI), 0x1a1a1a, { at: [0, 0.15, 0], rot: [0, Math.PI / 2, 0] }).add(box(0.126, 0.04, 0.05), 0xd8b04a, { at: [0, 0.07, 0.1] }).add(box(0.126, 0.04, 0.05), 0xd8b04a, { at: [0, 0.07, -0.1] }).build();
}
export function parachute(): THREE.BufferGeometry {
  const s = new Shape();
  const gores = 12;
  for (let i = 0; i < gores; i++) s.add(new THREE.SphereGeometry(1.35, 4, 8, (i / gores) * Math.PI * 2, (Math.PI * 2) / gores, 0, Math.PI * 0.42), i % 2 ? 'A' : 'B', { scale: [1, 0.72, 1], at: [0, 1.5, 0] });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const h = 1.75;
    const r = 1.28;
    const g = cyl(0.008, 0.008, Math.hypot(h, r), 4);
    s.add(g, 0xf2e6c0, { at: [(Math.sin(a) * r) / 2, h / 2, (Math.cos(a) * r) / 2], rot: [Math.atan2(r, h) * Math.cos(a), 0, -Math.atan2(r, h) * Math.sin(a)] });
  }
  return s.build();
}
export function officeChair(): THREE.BufferGeometry {
  const s = new Shape().add(box(0.58, 0.12, 0.54, 0.05), 'A', { at: [0, 0.46, 0] }).add(box(0.56, 0.78, 0.1, 0.05), 'A', { at: [0, 0.94, -0.27], rot: [-0.1, 0, 0] }).add(cyl(0.035, 0.035, 0.3, 8), 0x9aa0a8, { at: [0, 0.28, 0] });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    s.add(box(0.05, 0.04, 0.32), 0x9aa0a8, { at: [Math.sin(a) * 0.16, 0.12, Math.cos(a) * 0.16], rot: [0, a, 0] }).add(ball(0.045, 8, 6), 0x18181c, { at: [Math.sin(a) * 0.32, 0.045, Math.cos(a) * 0.32] });
  }
  for (const x of [-1, 1]) s.add(box(0.06, 0.05, 0.36, 0.02), 0x18181c, { at: [x * 0.32, 0.68, -0.02] }).add(box(0.03, 0.2, 0.04), 0x9aa0a8, { at: [x * 0.32, 0.57, -0.05] });
  return s.build();
}
export function golfCart(): THREE.BufferGeometry {
  const s = new Shape();
  s.add(box(1.1, 0.16, 2.1, 0.06), 0x25282e, { at: [0, 0.34, 0] }).add(box(1.12, 0.42, 0.62, 0.14), 'A', { at: [0, 0.56, 0.78] }).add(box(1.12, 0.38, 0.75, 0.1), 'A', { at: [0, 0.56, -0.68] });
  s.add(box(0.98, 0.14, 0.5, 0.05), 0xf2e8d2, { at: [0, 0.68, -0.2] }).add(box(0.98, 0.46, 0.12, 0.05), 0xf2e8d2, { at: [0, 0.98, -0.46] });
  s.add(box(1.2, 0.07, 1.75, 0.03), 'B', { at: [0, 1.98, -0.02] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    s.add(cyl(0.02, 0.02, 1.35, 6), 0xd9dde2, { at: [x * 0.52, 1.3, z * 0.72 + (z > 0 ? 0 : 0.05)], rot: [z > 0 ? 0.1 : -0.04, 0, 0] });
    s.add(cyl(0.24, 0.24, 0.16, 16), 0x15161a, { at: [x * 0.52, 0.24, z * 0.72], rot: [0, 0, Math.PI / 2] }).add(cyl(0.12, 0.12, 0.17, 12), 0xe8ebef, { at: [x * 0.52, 0.24, z * 0.72], rot: [0, 0, Math.PI / 2] });
  }
  for (const x of [-1, 1]) s.add(ball(0.085, 10, 8), 0xfff6c8, { at: [x * 0.36, 0.62, 1.07], scale: [1, 1, 0.5] });
  s.add(new THREE.TorusGeometry(0.16, 0.02, 6, 16), 0x18181c, { at: [0, 1.0, 0.38], rot: [-0.9, 0, 0] });
  s.add(box(0.3, 0.1, 0.14, 0.03), 'C', { at: [0, 2.07, 0] });
  return s.build();
}
export const paperSheet = (): THREE.BufferGeometry => {
  const s = new Shape().add(box(0.34, 0.44, 0.012), 0xfffdf4);
  for (let i = 0; i < 5; i++) for (const z of [-0.008, 0.008]) s.add(box(0.24 - (i % 2) * 0.06, 0.016, 0.002), 0x5c6678, { at: [0, 0.14 - i * 0.065, z] });
  return s.build();
};
