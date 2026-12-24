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
import type { Place } from '../sim/levels';

/** Everything you hear is synthesised here; there are no sound files. Silent until the first click. */
interface Tune {
  bpm: number;
  root: number;
  /** One chord per bar, in semitones above the root. */
  chords: number[][];
  bass: (number | null)[];
  lead: (number | null)[][];
  kick: string;
  snare: string;
  hat: string;
  stab: string;
  voice: OscillatorType;
  swing: number;
  soft: boolean;
}

const _ = null;
const TUNES: Record<Place, Tune> = {
  lot: {
    bpm: 152, root: 40, chords: [[0, 7, 12, 15], [0, 7, 12, 15], [3, 10, 15, 19], [5, 12, 17, 21]],
    bass: [0, _, 0, _, 7, _, 0, _, 0, _, 0, _, 7, _, 10, _],
    lead: [[24, _, _, 24, _, 27, _, 29, _, 30, 29, _, 27, _, 24, _], [22, _, 24, _, _, _, _, _, 24, 24, _, 22, _, 19, _, _], [27, _, _, 27, _, 29, _, 31, _, 34, _, 31, _, 29, 27, _], [29, _, 27, _, 24, _, 22, _, 24, _, _, _, _, _, _, _]],
    kick: 'x.....x.x.....x.', snare: '....x..x....x...', hat: 'x.x.x.x.x.x.x.xx', stab: '..x...x...x...x.', voice: 'sawtooth', swing: 0, soft: false,
  },
  expo: {
    bpm: 136, root: 36, chords: [[0, 4, 7, 12], [5, 9, 12, 17], [7, 11, 14, 19], [0, 4, 7, 12]],
    bass: [0, _, _, _, 7, _, _, _, 0, _, _, _, 7, _, _, _],
    lead: [[28, _, 31, _, 36, _, 31, _, 28, 31, _, 28, 24, _, _, _], [29, _, 33, _, 36, _, 33, _, 29, 33, _, 29, 24, _, _, _], [31, _, 35, _, 38, _, 35, _, 41, _, 38, _, 35, _, 31, _], [36, _, 35, 36, _, _, 31, _, 28, _, 24, _, _, _, _, _]],
    kick: 'x...x...x...x...', snare: '..x...x...x...x.', hat: 'x.xxx.xxx.xxx.xx', stab: '..x...x...x...x.', voice: 'square', swing: 0.12, soft: false,
  },
  office: {
    bpm: 118, root: 41, chords: [[0, 4, 7, 11], [2, 5, 9, 12], [-3, 0, 4, 7], [2, 5, 9, 14]],
    bass: [0, _, _, 0, _, _, 7, _, 0, _, _, 0, _, _, 7, _],
    lead: [[28, _, _, 26, _, _, 24, _, _, 23, _, _, _, _, 24, 26], [28, _, _, 29, _, _, 26, _, _, _, _, _, _, _, _, _], [24, _, _, 23, _, _, 19, _, _, 21, _, _, 24, _, _, _], [26, _, 24, _, 21, _, _, 17, _, _, _, _, _, _, _, _]],
    kick: 'x..x..x.x..x..x.', snare: '...x..x....x..x.', hat: 'x.x.x.x.x.x.x.x.', stab: 'x..x..x...x..x..', voice: 'triangle', swing: 0.05, soft: true,
  },
  roof: {
    bpm: 128, root: 33, chords: [[0, 7, 12, 15], [-4, 3, 8, 12], [3, 10, 15, 19], [-2, 5, 10, 14]],
    bass: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 12, 10, 7],
    lead: [[36, _, _, 39, _, _, 43, _, _, _, 41, _, 39, _, 38, _], [36, _, _, _, _, _, 32, _, 34, _, _, _, 36, _, _, _], [39, _, _, 43, _, _, 46, _, _, _, 43, _, 41, _, 39, _], [38, _, _, _, 34, _, _, _, 31, _, 34, _, 38, _, _, _]],
    kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: '..x...x...x...xx', stab: 'x.....x.....x...', voice: 'sawtooth', swing: 0, soft: false,
  },
  boardroom: {
    bpm: 144, root: 38, chords: [[0, 3, 7, 12], [0, 3, 7, 12], [-4, 0, 3, 8], [-5, -1, 2, 7]],
    bass: [0, _, 0, 0, _, 0, 12, _, 0, _, 0, 0, _, 11, 8, 7],
    lead: [[24, _, 27, _, 31, _, 30, _, 31, _, _, _, 27, _, 24, _], [23, _, 24, _, 27, _, 26, _, 24, _, _, _, _, _, _, _], [32, _, 31, _, 27, _, 24, _, 27, _, _, _, 20, _, 24, _], [23, _, 26, _, 29, _, 32, _, 31, _, 29, _, 26, _, 23, _]],
    kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'xxx.xxx.xxx.xxxx', stab: 'x...x...x...x...', voice: 'square', swing: 0, soft: false,
  },
};

