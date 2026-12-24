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
import { ball, box, cyl, drawn, Kit, rand } from './kit';

export interface SkyOpts {
  top: number; mid: number; low: number;
  sunDir: THREE.Vector3; sun: number; sunSize: number; sunPower: number;
  cloud: number; cloudLit: number; cloudAmount: number;
  stars: number;
  /** Colour below the horizon. */
  floor: number;
}

export function makeSky(o: SkyOpts): THREE.Mesh {
  const c = (n: number) => ({ value: new THREE.Color(n) });
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: c(o.top), mid: c(o.mid), low: c(o.low), sunC: c(o.sun), cl: c(o.cloud), clit: c(o.cloudLit), fl: c(o.floor), sunD: { value: o.sunDir.clone().normalize() }, k: { value: new THREE.Vector4(o.sunSize, o.sunPower, o.cloudAmount, o.stars) } },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sunC, cl, clit, fl, sunD; uniform vec4 k;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return n(p) * 0.52 + n(p * 2.1 + 3.0) * 0.27 + n(p * 4.3 + 9.0) * 0.14 + n(p * 9.1) * 0.07; }
void main(){
  vec3 r = normalize(d); float y = r.y;
  vec3 c = mix(low, mid, smoothstep(0.0, 0.17, y)); c = mix(c, top, smoothstep(0.12, 0.62, y));
  float s = max(0.0, dot(r, sunD));
  c += sunC * (pow(s, 5.0) * 0.16 + pow(s, 42.0) * 0.3) * k.y;
  if (k.w > 0.0) { vec2 g = vec2(atan(r.x, r.z) * 150.0, y * 170.0); float q = h(floor(g)); float t = smoothstep(0.985, 1.0, q) * (1.0 - smoothstep(0.05, 0.2, length(fract(g) - 0.5))); c += vec3(0.8, 0.88, 1.0) * t * k.w * smoothstep(0.12, 0.5, y); }
  float disc = smoothstep(k.x, k.x + 0.0008, s); c = mix(c, sunC * (1.0 + k.y), disc);
  if (k.z > 0.0 && y > 0.005) { vec2 p = r.xz / (y + 0.16) * 1.1; float f = fb(p); float a = smoothstep(1.0 - k.z, 1.0 - k.z + 0.2, f) * smoothstep(0.02, 0.14, y);
    float lit = clamp((f - fb(p + sunD.xz * 0.2)) * 3.0 + 0.5, 0.0, 1.0); c = mix(c, mix(cl, clit, lit), a * 0.92); }
  c = mix(c, fl, smoothstep(0.0, -0.03, y));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 24), m);
  s.renderOrder = 10;
  s.frustumCulled = false;
  return s;
}

/** Office towers with a shared lit-window texture. */
export function towers(list: { x: number; z: number; w: number; h: number; d: number; y?: number }[], o: { wall: string; lit: string[]; on: number; glow: number }): THREE.Mesh {
  const r = rand(77);
  const map = drawn(256, 512, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) if (r() < o.on) {
      g.fillStyle = o.lit[Math.floor(r() * o.lit.length)]!;
      g.globalAlpha = 0.35 + r() * 0.65;
      g.fillRect(x * 16 + 3, y * 16 + 3, 10, 9);
    }
    g.globalAlpha = 1;
  }, [1, 1]);
  const geos = list.map((t) => {
    const g = new THREE.BoxGeometry(t.w, t.h, t.d);
    const uv = g.getAttribute('uv');
    const nr = g.getAttribute('normal');
    const ox = Math.floor(r() * 16) / 16;
    for (let i = 0; i < uv.count; i++) {
      const wide = Math.abs(nr.getX(i)) > 0.5 ? t.d : t.w;
      if (Math.abs(nr.getY(i)) > 0.5) uv.setXY(i, 0, 0);
      else uv.setXY(i, ox + (uv.getX(i) * Math.max(1, Math.round(wide / 0.9))) / 16, (uv.getY(i) * Math.max(1, Math.round(t.h / 0.9))) / 32);
    }
    g.translate(t.x, (t.y ?? 0) + t.h / 2, t.z);
    return g;
  });
  const m = new THREE.Mesh(mergeGeometries(geos)!, new THREE.MeshStandardMaterial({ color: o.wall, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: o.glow }));
  return m;
}

const swayTime = { value: 0 };
export const setSway = (t: number): void => void (swayTime.value = t);

