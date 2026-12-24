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
import { clamp, lerp, smooth } from './rng';

/**
 * A tube man as a real (if small) physical system. Air enters at the fan and travels up the
 * fabric. Every kink chokes the flow, so whatever is above a kink goes limp until the pressure
 * works its way through and snaps it straight again. That is where the flailing comes from.
 * The player only pulls the body toward a pose; arms and hands are never steered directly.
 */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface TubeInput {
  /** Where the head wants to be when reaching upright (a point in the air). */
  up: Vec3;
  /** Where the head wants to land when folding over (a point near the ground). */
  ground: Vec3;
  /** 0 = use the upright pose, 1 = fold over onto the ground point. */
  fold: number;
  /** Air cut: the tube crumples while this is held. */
  cut: boolean;
  /** Outside push, such as a leaf blower (m/s²). */
  wind: Vec3;
  /** 0..1, stuck-on paperwork makes the tube sluggish. */
  heavy: number;
  /** Full Wacky mode. */
  wacky: boolean;
}

export const neutralInput = (): TubeInput => ({
  up: { x: 0, y: 6, z: 0 },
  ground: { x: 0, y: 0.4, z: 2 },
  fold: 0,
  cut: false,
  wind: { x: 0, y: 0, z: 0 },
  heavy: 0,
  wacky: false,
});

export interface TubeConfig {
  base: Vec3;
  length: number;
  armLength: number;
  radius: number;
  armRadius: number;
  power: number;
  /** 0..1 phase offset so two tubes never dance in step. */
  phase: number;
}

export const BODY = 16;
export const ARM = 9;
export const SHOULDER = 11;
export const TUBE_DT = 1 / 120;

export class Tube {
  readonly cfg: TubeConfig;
  /** Body nodes 0..BODY-1, then left arm (ARM nodes), then right arm (ARM nodes). */
  readonly n = BODY + ARM * 2;
  readonly p = new Float64Array((BODY + ARM * 2) * 3);
  readonly q = new Float64Array((BODY + ARM * 2) * 3);
  readonly press = new Float64Array(BODY);
  private readonly tgt = new Float64Array(BODY * 3);
  private readonly tmp = new Float64Array(BODY * 3);
  /** Sideways axis at the shoulder, carried up the body without twist. */
  readonly right: Vec3 = { x: 1, y: 0, z: 0 };
  time = 0;
  /** Air supply right now: 0 off, 1 normal, above 1 during a blast. */
  supply = 1;
  /** 0..1 how long the air has been held back. */
  charge = 0;
  burst = 0;
  tear = 0;
  /** False once the plug is out: the fan is dead. */
  powered = true;
  armScale = 1;

  constructor(cfg: Partial<TubeConfig> = {}) {
    this.cfg = {
      base: { x: 0, y: 0.95, z: 0 },
      length: 5.7,
      armLength: 2.5,
      radius: 0.42,
      armRadius: 0.17,
      power: 1,
      phase: 0,
      ...cfg,
    };
    this.time = this.cfg.phase * 40;
    this.reset(true);
  }

