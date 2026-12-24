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
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Collects simple shapes and bakes them into one mesh per material, with colour per vertex. */
export type Finish = 'matte' | 'gloss' | 'metal' | 'glow';
export interface Place {
  at?: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number] | number;
}

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();

export function matrix(p: Place, out = new THREE.Matrix4()): THREE.Matrix4 {
  P.set(...(p.at ?? [0, 0, 0]));
  E.set(...(p.rot ?? [0, 0, 0]));
  const s = p.scale ?? 1;
  if (typeof s === 'number') S.set(s, s, s);
  else S.set(...s);
  return out.compose(P, Q.setFromEuler(E), S);
}

/** Strip a geometry down to what every baked mesh shares, so any two can be merged. */
export function clean(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'slot', 'color'].includes(k)) n.deleteAttribute(k);
  n.morphAttributes = {};
  return n;
}

export const box = (w: number, h: number, d: number, r = 0): THREE.BufferGeometry =>
  r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)) : new THREE.BoxGeometry(w, h, d);
export const cyl = (r1: number, r2: number, h: number, seg = 16, open = false): THREE.BufferGeometry => new THREE.CylinderGeometry(r1, r2, h, seg, 1, open);
export const ball = (r: number, w = 16, h = 12): THREE.BufferGeometry => new THREE.SphereGeometry(r, w, h);
export const plane = (w: number, h: number): THREE.BufferGeometry => new THREE.PlaneGeometry(w, h);

export class Kit {
  private readonly lists = new Map<Finish, THREE.BufferGeometry[]>();

  add(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, p: Place = {}, finish: Finish = 'matte', boost = 1): this {
    const g = clean(geo.clone());
    g.applyMatrix4(matrix(p, M));
    const c = new THREE.Color(color).multiplyScalar(boost);
    const n = g.getAttribute('position').count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('slot');
    let l = this.lists.get(finish);
    if (!l) this.lists.set(finish, (l = []));
    l.push(g);
    return this;
  }

  build(opts: { shadow?: boolean; receive?: boolean; layer?: number } = {}): THREE.Group {
    const out = new THREE.Group();
    for (const [f, l] of this.lists) {
      const g = mergeGeometries(l, false)!;
      const m = new THREE.Mesh(g, FINISH[f]);
      m.castShadow = f !== 'glow' && (opts.shadow ?? true);
      m.receiveShadow = f !== 'glow' && (opts.receive ?? true);
      if (opts.layer) m.layers.set(opts.layer);
      out.add(m);
    }
    this.lists.clear();
    return out;
  }
}

export const FINISH: Record<Finish, THREE.Material> = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.1 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.85 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }),
};

export const DISPLAY = '"Bagel Fat One"';
export const BODY_FONT = '"Barlow Semi Condensed"';

/** A crisp canvas texture drawn once. */
export function drawn(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

/** Fit text to a width by shrinking the font. */
export function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, size: number, font = DISPLAY, weight = ''): void {
  let s = size;
  do {
    g.font = `${weight} ${s}px ${font}`.trim();
    s -= 2;
  } while (g.measureText(text).width > max && s > 6);
  g.fillText(text, x, y);
}

export interface SignOpts {
  w: number;
  h: number;
  glow?: number;
  px?: number;
  draw(g: CanvasRenderingContext2D, w: number, h: number): void;
}
export function sign(o: SignOpts): THREE.Mesh {
  const px = o.px ?? 128;
  const map = drawn(Math.round(o.w * px), Math.round(o.h * px), o.draw);
  const mat = o.glow
    ? new THREE.MeshBasicMaterial({ map, transparent: true, color: new THREE.Color(o.glow, o.glow, o.glow) })
    : new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.7 });
  if (!o.glow) (mat as THREE.MeshStandardMaterial).alphaTest = 0.4;
  return new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), mat);
}

export const rand = (seed: number): (() => number) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};
