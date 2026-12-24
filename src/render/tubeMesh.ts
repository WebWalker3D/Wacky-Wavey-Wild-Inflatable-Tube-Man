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
import { ARM, BODY, type Tube } from '../sim/tube';

const RB = 80;
const SB = 30;
const RA = 26;
const SA = 12;
const HAIR = 9;
const HAIR_SEG = 6;
const FING = 4;
const FING_SEG = 3;

export interface Look {
  main: THREE.ColorRepresentation;
  trim: THREE.ColorRepresentation;
  suit: boolean;
}

/** Facial expression, eased toward its target every frame. */
export interface Mood {
  /** Pupils, -1..1. */
  lookX: number;
  lookY: number;
  /** 0 = shut, 1 = normal, 1.3 = shocked. */
  lids: number;
  /** -1 worried … 1 furious. */
  anger: number;
  /** -1 frown … 1 grin. */
  smile: number;
  open: number;
  pupil: number;
}
export const PRINTED: Mood = { lookX: 0, lookY: 0, lids: 1, anger: 0, smile: 1, open: 0.5, pupil: 1 };

/** The nylon skin stretched over a simulated tube. One mesh: body, arms, hair and fingers. */
export class TubeMesh {
  readonly mesh: THREE.Mesh;
  readonly mood: Mood = { ...PRINTED };
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private readonly tan: Float32Array;
  private readonly pinch: Float32Array;
  private readonly geo = new THREE.BufferGeometry();
  private readonly strands: { p: Float64Array; q: Float64Array; n: number; seg: number }[] = [];
  readonly u = {
    uMain: { value: new THREE.Color() },
    uTrim: { value: new THREE.Color() },
    uGlow: { value: 0.25 },
    uFace: { value: new THREE.Vector4(0, 0, 1, 0) },
    uMouth: { value: new THREE.Vector4(1, 0.5, 1, 0) },
    uSuit: { value: 0 },
    uSunV: { value: new THREE.Vector3(0, 1, 0) },
    uTime: { value: 0 },
    uWacky: { value: 0 },
    uFlash: { value: 0 },
    uTear: { value: 0 },
  };
  readonly head = new THREE.Vector3();
  private time = 0;

