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
import type { EnemyType } from '../sim/levels';
import { J } from '../sim/person';
import type { Enemy, World } from '../sim/world';
import * as parts from './parts';
import { Batch } from './parts';

type Torso = 'suit' | 'shirt' | 'vest' | 'dress';
interface Outfit {
  torso: Torso;
  hair: parts.Hair[];
  top: number[];
  shirt: number[];
  accent: number[];
  legs: number[];
  hat?: number;
  bare?: boolean;
}

const C = (n: number): THREE.Color => new THREE.Color(n);
const SKIN = [0xf2c39f, 0xe0a67c, 0xc68658, 0x9a5f3a, 0x6e4128, 0xffd9bd].map(C);
const HAIRC = [0x2a1a12, 0x4a2c18, 0x8a5a2c, 0x14110f, 0xb8b4ae, 0xa8421c, 0xd9b25c].map(C);

const OUTFITS: Record<EnemyType, Outfit> = {
  attendant: { torso: 'vest', hair: ['cap', 'cap', 'short', 'bob'], top: [0xff6a13, 0xd7f21c], shirt: [0x2f4a7a, 0x4a4f58], accent: [0xffd21f], legs: [0x3a4254, 0x4a3f36], hat: 0xe02b20 },
  sales: { torso: 'suit', hair: ['pomp', 'pomp', 'short', 'bob'], top: [0xc33b6f, 0x2f8f83, 0xd89a1e, 0x7b4bb3], shirt: [0xfff4dc], accent: [0x2b2b2b, 0xffe14a, 0x1d3f8f], legs: [0xe8dcc4, 0x5a4634] },
  supervisor: { torso: 'shirt', hair: ['short', 'bald', 'bob'], top: [0xe9eef5, 0xbfd6ea], shirt: [0xffffff], accent: [0x8a1c1c, 0x1f5a3a], legs: [0x4c4436, 0x33373f] },
  cart: { torso: 'shirt', hair: ['cap', 'hard'], top: [0x2a3550], shirt: [0xffd21f], accent: [0x111318], legs: [0x1c2233], hat: 0x1c2233 },
  consultant: { torso: 'suit', hair: ['short', 'bun', 'pomp'], top: [0x3d6fa8, 0x44505e], shirt: [0xffffff], accent: [0x3d6fa8], legs: [0x2c3440] },
  hr: { torso: 'dress', hair: ['bun', 'bob', 'bun'], top: [0x8e4a8c, 0x3f8a78, 0xc85a4a], shirt: [0xfff1e2], accent: [0xf4d35e], legs: [0x3a2c40], bare: false },
  legal: { torso: 'suit', hair: ['bald', 'short', 'bun'], top: [0x1c1f28, 0x2a2430], shirt: [0xffffff], accent: [0x9c1c1c], legs: [0x16181f] },
  snipper: { torso: 'vest', hair: ['hard', 'hard', 'cap'], top: [0x3a6ea5], shirt: [0x7a8694], accent: [0xffd21f], legs: [0x3a5a86], hat: 0xffc21a },
  exec: { torso: 'suit', hair: ['pomp', 'bald', 'bob'], top: [0x20304f, 0x5a5f69, 0x3b2230], shirt: [0xffffff, 0xffd9e2], accent: [0xe0a526], legs: [0x1a2238] },
  board: { torso: 'suit', hair: ['bald', 'bald', 'bun'], top: [0x2b1a14, 0x15181f, 0x40331f], shirt: [0xffffff], accent: [0xc9992e, 0x7c1420], legs: [0x15151a] },
  gary: { torso: 'shirt', hair: ['bald'], top: [0xf7e9a8], shirt: [0xffffff], accent: [0xc22a1d], legs: [0x5b4a34], bare: true },
  brenda: { torso: 'suit', hair: ['bob'], top: [0xe0218a], shirt: [0xfff4dc], accent: [0xffd21f], legs: [0x2a1a2c] },
  sterling: { torso: 'suit', hair: ['pomp'], top: [0x9fb4c8], shirt: [0xffd9e2], accent: [0x5b2a86], legs: [0x9fb4c8] },
  ceo: { torso: 'suit', hair: ['pomp'], top: [0xf4efe2], shirt: [0x1a1a22], accent: [0xe0a526], legs: [0xf4efe2] },
};