/** Strings of pennants that flutter in the wind. */
export function pennants(lines: { a: [number, number, number]; b: [number, number, number]; sag: number }[], colors: number[], size = 0.42): THREE.Group {
  const pos: number[] = [];
  const col: number[] = [];
  const flap: number[] = [];
  const out = new THREE.Group();
  const c = new THREE.Color();
  const pts: number[] = [];
  for (const l of lines) {
    const A = new THREE.Vector3(...l.a);
    const B = new THREE.Vector3(...l.b);
    const len = A.distanceTo(B);
    const n = Math.round(len / (size * 1.25));
    const at = (t: number) => A.clone().lerp(B, t).add(new THREE.Vector3(0, -4 * l.sag * t * (1 - t), 0));
    const dir = B.clone().sub(A).normalize().multiplyScalar(size * 0.45);
    for (let i = 0; i < n; i++) {
      const p = at((i + 0.5) / n);
      pos.push(p.x - dir.x, p.y, p.z - dir.z, p.x + dir.x, p.y, p.z + dir.z, p.x, p.y - size, p.z);
      c.set(colors[i % colors.length]!);
      for (let k = 0; k < 3; k++) {
        col.push(c.r, c.g, c.b);
        flap.push(k === 2 ? 1 : 0);
      }
    }
    for (let i = 0; i < 24; i++) pts.push(...at(i / 24).toArray(), ...at((i + 1) / 24).toArray());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('flap', new THREE.Float32BufferAttribute(flap, 1));
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0.0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSway = swayTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float flap; uniform float uSway;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += flap * sin(uSway * 7.0 + position.x * 1.7) * 0.16; transformed.x += flap * sin(uSway * 5.0 + position.x) * 0.08;');
  };
  out.add(new THREE.Mesh(g, m));
  const lg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  out.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2630 })));
  return out;
}

export function lampPost(k: Kit, glow: Kit, x: number, z: number, h: number, color: number, power: number): void {
  k.add(cyl(0.07, 0.12, h, 10), 0x4a505c, { at: [x, h / 2, z] }, 'metal');
  for (const s of [-1, 1]) {
    k.add(box(1.1, 0.07, 0.07), 0x4a505c, { at: [x + s * 0.5, h - 0.05, z] }, 'metal');
    k.add(box(0.7, 0.12, 0.34, 0.04), 0x2a2e36, { at: [x + s * 1.1, h, z] });
    glow.add(box(0.58, 0.04, 0.24), color, { at: [x + s * 1.1, h - 0.07, z] }, 'glow', power);
  }
}

export function palm(k: Kit, x: number, z: number, h: number, seed: number, leaf = 0x2f7d4a, trunk = 0x6b4e38): void {
  const r = rand(seed);
  let px = x;
  let py = 0;
  const lean = (r() - 0.5) * 0.12;
  for (let i = 0; i < 7; i++) {
    const s = h / 7;
    k.add(cyl(0.13 - i * 0.008, 0.16 - i * 0.008, s * 1.05, 8), trunk, { at: [px, py + s / 2, z], rot: [0, 0, -lean * i * 0.6] });
    px += Math.sin(lean * i * 0.6) * s;
    py += s;
  }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + r();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.8, 0.34, 2, 0);
    shape.quadraticCurveTo(0.8, -0.34, 0, 0);
    const g = new THREE.ShapeGeometry(shape, 8);
    const p = g.getAttribute('position');
    for (let j = 0; j < p.count; j++) p.setZ(j, 0.28 * p.getX(j) - 0.36 * p.getX(j) ** 2 - Math.abs(p.getY(j)) * 0.5);
    g.rotateX(-Math.PI / 2);
    g.rotateY(a);
    g.computeVertexNormals();
    const back = g.clone();
    const ix = back.index!;
    for (let j = 0; j < ix.count; j += 3) {
      const t = ix.getX(j);
      ix.setX(j, ix.getX(j + 1));
      ix.setX(j + 1, t);
    }
    k.add(g, leaf, { at: [px, py, z] }).add(back, leaf, { at: [px, py, z] });
  }
}

export function balloons(k: Kit, x: number, y: number, z: number, colors: number[], n = 5, seed = 3): void {
  const r = rand(seed * 991 + 7);
  for (let i = 0; i < n; i++) {
    const bx = x + (r() - 0.5) * 0.8;
    const by = y + 1.1 + r() * 0.8;
    const bz = z + (r() - 0.5) * 0.6;
    k.add(ball(0.24, 14, 12), colors[i % colors.length]!, { at: [bx, by, bz], scale: [1, 1.22, 1] }, 'gloss');
    const len = Math.hypot(bx - x, by - 0.28 - y, bz - z);
    k.add(cyl(0.006, 0.006, len, 4), 0xeeeeee, { at: [(bx + x) / 2, (by - 0.28 + y) / 2, (bz + z) / 2], rot: [(bz - z) / len, 0, -(bx - x) / len] });
  }
}

export function plant(k: Kit, x: number, z: number, s = 1): void {
  k.add(cyl(0.26 * s, 0.2 * s, 0.45 * s, 14), 0xe9e4da, { at: [x, 0.22 * s, z] });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    k.add(ball(0.2 * s, 8, 6), i % 2 ? 0x2f7d4a : 0x3f9a5a, { at: [x + Math.cos(a) * 0.2 * s, (0.7 + i * 0.09) * s, z + Math.sin(a) * 0.2 * s], scale: [0.55, 1.5, 0.55], rot: [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6] });
  }
}

export function traffiCone(k: Kit, x: number, z: number): void {
  k.add(cyl(0.05, 0.17, 0.62, 14), 0xff5a14, { at: [x, 0.34, z] }).add(cyl(0.095, 0.125, 0.14, 14), 0xffffff, { at: [x, 0.38, z] }).add(box(0.44, 0.05, 0.44, 0.02), 0xff5a14, { at: [x, 0.03, z] });
}

export const stripes = (g: CanvasRenderingContext2D, w: number, h: number, a: string, b: string, n: number): void => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? a : b;
    g.fillRect((i * w) / n, 0, w / n + 1, h);
  }
};
