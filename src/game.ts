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
import { Audio } from './audio/audio';
import { Input } from './input';
import { Crowd } from './render/crowd';
import { Engine, type Quality } from './render/engine';
import { Fx } from './render/fx';
import { FINISH } from './render/kit';
import { buildPlace, type Stage } from './render/places';
import { Cord, makeFan, Marks } from './render/rig';
import { PRINTED, TubeMesh, type Mood } from './render/tubeMesh';
import { Bot } from './sim/bot';
import { ENEMIES, LEVELS, type EnemyType, type Place } from './sim/levels';
import { J } from './sim/person';
import { clamp, lerp, Rng } from './sim/rng';
import { ARM, BODY } from './sim/tube';
import { baseMods, UPGRADES, type Mods } from './sim/upgrades';
import { idleControl, RIVAL_X, RIVAL_Z, World, type GameEvent } from './sim/world';
import { CHAPTERS, ENDINGS, LOSE_LINES, TIPS, type Line, type Shot } from './ui/story';
import { Ui, type Settings } from './ui/ui';

interface Save { level: number; upgrades: string[]; score: number; best: number; settings: Settings }
const KEY = 'wwwitm-save';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Game {
  readonly engine: Engine;
  readonly ui = new Ui();
  readonly audio = new Audio();
  readonly input: Input;
  world!: World;
  mode: 'title' | 'talk' | 'fight' | 'menu' | 'ending' = 'title';
  paused = false;
  private stage: Stage | null = null;
  private tube!: TubeMesh;
  private rival: TubeMesh | null = null;
  private cord!: Cord;
  private readonly rig = new THREE.Group();
  private readonly crowd = new Crowd();
  private readonly fx = new Fx();
  private readonly marks = new Marks();
  private fan: THREE.Group | null = null;
  private bot: Bot | null = null;
  private save: Save;
  private t = 0;
  private slow = 0;
  private slowTo = 1;
  private trauma = 0;
  private cordShock = 0;
  private yankT = 9;
  private shot: Shot | 'play' | 'title' | 'fly' = 'title';
  private readonly cam = { p: v3(0, 5, 14), l: v3(0, 2.6, 0), fov: 38 };
  private readonly idle = idleControl();
  private mood: Mood = { ...PRINTED };
  private awake = false;
  private blinkT = 2;
  private grinT = 0;
  private levelScore = 0;
  private flight = -1;
  private extras: number[] = [];
  private seen = new Set<string>();
  private busy = false;
  private readonly rng = new Rng((Date.now() & 0xffffff) | 1);
  private slowFrames = 0;
  private frames = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.engine = new Engine(canvas);
    this.save = this.load();
    this.engine.setQuality(this.save.settings.quality);
    this.engine.scene.add(this.rig, this.crowd.group, this.fx.group, this.marks.group);
    this.input = new Input(canvas);
    this.input.onAny = () => this.audio.unlock();
    this.input.onMute = () => { this.save.settings.muted = !this.save.settings.muted; this.applySettings(); };
    this.input.onPause = () => this.togglePause();
    this.input.assist = (x, z) => this.lockOn(x, z);
    this.ui.onPause = () => this.togglePause();
    this.ui.onWacky = () => this.input.goWacky();
    this.ui.onAir = (v) => this.input.setAir(v);
    this.ui.onClick = () => { this.audio.unlock(); this.audio.blip(); };
    addEventListener('resize', () => this.engine.resize());
    const away = () => { this.input.release(); if (this.mode === 'fight' && !this.paused) this.togglePause(); };
    addEventListener('blur', away);
    document.addEventListener('visibilitychange', () => { this.audio.suspend(document.hidden); if (document.hidden) away(); });
    this.applySettings();
  }

  // ---- saving ------------------------------------------------------------------------------

  private load(): Save {
    const d: Save = { level: 0, upgrades: [], score: 0, best: 0, settings: { quality: 'high', music: 0.7, sfx: 0.9, muted: false, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches } };
    if (matchMedia('(pointer: coarse)').matches) d.settings.quality = 'medium';
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null;
      if (!s) return d;
      const ids = new Set(UPGRADES.map((u) => u.id));
      return {
        level: clamp(Math.floor(Number(s.level) || 0), 0, LEVELS.length - 1), score: Number(s.score) || 0, best: Number(s.best) || 0,
        upgrades: Array.isArray(s.upgrades) ? s.upgrades.filter((u) => ids.has(u)) : [], settings: { ...d.settings, ...(s.settings ?? {}) },
      };
    } catch {
      return d;
    }
  }
  private store(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.save));
    } catch { /* private browsing: play on without saving */ }
  }
  private applySettings(): void {
    const s = this.save.settings;
    this.audio.musicVol = s.music;
    this.audio.sfxVol = s.sfx;
    this.audio.muted = s.muted;
    this.audio.apply();
    if (this.engine.quality !== s.quality) this.engine.setQuality(s.quality as Quality);
    this.store();
  }
  private mods(): Mods {
    const m = baseMods();
    for (const id of this.save.upgrades) UPGRADES.find((u) => u.id === id)?.apply(m);
    return m;
  }

  // ---- building a level --------------------------------------------------------------------

  private setPlace(id: Place): void {
    if (this.stage?.id === id) return;
    if (this.stage) {
      const shared = new Set<unknown>(Object.values(FINISH));
      this.stage.group.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
          if (shared.has(x)) continue;
          (x as THREE.MeshBasicMaterial).map?.dispose();
          (x as THREE.MeshStandardMaterial).emissiveMap?.dispose();
          x.dispose();
        }
      });
      this.engine.scene.remove(this.stage.group);
    }
    this.stage = buildPlace(id, this.engine);
    this.engine.scene.add(this.stage.group);
  }

  private setup(level: number, mods: Mods, endless: boolean, seed = this.rng.int(1, 1e9)): void {
    this.setPlace(LEVELS[level]!.place);
    this.world = new World(level, mods, seed, endless);
    this.world.boxes = this.stage!.boxes;
    for (const c of [...this.rig.children]) this.rig.remove(c);
    this.tube?.dispose();
    this.rival?.dispose();
    this.tube = new TubeMesh(this.world.tube, { main: 0xff2a14, trim: 0xffc01a, suit: false });
    this.tube.u.uGlow.value = this.stage!.glow;
    this.fan = makeFan(0, 0, false);
    this.cord = new Cord(LEVELS[level]!.cord);
    this.rig.add(this.tube.mesh, this.fan, this.cord.group);
    this.rival = null;
    if (this.world.rival) {
      this.rival = new TubeMesh(this.world.rival.tube, { main: 0x1a1a24, trim: 0xe0a83a, suit: true });
      this.rival.u.uGlow.value = 0.22;
      this.rig.add(this.rival.mesh, makeFan(RIVAL_X, RIVAL_Z, true));
      const rc = new Cord([[RIVAL_X, RIVAL_Z - 0.5], [RIVAL_X + 1.6, -2.4], [RIVAL_X + 0.4, -4], [RIVAL_X + 2.4, -5]], 0xe0a83a, true);
      this.rig.add(rc.group);
      this.rivalCord = rc;
    } else this.rivalCord = null;
    this.flight = -1;
    this.extras = [];
    this.awake = level > 0 || endless;
    this.mood = { ...PRINTED };
    this.slow = 0;
    this.cordShock = 0;
  }
  private rivalCord: Cord | null = null;

  // ---- flow --------------------------------------------------------------------------------

  async toTitle(cover = true): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    if (cover) await this.ui.cover('Wacky Wavey Wild', 'Back to the lot');
    this.paused = false;
    this.input.active = false;
    this.input.release();
    this.setup(0, baseMods(), true, 7);
    this.world.start();
    this.awake = true;
    this.bot = new Bot(0.36, 0.4);
    this.mode = 'title';
    this.shot = 'title';
    this.snap();
    this.audio.play('lot');
    this.titleMenu();
    this.ui.uncover();
    this.busy = false;
  }

  private titleMenu(): void {
    const s = this.save;
    this.ui.title({
      resume: s.level > 0 ? LEVELS[s.level]!.title : null, best: s.best,
      start: () => { s.level = 0; s.upgrades = []; s.score = 0; this.store(); void this.level(0); },
      cont: () => void this.level(s.level),
      endless: () => void this.level(this.rng.int(0, 3), true),
      settings: () => this.ui.settings(s.settings, () => this.applySettings(), { heading: 'Settings', acts: [['Done', '', () => this.ui.closeSheet()]] }),
    });
  }

  async level(i: number, endless = false, atBoss = false): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const L = LEVELS[i]!;
    this.input.active = false;
    await this.ui.cover(endless ? 'Overtime' : L.title, endless ? 'Unpaid, obviously.' : L.sub);
    this.ui.clear();
    this.paused = false;
    this.bot = null;
    this.setup(i, this.mods(), endless);
    this.levelScore = this.save.score;
    this.shot = endless || atBoss ? 'play' : 'wide';
    this.mode = 'talk';
    this.snap();
    this.audio.play(L.place);
    this.audio.intensity = 0;
    this.engine.render();
    await new Promise((r) => setTimeout(r, 120));
    this.ui.uncover();
    this.busy = false;
    const w = this.world;
    if (!endless && !atBoss) await this.talk(CHAPTERS[i]!.intro);
    if (this.world !== w) return;
    w.enemies = w.enemies.filter((e) => !this.extras.includes(e.id));
    this.fight();
    w.start(atBoss);
    if (i === 0 && !endless && !atBoss) {
      this.ui.hint(this.ui.touch ? 'Drag to aim. <b>Whip from the top of the screen down onto people.</b> Speed is everything.' : 'Your head chases the cursor. <b>Rear back, then whip it down onto people.</b> Speed is everything.', 9);
      setTimeout(() => { if (this.world === w && this.mode === 'fight') this.ui.hint(this.ui.touch ? '<b>Hold AIR</b> to go limp and fool them. Let go to <b>BLAST</b> everyone nearby.' : '<b>Hold click</b> to go limp and fool them. Let go to <b>BLAST</b> everyone nearby.', 9); }, 14000);
    }
  }

  private fight(): void {
    this.shot = 'play';
    this.mode = 'fight';
    this.input.release();
    this.input.active = true;
    this.ui.showHud();
  }

  private async talk(lines: Line[]): Promise<void> {
    const w = this.world;
    this.mode = 'talk';
    this.input.active = false;
    this.input.release();
    await this.ui.talk(lines, (l) => {
      if (l.shot) this.shot = l.shot;
      if (l.do) this.cue(l.do);
      const p = l.who === 'You' ? 1.9 : l.who === 'The Chairman' ? 0.5 : l.who.includes('Brenda') || l.who.includes('Human') ? 1.45 : 0.9;
      if (l.who) this.audio.talk(l.text, p);
      if (l.shot === 'crowd' || l.shot === 'sky') this.extra(l.who, l.shot === 'sky');
      this.bump = l.who === 'You' ? 0.5 : 0;
    });
    if (this.world === w && !this.awake && w.level.place === 'lot') this.cue('wake');
  }
  private bump = 0;

  /** Bring on whoever is talking, just for the shot. */
  private extra(who: string, sky: boolean): void {
    const w = this.world;
    const type = (Object.keys(ENEMIES) as EnemyType[]).find((k) => ENEMIES[k].name === who);
    if (!type || w.status !== 'ready') return;
    w.hold = true;
    if (w.enemies.some((e) => this.extras.includes(e.id))) return;
    for (let i = 0; i < 3; i++) {
      const e = w.spawn(type, sky ? 'S' : 'L');
      e.x = sky ? -3 + i * 3 : -5.4 + i * 1.1;
      e.z = sky ? -1 + i : 2.4 - (i % 2) * 1.1;
      e.y = sky ? 6.6 + (i % 2) * 0.8 : 0;
      e.yaw = Math.PI * 0.32;
      this.extras.push(e.id);
    }
    w.events.length = 0;
  }

  private cue(d: NonNullable<Line['do']>): void {
    switch (d) {
      case 'print':
        this.awake = false;
        this.mood = { ...PRINTED };
        break;
      case 'wake':
        if (this.awake) break;
        this.awake = true;
        this.tube.u.uFlash.value = 1;
        this.trauma = 0.5;
        this.audio.zap();
        this.fx.emit(1, 0, 1.1, 0, 26, 7, [0x9fd8ff, 0xffffff, 0xffe14a], 0.3, 0.5);
        this.mood = { ...this.mood, lids: 0.06, open: 0, smile: 0 };
        this.blinkT = 0.5;
        break;
      case 'gulp':
        this.face = { anger: -0.9, smile: -0.6, open: 0.45, lids: 1.3, pupil: 0.62 };
        break;
      case 'angry':
        this.face = { anger: 0.9, smile: -0.4, open: 0.5, lids: 1, pupil: 0.9 };
        break;
      case 'smile':
        this.face = { anger: 0, smile: 1, open: 0.8, lids: 1.1, pupil: 1.15 };
        break;
      case 'unplug':
        this.world.tube.powered = false;
        this.world.plug = 0;
        this.audio.lose();
        this.audio.play(null);
        break;
      case 'rise': void this.takeOff(); break;
    }
  }
  /** The free ending: out of the window and back over the lot where it all began. */
  private async takeOff(): Promise<void> {
    const w = this.world;
    await this.ui.cover('', '');
    if (this.world !== w) return;
    this.setPlace('lot');
    for (const c of this.rig.children) c.visible = c === this.tube.mesh;
    w.enemies = [];
    w.rival = null;
    this.rival = null;
    this.rivalCord = null;
    this.tube.u.uGlow.value = this.stage!.glow;
    w.tube.powered = true;
    w.tube.reset(true);
    this.flight = 0;
    this.snap();
    this.audio.play('expo');
    this.ui.uncover();
  }
  private face: { anger: number; smile: number; open: number; lids: number; pupil: number } | null = null;

  private async bossTalk(name: string): Promise<void> {
    const w = this.world;
    w.hold = true;
    this.audio.intensity = 1;
    const i = LEVELS.indexOf(w.level);
    if (!w.endless) {
      this.ui.root.querySelector('.hud')?.classList.add('hide');
      // long enough on their feet to be seen properly
      const b = w.boss;
      if (b && b.vehicle !== 'chute') { b.x = Math.sign(b.x) * 7.4; b.z = 1.6; b.yaw = 0.35 * -Math.sign(b.x); }
      await this.talk(CHAPTERS[i]!.boss);
      if (this.world !== w) return;
      this.ui.root.querySelector('.hud')?.classList.remove('hide');
    }
    this.shot = 'play';
    this.mode = 'fight';
    this.input.active = true;
    this.face = null;
    w.hold = false;
    this.ui.banner(name, 'here comes');
    if (name === 'The Chairman') this.ui.hint('Hit HIM. <b>Red mark on you: play dead.</b> Red mark on your cord: smack him hard before he lands.', 9);
    else if (name.startsWith('Sterling')) this.ui.hint('When the big scissors go up, <b>play dead</b>. He will miss and get stuck.', 8);
    else if (name.startsWith('Preston')) this.ui.hint('He bats away slow hits. <b>Hit him FAST</b>, or while he is hauling on your cord.', 8);
  }

  private async won(): Promise<void> {
    const w = this.world;
    const i = LEVELS.indexOf(w.level);
    this.input.active = false;
    this.input.release();
    this.audio.win();
    await new Promise((r) => setTimeout(r, 3400));
    if (this.world !== w) return;
    this.ui.root.querySelector('.hud')?.remove();
    await this.talk(CHAPTERS[i]!.outro);
    if (this.world !== w) return;
    const total = this.levelScore + w.score;
    if (i === LEVELS.length - 1) {
      this.mode = 'menu';
      this.save.score = total;
      this.save.level = 0;
      this.store();
      this.ui.choice((k) => { this.ui.closeSheet(); void this.finale(k); });
      return;
    }
    this.save.score = total;
    this.save.level = i + 1;
    this.store();
    this.mode = 'menu';
    const have = new Set(this.save.upgrades);
    const offers = this.rng.shuffle(UPGRADES.filter((u) => !have.has(u.id))).slice(0, 3);
    const head = ['Promoted. Sort of.', 'Transferred!', 'Escalated!', 'Going up'][i]!;
    this.ui.upgrades(w, total, head, offers, (u) => {
      this.save.upgrades.push(u.id);
      this.store();
      void this.level(i + 1);
    });
  }

  private lost(): void {
    const w = this.world;
    this.input.active = false;
    this.input.release();
    this.audio.lose();
    this.audio.play(null);
    if (w.endless) {
      this.save.best = Math.max(this.save.best, w.waveIndex + 1);
      this.store();
    }
    setTimeout(() => {
      if (this.world !== w) return;
      this.mode = 'menu';
      this.ui.root.querySelector('.hud')?.remove();
      const i = LEVELS.indexOf(w.level);
      const acts: [string, string, () => void][] = [];
      if (w.endless) acts.push(['Clock back in', '', () => void this.level(this.rng.int(0, 3), true)]);
      else {
        if (w.reachedBoss) acts.push(['Retry the boss', '', () => void this.level(i, false, true)]);
        acts.push([w.reachedBoss ? 'Restart level' : 'Plug me back in', w.reachedBoss ? 'alt' : '', () => void this.level(i)]);
      }
      acts.push(['Title', 'alt', () => void this.toTitle()]);
      this.ui.lost(w, this.levelScore + w.score, this.rng.pick(LOSE_LINES), this.rng.pick(TIPS), acts);
    }, 2700);
  }

  private async finale(k: 'chair' | 'free'): Promise<void> {
    const w = this.world;
    this.face = null;
    if (k === 'chair') {
      this.tube.u.uSuit.value = 1;
      this.fx.emit(0, 0, 4, 1, 120, 8);
    }
    await this.talk(ENDINGS[k]);
    if (this.world !== w) return;
    this.mode = 'ending';
    this.shot = k === 'free' ? 'fly' : 'face';
    this.audio.win();
    this.ui.ending(k === 'chair' ? 'The new Chairman' : 'Free as air', k === 'chair' ? 'Ending 1 of 2. The air is free now, for everyone.' : 'Ending 2 of 2. He is still up there somewhere.', this.save.score, [
      ['Title', '', () => void this.toTitle()],
      ['Try the other ending', 'alt', () => { this.ui.clear(); this.setup(4, this.mods(), false); this.world.rival!.state = 'down'; this.snap(); void this.finale(k === 'chair' ? 'free' : 'chair'); }],
    ]);
  }

  /** Whoever is most worth hitting within about forty degrees of a direction. */
  private lockOn(dx: number, dz: number): { x: number; y: number; z: number } | null {
    const w = this.world;
    let best = 0;
    let hit = null;
    for (const e of w.enemies) {
      if (e.state === 'ko' || e.state === 'flee' || e.state === 'bail') continue;
      const d = Math.hypot(e.x, e.z);
      const cos = (e.x * dx + e.z * dz) / (d || 1);
      if (d > 6 || cos < 0.72) continue;
      const v = cos * 2 + (e.state === 'tug' ? 0.8 : 0) + (1 - d / 6) * 0.6 - e.y * 0.05;
      if (v > best) {
        best = v;
        hit = { x: e.x + (e.vehicle === 'cart' ? e.dir : 0), y: e.y > 0.8 ? e.y + 1.8 : 0.45, z: e.z };
      }
    }
    if (!hit && w.rivalAwake && w.rival!.state !== 'down' && dx > 0.6) hit = { x: RIVAL_X, y: w.rival!.state === 'recover' || w.rival!.state === 'stun' ? 0.45 : 3.6, z: 0 };
    return hit;
  }

  togglePause(): void {
    if (this.paused) {
      this.paused = false;
      this.ui.closeSheet();
      this.input.release();
      this.input.active = this.mode === 'fight';
      return;
    }
    if (this.mode !== 'fight' || this.world.status !== 'fight') return;
    this.paused = true;
    this.input.active = false;
    this.input.release();
    const i = LEVELS.indexOf(this.world.level);
    const e = this.world.endless;
    this.ui.settings(this.save.settings, () => this.applySettings(), { heading: 'On break', acts: [['Keep flailing', '', () => this.togglePause()], ['Restart', 'alt', () => { this.ui.closeSheet(); void this.level(i, e); }], ['Quit to title', 'alt', () => { this.ui.closeSheet(); void this.toTitle(); }]] });
  }

  // ---- reacting to the fight ---------------------------------------------------------------

  private slowmo(scale: number, secs: number): void {
    if (this.slow > 0 && this.slowTo < scale) return;
    this.slowTo = scale;
    this.slow = secs;
  }
  private shake(v: number): void {
    if (this.save.settings.shake) this.trauma = Math.min(1, this.trauma + v);
  }

  private on(e: GameEvent): void {
    const { fx, audio, world: w } = this;
    const demo = this.mode === 'title';
    const snd = !demo;
    switch (e.k) {
      case 'hit':
        fx.quiet = w.combo > 1;
        fx.hit(e.x, e.y, e.z, e.speed);
        if (snd) audio.thwap(e.speed, e.boss);
        this.shake(0.08 + e.speed * 0.006);
        break;
      case 'ko': {
        const rich = ['exec', 'board', 'ceo', 'legal'].includes(e.type);
        fx.emit(rich ? 3 : 0, e.x, e.y, e.z, rich ? 16 : 12, 6, rich ? [0x7fbf6a, 0x9ad184, 0x5a9a4c] : undefined);
        if (!demo) fx.combo(e.combo, e.x, e.y, e.z);
        if (snd) audio.yelp(['hr', 'brenda'].includes(e.type) ? 1.5 : 0.8 + Math.random() * 0.6);
        this.grinT = 0.7;
        if (snd && (e.speed > 27 || e.combo >= 4)) this.slowmo(0.25, 0.13);
        else if (snd) this.slowmo(0.06, 0.035);
        break;
      }
      case 'block':
        fx.emit(3, e.x, e.y, e.z, e.broke ? 14 : 3, 5, [0xffffff, 0xfff3d8]);
        if (e.broke) fx.say('CRACK!', e.x, e.y + 0.8, e.z, 0.8, '#ffffff');
        if (snd) audio.crack();
        break;
      case 'parry':
        fx.emit(1, e.x, e.y, e.z, 12, 7, [0xffffff, 0xffe9a0], 0.3, 0.4);
        fx.say('TOO SLOW!', e.x, e.y + 0.9, e.z, 0.7, '#ffffff');
        if (snd) audio.clang();
        break;
      case 'blast':
        fx.ring(0, 0, e.r, 0xffffff, 0.4);
        fx.ring(0, 0, e.r * 0.7, 0xffc91f, 0.5);
        fx.dust(0, 0, 14 + e.charge * 14, this.stage!.dust);
        if (e.charge > 0.5) fx.say('FWOOOMP!', 0, 2.2, 1.2, 1, '#e6ff3a');
        if (snd) audio.blast(e.charge);
        this.shake(0.15 + e.charge * 0.25);
        this.cordShock = 1;
        break;
      case 'yank':
        this.cordShock = 1.6;
        this.yankT = 0;
        fx.emit(1, this.cord.socket.x, 0.6, this.cord.socket.z, 18, 6, [0x9fd8ff, 0xffffff, 0xffe14a], 0.24, 0.5);
        if (!demo) fx.say('YANK!', e.x, 1.6, e.z, 0.9, '#ff5a3c');
        if (snd) audio.yank();
        this.shake(0.3);
        break;
      case 'tear':
        if (snd) audio.rip();
        fx.say('RIIIP!', 0, 3.6, 1, 1.1, '#ff5a3c');
        this.shake(0.35);
        break;
      case 'whiff':
        fx.say('WHIFF!', e.x, e.y + 0.6, e.z, 1, '#7ef0dc');
        if (snd) { audio.paper(); audio.huh(); }
        break;
      case 'throw': if (snd) audio.paper(); break;
      case 'stuck':
        fx.emit(3, 0, 3.6, 0.5, 5, 3, [0xffffff]);
        if (snd) audio.paper();
        if (!demo && !this.seen.has('paper')) { this.seen.add('paper'); this.ui.hint('Paperwork makes you sluggish. <b>Blast</b> to shake it off, or swat it with your arms.', 6); }
        break;
      case 'swat':
        fx.emit(3, e.x, e.y, e.z, 9, 5, [0xffffff, 0xfff3d8]);
        if (!demo) fx.say('REJECTED!', e.x, e.y + 0.5, e.z, 0.6, '#ffffff');
        if (snd) audio.paper();
        break;
      case 'thud':
        fx.dust(e.x, e.z, 6, this.stage!.dust);
        if (snd) audio.thud(e.speed);
        break;
      case 'alarm': {
        const c = this.stage?.cars;
        if (c) {
          c.shake[e.car] = 1;
          c.alarm[e.car] = 2.4;
        }
        if (snd) { audio.crack(); audio.alarm(); }
        this.shake(0.15);
        break;
      }
      case 'zap': fx.bolt(e.ax, e.ay, e.az, e.bx, e.by, e.bz); if (snd) audio.zap(); break;
      case 'wave':
        if (!demo) this.ui.banner(e.name, e.of ? `wave ${e.n} of ${e.of}` : `shift ${e.n}`);
        this.audio.intensity = demo ? 0 : e.of ? e.n / (e.of + 1) : Math.min(1, e.n / 6);
        break;
      case 'boss': void this.bossTalk(e.name); break;
      case 'bossDown':
        this.slowmo(0.16, 0.9);
        this.shake(0.7);
        fx.emit(0, w.rival ? RIVAL_X : 0, 4, 0, 130, 11);
        fx.emit(3, 0, 3, 0, 40, 9, [0x7fbf6a, 0x9ad184]);
        this.ui.banner(w.rival ? 'Adjourned!' : 'Clocked out!', e.name, true);
        break;
      case 'clear': if (!w.endless) void this.won(); else w.status = 'fight'; break;
      case 'lost': if (demo) void this.restartDemo(); else this.lost(); break;
      case 'wacky':
        if (e.on) {
          fx.emit(0, 0, 4, 0, 80, 10);
          fx.ring(0, 0, 6, 0xff4fa3, 0.7);
          fx.say('FULL WACKY!!', 0, 5, 1.5, 1.5, '#e6ff3a', 1.4);
          if (snd) audio.wackyOn();
          this.shake(0.4);
        }
        break;
      case 'wackyReady':
        if (snd) audio.ready();
        if (!demo && !this.seen.has('wacky')) { this.seen.add('wacky'); this.ui.hint(this.ui.touch ? 'The ring is full. <b>Tap FULL WACKY.</b>' : 'The ring is full. <b>Press E to go FULL WACKY.</b>', 7); }
        break;
      case 'bark': if (!demo) { this.ui.bark(e.id, e.text); audio.talk(e.text, 0.8 + (e.id % 5) * 0.2); } break;
      case 'fooled': if (snd) audio.huh(); break;
      case 'windup':
        if (snd) audio.ready();
        fx.say(e.kind === 'body' ? 'PLAY DEAD!' : 'HIT HIM!', RIVAL_X - 0.6, 5.6, 0.5, 0.8, '#ff5a3c', 1);
        break;
      case 'slam':
        fx.dust(e.x, e.z, 18, this.stage!.dust);
        fx.ring(e.x, e.z, 2.6, 0xffd08a);
        if (!e.hit) fx.say('MISSED!', e.x, 2, e.z + 0.5, 1, '#7ef0dc');
        if (snd) audio.thwap(30, true);
        this.shake(0.5);
        break;
      case 'interrupt':
        fx.say('INTERRUPTED!', RIVAL_X - 1, 4.6, 1, 1.1, '#7ef0dc', 1.2);
        if (snd) audio.clang();
        this.slowmo(0.25, 0.2);
        break;
      case 'rivalHit':
        fx.hit(e.x, e.y, e.z, e.speed);
        if (snd) audio.thwap(e.speed, e.dmg > 20);
        if (this.rival) this.rival.u.uFlash.value = 0.35;
        this.shake(0.12 + e.speed * 0.008);
        if (e.speed > 24) this.slowmo(0.3, 0.07);
        break;
    }
  }

  private restartDemo(): void {
    this.setup(0, baseMods(), true, this.rng.int(1, 9999));
    this.awake = true;
    this.world.start();
  }

  // ---- faces -------------------------------------------------------------------------------

  private moods(dt: number): void {
    const w = this.world;
    const m = this.tube.mood;
    const T = this.mood;
    if (!this.awake) Object.assign(T, PRINTED);
    else {
      const head = this.tube.head;
      let lx = Math.sin(this.t * 0.7) * 0.5;
      let ly = Math.sin(this.t * 0.9) * 0.3;
      let best = 99;
      for (const e of w.enemies) {
        if (e.state === 'ko' || e.state === 'flee') continue;
        const d = Math.hypot(e.x, e.z);
        if (d < best) {
          best = d;
          lx = clamp((e.x - head.x) / 3, -1, 1);
          ly = clamp((e.y + 1 - head.y) / 4, -1, 1);
        }
      }
      if (this.rival && w.rivalAwake && best > 4) { lx = 0.9; ly = 0; }
      if (this.shot === 'face') { lx = Math.sin(this.t * 1.1) * 0.25; ly = 0.05; }
      T.lookX = lx;
      T.lookY = ly;
      this.blinkT -= dt;
      const blink = this.blinkT < 0.12;
      if (this.blinkT < 0) this.blinkT = 1.4 + Math.random() * 3;
      this.grinT -= dt;
      const talking = this.mode === 'talk' && this.bump > 0;
      if (this.face && this.mode !== 'fight') Object.assign(T, this.face);
      else if (w.playingDead) Object.assign(T, { lids: Math.sin(this.t * 2.2) > 0.75 ? 0.5 : 0.05, anger: 0, smile: -0.2, open: 0.2, pupil: 0.8 });
      else if (w.wackyT > 0) Object.assign(T, { lids: 1.35, anger: 0.5, smile: 1, open: 1, pupil: 0.55 + Math.sin(this.t * 20) * 0.2 });
      else if (w.status === 'lost') Object.assign(T, { lids: 0.4, anger: -1, smile: -1, open: 0.3, pupil: 1 });
      else if (w.plugFrac < 0.3 || this.yankT < 0.6) Object.assign(T, { lids: 1.3, anger: -1, smile: -0.8, open: 0.7, pupil: 0.6 });
      else if (this.grinT > 0 || w.status === 'clear') Object.assign(T, { lids: 1.1, anger: 0.2, smile: 1, open: 0.9, pupil: 1.1 });
      else Object.assign(T, { lids: 1, anger: best < 6 ? 0.75 : 0.25, smile: best < 6 ? 0.1 : 0.6, open: 0.32, pupil: 1 });
      if (talking) T.open = 0.25 + Math.abs(Math.sin(this.t * 13)) * 0.6;
      if (blink && !w.playingDead) T.lids = 0.05;
    }
    const k = Math.min(1, dt * 16);
    for (const key of Object.keys(m) as (keyof Mood)[]) m[key] = lerp(m[key], T[key], k);
    const r = this.rival;
    if (r && w.rival) {
      const rm = r.mood;
      const s = w.rival.state;
      const up = w.rivalAwake || s === 'down';
      const talk = this.mode === 'talk' && this.shot === 'boss';
      const g: Mood = { lookX: -0.8, lookY: -0.1, pupil: s === 'windup' ? 0.5 : 0.85, lids: !up ? 0.05 : s === 'stun' || s === 'down' ? 0.35 : 1, anger: s === 'stun' || s === 'down' ? -0.7 : 0.85, smile: s === 'windup' ? 0.9 : -0.6, open: talk ? 0.2 + Math.abs(Math.sin(this.t * 9)) * 0.5 : s === 'windup' ? 0.9 : 0.2 };
      for (const key of Object.keys(rm) as (keyof Mood)[]) rm[key] = lerp(rm[key], g[key], k * 0.7);
    }
  }

  // ---- camera ------------------------------------------------------------------------------

  private readonly tp = v3();
  private readonly tl = v3();
  private aim(): { fov: number; rate: number } {
    const w = this.world;
    const { tp, tl } = this;
    const a = this.engine.camera.aspect;
    const head = this.tube.head;
    switch (this.shot) {
      case 'title': {
        const wide = a > 1.1;
        tp.set(wide ? -3.4 : 0, 2.6, wide ? 12.6 : 20);
        tl.set(wide ? -3.7 : 0, wide ? 3.7 : 4.6, 0);
        tp.x += Math.sin(this.t * 0.14) * 0.6;
        return { fov: wide ? 38 : 46, rate: 3 };
      }
      case 'face':
        tp.set(head.x * 0.4 + 0.9, 5.5, 4.9);
        tl.set(head.x * 0.55, 5.35, 0);
        return { fov: a < 0.8 ? 52 : 36, rate: 4 };
      case 'cord': {
        const s = this.cord.socket;
        tp.set(s.x * 0.45, 1.5, s.z + 5.4);
        tl.set(s.x * 0.8, 0.55, s.z);
        return { fov: 40, rate: 4 };
      }
      case 'crowd':
        tp.set(-1.4, 1.7, 6.6);
        tl.set(-4.3, 1.15, 1.8);
        return { fov: 38, rate: 4 };
      case 'sky':
        if (this.flight >= 0) break;
        tp.set(0, 3.2, 12);
        tl.set(0, 6.8, 0);
        return { fov: 40, rate: 4 };
      case 'boss': {
        const b = w.boss;
        if (b) {
          const f = b.yaw;
          const s = b.def.scale;
          const far = b.vehicle === 'cart' ? 4.6 : 3.4;
          tp.set(b.x + Math.sin(f) * far + 0.6, b.y + 1.5 * s, b.z + Math.cos(f) * far + 1.7);
          tl.set(b.x, b.y + 1.38 * s, b.z);
          return { fov: 38, rate: 5 };
        }
        if (this.rival) {
          const h = this.rival.head;
          tp.set(h.x * 0.5 + RIVAL_X * 0.5 - 1.9, 4.6, 5.6);
          tl.set(h.x * 0.6 + RIVAL_X * 0.4, 5.2, -0.6);
          return { fov: 42, rate: 4 };
        }
        break;
      }
      case 'fly': break;
      default: break;
    }
    if (this.flight >= 0) {
      const b = w.tube.cfg.base;
      tp.set(b.x * 0.75 + 1, 4.6, 11.5);
      tl.set(b.x * 0.9 + 1.4, b.y + 0.9, b.z);
      return { fov: a < 0.9 ? 66 : 48, rate: 3 };
    }
    // the fight: keep the whole circle in view on any screen shape
    const rv = this.rival ? 1 : 0;
    const need = (a < 1 ? 6.3 : 7.6) + rv * 1.6;
    const fov = a < 1 ? 52 : 38;
    const half = Math.tan((fov * Math.PI) / 360);
    const dist = Math.max(14.8 + rv * 1.4, need / (half * a));
    const pitch = 0.2;
    const c = this.input.control;
    const px = this.mode === 'fight' ? clamp(c.up.x, -6, 6) * 0.05 : 0;
    const cx = rv * 2.1;
    tl.set(cx + px, 2.7 + (a < 1 ? -0.6 : 0), 0);
    tp.set(cx + px * 2.4, tl.y + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    if (w.status === 'lost') {
      tp.lerp(v3(0.5, 2.2, 9), 0.6);
      tl.lerp(v3(0, 1.2, 0), 0.7);
    }
    return { fov, rate: this.mode === 'fight' ? 5 : 3 };
  }
  private snap(): void {
    const { fov } = this.aim();
    this.cam.p.copy(this.tp);
    this.cam.l.copy(this.tl);
    this.cam.fov = fov;
  }

  // ---- the frame ---------------------------------------------------------------------------

  frame(real: number): void {
    const dt = Math.min(real, 0.1);
    const w = this.world;
    if (!w) return;
    const run = !this.paused;
    let sim = run ? dt : 0;
    if (this.slow > 0) {
      this.slow -= dt;
      sim *= this.slowTo;
    }
    this.t += run ? dt : 0;
    const cam = this.engine.camera;
    let control = this.idle;
    if (this.mode === 'title' && this.bot) control = this.bot.update(w, sim);
    else if (this.mode === 'fight') control = this.input.update(cam);
    else control.up.x = Math.sin(this.t * 0.8) * 0.7;

    if (this.flight >= 0 && run) {
      this.flight += dt;
      const f = this.flight;
      const b = w.tube.cfg.base;
      const ease = Math.min(1, f / 2.5);
      const nx = lerp(0, Math.sin(f * 0.45) * 5 - 1, ease);
      const ny = lerp(4, 9 + Math.sin(f * 0.8) * 1.4, ease);
      const nz = lerp(-2, -5 + Math.cos(f * 0.45) * 2.5, ease);
      const vx = (nx - b.x) / Math.max(dt, 1e-3);
      b.x = w.tube.p[0] = nx;
      b.y = w.tube.p[1] = ny;
      b.z = w.tube.p[2] = nz;
      control.up = { x: nx + 2 + vx * 0.8, y: ny + 1.9 + Math.sin(f * 1.7), z: nz };
      this.audio.frame({ supply: 0.1, flap: 12, wind: 0.35 });
    }
    if (sim > 0) w.step(sim, control);
    if (w.events.length) {
      const list = w.events;
      w.events = [];
      for (const e of list) this.on(e);
    }
    if (this.world !== w) return;

    const sun = this.engine.sun.position.clone().normalize().transformDirection(cam.matrixWorldInverse);
    this.moods(dt);
    this.tube.u.uWacky.value = lerp(this.tube.u.uWacky.value, w.wackyT > 0 ? 1 : 0, Math.min(1, dt * 9));
    if (run) {
      this.tube.update(sim, sun);
      this.rival?.update(sim, sun);
    }
    this.crowd.update(w);
    const tug: { x: number; z: number }[] = [];
    if (w.status === 'fight') for (const e of w.enemies) if (e.state === 'tug' && e.anim === 'tug') tug.push({ x: (e.joints[J.handL * 3]! + e.joints[J.handR * 3]!) / 2, z: (e.joints[J.handL * 3 + 2]! + e.joints[J.handR * 3 + 2]!) / 2 });
    this.cordShock = Math.max(tug.length ? 0.35 : 0, this.cordShock - dt * 1.8);
    this.yankT += dt;
    this.cord.update(this.t, w.plugFrac, tug, this.cordShock);
    if (this.rivalCord && w.rival) this.rivalCord.update(this.t, w.rival.state === 'down' ? 0 : 1, [], 0);
    if (w.plugFrac < 0.35 && w.plugFrac > 0 && run && Math.random() < dt * 7) this.fx.emit(1, this.cord.socket.x, 0.6, this.cord.socket.z, 4, 4, [0x9fd8ff, 0xffffff], 0.18, 0.35);
    // visible wind
    const blow = w.enemies.find((e) => e.state === 'blow');
    if (blow && run) {
      const l = Math.hypot(blow.x, blow.z) || 1;
      for (let i = 0; i < 3; i++) this.fx.jet(blow.x * 0.78, 1.7 + Math.random(), blow.z * 0.78, (-blow.x / l) * 15, 3.5 * Math.random(), (-blow.z / l) * 15, Math.random() < 0.5 ? 0xffffff : 0xd8a04a);
    }
    if (w.tube.tear > 0.1 && run && Math.random() < 0.6) this.fx.jet(w.tube.p[18]!, w.tube.p[19]!, w.tube.p[20]!, 7, 1, 3, 0xffffff);
    this.fx.update(sim);
    this.stage?.update(run ? dt : 0, this.t);
    this.marks.update(w, this.input.control.ground.x, this.input.control.ground.z, this.input.control.fold, this.t, this.mode === 'fight' && w.status === 'fight' && !control.cut);

    // camera
    const { fov, rate } = this.aim();
    const k = 1 - Math.exp(-dt * rate);
    this.cam.p.lerp(this.tp, k);
    this.cam.l.lerp(this.tl, k);
    this.cam.fov = lerp(this.cam.fov, fov, k);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = this.trauma ** 2;
    cam.position.copy(this.cam.p).add(v3(Math.sin(this.t * 47) * s * 0.35, Math.sin(this.t * 53 + 1) * s * 0.3, 0));
    cam.lookAt(this.cam.l);
    cam.rotation.z += Math.sin(this.t * 41) * s * 0.02;
    cam.fov = this.cam.fov;

    if (this.flight < 0) {
      let flap = 0;
      for (const i of [BODY - 1, BODY + ARM - 1, w.tube.n - 1]) flap = Math.max(flap, w.tube.speed(i));
      this.audio.frame({ supply: run ? w.tube.supply * (this.mode === 'title' ? 0.5 : 1) : 0, flap: run && this.mode !== 'title' ? flap : 0, wind: blow && run ? 1 : 0 });
    }
    const rv = w.rival;
    this.ui.updateHud(w, dt, rv && w.rivalAwake ? { name: 'The Chairman', frac: rv.hp / rv.maxHp } : w.boss ? { name: w.boss.def.name, frac: w.boss.hp / ENEMIES[w.boss.type].hp } : null);
    const p = this.tp;
    this.ui.updateBubbles(run ? dt : 0, (id) => {
      const e = w.enemies.find((x) => x.id === id);
      if (!e || e.state === 'ko' || this.mode !== 'fight') return null;
      p.set(e.x, e.y + 2.15 * e.def.scale, e.z).project(cam);
      return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (0.5 - p.y * 0.5) * innerHeight };
    });
    this.engine.render();
    this.watchSpeed(real);
  }

  /** On a machine that cannot keep up, step the quality down once or twice. */
  private watchSpeed(real: number): void {
    if (document.hidden || real > 0.2 || this.mode !== 'fight') return;
    this.frames++;
    if (real > 1 / 42) this.slowFrames++;
    if (this.frames < 240) return;
    if (this.slowFrames > 130 && this.save.settings.quality !== 'low') {
      this.save.settings.quality = this.save.settings.quality === 'high' ? 'medium' : 'low';
      this.applySettings();
    }
    this.frames = this.slowFrames = 0;
  }
}