const hz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

export class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private sfx!: GainNode;
  private noise!: AudioBuffer;
  private fanGain!: GainNode;
  private fanFilter!: BiquadFilterNode;
  private hum!: OscillatorNode;
  private humGain!: GainNode;
  private flapGain!: GainNode;
  private windGain!: GainNode;
  private tune: Tune | null = null;
  private step = 0;
  private nextT = 0;
  private last = 0;
  intensity = 0;
  muted = false;
  musicVol = 0.7;
  sfxVol = 0.9;

  /** Browsers only allow sound after a click or key press. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 5;
    this.master.connect(comp).connect(c.destination);
    this.music = c.createGain();
    this.sfx = c.createGain();
    this.music.connect(this.master);
    this.sfx.connect(this.master);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type: BiquadFilterType, f: number, q: number): [GainNode, BiquadFilterNode] => {
      const s = c.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      const fl = c.createBiquadFilter();
      fl.type = type;
      fl.frequency.value = f;
      fl.Q.value = q;
      const g = c.createGain();
      g.gain.value = 0;
      s.connect(fl).connect(g).connect(this.sfx);
      s.start(0, Math.random());
      return [g, fl];
    };
    [this.fanGain, this.fanFilter] = loop('bandpass', 420, 0.7);
    [this.flapGain] = loop('highpass', 2400, 0.4);
    [this.windGain] = loop('bandpass', 900, 0.8);
    this.hum = c.createOscillator();
    this.hum.type = 'sawtooth';
    this.humGain = c.createGain();
    this.humGain.gain.value = 0;
    const hf = c.createBiquadFilter();
    hf.frequency.value = 240;
    this.hum.connect(hf).connect(this.humGain).connect(this.sfx);
    this.hum.start();
    this.apply();
    this.nextT = c.currentTime + 0.1;
  }

  apply(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, t, 0.03);
    this.music.gain.setTargetAtTime(this.musicVol * 0.8, t, 0.05);
    this.sfx.gain.setTargetAtTime(this.sfxVol, t, 0.05);
  }

  suspend(on: boolean): void {
    if (!this.ctx) return;
    if (on) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  play(p: Place | null): void {
    this.tune = p ? TUNES[p] : null;
    this.step = 0;
    if (this.ctx) this.nextT = this.ctx.currentTime + 0.15;
  }

  /** Continuous sounds, once per frame. */
  frame(o: { supply: number; flap: number; wind: number }): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime;
    const s = Math.max(0, o.supply);
    this.fanGain.gain.setTargetAtTime(0.05 * Math.min(2, s), t, 0.05);
    this.fanFilter.frequency.setTargetAtTime(260 + 420 * s, t, 0.05);
    this.hum.frequency.setTargetAtTime(38 + 52 * s, t, 0.06);
    this.humGain.gain.setTargetAtTime(0.055 * Math.min(1.5, s), t, 0.05);
    this.flapGain.gain.setTargetAtTime(Math.min(0.13, Math.max(0, o.flap - 5) * 0.0048), t, 0.015);
    this.windGain.gain.setTargetAtTime(o.wind * 0.3, t, 0.06);
    if (this.tune) this.sequence(this.tune);
  }

  private osc(type: OscillatorType, f0: number, f1: number, t: number, dur: number, vol: number, out: AudioNode = this.sfx, cut = 0): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    let n: AudioNode = o;
    if (cut) {
      const f = c.createBiquadFilter();
      f.frequency.setValueAtTime(cut, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + dur);
      n = o.connect(f);
    }
    n.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  private hiss(type: BiquadFilterType, f0: number, f1: number, t: number, dur: number, vol: number, q = 1, out: AudioNode = this.sfx): void {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.03);
  }

  private sequence(n: Tune): void {
    const c = this.ctx!;
    if (this.nextT < c.currentTime - 0.3) this.nextT = c.currentTime + 0.05;
    const beat = 60 / n.bpm / 4;
    while (this.nextT < c.currentTime + 0.12) {
      const s = this.step % 16;
      const bar = Math.floor(this.step / 16);
      const t = this.nextT + (s % 2 ? n.swing * beat : 0);
      const ch = n.chords[bar % 4]!;
      const m = this.music;
      const v = n.soft ? 0.6 : 1;
      if (n.kick[s] === 'x') this.osc('sine', 130, 42, t, 0.16, 0.85 * v, m);
      if (n.snare[s] === 'x') {
        this.hiss('bandpass', n.soft ? 3200 : 1900, 1300, t, n.soft ? 0.05 : 0.13, 0.42 * v, 0.7, m);
        if (!n.soft) this.osc('triangle', 210, 120, t, 0.09, 0.3, m);
      }
      if (n.hat[s] === 'x') this.hiss('highpass', 8000, 7000, t, 0.035, s % 4 === 2 ? 0.17 : 0.09, 0.7, m);
      const b = n.bass[s];
      if (b !== null && b !== undefined) this.osc(n.soft ? 'triangle' : 'sawtooth', hz(n.root + ch[0]! + b), hz(n.root + ch[0]! + b), t, beat * 1.9, 0.42, m, n.soft ? 900 : 620);
      if (n.stab[s] === 'x') for (const k of ch) this.osc(n.soft ? 'triangle' : 'square', hz(n.root + 24 + k), hz(n.root + 24 + k), t, beat * (n.soft ? 2.6 : 1.1), n.soft ? 0.1 : 0.055, m, 2200);
      // the tune rests now and then, and doubles up when things get heated
      const phrase = Math.floor(bar / 4) % 4;
      const l = n.lead[bar % 4]![s];
      if (l !== null && l !== undefined && (phrase !== 3 || this.intensity > 0.5)) {
        this.osc(n.voice, hz(n.root + l), hz(n.root + l) * 1.002, t, beat * 2.4, n.voice === 'triangle' ? 0.26 : 0.13, m, 3000);
        if (this.intensity > 0.6) this.osc('square', hz(n.root + l + 12), hz(n.root + l + 12), t, beat * 1.4, 0.05, m, 3600);
      }
      this.step++;
      this.nextT += beat;
    }
  }

  private get t(): number {
    return this.ctx!.currentTime;
  }
  thwap(speed: number, big: boolean): void {
    if (!this.ctx || this.t - this.last < 0.025) return;
    this.last = this.t;
    const k = Math.min(1, speed / 32);
    this.hiss('bandpass', 2600 + Math.random() * 900, 320, this.t, 0.09 + k * 0.09, 0.55 + k * 0.5, 0.8);
    this.osc('triangle', 240 + Math.random() * 60, 60, this.t, 0.14 + k * 0.1, 0.4 + k * 0.35);
    if (big) this.osc('sine', 110, 30, this.t, 0.4, 0.8);
  }
  yelp(pitch: number): void {
    if (!this.ctx) return;
    const f = 260 * pitch;
    const t = this.t + 0.03;
    this.osc('sawtooth', f, f * 2.1, t, 0.13, 0.12, this.sfx, 1500);
    this.osc('sawtooth', f * 2.1, f * 0.7, t + 0.12, 0.42, 0.12, this.sfx, 1900);
  }
  blast(c: number): void {
    if (!this.ctx) return;
    this.hiss('bandpass', 300, 3200, this.t, 0.2 + c * 0.2, 0.9, 0.6);
    this.osc('sine', 60, 190, this.t, 0.24, 0.7);
  }
  thud(s: number): void {
    if (!this.ctx) return;
    this.osc('sine', 95, 34, this.t, 0.15, Math.min(0.6, s * 0.05));
    this.hiss('lowpass', 700, 120, this.t, 0.1, Math.min(0.4, s * 0.03));
  }
  clang(): void {
    if (!this.ctx) return;
    for (const f of [820, 1310, 2140, 3010]) this.osc('square', f, f * 0.99, this.t, 0.28, 0.07);
  }
  crack(): void {
    if (!this.ctx) return;
    this.hiss('highpass', 1600, 900, this.t, 0.1, 0.6);
    this.osc('square', 180, 70, this.t, 0.09, 0.3);
  }
  rip(): void {
    if (!this.ctx) return;
    for (let i = 0; i < 9; i++) this.hiss('bandpass', 1400 + i * 260, 2600, this.t + i * 0.035, 0.05, 0.45, 2);
  }
  zap(): void {
    if (!this.ctx) return;
    for (let i = 0; i < 5; i++) this.osc('sawtooth', 1800 - i * 200, 300, this.t + i * 0.022, 0.04, 0.16);
  }
  paper(): void {
    if (this.ctx) this.hiss('highpass', 3200, 5200, this.t, 0.09, 0.2);
  }
  yank(): void {
    if (!this.ctx) return;
    this.osc('sawtooth', 130, 320, this.t, 0.12, 0.25, this.sfx, 1400);
    this.zap();
  }
  alarm(): void {
    if (!this.ctx) return;
    for (let i = 0; i < 6; i++) for (const f of [430, 545]) this.osc('square', f, f, this.t + i * 0.36, 0.2, 0.045, this.sfx, 1800);
  }
  huh(): void {
    if (this.ctx) this.osc('sawtooth', 190, 320, this.t, 0.22, 0.1, this.sfx, 1100);
  }
  /** Office gibberish, one syllable per few letters. */
  talk(text: string, pitch: number): void {
    if (!this.ctx) return;
    const n = Math.min(9, Math.ceil(text.length / 5));
    for (let i = 0; i < n; i++) {
      const f = 130 * pitch * (0.85 + Math.random() * 0.4);
      this.osc('sawtooth', f, f * (0.85 + Math.random() * 0.35), this.t + i * 0.085, 0.075, 0.055, this.sfx, 700 + Math.random() * 1500);
    }
  }
  blip(up = true): void {
    if (this.ctx) this.osc('triangle', up ? 520 : 400, up ? 780 : 260, this.t, 0.08, 0.22);
  }
  ready(): void {
    if (this.ctx) [0, 4, 7, 12].forEach((k, i) => this.osc('square', hz(72 + k), hz(72 + k), this.t + i * 0.06, 0.12, 0.09, this.sfx, 4000));
  }
  wackyOn(): void {
    if (this.ctx) for (let i = 0; i < 14; i++) this.osc('sawtooth', hz(60 + i * 2), hz(62 + i * 2), this.t + i * 0.03, 0.12, 0.09, this.sfx, 5000);
  }
  win(): void {
    if (this.ctx) [0, 4, 7, 12, 7, 12, 16, 19].forEach((k, i) => { this.osc('square', hz(60 + k), hz(60 + k), this.t + i * 0.1, i === 7 ? 0.8 : 0.16, 0.12, this.sfx, 3600); this.osc('triangle', hz(48 + k), hz(48 + k), this.t + i * 0.1, 0.2, 0.2); });
  }
  lose(): void {
    if (!this.ctx) return;
    this.osc('sawtooth', 330, 32, this.t, 2.3, 0.22, this.sfx, 1500);
    this.hiss('bandpass', 2400, 160, this.t, 2.5, 0.4, 1.4);
    [7, 6, 5, 4].forEach((k, i) => this.osc('square', hz(48 + k), hz(47.6 + k), this.t + 0.5 + i * 0.36, i === 3 ? 1.1 : 0.32, 0.12, this.sfx, 1200));
  }
}
