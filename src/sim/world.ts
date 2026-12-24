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
import { ENEMIES, LEVELS, type EnemyDef, type EnemyType, type LevelDef, type Side } from './levels';
import { JOINTS, pose, ragdollStep, type Anim, type Box, type RagHit } from './person';
import { clamp, Rng } from './rng';
import { ARM, BODY, neutralInput, Tube, TUBE_DT, type Vec3 } from './tube';
import { baseMods, type Mods } from './upgrades';

/** What the player is asking for right now. */
export interface Control {
  up: Vec3;
  ground: Vec3;
  fold: number;
  cut: boolean;
  goWacky: boolean;
}
export const idleControl = (): Control => ({ up: { x: 0, y: 6, z: 0 }, ground: { x: 0, y: 0.4, z: 2 }, fold: 0, cut: false, goWacky: false });

export type State = 'approach' | 'tug' | 'fooled' | 'throw' | 'air' | 'drive' | 'wait' | 'blow' | 'wind' | 'snip' | 'stuck' | 'back' | 'stagger' | 'bail' | 'ko' | 'flee';

export interface Enemy {
  id: number;
  type: EnemyType;
  def: EnemyDef;
  look: number;
  x: number; y: number; z: number; yaw: number;
  /** Knockback velocity. */
  kx: number; kz: number;
  hp: number;
  state: State;
  t: number;
  phase: number;
  age: number;
  joints: Float64Array;
  prev: Float64Array;
  grab: number;
  hitCd: number;
  shield: number;
  fooled: number;
  poise: number;
  shots: number;
  dir: number;
  lane: number;
  vehicle: 'none' | 'cart' | 'chair' | 'chute';
  crossed: boolean;
  nextBail: number;
  anim: Anim;
  pace: number;
  landed: boolean;
}

export interface Paper { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; spin: number }
export interface Wreck { kind: 'cart' | 'chair' | 'shield'; x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; rx: number; rz: number; wx: number; wz: number; t: number }

export type GameEvent =
  | { k: 'hit'; x: number; y: number; z: number; speed: number; dmg: number; boss: boolean }
  | { k: 'ko'; id: number; type: EnemyType; x: number; y: number; z: number; speed: number; combo: number; cash: number }
  | { k: 'block'; x: number; y: number; z: number; broke: boolean }
  | { k: 'parry'; x: number; y: number; z: number }
  | { k: 'blast'; charge: number; r: number }
  | { k: 'yank'; amount: number; x: number; z: number }
  | { k: 'tear' }
  | { k: 'whiff'; x: number; y: number; z: number }
  | { k: 'throw'; x: number; y: number; z: number }
  | { k: 'stuck' }
  | { k: 'swat'; x: number; y: number; z: number }
  | { k: 'thud'; x: number; z: number; speed: number }
  | { k: 'alarm'; car: number; speed: number }
  | { k: 'zap'; ax: number; ay: number; az: number; bx: number; by: number; bz: number }
  | { k: 'wave'; n: number; of: number; name: string }
  | { k: 'boss'; name: string }
  | { k: 'bossDown'; name: string }
  | { k: 'clear' }
  | { k: 'lost' }
  | { k: 'wacky'; on: boolean }
  | { k: 'wackyReady' }
  | { k: 'bark'; id: number; text: string }
  | { k: 'fooled' }
  | { k: 'windup'; kind: 'body' | 'cord' }
  | { k: 'slam'; x: number; z: number; hit: boolean }
  | { k: 'interrupt' }
  | { k: 'rivalHit'; x: number; y: number; z: number; speed: number; dmg: number };

export interface Rival {
  tube: Tube;
  hp: number;
  maxHp: number;
  state: 'idle' | 'windup' | 'slam' | 'recover' | 'stun' | 'down';
  t: number;
  kind: 'body' | 'cord';
  tx: number;
  tz: number;
  hitCd: number;
  taken: number;
  control: Control;
}

export const RIVAL_X = 5.7;
export const RIVAL_Z = -0.9;
export const RIVAL_HP = 1150;
const ENTRY = 12.5;
/** Bosses always look like themselves. */
const BOSS_LOOK: Partial<Record<EnemyType, number>> = { gary: 31, brenda: 66, sterling: 56, ceo: 83 };

export class World {
  readonly level: LevelDef;
  readonly tube: Tube;
  readonly rng: Rng;
  readonly mods: Mods;
  readonly endless: boolean;
  enemies: Enemy[] = [];
  papers: Paper[] = [];
  wrecks: Wreck[] = [];
  events: GameEvent[] = [];
  boxes: Box[] = [];
  rival: Rival | null = null;
  plug: number;
  score = 0;
  kos = 0;
  combo = 0;
  bestCombo = 0;
  comboT = 0;
  wacky = 0;
  wackyT = 0;
  heavy = 0;
  time = 0;
  waveIndex = -1;
  waveName = '';
  bossId = -1;
  tugging = 0;
  wind: Vec3 = { x: 0, y: 0, z: 0 };
  status: 'ready' | 'fight' | 'clear' | 'lost' = 'ready';
  /** While someone is making a speech, everybody waits politely. */
  hold = false;
  /** Smoothed cord points as x, z pairs. */
  readonly cord: Float64Array;
  private queue: { type: EnemyType; from: Side; at: number }[] = [];
  private waveT = 0;
  private rest = 1.2;
  private bossUp = false;
  private helpT = 0;
  private nextId = 1;
  private safeT = 0;
  private acc = 0;
  private inp = neutralInput();
  private readonly rag: RagHit = { ground: 0, car: -1, speed: 0 };
  private readonly v: Vec3 = { x: 0, y: 0, z: 0 };

  constructor(levelIndex: number, mods: Mods = baseMods(), seed = 1, endless = false) {
    this.level = LEVELS[levelIndex]!;
    this.mods = mods;
    this.rng = new Rng(seed);
    this.endless = endless;
    this.tube = new Tube({ power: mods.power });
    this.tube.armScale = mods.arms;
    this.plug = mods.plugMax;
    this.cord = smoothPath(this.level.cord, 64);
    if (this.level.boss === 'chairman' && !endless) {
      const tube = new Tube({ base: { x: RIVAL_X, y: 0.95, z: RIVAL_Z }, length: 6.3, armLength: 2.6, radius: 0.5, armRadius: 0.2, phase: 0.37, power: 0.9 });
      tube.powered = false;
      tube.reset(false);
      this.rival = { tube, hp: RIVAL_HP, maxHp: RIVAL_HP, state: 'idle', t: 0, kind: 'body', tx: 0, tz: 0, hitCd: 0, taken: 0, control: idleControl() };
    }
  }