const up = new THREE.Vector3();
const rt = new THREE.Vector3();
const fw = new THREE.Vector3();
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e3 = new THREE.Euler();
const one = new THREE.Vector3();
const HIDDEN = C(0xffffff);

/** Draws every person and everything they carry, straight from their joints. */
export class Crowd {
  readonly group = new THREE.Group();
  private readonly torso: Record<Torso, Batch>;
  private readonly heads = new Map<string, Batch>();
  private readonly upper = this.make(parts.limb(0.075, 0.06), 80);
  private readonly fore = this.make(parts.limb(0.06, 0.05), 80);
  private readonly thigh = this.make(parts.limb(0.1, 0.075), 80);
  private readonly shin = this.make(parts.limb(0.078, 0.06), 80);
  private readonly shoe = this.make(parts.shoe(), 80, true);
  private readonly hand = this.make(parts.hand(), 80);
  private readonly clip = this.make(parts.clipboard(), 24);
  private readonly legal = this.make(parts.legalShield(), 16);
  private readonly snips = this.make(parts.scissors(), 20, true);
  private readonly blower = this.make(parts.leafBlower(), 3, true);
  private readonly club = this.make(parts.golfClub(), 3, true);
  private readonly horn = this.make(parts.megaphone(), 3, true);
  private readonly brief = this.make(parts.briefcase(), 24, true);
  private readonly chute = this.make(parts.parachute(), 14);
  private readonly chair = this.make(parts.officeChair(), 24);
  private readonly cart = this.make(parts.golfCart(), 8, true);
  private readonly paper = this.make(parts.paperSheet(), 40);
  private readonly all: Batch[] = [];