  constructor(readonly tube: Tube, look: Look) {
    const nBody = (RB + 1) * (SB + 1);
    const nArm = (RA + 1) * (SA + 1);
    const nHair = HAIR * (HAIR_SEG + 1) * 2;
    const nFing = 2 * FING * (FING_SEG + 1) * 2;
    const n = nBody + nArm * 2 + nHair + nFing;
    this.pos = new Float32Array(n * 3);
    this.nor = new Float32Array(n * 3);
    this.tan = new Float32Array(n * 3);
    this.pinch = new Float32Array(n);
    const uv = new Float32Array(n * 2);
    const part = new Float32Array(n);
    const idx: number[] = [];
    let v = 0;
    const grid = (rings: number, segs: number, p: number) => {
      const s0 = v;
      for (let i = 0; i <= rings; i++)
        for (let j = 0; j <= segs; j++) {
          uv[v * 2] = j / segs;
          uv[v * 2 + 1] = i / rings;
          part[v++] = p;
        }
      for (let i = 0; i < rings; i++)
        for (let j = 0; j < segs; j++) {
          const a = s0 + i * (segs + 1) + j;
          const b = a + segs + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
    };
    grid(RB, SB, 0);
    grid(RA, SA, 1);
    grid(RA, SA, 1);
    const ribbon = (segs: number, p: number) => {
      const s0 = v;
      for (let i = 0; i <= segs; i++)
        for (let j = 0; j < 2; j++) {
          uv[v * 2] = j;
          uv[v * 2 + 1] = i / segs;
          part[v++] = p;
        }
      for (let i = 0; i < segs; i++) {
        const a = s0 + i * 2;
        idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
      }
    };
    for (let i = 0; i < HAIR; i++) ribbon(HAIR_SEG, 2);
    for (let i = 0; i < FING * 2; i++) ribbon(FING_SEG, 2);
    for (let i = 0; i < HAIR; i++) this.strands.push({ p: new Float64Array((HAIR_SEG + 1) * 3), q: new Float64Array((HAIR_SEG + 1) * 3), n: HAIR_SEG, seg: 0.13 + (i % 3) * 0.025 });
    for (let i = 0; i < FING * 2; i++) this.strands.push({ p: new Float64Array((FING_SEG + 1) * 3), q: new Float64Array((FING_SEG + 1) * 3), n: FING_SEG, seg: 0.1 });

    const g = this.geo;
    const dyn = (a: Float32Array, s: number) => {
      const b = new THREE.BufferAttribute(a, s);
      b.setUsage(THREE.DynamicDrawUsage);
      return b;
    };
    g.setAttribute('position', dyn(this.pos, 3));
    g.setAttribute('normal', dyn(this.nor, 3));
    g.setAttribute('aTan', dyn(this.tan, 3));
    g.setAttribute('aPinch', dyn(this.pinch, 1));
    g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(tube.cfg.base.x, 3, tube.cfg.base.z), 12);

    this.u.uMain.value.set(look.main);
    this.u.uTrim.value.set(look.trim);
    this.u.uSuit.value = look.suit ? 1 : 0;
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.8 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aUv; attribute float aPart, aPinch; attribute vec3 aTan; varying vec2 vU; varying float vPart, vPinch; varying vec3 vTan, vBi;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvU = aUv; vPart = aPart; vPinch = aPinch; vTan = normalize(normalMatrix * aTan); vBi = normalize(normalMatrix * cross(aTan, normal));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_HEAD).replace('#include <color_fragment>', FRAG_COLOR).replace('#include <normal_fragment_maps>', FRAG_NORMAL).replace('#include <emissivemap_fragment>', FRAG_EMISSIVE);
    };
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.resetStrands();
  }

  resetStrands(): void {
    const t = this.tube.p;
    this.strands.forEach((s, i) => {
      const o = i < HAIR ? (BODY - 1) * 3 : (BODY + (i - HAIR < FING ? 1 : 2) * ARM - 1) * 3;
      for (let k = 0; k <= s.n; k++) for (let c = 0; c < 3; c++) s.p[k * 3 + c] = s.q[k * 3 + c] = t[o + c]! + (c === 1 ? k * s.seg : 0);
    });
  }

  /** Smoothed centre line of a chain at parameter f (in nodes). */
  private static sample(p: Float64Array, o: number, n: number, f: number, out: THREE.Vector3): void {
    const i = Math.min(n - 2, Math.max(0, Math.floor(f)));
    const t = f - i;
    const a = o + Math.max(0, i - 1) * 3;
    const b = o + i * 3;
    const c = o + (i + 1) * 3;
    const d = o + Math.min(n - 1, i + 2) * 3;
    const t2 = t * t;
    const t3 = t2 * t;
    const w0 = -0.5 * t + t2 - 0.5 * t3;
    const w1 = 1 - 2.5 * t2 + 1.5 * t3;
    const w2 = 0.5 * t + 2 * t2 - 1.5 * t3;
    const w3 = -0.5 * t2 + 0.5 * t3;
    out.set(p[a]! * w0 + p[b]! * w1 + p[c]! * w2 + p[d]! * w3, p[a + 1]! * w0 + p[b + 1]! * w1 + p[c + 1]! * w2 + p[d + 1]! * w3, p[a + 2]! * w0 + p[b + 2]! * w1 + p[c + 2]! * w2 + p[d + 2]! * w3);
  }

  private readonly c0 = new THREE.Vector3();
  private readonly c1 = new THREE.Vector3();
  private readonly T = new THREE.Vector3();
  private readonly T0 = new THREE.Vector3();
  private readonly B = new THREE.Vector3();
  private readonly N = new THREE.Vector3();
  private readonly ax = new THREE.Vector3();
  private readonly q = new THREE.Quaternion();

  private skin(v0: number, rings: number, segs: number, o: number, n: number, arm: boolean, right: THREE.Vector3, up: THREE.Vector3): number {
    const { tube, c0, c1, T, T0, B, N } = this;
    const { p, press } = tube;
    let v = v0;
    B.copy(right);
    T0.copy(up);
    const R = arm ? tube.cfg.armRadius : tube.cfg.radius;
    let kinkSm = 0;
    TubeMesh.sample(p, o, n, 0, c0);
    for (let i = 0; i <= rings; i++) {
      const s = i / rings;
      const f = s * (n - 1);
      TubeMesh.sample(p, o, n, f, c0);
      TubeMesh.sample(p, o, n, Math.min(n - 1, f + 0.35), c1);
      T.copy(c1);
      TubeMesh.sample(p, o, n, Math.max(0, f - 0.35), c1);
      T.sub(c1);
      if (T.lengthSq() < 1e-10) T.copy(T0);
      T.normalize();
      // carry the frame along without twisting
      const dot = Math.max(-1, Math.min(1, T0.dot(T)));
      if (dot < 0.99999) {
        this.ax.crossVectors(T0, T);
        if (this.ax.lengthSq() > 1e-12) {
          this.q.setFromAxisAngle(this.ax.normalize(), Math.acos(dot));
          B.applyQuaternion(this.q);
        }
      }
      B.addScaledVector(T, -B.dot(T)).normalize();
      N.crossVectors(B, T).normalize();
      const turn = 1 - dot;
      kinkSm += (Math.min(1, turn * (arm ? 3 : 9)) - kinkSm) * 0.45;
      T0.copy(T);
      const air = arm ? press[11]! : press[Math.min(BODY - 1, Math.round(f))]!;
      const full = Math.min(1, Math.max(0, air));
      // air pockets running up the tube
      let r = R * (0.55 + 0.45 * full + 0.07 * Math.max(0, air - 1));
      r *= 1 + (arm ? 0.05 : 0.045) * full * Math.sin(this.time * 14 - s * (arm ? 11 : 26)) + 0.03 * Math.sin(this.time * 9 + s * 15);
      r *= 1 - 0.32 * kinkSm;
      if (!arm) {
        if (s < 0.05) r *= 0.86 + 2.8 * s;
        if (s > 0.955) r *= Math.sqrt(Math.max(0.05, 1 - ((s - 0.955) / 0.047) ** 2));
      } else {
        r *= 1.12 - 0.2 * s;
        if (s > 0.88) r *= 1.16;
        if (s > 0.96) r *= Math.sqrt(Math.max(0.03, 1 - ((s - 0.96) / 0.041) ** 2));
      }
      const flat = 1 - full;
      const wide = r * (1 + 0.42 * flat);
      const thin = r * (1 - 0.68 * flat);
      const pinch = Math.min(1, kinkSm * 1.3 + flat * 0.9);
      for (let j = 0; j <= segs; j++) {
        const a = (j / segs) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const k = v * 3;
        this.pos[k] = c0.x + B.x * ca * wide + N.x * sa * thin;
        this.pos[k + 1] = c0.y + B.y * ca * wide + N.y * sa * thin;
        this.pos[k + 2] = c0.z + B.z * ca * wide + N.z * sa * thin;
        let nx = B.x * ca * thin + N.x * sa * wide;
        let ny = B.y * ca * thin + N.y * sa * wide;
        let nz = B.z * ca * thin + N.z * sa * wide;
        const cap = !arm && s > 0.955 ? ((s - 0.955) / 0.045) * 1.4 : arm && s > 0.96 ? ((s - 0.96) / 0.04) * 1.4 : 0;
        const l = Math.hypot(nx, ny, nz) + 1e-9;
        nx = nx / l + T.x * cap;
        ny = ny / l + T.y * cap;
        nz = nz / l + T.z * cap;
        const l2 = Math.hypot(nx, ny, nz) + 1e-9;
        this.nor[k] = nx / l2;
        this.nor[k + 1] = ny / l2;
        this.nor[k + 2] = nz / l2;
        this.tan[k] = T.x;
        this.tan[k + 1] = T.y;
        this.tan[k + 2] = T.z;
        this.pinch[v] = pinch;
        v++;
      }
      if (!arm && i === Math.round(rings * 0.87)) this.head.copy(c0);
    }
    return v;
  }

  private strand(i: number, v0: number, rx: number, ry: number, rz: number, dx: number, dy: number, dz: number, dt: number, wide: number, air: number): number {
    const s = this.strands[i]!;
    const { p, q } = s;
    const sub = Math.min(1 / 30, dt);
    p[0] = rx;
    p[1] = ry;
    p[2] = rz;
    const T = this.time;
    for (let k = 1; k <= s.n; k++) {
      const o = k * 3;
      const w = Math.sin(T * 17 + i * 2.1 - k * 1.3) * 26 * air;
      const fx = dx * 70 * air + w;
      const fy = dy * 70 * air - 9 + Math.sin(T * 23 + i - k) * 14 * air;
      const fz = dz * 70 * air + Math.cos(T * 14 + i * 1.7 - k) * 22 * air;
      for (let c = 0; c < 3; c++) {
        const vel = (p[o + c]! - q[o + c]!) * 0.93;
        q[o + c] = p[o + c]!;
        p[o + c] = p[o + c]! + Math.max(-0.5, Math.min(0.5, vel)) + (c === 0 ? fx : c === 1 ? fy : fz) * sub * sub;
      }
    }
    for (let it = 0; it < 3; it++)
      for (let k = 0; k < s.n; k++) {
        const a = k * 3;
        const b = a + 3;
        const ex = p[b]! - p[a]!;
        const ey = p[b + 1]! - p[a + 1]!;
        const ez = p[b + 2]! - p[a + 2]!;
        const d = Math.hypot(ex, ey, ez) + 1e-9;
        const f = (d - s.seg) / d;
        const wa = k === 0 ? 0 : 0.5;
        for (let c = 0; c < 3; c++) {
          const e = c === 0 ? ex : c === 1 ? ey : ez;
          p[a + c] = p[a + c]! + e * f * wa;
          p[b + c] = p[b + c]! - e * f * (1 - wa);
        }
        if (p[b + 1]! < 0.03) p[b + 1] = 0.03;
      }
    let v = v0;
    for (let k = 0; k <= s.n; k++) {
      const o = k * 3;
      const e = Math.min(s.n, k + 1) * 3;
      const b = Math.max(0, k - 1) * 3;
      const tx = p[e]! - p[b]!;
      const ty = p[e + 1]! - p[b + 1]!;
      // ribbons face the camera side
      const l = Math.hypot(tx, ty) + 1e-9;
      const sx = -ty / l;
      const sy = tx / l;
      const w = wide * (1 - (k / s.n) * 0.45);
      for (let j = 0; j < 2; j++) {
        const m = v * 3;
        const sd = (j - 0.5) * 2 * w;
        this.pos[m] = p[o]! + sx * sd;
        this.pos[m + 1] = p[o + 1]! + sy * sd;
        this.pos[m + 2] = p[o + 2]!;
        this.nor[m] = 0;
        this.nor[m + 1] = 0.3;
        this.nor[m + 2] = 0.95;
        this.tan[m] = tx;
        this.tan[m + 1] = ty;
        this.tan[m + 2] = 0.01;
        v++;
      }
    }
    return v;
  }

  update(dt: number, sunView: THREE.Vector3): void {
    this.time += dt;
    const { tube } = this;
    const p = tube.p;
    const right = new THREE.Vector3(1, 0, 0);
    let v = this.skin(0, RB, SB, 0, BODY, false, right, new THREE.Vector3(0, 1, 0));
    const topN = this.N.clone();
    const topB = this.B.clone();
    const topT = this.T.clone();
    const R = new THREE.Vector3(tube.right.x, tube.right.y, tube.right.z);
    const armEnd: { c: THREE.Vector3; t: THREE.Vector3; b: THREE.Vector3 }[] = [];
    const sh = 11 * 3;
    const bodyT = new THREE.Vector3(p[sh + 3]! - p[sh]!, p[sh + 4]! - p[sh + 1]!, p[sh + 5]! - p[sh + 2]!).normalize();
    for (let a = 0; a < 2; a++) {
      const side = a === 0 ? -1 : 1;
      const dir = R.clone().multiplyScalar(side);
      v = this.skin(v, RA, SA, (BODY + a * ARM) * 3, ARM, true, bodyT.clone(), dir);
      armEnd.push({ c: this.c0.clone(), t: this.T.clone(), b: this.B.clone() });
    }
    const air = Math.min(1.4, tube.inflation);
    const h = (BODY - 1) * 3;
    for (let i = 0; i < HAIR; i++) {
      const a = (i / HAIR) * Math.PI * 2;
      const rr = tube.cfg.radius * 0.3;
      const ox = topB.x * Math.cos(a) + topN.x * Math.sin(a);
      const oy = topB.y * Math.cos(a) + topN.y * Math.sin(a);
      const oz = topB.z * Math.cos(a) + topN.z * Math.sin(a);
      v = this.strand(i, v, p[h]! + ox * rr - topT.x * 0.04, p[h + 1]! + oy * rr - topT.y * 0.04, p[h + 2]! + oz * rr - topT.z * 0.04, topT.x + ox * 0.7, topT.y + oy * 0.7, topT.z + oz * 0.7, dt, 0.07, air);
    }
    for (let i = 0; i < FING * 2; i++) {
      const e = armEnd[i < FING ? 0 : 1]!;
      const k = ((i % FING) / (FING - 1) - 0.5) * 2;
      v = this.strand(HAIR + i, v, e.c.x + e.b.x * k * 0.1 - e.t.x * 0.03, e.c.y + e.b.y * k * 0.1 - e.t.y * 0.03, e.c.z + e.b.z * k * 0.1 - e.t.z * 0.03, e.t.x + e.b.x * k * 0.6, e.t.y + e.b.y * k * 0.6, e.t.z + e.b.z * k * 0.6, dt, 0.055, air);
    }
    for (const k of ['position', 'normal', 'aTan', 'aPinch']) this.geo.getAttribute(k).needsUpdate = true;
    const m = this.mood;
    this.u.uFace.value.set(m.lookX, m.lookY, m.lids, m.anger);
    this.u.uMouth.value.set(m.smile, m.open, m.pupil, 0);
    this.u.uSunV.value.copy(sunView);
    this.u.uTime.value = this.time;
    this.u.uFlash.value = Math.max(0, this.u.uFlash.value - dt * 6);
    this.u.uTear.value = tube.tear;
  }

  dispose(): void {
    this.geo.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

const FRAG_HEAD = /* glsl */ `#include <common>
varying vec2 vU; varying float vPart, vPinch; varying vec3 vTan, vBi;
uniform vec3 uMain, uTrim, uSunV; uniform float uGlow, uSuit, uTime, uWacky, uFlash, uTear; uniform vec4 uFace, uMouth;
float faceGlow = 0.0;
float cov(float d){ float w = fwidth(d) + 1e-5; return 1.0 - smoothstep(-w * 0.5, w * 0.5, d); }
float ell(vec2 p, vec2 r){ float k = length(p / r); return (k - 1.0) * min(r.x, r.y); }
float seg(vec2 p, vec2 a, vec2 b, float r){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
vec3 hue(float h){ return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
void face(vec2 f, inout vec3 col){
  vec3 ink = vec3(0.012, 0.008, 0.02);
  float lids = uFace.z, ang = uFace.w;
  for (int i = 0; i < 2; i++) {
    float sd = i == 0 ? -1.0 : 1.0;
    vec2 e = f - vec2(sd * 0.185, 0.16);
    vec2 er = vec2(0.165, 0.2 * clamp(lids, 0.06, 1.35));
    col = mix(col, ink, cov(ell(e, er + 0.026)));
    float w = cov(ell(e, er));
    vec3 ec = vec3(0.98);
    vec2 pu = e - vec2(uFace.x * 0.075, uFace.y * 0.095);
    float pr = 0.086 * uMouth.z;
    ec = mix(ec, ink, cov(length(pu) - pr));
    ec = mix(ec, vec3(1.0), cov(length(pu - vec2(-0.03, 0.035)) - 0.026));
    // angry or worried lids cut across the eye
    float cut = e.y - (0.2 * clamp(lids, 0.0, 1.3) - abs(ang) * 0.12) - e.x * sd * ang * 0.75;
    ec = mix(ec, uSuit > 0.5 ? vec3(0.74, 0.37, 0.23) * 0.75 : uMain * 0.72, cov(-cut) * step(0.02, abs(ang)));
    col = mix(col, ec, w);
    faceGlow = max(faceGlow, w);
    vec2 b0 = vec2(sd * 0.05, 0.42 - ang * 0.1), b1 = vec2(sd * 0.32, 0.42 + ang * 0.05);
    col = mix(col, uSuit > 0.5 ? vec3(0.85) : ink, cov(seg(f, b0, b1, uSuit > 0.5 ? 0.045 : 0.032)));
    if (uSuit > 0.5 && i == 1) { float ring = abs(ell(e, vec2(0.22, 0.24))) - 0.022; col = mix(col, vec3(0.95, 0.68, 0.16), cov(ring)); }
  }
  // mouth: a parabola that opens
  float sm = uMouth.x, op = uMouth.y;
  vec2 m = f - vec2(0.0, -0.2);
  float mw = 0.27;
  float x = m.x / mw;
  float cv = (x * x - 0.5) * 0.13 * sm;
  float th = (0.022 + op * 0.13) * sqrt(max(0.0, 1.0 - x * x));
  float lower = cv - th * (1.0 + max(sm, 0.0) * 0.5), upper = cv + th * (0.45 + max(-sm, 0.0) * 0.7);
  float dm = max(max(m.y - upper, lower - m.y), abs(m.x) - mw);
  col = mix(col, ink, cov(dm - 0.024));
  vec3 mc = mix(vec3(0.42, 0.02, 0.05), vec3(1.0, 0.36, 0.4), cov(ell(m - vec2(0.0, lower + 0.03), vec2(0.15, 0.06))));
  mc = mix(mc, vec3(0.98), cov(max(upper - 0.055 - m.y, abs(m.x) - 0.2)));
  float inn = cov(dm) * smoothstep(0.03, 0.12, op);
  col = mix(col, mc, inn);
  faceGlow = max(faceGlow, inn * 0.4);
  if (uSuit > 0.5) {
    vec2 q = vec2(abs(m.x), m.y - 0.09);
    float mus = min(seg(q, vec2(0.02, 0.0), vec2(0.2, -0.02), 0.05), seg(q, vec2(0.2, -0.02), vec2(0.31, 0.06), 0.028));
    col = mix(col, vec3(0.86), cov(mus));
  }
}`;

const FRAG_COLOR = /* glsl */ `#include <color_fragment>
vec3 tc = uMain;
float ang2 = (vU.x - 0.25);
ang2 -= floor(ang2 + 0.5);
float seam = 0.0;
if (vPart < 0.5) {
  float y = vU.y;
  if (uSuit < 0.5) {
    float b1 = max(0.525 - y, y - 0.565), b2 = max(0.575 - y, y - 0.59);
    tc = mix(tc, uTrim, max(cov(b1), cov(b2)));
    tc = mix(tc, uTrim, cov(y - 0.035));
  } else {
    vec3 cloth = vec3(0.028, 0.03, 0.05);
    float st = abs(fract(vU.x * 26.0) - 0.5) - 0.045;
    tc = mix(cloth, vec3(0.3, 0.3, 0.36), cov(st));
    vec2 q = vec2(ang2 * 3.14, y);
    float vee = max(abs(q.x) - (y - 0.4) * 1.55, y - 0.755);
    tc = mix(tc, vec3(0.012), cov(vee - 0.05));
    tc = mix(tc, vec3(0.72), cov(vee));
    float tie = max(abs(q.x) - mix(0.1, 0.045, smoothstep(0.45, 0.73, y)), max(0.43 + abs(q.x) * 0.3 - y, y - 0.735));
    vec3 gold = mix(vec3(0.86, 0.46, 0.04), vec3(0.6, 0.27, 0.02), step(0.5, fract((y * 26.0 + q.x * 4.0))));
    tc = mix(tc, gold, cov(tie));
    float knot = max(abs(q.x) - 0.07, abs(y - 0.735) - 0.014);
    tc = mix(tc, vec3(0.85, 0.5, 0.06), cov(knot));
    float skinE = 0.755 - y;
    tc = mix(tc, vec3(0.74, 0.37, 0.23), cov(skinE));
    tc = mix(tc, vec3(0.9), cov(max(abs(y - 0.76) - 0.012, -1.0)));
    float btn = length(vec2(q.x - 0.0, (y - 0.33) * 5.7)) - 0.05;
    tc = mix(tc, vec3(0.95, 0.66, 0.15), cov(btn));
  }
  seam = 1.0 - smoothstep(0.0, 0.012, abs(fract(vU.x * 4.0 + 0.5) - 0.5));
} else if (vPart < 1.5) {
  if (uSuit < 0.5) tc = mix(tc, uTrim, cov(0.8 - vU.y));
  else {
    tc = mix(vec3(0.028, 0.03, 0.05), vec3(0.3, 0.3, 0.36), cov(abs(fract(vU.x * 9.0) - 0.5) - 0.05));
    tc = mix(tc, vec3(0.72), cov(0.76 - vU.y));
    tc = mix(tc, vec3(0.74, 0.37, 0.23), cov(0.84 - vU.y));
  }
} else tc = uSuit < 0.5 ? uTrim : vec3(0.62);
if (uWacky > 0.0 && uSuit < 0.5) {
  vec3 rb = hue(fract(vU.y * 1.6 - uTime * 0.9 + vPart * 0.3));
  tc = mix(tc, rb * rb * 0.95 + 0.03, uWacky);
}
tc *= 1.0 - seam * 0.22;
if (vPart < 0.5 && abs(ang2) < 0.24 && vU.y > 0.74) face(vec2(ang2 * 6.2832 * 0.42, (vU.y - 0.868) * 5.7), tc);
if (uTear > 0.01 && vPart < 0.5) {
  vec2 r = vec2((ang2 + 0.05) * 2.6, (vU.y - 0.42) * 5.7);
  float rip = abs(r.y + r.x * 0.5 + sin(r.x * 40.0) * 0.03) - 0.07 * uTear * (1.0 - smoothstep(0.1, 0.3, abs(r.x)));
  tc = mix(tc, vec3(0.02, 0.01, 0.01), cov(rip) * step(abs(r.x), 0.3));
}
diffuseColor.rgb = tc;`;

const FRAG_NORMAL = /* glsl */ `#include <normal_fragment_maps>
if (vPart < 1.5) {
  float a6 = vU.x * 6.2832;
  float len = vPart < 0.5 ? 5.7 : 2.5;
  float y = vU.y * len;
  float fold = vPinch;
  // soft folds that tighten into creases where the tube kinks or empties
  float dv = cos(y * 9.0 + sin(a6 * 2.0) * 1.6 - uTime * 6.0) * 0.05
           + cos(y * 23.0 + sin(a6 * 3.0 + y * 2.0) * 2.2) * (0.05 + 0.5 * fold)
           + cos(y * 41.0 + sin(a6 * 5.0) * 1.7) * 0.32 * fold;
  float du = cos(a6 * 4.0 + sin(y * 5.0) * 1.3) * (0.05 + 0.3 * fold) + cos(a6 * 9.0 + y * 7.0) * 0.14 * fold;
  float keep = 1.0 - faceGlow * 0.8;
  normal = normalize(normal + (vTan * dv + vBi * du) * keep);
}`;

const FRAG_EMISSIVE = /* glsl */ `#include <emissivemap_fragment>
{
  // light trapped inside the nylon, and sun shining through from behind
  float nv = abs(dot(normal, normalize(vViewPosition)));
  float through = max(0.0, dot(-normal, uSunV));
  vec3 lit = diffuseColor.rgb * (uGlow * (0.45 + 0.55 * nv) + through * 0.55) * (1.0 - 0.5 * vPinch);
  lit += faceGlow * 0.16 * diffuseColor.rgb;
  lit += diffuseColor.rgb * uWacky * 0.35;
  totalEmissiveRadiance += lit + vec3(uFlash * 0.8);
}`;