  get plugFrac(): number {
    return clamp(this.plug / this.mods.plugMax, 0, 1);
  }
  get playingDead(): boolean {
    return this.inp.cut && this.tube.inflation < 0.4 && this.status === 'fight';
  }
  get boss(): Enemy | null {
    return this.enemies.find((e) => e.id === this.bossId && e.state !== 'ko') ?? null;
  }
  get rivalAwake(): boolean {
    return this.rival !== null && this.bossUp;
  }
  get waves(): number {
    return this.level.waves.length;
  }

  /** `atBoss` skips the waves: the checkpoint after losing to a boss. */
  start(atBoss = false): void {
    this.status = 'fight';
    this.hold = false; // an intro may have frozen everyone to talk
    if (atBoss) this.waveIndex = this.level.waves.length - 1;
  }

  get reachedBoss(): boolean {
    return this.bossUp;
  }

  cordAt(u: number, out: { x: number; z: number }): void {
    const n = this.cord.length / 2 - 1;
    const f = clamp(u, 0, 1) * n;
    const i = Math.min(n - 1, Math.floor(f));
    const t = f - i;
    out.x = this.cord[i * 2]! * (1 - t) + this.cord[i * 2 + 2]! * t;
    out.z = this.cord[i * 2 + 1]! * (1 - t) + this.cord[i * 2 + 3]! * t;
  }

  /** Advance by a frame. Long frames are capped, so a hitch slows time rather than breaking it. */
  step(dt: number, c: Control): void {
    this.acc = Math.min(this.acc + Math.max(0, dt), 0.1);
    while (this.acc >= TUBE_DT) {
      this.acc -= TUBE_DT;
      this.tick(TUBE_DT, c);
    }
  }