  constructor() {
    this.torso = { suit: this.make(parts.torsoSuit(), 40), shirt: this.make(parts.torsoShirt(), 30), vest: this.make(parts.torsoVest(), 30), dress: this.make(parts.torsoDress(), 20) };
    for (const h of parts.HAIRS) for (const ko of [0, 1]) for (const boss of [0, 1]) if (!(ko && boss)) this.heads.set(`${h}${ko}${boss}`, this.make(parts.headShape(h, !!ko, !!boss), boss ? 3 : 30));
    this.group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) this.all.push(o.userData.batch as Batch); });
  }

  private make(g: THREE.BufferGeometry, n: number, shiny = false): Batch {
    const x = new Batch(g, n, shiny);
    x.mesh.userData.batch = x;
    this.group.add(x.mesh);
    return x;
  }

  private joint(e: Enemy, j: number, out: THREE.Vector3): THREE.Vector3 {
    return out.set(e.joints[j * 3]!, e.joints[j * 3 + 1]!, e.joints[j * 3 + 2]!);
  }

  private limb(batch: Batch, e: Enemy, j0: number, j1: number, s: number, c: THREE.Color): void {
    this.joint(e, j0, a);
    this.joint(e, j1, b);
    up.subVectors(b, a);
    const l = up.length() + 1e-6;
    up.divideScalar(l);
    rt.set(up.y, -up.x, 0.01).normalize();
    fw.crossVectors(rt, up).normalize();
    rt.crossVectors(up, fw);
    m.makeBasis(rt.multiplyScalar(s), up.multiplyScalar(l), fw.multiplyScalar(s)).setPosition(a);
    batch.push(m, c);
  }

  /** Something held in front, square to the way the person faces. */
  private held(batch: Batch, e: Enemy, h: number, f: number, side: number, s: number, pitch: number, roll: number, ca: THREE.Color, cb = ca, cc = cb): void {
    const y = e.yaw;
    one.set(s, s, s);
    e3.set(pitch, y, roll, 'YXZ');
    m.compose(a.set(e.x + Math.sin(y) * f + Math.cos(y) * side, e.y + h, e.z + Math.cos(y) * f - Math.sin(y) * side), q.setFromEuler(e3), one);
    batch.push(m, ca, cb, cc);
  }

  update(w: World): void {
    for (const e of w.enemies) {
      const o = OUTFITS[e.type];
      const L = e.look;
      const pick = <T>(l: readonly T[], k: number): T => l[Math.floor(L / k) % l.length]!;
      const s = e.def.scale;
      const ko = e.state === 'ko';
      const shrink = ko && e.t > 3.8 ? Math.max(0.01, 1 - (e.t - 3.8) / 0.35) : 1;
      const k = s * shrink;
      const skin = pick(SKIN, 1);
      const top = C(pick(o.top, 3));
      const shirt = C(pick(o.shirt, 5));
      const accent = C(pick(o.accent, 7));
      const legs = C(pick(o.legs, 11));
      const hair = o.hat !== undefined ? C(o.hat) : pick(HAIRC, 13);
      const flash = e.hitCd > 0.1 && !ko && e.state === 'stagger';
      const tint = (c: THREE.Color) => (flash ? c.clone().lerp(HIDDEN, 0.55) : c);

      // torso
      this.joint(e, J.pelvis, a);
      this.joint(e, J.neck, b);
      up.subVectors(b, a).normalize();
      rt.set(e.joints[J.shoulderR * 3]! - e.joints[J.shoulderL * 3]!, e.joints[J.shoulderR * 3 + 1]! - e.joints[J.shoulderL * 3 + 1]!, e.joints[J.shoulderR * 3 + 2]! - e.joints[J.shoulderL * 3 + 2]!);
      rt.addScaledVector(up, -rt.dot(up)).normalize();
      fw.crossVectors(rt, up);
      const wide = e.type === 'gary' ? 1.3 : 1;
      m.makeBasis(rt.clone().multiplyScalar(k * wide), up.clone().multiplyScalar(k), fw.clone().multiplyScalar(k * wide * (e.type === 'gary' ? 1.15 : 1))).setPosition(a);
      this.torso[o.torso].push(m, tint(top), tint(shirt), accent);
      // head
      this.joint(e, J.head, a);
      up.subVectors(a, b).normalize();
      if (ko || e.anim === 'stagger') {
        rt.addScaledVector(up, -rt.dot(up)).normalize();
        fw.crossVectors(rt, up);
      } else {
        up.lerp(one.set(0, 1, 0), 0.6).normalize();
        rt.set(Math.cos(e.yaw), 0, -Math.sin(e.yaw));
        rt.addScaledVector(up, -rt.dot(up)).normalize();
        fw.crossVectors(rt, up);
      }
      const hs = k * 1.12;
      m.makeBasis(rt.clone().multiplyScalar(hs), up.multiplyScalar(hs), fw.clone().multiplyScalar(hs)).setPosition(a);
      const style = pick(o.hair, 17);
      this.heads.get(`${style}${ko ? 1 : 0}${!ko && e.def.boss ? 1 : 0}`)!.push(m, tint(skin), hair, style === 'cap' ? accent : C(0x2a2a30));

      const sleeve = tint(o.torso === 'vest' ? shirt : top);
      const lower = o.bare || o.torso === 'vest' ? skin : sleeve;
      this.limb(this.upper, e, J.shoulderL, J.elbowL, k, sleeve);
      this.limb(this.upper, e, J.shoulderR, J.elbowR, k, sleeve);
      this.limb(this.fore, e, J.elbowL, J.handL, k, lower);
      this.limb(this.fore, e, J.elbowR, J.handR, k, lower);
      this.limb(this.thigh, e, J.hipL, J.kneeL, k, legs);
      this.limb(this.thigh, e, J.hipR, J.kneeR, k, legs);
      this.limb(this.shin, e, J.kneeL, J.footL, k, legs);
      this.limb(this.shin, e, J.kneeR, J.footR, k, legs);
      one.set(k, k, k);
      for (const j of [J.handL, J.handR]) {
        m.compose(this.joint(e, j, a), q.identity(), one);
        this.hand.push(m, skin);
      }
      for (const j of [0, 1]) {
        this.joint(e, j ? J.footR : J.footL, a);
        if (ko) {
          this.joint(e, j ? J.kneeR : J.kneeL, b);
          up.subVectors(b, a).normalize();
          fw.crossVectors(rt, up).normalize();
          rt.crossVectors(up, fw);
          m.makeBasis(rt.clone().multiplyScalar(k), up.multiplyScalar(k), fw.clone().multiplyScalar(k)).setPosition(a);
        } else m.compose(a, q.setFromEuler(e3.set(0, e.yaw, 0)), one);
        this.shoe.push(m, C(e.type === 'ceo' ? 0xf6f2ea : e.type === 'sales' ? 0x6b3a1c : 0x17171b));
      }
      if (!ko) this.gear(e, s, top);
    }

    for (const p of w.papers) {
      one.set(1, 1, 1);
      m.compose(a.set(p.x, p.y, p.z), q.setFromEuler(e3.set(p.t * p.spin, p.t * 5, p.t * 3)), one);
      this.paper.push(m, HIDDEN);
    }
    for (const x of w.wrecks) {
      const s = Math.min(1, (4 - x.t) * 2);
      one.set(s, s, s);
      m.compose(a.set(x.x, x.y, x.z), q.setFromEuler(e3.set(x.rx, x.yaw, x.rz)), one);
      if (x.kind === 'cart') this.cart.push(m, C(0xf2f4f6), C(0xe0218a), C(0xffb020));
      else if (x.kind === 'chair') this.chair.push(m, C(0x4a1c14));
      else this.clip.push(m, C(0x8a5a32), C(0xc22a1d));
    }
    for (const x of this.all) x.flush();
  }

  private gear(e: Enemy, s: number, top: THREE.Color): void {
    const dark = C(0x23262d);
    if (e.vehicle === 'cart') {
      this.held(this.cart, e, Math.abs(Math.sin(e.age * 14)) * 0.03, 0, 0, e.type === 'brenda' ? 1.18 : 1, 0, 0, e.type === 'brenda' ? C(0xfff2f8) : C(0xe9edf2), e.type === 'brenda' ? C(0xe0218a) : C(0x2a3550), Math.sin(e.age * 16) > 0 ? C(0xff4020) : C(0xffc020));
      if (e.type === 'brenda') this.held(this.horn, e, 1.95, 0.35, 0.2, 1.1, 0, 0, C(0xffd21f));
      return;
    }
    if (e.vehicle === 'chair') this.held(this.chair, e, 0, -0.02, 0, 1, 0, 0, C(0x4a1c14));
    if (e.vehicle === 'chute') {
      const w = Math.sin(e.age * 2.4) * 0.12;
      this.held(this.chute, e, 1.85 * s, 0, 0, e.def.boss ? 1.5 : 1.1, w, w, C(0xf2b01e), C(0xfff0b8));
    }
    const sitting = e.vehicle === 'chair';
    if (e.shield > 0) {
      const lower = e.anim === 'confused' ? 0.62 : 1.12;
      if (e.type === 'legal') this.held(this.legal, e, lower, 0.5, 0, 1, e.anim === 'confused' ? 1.0 : 0.05, 0, C(0x3a2416));
      else this.held(this.clip, e, lower, 0.5, 0, 1, e.anim === 'confused' ? 1.0 : 0.05, 0, C(0x8a5a32), C(0xc22a1d));
    }
    if (e.type === 'snipper') this.held(this.snips, e, e.anim === 'tug' ? 0.55 : 1.1, 0.48, 0.1, 0.8, e.anim === 'tug' ? 2.2 + Math.sin(e.age * 18) * 0.12 : 1.3, 0, C(0xe03a1e));
    if (e.type === 'sterling' && e.anim !== 'stagger') {
      const wind = e.anim === 'snipWind';
      const snip = e.anim === 'snip';
      this.held(this.snips, e, wind ? 2.2 : snip ? 1.5 : 1.5, snip ? 1.0 : 0.55, 0.05, 2.1, snip ? 1.55 : wind ? 0.2 : 0.7, wind ? Math.sin(e.age * 40) * 0.06 : 0, C(0xe0a526));
    }
    if (e.type === 'gary' && e.anim !== 'tug' && e.anim !== 'confused') this.held(this.blower, e, 1.28 + (e.state === 'blow' ? Math.sin(e.age * 60) * 0.015 : 0), 0.42, 0.22, 1.3, -0.25, 0, C(0xf2701a));
    if (e.type === 'ceo' && e.anim === 'club') this.held(this.club, e, 1.4, 0.5, 0.3, 1.15, -0.45 + Math.sin(e.age * 4) * 0.12, -0.5, C(0xe0a526));
    if (e.type === 'brenda' && e.anim === 'walk') this.held(this.horn, e, 1.75, 0.4, 0.15, 1.2, 0, 0, C(0xffd21f));
    if ((e.type === 'consultant' || e.type === 'exec') && (e.anim === 'walk') && !sitting) this.held(this.brief, e, 0.62, 0.02, 0.42, 1, Math.sin(e.phase) * 0.3, 0, e.type === 'exec' ? dark : top);
  }
}
