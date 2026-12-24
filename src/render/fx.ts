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
import { DISPLAY, drawn } from './kit';

const MAX = 900;
type Kind = 0 | 1 | 2 | 3;
/** 0 confetti, 1 spark, 2 dust, 3 paper or cash */
interface Bit { on: boolean; kind: Kind; x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; wx: number; wy: number; s: number; t: number; life: number }

const WORDS = ['THWAP!', 'FLOP!', 'WHAP!', 'FWUMP!', 'SMACK!', 'WUBBA!', 'BONK!', 'SPLAT!', 'FLAIL!', 'YEET!'];
const COMBOS = ['', '', 'DOUBLE FLAP!', 'TRIPLE FLAP!', 'FLAILTASTIC!', 'GUSTY!', 'NOODLEICIOUS!', 'UNHINGED!', 'WACKY!', 'WAVEY!', 'WILD!!'];
const PARTY = [0xff3b1f, 0xffc91f, 0x16b8a6, 0x2f7bff, 0xff4fa3, 0xffffff, 0x8be04e];

/** Everything that pops, flutters or sparks. */
export class Fx {
  readonly group = new THREE.Group();
  private readonly quads: THREE.InstancedMesh;
  private readonly puffs: THREE.InstancedMesh;
  private readonly sparks: THREE.InstancedMesh;
  private readonly bits: Bit[] = [];
  private next = 0;
  private readonly words = new Map<string, { tex: THREE.Texture; w: number }>();
  private readonly pool: { s: THREE.Sprite; t: number; life: number; vy: number; size: number; w: number }[] = [];
  private readonly rings: { m: THREE.Mesh; t: number; life: number; r: number }[] = [];
  private readonly burstTex: THREE.Texture;
  private readonly bolts: { l: THREE.Line; t: number }[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly sc = new THREE.Vector3();
  private readonly col = new THREE.Color();

  constructor() {
    for (let i = 0; i < MAX; i++) this.bits.push({ on: false, kind: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, wx: 0, wy: 0, s: 1, t: 0, life: 1 });
    const inst = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const x = new THREE.InstancedMesh(g, m, MAX);
      x.frustumCulled = false;
      x.layers.set(1);
      x.setColorAt(0, this.col);
      x.count = 0;
      this.group.add(x);
      return x;
    };
    this.quads = inst(new THREE.PlaneGeometry(1, 0.62), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x333333 }));
    this.puffs = inst(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshLambertMaterial({ emissive: 0x3a3632 }));
    this.sparks = inst(new THREE.BoxGeometry(1, 0.09, 0.09), new THREE.MeshBasicMaterial());
    this.burstTex = drawn(256, 256, (g) => {
      const star = (r0: number, r1: number, c: string) => {
        g.fillStyle = c;
        g.beginPath();
        for (let i = 0; i < 26; i++) {
          const r = i % 2 ? r0 : r1 * (0.82 + 0.18 * Math.sin(i * 2.7));
          const a = (i / 26) * Math.PI * 2;
          g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
        }
        g.fill();
      };
      star(78, 126, '#1b1230');
      star(70, 114, '#ffc91f');
      star(46, 82, '#fff8df');
    });
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
      s.visible = false;
      s.renderOrder = 20;
      s.layers.set(1);
      this.group.add(s);
      this.pool.push({ s, t: 9, life: 1, vy: 0, size: 1, w: 1 });
    }
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      m.layers.set(1);
      this.group.add(m);
      this.rings.push({ m, t: 9, life: 1, r: 1 });
    }
    for (let i = 0; i < 5; i++) {
      const l = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3)), new THREE.LineBasicMaterial({ color: new THREE.Color(2, 3, 5) }));
      l.frustumCulled = false;
      l.visible = false;
      l.layers.set(1);
      this.group.add(l);
      this.bolts.push({ l, t: 0 });
    }
  }

  private word(text: string, fill: string): { tex: THREE.Texture; w: number } {
    const key = text + fill;
    let r = this.words.get(key);
    if (!r) {
      const c = document.createElement('canvas').getContext('2d')!;
      c.font = `88px ${DISPLAY}`;
      const w = Math.ceil(c.measureText(text).width) + 48;
      const tex = drawn(w, 128, (g) => {
        g.font = `88px ${DISPLAY}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        g.lineWidth = 22;
        g.strokeStyle = '#1b1230';
        g.strokeText(text, w / 2, 68);
        g.fillStyle = fill;
        g.fillText(text, w / 2, 68);
      });
      r = { tex, w: w / 128 };
      this.words.set(key, r);
    }
    return r;
  }

  private sprite(tex: THREE.Texture, x: number, y: number, z: number, size: number, aspect: number, life: number, vy: number, rot: number): void {
    const o = this.pool.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b));
    o.s.material.map = tex;
    o.s.material.rotation = rot;
    o.s.material.opacity = 1;
    o.s.material.needsUpdate = true;
    o.s.position.set(x, y, z);
    o.s.visible = true;
    o.t = 0;
    o.life = life;
    o.vy = vy;
    o.size = size;
    o.w = aspect;
  }

  say(text: string, x: number, y: number, z: number, size = 0.9, fill = '#ffc91f', life = 0.9): void {
    const w = this.word(text, fill);
    this.sprite(w.tex, x, y, z, size, w.w, life, 1.3, (Math.random() - 0.5) * 0.35);
  }

  /** Set while a combo is being called out, so words do not pile up. */
  quiet = false;

  hit(x: number, y: number, z: number, speed: number): void {
    const k = Math.min(1.6, 0.5 + speed / 28);
    this.sprite(this.burstTex, x, y, z + 0.4, 1.5 * k, 1, 0.16, 0, Math.random() * 6);
    this.emit(1, x, y, z, Math.round(5 + speed / 3), 4 + speed * 0.22, [0xfff1b0, 0xffc91f, 0xffffff], 0.3, 0.4);
    if (speed > 17 && Math.random() < 0.45 && !this.quiet) this.say(WORDS[Math.floor(Math.random() * WORDS.length)]!, x, y + 0.8, z, 0.7 + k * 0.25, speed > 28 ? '#ff5a3c' : '#ffc91f', 0.75);
  }

  combo(n: number, x: number, y: number, z: number): void {
    if (n < 2) return;
    this.say(COMBOS[Math.min(n, COMBOS.length - 1)]!, x * 0.8, Math.min(5.6, y + 1.7), z, 0.95, '#7ef0dc', 1.1);
  }

  emit(kind: Kind, x: number, y: number, z: number, n: number, speed: number, colors: number[] = PARTY, size = 0.14, life = 1.8): void {
    for (let i = 0; i < n; i++) {
      const b = this.bits[this.next]!;
      const at = this.next;
      this.next = (this.next + 1) % MAX;
      const a = Math.random() * Math.PI * 2;
      const u = Math.random() * 1.4 - 0.3;
      const s = speed * (0.4 + Math.random() * 0.7);
      Object.assign(b, {
        on: true, kind, x, y, z, vx: Math.cos(a) * s * (1 - Math.abs(u) * 0.4), vy: u * s + (kind === 0 || kind === 3 ? speed * 0.45 : 0), vz: Math.sin(a) * s * (1 - Math.abs(u) * 0.4),
        rx: Math.random() * 6, ry: Math.random() * 6, wx: (Math.random() - 0.5) * 22, wy: (Math.random() - 0.5) * 16, s: size * (0.6 + Math.random() * 0.8), t: 0, life: life * (0.6 + Math.random() * 0.6),
      });
      this.colors[at] = colors[Math.floor(Math.random() * colors.length)]!;
    }
  }
  private readonly colors: number[] = new Array<number>(MAX).fill(0xffffff);

  /** Directed stream, for the leaf blower and for leaks. */
  jet(x: number, y: number, z: number, dx: number, dy: number, dz: number, color: number): void {
    const b = this.bits[this.next]!;
    this.colors[this.next] = color;
    this.next = (this.next + 1) % MAX;
    const r = () => (Math.random() - 0.5) * 2.4;
    Object.assign(b, { on: true, kind: Math.random() < 0.6 ? 2 : 0, x, y, z, vx: dx + r(), vy: dy + r(), vz: dz + r(), rx: 0, ry: 0, wx: 9, wy: 7, s: 0.12 + Math.random() * 0.14, t: 0, life: 0.7 });
  }

  dust(x: number, z: number, n: number, color = 0xcabda8): void {
    this.emit(2, x, 0.12, z, n, 2.6, [color], 0.32, 0.6);
  }

  ring(x: number, z: number, r: number, color: number, life = 0.45): void {
    const o = this.rings.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b));
    o.m.position.set(x, 0.07, z);
    (o.m.material as THREE.MeshBasicMaterial).color.set(color);
    o.m.visible = true;
    o.t = 0;
    o.life = life;
    o.r = r;
  }

  bolt(ax: number, ay: number, az: number, bx: number, by: number, bz: number): void {
    const o = this.bolts.reduce((a, b) => (a.t < b.t ? a : b));
    const p = o.l.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const j = i === 0 || i === 11 ? 0 : 0.25;
      p.setXYZ(i, ax + (bx - ax) * t + (Math.random() - 0.5) * j, ay + (by - ay) * t + (Math.random() - 0.5) * j, az + (bz - az) * t + (Math.random() - 0.5) * j);
    }
    p.needsUpdate = true;
    o.l.visible = true;
    o.t = 0.16;
  }

  update(dt: number): void {
    let nq = 0;
    let np = 0;
    let ns = 0;
    for (let i = 0; i < MAX; i++) {
      const b = this.bits[i]!;
      if (!b.on) continue;
      b.t += dt;
      if (b.t > b.life) {
        b.on = false;
        continue;
      }
      const light = b.kind === 0 || b.kind === 3;
      const drag = Math.exp(-dt * (light ? 2.6 : b.kind === 2 ? 4 : 1));
      b.vx *= drag;
      b.vz *= drag;
      b.vy = b.vy * drag - (light ? 4.4 : b.kind === 1 ? 14 : -0.6) * dt;
      b.x += b.vx * dt + (light ? Math.sin(b.t * 7 + i) * dt * 0.7 : 0);
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (b.y < 0.04) {
        b.y = 0.04;
        b.vx = b.vz = b.vy = 0;
        b.wx = b.wy = 0;
        if (light) b.rx = Math.PI / 2;
      }
      b.rx += b.wx * dt;
      b.ry += b.wy * dt;
      const fade = Math.min(1, (b.life - b.t) * 4);
      this.p.set(b.x, b.y, b.z);
      this.col.set(this.colors[i]!);
      if (b.kind === 1) {
        const v = Math.hypot(b.vx, b.vy, b.vz) + 1e-6;
        this.q.setFromUnitVectors(this.sc.set(1, 0, 0), new THREE.Vector3(b.vx / v, b.vy / v, b.vz / v));
        this.m.compose(this.p, this.q, this.sc.set(b.s * (0.6 + v * 0.12), fade, fade));
        this.sparks.setMatrixAt(ns, this.m);
        this.sparks.setColorAt(ns++, this.col.multiplyScalar(1.6));
      } else if (b.kind === 2) {
        const g = Math.sin(Math.min(1, b.t / b.life) * Math.PI) * b.s;
        this.m.compose(this.p, this.q.setFromEuler(this.e.set(b.rx, b.ry, 0)), this.sc.set(g, g, g));
        this.puffs.setMatrixAt(np, this.m);
        this.puffs.setColorAt(np++, this.col);
      } else {
        const g = b.s * fade * (b.kind === 3 ? 2 : 1);
        this.m.compose(this.p, this.q.setFromEuler(this.e.set(b.rx, b.ry, 0)), this.sc.set(g, g, g));
        this.quads.setMatrixAt(nq, this.m);
        this.quads.setColorAt(nq++, this.col);
      }
    }
    for (const [m, n] of [[this.quads, nq], [this.puffs, np], [this.sparks, ns]] as const) {
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    for (const o of this.pool) {
      if (!o.s.visible) continue;
      o.t += dt;
      if (o.t >= o.life) {
        o.s.visible = false;
        continue;
      }
      const k = o.t / o.life;
      const pop = k < 0.12 ? 0.4 + (k / 0.12) * 0.85 : k < 0.22 ? 1.25 - ((k - 0.12) / 0.1) * 0.25 : k > 0.82 ? (1 - k) / 0.18 : 1;
      o.s.position.y += o.vy * dt;
      o.s.scale.set(o.size * o.w * pop, o.size * pop, 1);
    }
    for (const o of this.rings) {
      if (!o.m.visible) continue;
      o.t += dt;
      const k = o.t / o.life;
      if (k >= 1) {
        o.m.visible = false;
        continue;
      }
      const r = o.r * (1 - (1 - k) ** 3);
      o.m.scale.set(r, r, 1);
      (o.m.material as THREE.MeshBasicMaterial).opacity = 1 - k * k;
    }
    for (const o of this.bolts) if (o.l.visible && (o.t -= dt) <= 0) o.l.visible = false;
  }
}