  private tick(dt: number, c: Control): void {
    this.time += dt;
    const { tube, inp } = this;
    const alive = this.status !== 'lost';
    inp.up = c.up;
    inp.ground = c.ground;
    inp.fold = c.fold;
    inp.cut = c.cut && alive;
    inp.heavy = this.wackyT > 0 ? 0 : this.heavy;
    inp.wacky = this.wackyT > 0;
    inp.wind = this.wind;
    if (c.goWacky && this.wacky >= 100 && this.status === 'fight') {
      this.wacky = 0;
      this.wackyT = 6;
      this.heavy = 0;
      tube.tear = 0;
      this.events.push({ k: 'wacky', on: true });
    }
    if (this.wackyT > 0) {
      this.wackyT -= dt;
      if (this.wackyT <= 0) this.events.push({ k: 'wacky', on: false });
    }
    tube.armScale = this.mods.arms * (this.wackyT > 0 ? 1.3 : 1);
    tube.tear = Math.max(0, tube.tear - dt / 5);
    this.heavy = Math.max(0, this.heavy - dt * 0.13);
    const blast = tube.step(inp);
    if (blast > 0 && this.status === 'fight' && !this.hold) this.doBlast(blast);
    this.wind.x = this.wind.y = this.wind.z = 0;

    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
    }
    if (this.status === 'fight' && !this.hold) this.director(dt);
    this.tugging = 0;
    for (const e of this.enemies) {
      if (this.hold && e.state !== 'ko') {
        e.age += dt;
        e.pace = 0;
        e.anim = e.vehicle === 'chute' ? 'chute' : e.vehicle !== 'none' ? 'sit' : 'talk';
        this.poseEnemy(e);
      } else this.updateEnemy(e, dt);
    }
    if (this.status === 'fight' && !this.hold) {
      this.contacts();
      this.updatePlug(dt);
    }
    if (this.rival) this.updateRival(dt);
    this.updatePapers(dt);
    this.updateWrecks(dt);
    this.enemies = this.enemies.filter((e) => !(e.state === 'ko' && e.t > 4.2) && !(e.state === 'flee' && Math.hypot(e.x, e.z) > 15));
  }

  // ---- waves -------------------------------------------------------------------------------

  private director(dt: number): void {
    const living = this.enemies.filter((e) => e.state !== 'ko' && e.state !== 'flee').length;
    if (this.bossUp) {
      const bossAlive = this.rival ? this.rival.state !== 'down' : this.boss !== null;
      if (!bossAlive) return;
      this.helpT -= dt;
      const helpers = living - (this.rival ? 0 : 1);
      if (this.helpT <= 0 && helpers < this.level.help.max) {
        this.helpT = this.level.help.every;
        const type = this.rng.pick(this.level.help.types);
        this.spawn(type, type === 'exec' ? 'S' : '*');
      }
      return;
    }
    if (this.waveIndex >= 0) {
      this.waveT += dt;
      while (this.queue.length && this.queue[0]!.at <= this.waveT) {
        const q = this.queue.shift()!;
        this.spawn(q.type, q.from);
      }
      if (this.queue.length || living > 0) return;
    }
    this.rest -= dt;
    if (this.rest > 0) return;
    this.rest = 2.4;
    this.nextWave();
  }

  private nextWave(): void {
    if (this.waveIndex >= 0) this.plug = Math.min(this.mods.plugMax, this.plug + this.mods.plugMax * 0.15);
    this.waveIndex++;
    this.waveT = 0;
    if (this.endless) {
      this.endlessWave(this.waveIndex);
      return;
    }
    const w = this.level.waves[this.waveIndex];
    if (w) {
      this.waveName = w.name;
      this.queue = w.spawns.flatMap((sp) => Array.from({ length: sp.n }, (_, i) => ({ type: sp.type, from: sp.from, at: sp.at + i * sp.gap })));
      this.queue.sort((a, b) => a.at - b.at);
      this.events.push({ k: 'wave', n: this.waveIndex + 1, of: this.level.waves.length, name: w.name });
      return;
    }
    this.bossUp = true;
    this.helpT = 4;
    this.plug = Math.min(this.mods.plugMax, this.plug + this.mods.plugMax * 0.2);
    if (this.level.boss === 'chairman') {
      this.rival!.tube.powered = true;
      this.rival!.t = 0;
      this.waveName = 'The Chairman';
      this.events.push({ k: 'boss', name: 'The Chairman' });
    } else {
      const b = this.spawn(this.level.boss, this.level.boss === 'ceo' ? 'S' : 'L');
      this.bossId = b.id;
      this.waveName = b.def.name;
      this.events.push({ k: 'boss', name: b.def.name });
    }
  }

  private endlessWave(n: number): void {
    const cost: [EnemyType, number, number][] = [
      ['attendant', 1, 0], ['sales', 1.5, 0], ['consultant', 0.8, 1], ['supervisor', 2, 2], ['cart', 3, 3],
      ['hr', 2, 3], ['snipper', 2.6, 4], ['legal', 3, 5], ['exec', 3, 5], ['board', 3.4, 7],
    ];
    let budget = 4 + n * 2.3;
    const pool = cost.filter((c) => c[2] <= n);
    const q: { type: EnemyType; from: Side; at: number }[] = [];
    let at = 0;
    const gap = Math.max(0.45, 1.8 - n * 0.07);
    if (n % 5 === 4) {
      const type = (['gary', 'sterling', 'ceo', 'brenda'] as const)[Math.floor(n / 5) % 4]!;
      q.push({ type, from: type === 'ceo' ? 'S' : '*', at: 0 });
      budget *= 0.6;
      this.waveName = ENEMIES[type].name;
    } else this.waveName = this.rng.pick(['Overtime', 'Double shift', 'Holiday hours', 'Inventory night', 'Team building', 'Performance reviews', 'Mandatory fun', 'All-hands']);
    while (budget > 0) {
      const c = this.rng.pick(pool);
      budget -= c[1];
      q.push({ type: c[0], from: c[0] === 'exec' ? 'S' : '*', at });
      at += gap * this.rng.range(0.6, 1.3);
    }
    this.queue = q.sort((a, b) => a.at - b.at);
    this.events.push({ k: 'wave', n: n + 1, of: 0, name: this.waveName });
  }

  spawn(type: EnemyType, from: Side): Enemy {
    const { rng } = this;
    const def = ENEMIES[type];
    const side = from === '*' ? rng.pick(['L', 'R', 'B', 'F'] as const) : from;
    let x = 0;
    let z = 0;
    let y = 0;
    const cart = type === 'cart' || type === 'brenda';
    if (side === 'L' || side === 'R' || (cart && side !== 'S')) {
      x = side === 'R' || (cart && rng.next() > 0.5 && side !== 'L') ? ENTRY : -ENTRY;
      z = rng.range(-1.6, 3.4);
    } else if (side === 'B') {
      x = (rng.next() > 0.5 ? 1 : -1) * rng.range(2.6, 4.4);
      z = -11.5;
    } else if (side === 'F') {
      x = (rng.next() > 0.5 ? 1 : -1) * rng.range(9.5, 11);
      z = 6;
    } else {
      const a = rng.range(0, Math.PI * 2);
      const r = rng.range(2.4, 4.4);
      x = Math.cos(a) * r;
      z = Math.sin(a) * r * 0.7 + 0.6;
      y = 11;
    }
    const roll = rng.int(0, 999);
    const e: Enemy = {
      id: this.nextId++, type, def, look: BOSS_LOOK[type] ?? roll, x, y, z, yaw: Math.atan2(-x, -z), kx: 0, kz: 0, hp: def.hp,
      state: side === 'S' ? 'air' : cart ? 'drive' : 'approach', t: 0, phase: rng.range(0, 6), age: 0,
      joints: new Float64Array(JOINTS * 3), prev: new Float64Array(JOINTS * 3),
      grab: rng.range(0.22, 0.97), hitCd: 0, shield: def.shield ?? 0, fooled: 0, poise: 0, shots: 0,
      dir: x > 0 ? -1 : 1, lane: rng.range(1.2, 3), vehicle: cart ? 'cart' : side === 'S' ? 'chute' : type === 'board' ? 'chair' : 'none',
      crossed: false, nextBail: 0.75, anim: 'walk', pace: 1, landed: side !== 'S',
    };
    this.poseEnemy(e);
    e.prev.set(e.joints);
    this.enemies.push(e);
    if (def.boss || rng.next() < 0.4) this.events.push({ k: 'bark', id: e.id, text: rng.pick(def.barks) });
    return e;
  }

  // ---- enemies -----------------------------------------------------------------------------

  private poseEnemy(e: Enemy): void {
    pose(e.joints, e.anim, e.x, e.y, e.z, e.yaw, e.def.scale, e.phase, e.age, e.pace);
  }

  private moveTo(e: Enemy, tx: number, tz: number, speed: number, dt: number): number {
    let dx = tx - e.x;
    let dz = tz - e.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) return 0;
    dx /= d;
    dz /= d;
    // walk around the fan instead of through it
    const r = Math.hypot(e.x, e.z);
    if (r < 1.7 && r > 1e-3 && d > 0.8) {
      const px = e.x / r;
      const pz = e.z / r;
      const inward = -(dx * px + dz * pz);
      if (inward > 0) {
        const s = Math.sign(px * dz - pz * dx) || 1;
        dx = -pz * s * 0.9 + px * 0.5;
        dz = px * s * 0.9 + pz * 0.5;
      }
    }
    for (const o of this.enemies) {
      if (o === e || o.state === 'ko' || o.y > 1) continue;
      const ox = e.x - o.x;
      const oz = e.z - o.z;
      const od = ox * ox + oz * oz;
      if (od < 0.7 && od > 1e-6) {
        const f = (0.7 - od) * 1.1;
        dx += (ox / Math.sqrt(od)) * f;
        dz += (oz / Math.sqrt(od)) * f;
      }
    }
    const step = Math.min(speed * dt, d);
    e.x += dx * step;
    e.z += dz * step;
    e.phase += speed * dt * 3.1;
    e.pace = clamp(speed / 2, 0.5, 1.5);
    this.turn(e, Math.atan2(dx, dz), dt * 9);
    return d;
  }

  private turn(e: Enemy, want: number, rate: number): void {
    let d = want - e.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    e.yaw += d * Math.min(1, rate);
  }

  private go(e: Enemy, s: State): void {
    e.state = s;
    e.t = 0;
  }

  private readonly cp = { x: 0, z: 0 };

  private updateEnemy(e: Enemy, dt: number): void {
    e.t += dt;
    e.age += dt;
    e.hitCd -= dt;
    e.poise -= dt;
    if (e.state === 'ko') {
      const hit = this.rag;
      hit.ground = 0;
      hit.car = -1;
      hit.speed = 0;
      ragdollStep(e.joints, e.prev, e.def.scale, dt, this.boxes, hit);
      e.x = e.joints[0]!;
      e.y = e.joints[1]!;
      e.z = e.joints[2]!;
      if (hit.ground > 5 && !e.landed) {
        e.landed = true;
        this.events.push({ k: 'thud', x: e.x, z: e.z, speed: hit.ground });
      }
      if (hit.car >= 0 && hit.speed > 5 && !e.crossed) {
        e.crossed = true;
        this.events.push({ k: 'alarm', car: hit.car, speed: hit.speed });
      }
      return;
    }
    const boss = !!e.def.boss;
    e.x += e.kx * dt;
    e.z += e.kz * dt;
    const f = Math.exp(-dt * 5);
    e.kx *= f;
    e.kz *= f;

    if (this.status === 'lost') {
      e.anim = e.vehicle === 'cart' || e.vehicle === 'chair' ? 'sit' : 'cheer';
      if (e.vehicle === 'chute' && e.y > 0) e.y = Math.max(0, e.y - dt * 2.4);
      this.poseEnemy(e);
      return;
    }
    if (e.state === 'flee') {
      const a = Math.atan2(e.x || 0.1, e.z * 0.3);
      e.x += Math.sin(a) * 5.2 * dt;
      e.z += Math.cos(a) * 5.2 * dt;
      e.y = Math.max(0, e.y - dt * 5);
      this.turn(e, a, dt * 10);
      e.phase += dt * 15;
      e.anim = 'walk';
      e.pace = 1.6;
      this.poseEnemy(e);
      return;
    }

    // Is he off? Everyone hesitates when the tube goes limp, but only for so long.
    const patience = (boss ? 1.1 : 1.9) * this.mods.bluff;
    const canFool = e.state === 'approach' || e.state === 'tug' || e.state === 'throw';
    if (this.playingDead && canFool && e.fooled < patience) {
      if (e.fooled === 0) this.events.push({ k: 'fooled' });
      e.fooled += dt;
      e.anim = 'confused';
      this.turn(e, Math.atan2(-e.x, -e.z), dt * 6);
      this.poseEnemy(e);
      return;
    }
    if (!this.playingDead) e.fooled = Math.max(0, e.fooled - dt * 0.35);

    if (e.type === 'gary') this.gary(e, dt);
    else if (e.type === 'sterling') this.sterling(e, dt);
    else if (e.type === 'ceo') this.ceo(e, dt);
    else if (e.vehicle === 'cart') this.drive(e, dt);
    else if (e.state === 'air') this.fall(e, dt);
    else if (e.state === 'stagger') {
      e.anim = 'stagger';
      if (e.t > 0.6) this.go(e, 'approach');
    } else this.worker(e, dt);
    this.poseEnemy(e);
  }

  private pull(e: Enemy, dt: number): void {
    this.cordAt(e.grab, this.cp);
    e.anim = 'tug';
    this.turn(e, Math.atan2(this.cp.x - e.x, this.cp.z - e.z), dt * 10);
    this.tugging++;
    this.plug -= e.def.tug * dt;
  }

  private worker(e: Enemy, dt: number): void {
    const hurry = this.boss?.type === 'brenda' && this.boss.vehicle === 'none' ? 1.35 : 1;
    if (e.state === 'tug') {
      this.pull(e, dt);
      return;
    }
    if (e.type === 'hr' && e.shots < 3) {
      const r = Math.hypot(e.x, e.z);
      if (r < 6.1) {
        if (e.state !== 'throw') this.go(e, 'throw');
        e.anim = 'throw';
        this.turn(e, Math.atan2(-e.x, -e.z), dt * 9);
        if (e.t > 1.25) {
          e.t = 0;
          e.shots++;
          this.toss(e);
          if (e.shots >= 3) this.go(e, 'approach');
        }
        return;
      }
    }
    this.cordAt(e.grab, this.cp);
    const l = Math.hypot(this.cp.x, this.cp.z) || 1;
    const gx = this.cp.x + (this.cp.x / l) * 0.5;
    const gz = this.cp.z + (this.cp.z / l) * 0.5;
    let sp = e.def.speed * hurry;
    if (e.type === 'sales') {
      // salesmen never walk in a straight line
      const d = Math.hypot(gx - e.x, gz - e.z);
      const w = Math.sin(e.age * 3.4 + e.look) * Math.min(1, d / 3) * 1.6;
      const nx = (gz - e.z) / (d + 1e-6);
      const nz = -(gx - e.x) / (d + 1e-6);
      e.x += nx * w * dt;
      e.z += nz * w * dt;
    }
    if (e.state === 'throw') this.go(e, 'approach');
    e.anim = e.shield > 0 ? 'shield' : e.vehicle === 'chair' ? 'sit' : 'walk';
    if (e.age < 2.5 && e.type !== 'board') sp *= 1.25;
    if (this.moveTo(e, gx, gz, sp, dt) < 0.3) {
      this.go(e, 'tug');
      if (e.vehicle === 'chair') e.vehicle = 'none';
      e.shield = 0;
      if (this.rng.next() < 0.3) this.events.push({ k: 'bark', id: e.id, text: this.rng.pick(e.def.barks) });
    }
  }

  private toss(e: Enemy): void {
    const i = 6 + this.rng.int(0, 5);
    const T = 0.85;
    const hx = e.joints[18]!;
    const hy = e.joints[19]!;
    const hz = e.joints[20]!;
    const p = this.tube.p;
    this.papers.push({ x: hx, y: hy, z: hz, vx: (p[i * 3]! - hx) / T, vy: (p[i * 3 + 1]! - hy) / T + 0.5 * 6 * T, vz: (p[i * 3 + 2]! - hz) / T, t: 0, spin: this.rng.range(-8, 8) });
    this.events.push({ k: 'throw', x: hx, y: hy, z: hz });
  }

  private fall(e: Enemy, dt: number): void {
    e.anim = 'chute';
    e.y -= dt * (e.def.boss ? 4.2 : 2.7);
    e.x += Math.sin(e.age * 1.9 + e.look) * dt * 0.5;
    this.turn(e, Math.atan2(-e.x, -e.z), dt * 3);
    if (e.y <= 0) {
      e.y = 0;
      e.vehicle = 'none';
      e.landed = true;
      // walk to whichever stretch of cord is closest
      let best = 9e9;
      for (let u = 0.2; u < 1; u += 0.05) {
        this.cordAt(u, this.cp);
        const d = Math.hypot(this.cp.x - e.x, this.cp.z - e.z);
        if (d < best) {
          best = d;
          e.grab = u;
        }
      }
      this.go(e, 'approach');
    }
  }

  private drive(e: Enemy, dt: number): void {
    e.anim = 'sit';
    const boss = e.type === 'brenda';
    if (e.state === 'stagger') {
      if (e.t > 0.8) this.go(e, 'drive');
      return;
    }
    if (e.state === 'wait') {
      if (e.t > (boss ? 0.9 : 1.6)) {
        e.dir = -e.dir;
        e.lane = this.rng.range(0.9, 3.4);
        e.z = e.lane;
        e.crossed = false;
        this.go(e, 'drive');
      }
      return;
    }
    e.z += (e.lane - e.z) * Math.min(1, dt * 1.5);
    const mad = boss ? 1 + (1 - e.hp / e.def.hp) * 0.35 : 1;
    e.x += e.dir * e.def.speed * mad * dt;
    e.phase += dt * 10;
    this.turn(e, e.dir > 0 ? Math.PI / 2 : -Math.PI / 2, dt * 6);
    if (!e.crossed && e.x * e.dir > -1.2) {
      e.crossed = true;
      const amount = boss ? 11 : e.def.tug;
      this.plug -= amount;
      this.events.push({ k: 'yank', amount, x: e.x, z: e.z });
    }
    if (e.x * e.dir > ENTRY) this.go(e, 'wait');
  }

  private gary(e: Enemy, dt: number): void {
    if (e.state === 'stagger') {
      e.anim = 'stagger';
      if (e.t > 0.75) this.go(e, e.shots % 2 ? 'approach' : 'back');
      return;
    }
    if (e.state === 'tug') {
      this.pull(e, dt);
      if (e.t > 4.5) {
        e.grab = this.rng.range(0.25, 0.95);
        this.go(e, 'back');
      }
      return;
    }
    if (e.state === 'blow') {
      e.anim = 'blow';
      e.pace = 0;
      this.turn(e, Math.atan2(-e.x, -e.z), dt * 8);
      const l = Math.hypot(e.x, e.z) || 1;
      const k = 210 * clamp(e.t * 3, 0, 1);
      this.wind.x += (-e.x / l) * k;
      this.wind.z += (-e.z / l) * k;
      this.wind.y += 20;
      if (e.t > 2.8) {
        e.shots++;
        this.go(e, 'approach');
      }
      return;
    }
    if (e.state === 'back') {
      e.anim = 'blow';
      const a = e.lane * 2 + e.shots * 2.1;
      const d = this.moveTo(e, Math.cos(a) * 4.7, Math.sin(a) * 2.8 + 0.8, e.def.speed * 1.5, dt);
      if (d < 0.4 || e.t > 4) this.go(e, 'blow');
      return;
    }
    if (e.age < 6 && e.shots === 0) {
      this.go(e, 'back');
      return;
    }
    e.anim = 'walk';
    this.cordAt(e.grab, this.cp);
    const l = Math.hypot(this.cp.x, this.cp.z) || 1;
    if (this.moveTo(e, this.cp.x * (1 + 0.55 / l), this.cp.z * (1 + 0.55 / l), e.def.speed, dt) < 0.35) this.go(e, 'tug');
  }

  private sterling(e: Enemy, dt: number): void {
    const r = Math.hypot(e.x, e.z) || 1;
    switch (e.state) {
      case 'stagger':
        e.anim = 'stagger';
        if (e.t > 0.75) this.go(e, 'back');
        return;
      case 'wind':
        e.anim = 'snipWind';
        this.turn(e, Math.atan2(-e.x, -e.z), dt * 10);
        if (e.t > 0.95) this.go(e, 'snip');
        return;
      case 'snip':
        e.anim = 'snip';
        if (e.shots === 0) {
          e.shots = 1;
          if (this.tube.inflation < 0.45 || this.wackyT > 0) {
            this.events.push({ k: 'whiff', x: e.x * 0.6, y: 1.6, z: e.z * 0.6 });
            e.shots = 0;
            this.go(e, 'stuck');
          } else {
            this.tube.tear = 1;
            this.plug -= 9;
            this.events.push({ k: 'tear' });
            this.events.push({ k: 'yank', amount: 9, x: e.x, z: e.z });
          }
          return;
        }
        if (e.t > 0.5) {
          e.shots = 0;
          this.go(e, 'back');
        }
        return;
      case 'stuck':
        e.anim = 'confused';
        if (e.t > 2) this.go(e, 'back');
        return;
      case 'back': {
        e.anim = 'walk';
        const a = e.lane * 2 + Math.floor(e.age / 7) * 2.4;
        if (this.moveTo(e, Math.cos(a) * 6, Math.sin(a) * 3 + 1.2, e.def.speed * 1.2, dt) < 0.5 || e.t > 3.5) this.go(e, 'approach');
        return;
      }
      default:
        e.anim = 'walk';
        this.moveTo(e, 0, 0.6, e.def.speed, dt);
        if (r < 2.1) this.go(e, 'wind');
    }
  }

  private ceo(e: Enemy, dt: number): void {
    switch (e.state) {
      case 'air':
        this.fall(e, dt);
        return;
      case 'stagger':
        e.anim = 'stagger';
        if (e.t > 0.8) this.go(e, 'approach');
        return;
      case 'bail':
        e.anim = 'chute';
        e.vehicle = 'chute';
        e.y += dt * (3 + e.t * 9);
        if (e.y > 12) {
          const a = this.rng.range(0, Math.PI * 2);
          e.x = Math.cos(a) * 3.8;
          e.z = Math.sin(a) * 2.6 + 0.9;
          e.y = 12;
          this.go(e, 'air');
          for (let i = 0; i < 2; i++) this.spawn('exec', 'S');
          this.events.push({ k: 'bark', id: e.id, text: this.rng.pick(e.def.barks) });
        }
        return;
      case 'tug':
        this.pull(e, dt);
        if (e.t > 5) {
          e.grab = this.rng.range(0.25, 0.95);
          this.go(e, 'approach');
        }
        return;
      default: {
        e.anim = 'club';
        this.cordAt(e.grab, this.cp);
        const l = Math.hypot(this.cp.x, this.cp.z) || 1;
        if (this.moveTo(e, this.cp.x * (1 + 0.55 / l), this.cp.z * (1 + 0.55 / l), e.def.speed, dt) < 0.35) this.go(e, 'tug');
      }
    }
  }

  // ---- hitting things ----------------------------------------------------------------------

  private contacts(): void {
    const { tube } = this;
    const p = tube.p;
    for (const e of this.enemies) {
      if (e.state === 'ko' || e.state === 'flee' || e.state === 'bail' || e.hitCd > 0 || Math.abs(e.x) > 10) continue;
      const sc = e.def.scale;
      const cart = e.vehicle === 'cart';
      const wide = cart ? 0.85 : 0.36 * sc;
      let best = 0;
      let at = -1;
      for (let i = 4; i < tube.n; i++) {
        if (i === BODY || i === BODY + ARM) continue;
        const k = i * 3;
        const dx = p[k]! - e.x;
        const dz = p[k + 2]! - e.z;
        const rr = wide + tube.radiusOf(i);
        if (dx * dx + dz * dz > rr * rr) continue;
        const y = p[k + 1]! - e.y;
        if (y > (cart ? 1.9 : 1.95 * sc) + tube.radiusOf(i) * 0.6 || y < -0.3) continue;
        const v = tube.speed(i) * (i < 9 ? 0.85 : 1);
        if (v > best) {
          best = v;
          at = i;
        }
      }
      if (at < 0 || best < 6.5) continue;
      this.strike(e, at, best);
    }
    if (this.rival && this.rivalAwake && this.rival.state !== 'down') this.rivalContacts(this.rival);
  }

  private strike(e: Enemy, i: number, speed: number): void {
    const k = i * 3;
    const p = this.tube.p;
    const x = (p[k]! + e.x) / 2;
    const y = clamp(p[k + 1]!, e.y + 0.3, e.y + 1.7);
    const z = (p[k + 2]! + e.z) / 2;
    const v = this.tube.vel(i, this.v);
    const mad = this.wackyT > 0;
    const open = e.state === 'tug' || e.state === 'stuck' || e.anim === 'confused' || e.state === 'air';
    e.hitCd = e.def.boss ? 0.36 : 0.22;
    if (e.shield > 0 && !open && !mad) {
      e.shield -= speed > 20 ? 2 : speed > 11 ? 1 : 0;
      const broke = e.shield <= 0;
      this.events.push({ k: 'block', x, y, z, broke });
      if (broke) {
        e.shield = 0;
        this.wrecks.push({ kind: 'shield', x: e.x, y: 1.2, z: e.z, vx: v.x * 0.3, vy: 6, vz: v.z * 0.3, yaw: e.yaw, rx: 0, rz: 0, wx: 9, wz: 6, t: 0 });
      }
      const l = Math.hypot(v.x, v.z) || 1;
      e.kx += (v.x / l) * 5;
      e.kz += (v.z / l) * 5;
      this.tube.impulse(i, -v.x * 0.7, -v.y * 0.7, -v.z * 0.7);
      return;
    }
    if (e.type === 'ceo' && !open && e.state !== 'stagger' && speed < 15 && !mad) {
      this.events.push({ k: 'parry', x, y, z });
      this.tube.impulse(i, -v.x * 1.1, 4, -v.z * 1.1);
      return;
    }
    let dmg = (speed - 4) * 0.95 * this.mods.damage * (mad ? 1.4 : 1);
    if (e.state === 'stuck') dmg *= 1.7;
    this.tube.impulse(i, -v.x * 0.25, -v.y * 0.25, -v.z * 0.25);
    this.hurt(e, dmg, x, y, z, v.x, v.y, v.z, speed);
  }

  private hurt(e: Enemy, dmg: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, speed: number): void {
    e.hp -= dmg;
    this.gainWacky(dmg * 0.42);
    this.comboT = Math.max(this.comboT, e.def.boss ? 2.6 : this.comboT);
    this.events.push({ k: 'hit', x, y, z, speed, dmg, boss: !!e.def.boss });
    if (e.hp <= 0) {
      this.knockOut(e, vx, vy, vz, speed);
      return;
    }
    const l = Math.hypot(vx, vz) || 1;
    if (e.type === 'ceo' && e.hp / e.def.hp < e.nextBail && e.state !== 'air') {
      e.nextBail -= 0.25;
      this.go(e, 'bail');
      this.events.push({ k: 'bark', id: e.id, text: 'Golden parachute!' });
      return;
    }
    if (e.type === 'brenda' && e.vehicle === 'cart' && e.hp < e.def.hp * 0.4) {
      this.scrap(e, 'cart', vx, vz, speed);
      e.vehicle = 'none';
      e.def = { ...e.def, speed: 2.6 };
      this.go(e, 'stagger');
      this.events.push({ k: 'bark', id: e.id, text: 'That was a LEASE!' });
      return;
    }
    if (e.def.boss) {
      if (dmg > 9 && e.poise <= 0 && e.state !== 'air') {
        e.poise = 2.6;
        e.kx = (vx / l) * 6;
        e.kz = (vz / l) * 6;
        this.go(e, 'stagger');
      }
    } else {
      e.kx = (vx / l) * 5;
      e.kz = (vz / l) * 5;
      if (e.state !== 'air' && e.state !== 'drive') this.go(e, 'stagger');
    }
  }

  private scrap(e: Enemy, kind: 'cart' | 'chair', vx: number, vz: number, speed: number): void {
    const l = Math.hypot(vx, vz) || 1;
    const s = Math.min(11, 3 + speed * 0.25);
    this.wrecks.push({ kind, x: e.x, y: e.y + 0.3, z: e.z, vx: (vx / l) * s, vy: 5 + speed * 0.13, vz: (vz / l) * s, yaw: e.yaw, rx: 0, rz: 0, wx: this.rng.range(-7, 7), wz: this.rng.range(-7, 7), t: 0 });
  }

  private knockOut(e: Enemy, vx: number, vy: number, vz: number, speed: number): void {
    if (e.vehicle === 'cart' || e.vehicle === 'chair') this.scrap(e, e.vehicle, vx, vz, speed);
    e.vehicle = 'none';
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboT = 2.8;
    this.kos++;
    const cash = Math.round((e.def.value * (1 + (this.combo - 1) * 0.25) * (e.y > 1 ? 1.5 : 1)) / 10) * 10;
    this.score += cash;
    const wasAir = e.y > 0.5;
    const out = Math.hypot(e.x, e.z) || 1;
    const l = Math.hypot(vx, vz) || 1;
    let dx = (vx / l) * 0.8 + (e.x / out) * 0.45;
    let dz = (vz / l) * 0.8 + (e.z / out) * 0.45;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    const sp = clamp(speed * 0.42, 5, 15);
    const up = clamp(4.5 + speed * 0.17 + Math.max(0, vy) * 0.15, 4, 11);
    const spin = this.rng.range(-6, 6);
    const cy = e.y + 0.9 * e.def.scale;
    for (let j = 0; j < JOINTS; j++) {
      const k = j * 3;
      const ry = e.joints[k + 1]! - cy;
      const r = () => this.rng.range(-1.2, 1.2);
      e.prev[k] = e.joints[k]! - (dx * (sp + ry * 5) + r() + spin * 0.12) * TUBE_DT;
      e.prev[k + 1] = e.joints[k + 1]! - (up + r() + (j % 2 ? spin : -spin) * 0.25) * TUBE_DT;
      e.prev[k + 2] = e.joints[k + 2]! - (dz * (sp + ry * 5) + r()) * TUBE_DT;
    }
    this.go(e, 'ko');
    e.landed = false;
    e.crossed = false;
    this.events.push({ k: 'ko', id: e.id, type: e.type, x: e.x, y: cy, z: e.z, speed, combo: this.combo, cash });
    if (this.mods.shock > 0 && !wasAir) {
      let left = 2;
      for (const o of this.enemies) {
        if (left <= 0) break;
        if (o === e || o.state === 'ko' || o.state === 'flee' || o.hitCd > 0) continue;
        if (Math.hypot(o.x - e.x, o.z - e.z) > 3.2 || o.y > 3) continue;
        left--;
        o.hitCd = 0.3;
        this.events.push({ k: 'zap', ax: e.x, ay: cy, az: e.z, bx: o.x, by: o.y + 1.1, bz: o.z });
        this.hurt(o, 9 * this.mods.shock, o.x, o.y + 1.1, o.z, o.x - e.x, 0, o.z - e.z, 12);
      }
    }
    if (e.id === this.bossId) this.winLevel(e.def.name);
  }

  private winLevel(name: string): void {
    this.events.push({ k: 'bossDown', name });
    this.events.push({ k: 'clear' });
    this.status = 'clear';
    for (const o of this.enemies) if (o.state !== 'ko') {
      if (o.vehicle === 'cart') o.x = 99;
      o.vehicle = 'none';
      o.shield = 0;
      this.go(o, 'flee');
    }
  }

  private gainWacky(v: number): void {
    if (this.wackyT > 0) return;
    const was = this.wacky;
    this.wacky = Math.min(100, this.wacky + v * this.mods.wacky);
    if (was < 100 && this.wacky >= 100) this.events.push({ k: 'wackyReady' });
  }

  private doBlast(charge: number): void {
    const r = 2.1 + charge * 1.3 * this.mods.blast;
    this.events.push({ k: 'blast', charge, r });
    this.heavy *= 0.2;
    for (const e of this.enemies) {
      if (e.state === 'ko' || e.state === 'flee' || e.y > 2.2 || e.state === 'bail') continue;
      const d = Math.hypot(e.x, e.z);
      if (d > r) continue;
      const near = 1 - (d / r) * 0.5;
      const dmg = (5 + 13 * charge) * near * this.mods.blast * this.mods.damage;
      const l = d || 1;
      if (e.shield > 0) {
        e.shield = 0;
        this.events.push({ k: 'block', x: e.x, y: 1.2, z: e.z, broke: true });
      }
      e.hitCd = 0.3;
      this.hurt(e, dmg, e.x, e.y + 1, e.z, e.x / l, 0.6, e.z / l, 13 + charge * 12);
    }
  }

  private updatePlug(dt: number): void {
    if (this.tugging > 0) this.safeT = 0;
    else {
      this.safeT += dt;
      if (this.safeT > 1.5) this.plug = Math.min(this.mods.plugMax, this.plug + dt * 1.1 * this.mods.regen);
    }
    if (this.plug <= 0) {
      this.plug = 0;
      this.status = 'lost';
      this.tube.powered = false;
      this.wackyT = 0;
      this.events.push({ k: 'lost' });
    }
  }

  // ---- loose objects -----------------------------------------------------------------------

  private updatePapers(dt: number): void {
    const { tube } = this;
    for (const a of this.papers) {
      a.t += dt;
      a.vy -= 6 * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
      if (a.t < 0.12) continue;
      for (let i = 3; i < tube.n; i++) {
        const k = i * 3;
        if (Math.hypot(tube.p[k]! - a.x, tube.p[k + 1]! - a.y, tube.p[k + 2]! - a.z) > tube.radiusOf(i) + 0.22) continue;
        a.t = 99;
        if (i >= BODY && tube.speed(i) > 8) {
          this.events.push({ k: 'swat', x: a.x, y: a.y, z: a.z });
          this.score += 50;
          this.gainWacky(3);
        } else if (this.wackyT <= 0) {
          this.heavy = Math.min(1, this.heavy + 0.34);
          this.events.push({ k: 'stuck' });
        }
        break;
      }
    }
    this.papers = this.papers.filter((a) => a.t < 4 && a.y > 0);
  }

  private updateWrecks(dt: number): void {
    for (const w of this.wrecks) {
      w.t += dt;
      w.vy -= 15 * dt;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.z += w.vz * dt;
      w.rx += w.wx * dt;
      w.rz += w.wz * dt;
      if (w.y < 0.3) {
        w.y = 0.3;
        if (w.vy < -3) this.events.push({ k: 'thud', x: w.x, z: w.z, speed: -w.vy });
        w.vy = Math.abs(w.vy) * 0.35;
        w.vx *= 0.6;
        w.vz *= 0.6;
        w.wx *= 0.5;
        w.wz *= 0.5;
      }
    }
    this.wrecks = this.wrecks.filter((w) => w.t < 4);
  }

  // ---- the Chairman ------------------------------------------------------------------------

  private rivalInp = neutralInput();

  private updateRival(dt: number): void {
    const r = this.rival!;
    const inp = this.rivalInp;
    const c = r.control;
    inp.up = c.up;
    inp.ground = c.ground;
    inp.fold = c.fold;
    inp.cut = false;
    r.tube.step(inp);
    r.t += dt;
    r.hitCd -= dt;
    if (!this.bossUp || r.state === 'down') return;
    const bx = RIVAL_X;
    if (this.status !== 'fight' || this.hold) {
      c.fold = 0;
      c.up = { x: bx, y: 8, z: RIVAL_Z };
      return;
    }
    const rage = 1 - r.hp / r.maxHp;
    switch (r.state) {
      case 'idle':
        c.fold = 0;
        c.up = { x: bx + Math.sin(this.time * 1.4) * 1.4, y: 8, z: RIVAL_Z + Math.cos(this.time * 1.1) };
        if (r.t > 2.4 - rage * 1.1 && r.tube.inflation > 0.8) {
          r.state = 'windup';
          r.t = 0;
          r.taken = 0;
          r.kind = this.rng.next() < 0.5 ? 'body' : 'cord';
          if (r.kind === 'body') {
            r.tx = 0.35;
            r.tz = 0;
          } else {
            r.tx = 0.95;
            r.tz = 2.5;
          }
          this.events.push({ k: 'windup', kind: r.kind });
        }
        break;
      case 'windup':
        c.fold = 0;
        c.up = { x: bx + 3.4, y: 5.6, z: RIVAL_Z - 0.6 };
        if (r.taken > 24) {
          r.state = 'stun';
          r.t = 0;
          this.events.push({ k: 'interrupt' });
        } else if (r.t > 1.15 - rage * 0.25) {
          r.state = 'slam';
          r.t = 0;
        }
        break;
      case 'slam': {
        c.fold = 1;
        c.ground = { x: r.tx, y: r.kind === 'body' ? 1.2 : 0.35, z: r.tz };
        if (r.t > 0.24) {
          const hit = r.kind === 'cord' || (this.tube.inflation > 0.45 && this.wackyT <= 0);
          if (hit) {
            const amount = r.kind === 'body' ? 15 : 11;
            this.plug -= amount;
            if (r.kind === 'body') for (let i = 3; i < BODY; i++) this.tube.impulse(i, -9, 2, 2);
            this.events.push({ k: 'yank', amount, x: r.tx, z: r.tz });
          }
          this.events.push({ k: 'slam', x: r.tx, z: r.tz, hit });
          r.state = 'recover';
          r.t = hit ? 0.5 : 0;
        }
        break;
      }
      case 'recover':
        if (r.t > 1.5) {
          r.state = 'idle';
          r.t = 0;
        }
        break;
      case 'stun':
        c.fold = 1;
        c.ground = { x: bx + 2.6, y: 0.4, z: RIVAL_Z + 1.8 };
        if (r.t > 2) {
          r.state = 'idle';
          r.t = 0;
        }
        break;
    }
  }

  private rivalContacts(r: Rival): void {
    if (r.hitCd > 0) return;
    const a = this.tube;
    const b = r.tube;
    let best = 0;
    let bi = -1;
    let bj = -1;
    for (let i = 7; i < a.n; i++) {
      if (i === BODY || i === BODY + ARM) continue;
      const v = a.speed(i);
      if (v < 7.5 || v <= best) continue;
      const k = i * 3;
      const rr = a.radiusOf(i) + 0.55;
      for (let j = 1; j < BODY; j++) {
        const m = j * 3;
        const dx = a.p[k]! - b.p[m]!;
        const dy = a.p[k + 1]! - b.p[m + 1]!;
        const dz = a.p[k + 2]! - b.p[m + 2]!;
        if (dx * dx + dy * dy + dz * dz < rr * rr) {
          best = v;
          bi = i;
          bj = j;
          break;
        }
      }
    }
    if (bi < 0) return;
    const v = a.vel(bi, this.v);
    r.hitCd = 0.3;
    let dmg = (best - 4) * 0.95 * this.mods.damage * (this.wackyT > 0 ? 1.4 : 1);
    if (r.state === 'recover' || r.state === 'stun') dmg *= 1.6;
    r.hp -= dmg;
    r.taken += dmg;
    this.gainWacky(dmg * 0.4);
    const m = bj * 3;
    for (let j = Math.max(2, bj - 3); j < Math.min(BODY, bj + 4); j++) b.impulse(j, v.x * 0.45, v.y * 0.3, v.z * 0.45);
    a.impulse(bi, -v.x * 0.4, -v.y * 0.3, -v.z * 0.4);
    this.events.push({ k: 'rivalHit', x: b.p[m]!, y: b.p[m + 1]!, z: b.p[m + 2]! + 0.4, speed: best, dmg });
    this.score += Math.round(dmg) * 20;
    if (r.hp <= 0) {
      r.hp = 0;
      r.state = 'down';
      r.t = 0;
      b.powered = false;
      this.score += 100000;
      this.winLevel('The Chairman');
    }
  }
}

/** Catmull-Rom through the points, resampled evenly. */
export function smoothPath(pts: readonly (readonly [number, number])[], n: number): Float64Array {
  const dense: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[i]!;
    const c = pts[i + 1]!;
    const d = pts[Math.min(pts.length - 1, i + 2)]!;
    for (let s = 0; s < 16; s++) {
      const t = s / 16;
      const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      dense.push([f(0), f(1)]);
    }
  }
  dense.push([...pts[pts.length - 1]!]);
  const len = [0];
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1]! + Math.hypot(dense[i]![0] - dense[i - 1]![0], dense[i]![1] - dense[i - 1]![1]));
  const out = new Float64Array((n + 1) * 2);
  const total = len[len.length - 1]!;
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const want = (total * i) / n;
    while (k < len.length - 2 && len[k + 1]! < want) k++;
    const t = (want - len[k]!) / (len[k + 1]! - len[k]! + 1e-9);
    out[i * 2] = dense[k]![0] + (dense[k + 1]![0] - dense[k]![0]) * t;
    out[i * 2 + 1] = dense[k]![1] + (dense[k + 1]![1] - dense[k]![1]) * t;
  }
  return out;
}