  reset(inflated: boolean): void {
    const { base, length, armLength } = this.cfg;
    const seg = length / (BODY - 1);
    for (let i = 0; i < BODY; i++) {
      const y = inflated ? base.y + seg * i : base.y + Math.min(i, 2) * 0.12;
      const a = i * 1.9;
      this.set(i, base.x + (inflated ? 0 : Math.cos(a) * 0.35 * Math.min(i, 3)), y, base.z + (inflated ? 0 : Math.sin(a) * 0.35 * Math.min(i, 3)));
      this.press[i] = inflated ? 1 : 0;
    }
    const s = SHOULDER * 3;
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      for (let j = 0; j < ARM; j++) {
        const d = (armLength * j) / (ARM - 1);
        this.set(BODY + k * ARM + j, this.p[s]! + side * (this.cfg.radius * 0.8 + (inflated ? d : d * 0.3)), this.p[s + 1]!, this.p[s + 2]!);
      }
    }
    this.supply = inflated ? 1 : 0;
    this.burst = 0;
    this.charge = 0;
  }

  private set(i: number, x: number, y: number, z: number): void {
    const k = i * 3;
    this.p[k] = this.q[k] = x;
    this.p[k + 1] = this.q[k + 1] = y;
    this.p[k + 2] = this.q[k + 2] = z;
  }

  /** Speed of a node in m/s. */
  speed(i: number): number {
    const k = i * 3;
    return Math.hypot(this.p[k]! - this.q[k]!, this.p[k + 1]! - this.q[k + 1]!, this.p[k + 2]! - this.q[k + 2]!) / TUBE_DT;
  }

  vel(i: number, out: Vec3): Vec3 {
    const k = i * 3;
    out.x = (this.p[k]! - this.q[k]!) / TUBE_DT;
    out.y = (this.p[k + 1]! - this.q[k + 1]!) / TUBE_DT;
    out.z = (this.p[k + 2]! - this.q[k + 2]!) / TUBE_DT;
    return out;
  }

  /** Mean pressure of the upper half: how inflated he looks. */
  get inflation(): number {
    let s = 0;
    for (let i = 8; i < BODY; i++) s += this.press[i]!;
    return s / (BODY - 8);
  }

  radiusOf(i: number): number {
    return i < BODY ? this.cfg.radius : this.cfg.armRadius;
  }

  private buildTargets(inp: TubeInput): void {
    const { base, length: L } = this.cfg;
    const t = this.tgt;
    const seg = L / (BODY - 1);
    // Reaching pose: leave the fan straight up, then bend toward the point in the air.
    const ux = inp.up.x - base.x;
    const uy = Math.max(0.05, inp.up.y - base.y);
    const uz = inp.up.z - base.z;
    const uh = Math.hypot(ux, uz);
    const ang = Math.min(1.45, Math.atan2(uh, uy));
    const hx = uh > 1e-6 ? ux / uh : 1;
    const hz = uh > 1e-6 ? uz / uh : 0;
    // Folding pose: up to height h, then straight down to the ground point.
    const gx = inp.ground.x - base.x;
    const gz = inp.ground.z - base.z;
    const gd0 = Math.hypot(gx, gz);
    const gd = clamp(gd0, 0.95, L * 0.88);
    const dx = gd0 > 1e-6 ? gx / gd0 : 0;
    const dz = gd0 > 1e-6 ? gz / gd0 : 1;
    const drop = base.y - inp.ground.y;
    const h = clamp((L * L - gd * gd - drop * drop) / (2 * (L + drop)), 0.35, L * 0.5);
    const rest = L - h;
    let ax = 0;
    let ay = 0;
    const f = clamp(inp.fold, 0, 1);
    for (let i = 0; i < BODY; i++) {
      const s = seg * i;
      if (i > 0) {
        const a = ang * Math.min(1, (i / (BODY - 1)) * 3.2);
        ax += Math.sin(a) * seg;
        ay += Math.cos(a) * seg;
      }
      let bx = 0;
      let by = s;
      if (s > h) {
        const u = (s - h) / rest;
        bx = gd * u;
        by = lerp(h, -drop, u);
      }
      const k = i * 3;
      t[k] = base.x + lerp(ax * hx, bx * dx, f);
      t[k + 1] = base.y + lerp(ay, by, f);
      t[k + 2] = base.z + lerp(ax * hz, bx * dz, f);
    }
    // Round off the fold.
    for (let pass = 0; pass < 2; pass++) {
      this.tmp.set(t);
      for (let i = 1; i < BODY - 1; i++)
        for (let c = 0; c < 3; c++) {
          const k = i * 3 + c;
          t[k] = this.tmp[k]! * 0.5 + (this.tmp[k - 3]! + this.tmp[k + 3]!) * 0.25;
        }
    }
  }

  /** Let go of the held air. Returns the charge that was released. */
  private release(inp: TubeInput): number {
    const c = this.charge;
    this.charge = 0;
    if (c < 0.12) return 0;
    this.burst = Math.max(this.burst, 0.45 + 0.55 * c);
    // The pressure front reaches the whole tube at once and kicks it off the ground.
    const { p, q } = this;
    const kick = (6 + 9 * c) * TUBE_DT;
    for (let i = 2; i < BODY; i++) {
      this.press[i] = Math.max(this.press[i]!, 0.75);
      q[i * 3 + 1] = q[i * 3 + 1]! - kick * (i / BODY);
    }
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      for (let j = 1; j < ARM; j++) {
        const o = (BODY + k * ARM + j) * 3;
        q[o] = q[o]! - side * kick * 1.4 * (j / ARM);
        q[o + 1] = q[o + 1]! - kick * (j / ARM);
      }
    }
    void inp;
    void p;
    return c;
  }

  /** Advance one fixed step. Returns the released charge (0 most of the time). */
  step(inp: TubeInput): number {
    const dt = TUBE_DT;
    const { p, q, press, cfg, tgt } = this;
    this.time += dt;
    const T = this.time;
    let blast = 0;

    if (!this.powered) {
      this.supply += (0 - this.supply) * Math.min(1, dt * 1.6);
      this.charge = 0;
    } else if (inp.cut) {
      this.charge = Math.min(1, this.charge + dt / 0.75);
      this.supply += (0.02 - this.supply) * Math.min(1, dt * 14);
    } else {
      if (this.charge > 0) blast = this.release(inp);
      const want = (1 + this.burst * 1.1 + (inp.wacky ? 0.45 : 0)) * (1 - this.tear * 0.4);
      this.supply += (want - this.supply) * Math.min(1, dt * 22);
    }
    this.burst = Math.max(0, this.burst - dt * 1.7);

    // Air works its way up; kinks choke it.
    press[0] = this.supply;
    const rate = Math.min(1, dt * (this.supply < 0.2 ? 30 : 75));
    for (let i = 1; i < BODY; i++) {
      let flow = 1;
      if (i < BODY - 1) {
        const a = (i - 1) * 3;
        const b = i * 3;
        const c = (i + 1) * 3;
        const x1 = p[b]! - p[a]!;
        const y1 = p[b + 1]! - p[a + 1]!;
        const z1 = p[b + 2]! - p[a + 2]!;
        const x2 = p[c]! - p[b]!;
        const y2 = p[c + 1]! - p[b + 1]!;
        const z2 = p[c + 2]! - p[b + 2]!;
        const cos = (x1 * x2 + y1 * y2 + z1 * z2) / (Math.hypot(x1, y1, z1) * Math.hypot(x2, y2, z2) + 1e-9);
        flow = 1 - 0.22 * smooth(0.85, -0.2, cos) * (this.burst > 0.1 ? 0.3 : 1);
      }
      press[i] = press[i]! + (press[i - 1]! * flow - press[i]!) * rate;
    }

    this.buildTargets(inp);

    const seg = cfg.length / (BODY - 1);
    const kBase = 118 * cfg.power * (1 - 0.6 * inp.heavy) * (inp.wacky ? 1.35 : 1);
    const g = 11;
    const w = inp.wacky ? 1.9 : 1;
    const ph = cfg.phase * 17;

    for (let i = 1; i < BODY; i++) {
      const k = i * 3;
      const s = i / (BODY - 1);
      const pr = press[i]!;
      const pc = Math.min(pr, 1.8);
      const stiff = kBase * pc * (0.35 + 0.65 * s);
      const x = p[k]!;
      const y = p[k + 1]!;
      const z = p[k + 2]!;
      let fx = (tgt[k]! - x) * stiff;
      let fy = (tgt[k + 1]! - y) * stiff;
      let fz = (tgt[k + 2]! - z) * stiff;
      // Turbulence: waves of loose air running up the tube.
      const amp = 46 * w * Math.min(pc, 1.3) * s * s;
      fx += amp * (Math.sin(T * 6.1 * w - s * 5 + ph) * 0.8 + Math.sin(T * 9.7 - s * 8 + 1.3 + ph) * 0.55);
      fz += amp * (Math.sin(T * 5.3 * w - s * 4.4 + 2.1 + ph) * 0.6 + Math.sin(T * 11.1 - s * 9 + ph) * 0.4);
      fy += amp * 0.4 * Math.sin(T * 7.3 - s * 6 + 0.7 + ph);
      const limp = 1 - Math.min(1, pc);
      fy -= g * (0.15 + 2.9 * limp);
      // An empty tube buckles instead of standing there politely.
      fx += limp * 16 * Math.sin(i * 2.4 + ph + 0.6);
      fz += limp * 13 * Math.cos(i * 1.7 + ph);
      const dampBody = Math.exp(-dt * (1.4 + 3.8 * Math.min(1, pc)));
      fx += inp.wind.x * s * (0.4 + 0.6 * Math.min(1, pc));
      fy += inp.wind.y * s;
      fz += inp.wind.z * s * (0.4 + 0.6 * Math.min(1, pc));
      const vx = (x - q[k]!) * dampBody;
      const vy = (y - q[k + 1]!) * dampBody;
      const vz = (z - q[k + 2]!) * dampBody;
      q[k] = x;
      q[k + 1] = y;
      q[k + 2] = z;
      p[k] = x + vx + fx * dt * dt;
      p[k + 1] = y + vy + fy * dt * dt;
      p[k + 2] = z + vz + fz * dt * dt;
    }

    this.updateFrame();
    const R = this.right;
    const sh = SHOULDER * 3;
    const armP = press[SHOULDER]!;
    const armSeg = (cfg.armLength * this.armScale * (1 + 0.22 * Math.min(1, this.burst))) / (ARM - 1);
    const dampArm = Math.exp(-dt * 2.1);
    const tx = p[sh + 3]! - p[sh]!;
    const ty = p[sh + 4]! - p[sh + 1]!;
    const tz = p[sh + 5]! - p[sh + 2]!;
    const tl = Math.hypot(tx, ty, tz) + 1e-9;
    for (let a = 0; a < 2; a++) {
      const side = a === 0 ? -1 : 1;
      const o = (BODY + a * ARM) * 3;
      q[o] = p[o]!;
      q[o + 1] = p[o + 1]!;
      q[o + 2] = p[o + 2]!;
      const off = cfg.radius * 0.8;
      p[o] = p[sh]! + R.x * side * off;
      p[o + 1] = p[sh + 1]! + R.y * side * off;
      p[o + 2] = p[sh + 2]! + R.z * side * off;
      // Arms are blown out to the side and a little up; they whip on their own.
      const lift = 0.45 + 0.5 * Math.sin(T * 3.1 + side * 1.4 + ph);
      const push = (34 + 60 * this.burst) * Math.min(armP, 2) * cfg.power * w;
      for (let j = 1; j < ARM; j++) {
        const k = o + j * 3;
        const s = j / (ARM - 1);
        const x = p[k]!;
        const y = p[k + 1]!;
        const z = p[k + 2]!;
        const n1 = Math.sin(T * 8.3 * w - s * 5.5 + side * 2 + ph);
        const n2 = Math.sin(T * 12.7 - s * 7 + side + ph);
        const n3 = Math.sin(T * 6.7 * w - s * 4 + side * 3.3 + ph);
        const na = 62 * Math.min(armP, 1.6) * s * w;
        const fx = (R.x * side + (tx / tl) * lift) * push + na * n3 * 0.55 + inp.wind.x * 0.5;
        const fy = (R.y * side + (ty / tl) * lift) * push + na * (n1 * 0.8 + n2 * 0.5) - g * (1.1 - 0.5 * Math.min(1, armP));
        const fz = (R.z * side + (tz / tl) * lift) * push + na * n2 * 0.6 + inp.wind.z * 0.5;
        const vx = (x - q[k]!) * dampArm;
        const vy = (y - q[k + 1]!) * dampArm;
        const vz = (z - q[k + 2]!) * dampArm;
        q[k] = x;
        q[k + 1] = y;
        q[k + 2] = z;
        p[k] = x + vx + fx * dt * dt;
        p[k + 1] = y + vy + fy * dt * dt;
        p[k + 2] = z + vz + fz * dt * dt;
      }
    }

    // Fabric does not stretch.
    for (let it = 0; it < 7; it++) {
      for (let i = 0; i < BODY - 1; i++) this.link(i, i + 1, seg, i === 0 ? 0 : 0.5, press[i + 1]!);
      for (let i = 0; i < BODY - 2; i++) this.bend(i, 0.1 * Math.min(1, press[i + 1]!), i === 0);
      for (let a = 0; a < 2; a++) {
        const o = BODY + a * ARM;
        for (let j = 0; j < ARM - 1; j++) this.link(o + j, o + j + 1, armSeg, j === 0 ? 0 : 0.5, armP);
      }
      for (let i = 1; i < this.n; i++) {
        const k = i * 3 + 1;
        const r = i < BODY ? cfg.radius * (0.45 + 0.35 * Math.min(1, press[i]!)) : cfg.armRadius;
        if (p[k]! < r) {
          p[k] = r;
          // cloth drags on the ground
          q[k - 1] = lerp(q[k - 1]!, p[k - 1]!, 0.06);
          q[k + 1] = lerp(q[k + 1]!, p[k + 1]!, 0.06);
        }
      }
    }
    // Never let a hitch or a hard knock turn into an explosion.
    const vmax = 46 * dt;
    for (let i = 1; i < this.n; i++) {
      const k = i * 3;
      const vx = p[k]! - q[k]!;
      const vy = p[k + 1]! - q[k + 1]!;
      const vz = p[k + 2]! - q[k + 2]!;
      const v = Math.hypot(vx, vy, vz);
      if (v > vmax) {
        const f = vmax / v;
        q[k] = p[k]! - vx * f;
        q[k + 1] = p[k + 1]! - vy * f;
        q[k + 2] = p[k + 2]! - vz * f;
      }
    }
    return blast;
  }

  /** Shove part of the tube, for example when it hits something solid. */
  impulse(i: number, vx: number, vy: number, vz: number): void {
    if (i <= 0) return;
    const k = i * 3;
    this.q[k] = this.q[k]! - vx * TUBE_DT;
    this.q[k + 1] = this.q[k + 1]! - vy * TUBE_DT;
    this.q[k + 2] = this.q[k + 2]! - vz * TUBE_DT;
  }

  private link(a: number, b: number, rest: number, wa: number, air: number): void {
    const p = this.p;
    const i = a * 3;
    const j = b * 3;
    const dx = p[j]! - p[i]!;
    const dy = p[j + 1]! - p[i + 1]!;
    const dz = p[j + 2]! - p[i + 2]!;
    const d = Math.hypot(dx, dy, dz) + 1e-9;
    let f = (d - rest) / d;
    // Full of air it holds its shape; empty, it is just cloth and folds up.
    if (f < 0) f *= Math.min(1, air * air * 1.5);
    const wb = 1 - wa;
    p[i] = p[i]! + dx * f * wa;
    p[i + 1] = p[i + 1]! + dy * f * wa;
    p[i + 2] = p[i + 2]! + dz * f * wa;
    p[j] = p[j]! - dx * f * wb;
    p[j + 1] = p[j + 1]! - dy * f * wb;
    p[j + 2] = p[j + 2]! - dz * f * wb;
  }

  private bend(i: number, s: number, pinned: boolean): void {
    const p = this.p;
    const a = i * 3;
    for (let c = 0; c < 3; c++) {
      const d = p[a + 6 + c]! - 2 * p[a + 3 + c]! + p[a + c]!;
      if (!pinned) p[a + c] = p[a + c]! - d * s * 0.25;
      p[a + 3 + c] = p[a + 3 + c]! + d * s * 0.5;
      p[a + 6 + c] = p[a + 6 + c]! - d * s * 0.25;
    }
  }

  /** Carry the sideways axis from the fan to the shoulder without adding twist. */
  private updateFrame(): void {
    const p = this.p;
    let rx = 1;
    let ry = 0;
    let rz = 0;
    let tx = 0;
    let ty = 1;
    let tz = 0;
    for (let i = 0; i < SHOULDER; i++) {
      const k = i * 3;
      let nx = p[k + 3]! - p[k]!;
      let ny = p[k + 4]! - p[k + 1]!;
      let nz = p[k + 5]! - p[k + 2]!;
      const l = Math.hypot(nx, ny, nz) + 1e-9;
      nx /= l;
      ny /= l;
      nz /= l;
      // rotate r by the smallest turn that takes t to n
      const cx = ty * nz - tz * ny;
      const cy = tz * nx - tx * nz;
      const cz = tx * ny - ty * nx;
      const c = tx * nx + ty * ny + tz * nz;
      const kf = 1 / (1 + c + 1e-6);
      if (c > -0.98) {
        const dot = cx * rx + cy * ry + cz * rz;
        const x = c * rx + (cy * rz - cz * ry) + kf * dot * cx;
        const y = c * ry + (cz * rx - cx * rz) + kf * dot * cy;
        const z = c * rz + (cx * ry - cy * rx) + kf * dot * cz;
        const rl = Math.hypot(x, y, z) + 1e-9;
        rx = x / rl;
        ry = y / rl;
        rz = z / rl;
      }
      tx = nx;
      ty = ny;
      tz = nz;
    }
    this.right.x = rx;
    this.right.y = ry;
    this.right.z = rz;
  }
}
