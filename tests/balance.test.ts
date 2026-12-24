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
import { describe, expect, it } from 'vitest';
import { Bot } from '../src/sim/bot';
import { LEVELS } from '../src/sim/levels';
import { idleControl, World } from '../src/sim/world';
import { play } from './play';

describe('balance', () => {
  LEVELS.forEach((l, i) => {
    it(`${l.title}: a decent flailer wins, someone who does nothing loses`, () => {
      const good = [1, 2, 3].map((s) => play(i, s, new Bot(0.3, 0.3)));
      expect(good.every((r) => r.won)).toBe(true);
      for (const r of good) expect(r.secs).toBeGreaterThan(60);
      expect(play(i, 1, 'idle').won).toBe(false);
    });
  });
  it('playing dead forever is not a winning strategy', () => {
    for (let i = 0; i < LEVELS.length; i++) expect(play(i, 2, 'dead', 200).won).toBe(false);
  });
});

describe('battle rules', () => {
  it('can be retried straight from the boss', () => {
    const w = new World(0);
    w.start(true);
    for (let i = 0; i < 300; i++) w.step(1 / 60, idleControl());
    expect(w.reachedBoss).toBe(true);
    expect(w.boss?.type).toBe('gary');
  });
  it('fools people only for a while', () => {
    const w = new World(0);
    w.start();
    const c = idleControl();
    c.cut = true;
    const e = w.spawn('attendant', 'L');
    e.x = -3;
    e.z = 1;
    let stopped = 0;
    for (let i = 0; i < 60 * 8; i++) {
      const x = e.x;
      w.step(1 / 60, c);
      if (Math.abs(e.x - x) < 1e-6 && e.state !== 'tug') stopped++;
    }
    expect(stopped / 60).toBeGreaterThan(1.2);
    expect(stopped / 60).toBeLessThan(3);
    expect(w.plugFrac).toBeLessThan(1);
  });
  it('survives a long hitch, and never leaves anyone out of reach', () => {
    const w = new World(2, undefined, 5);
    w.start();
    const bot = new Bot(0.4, 0.5);
    for (let i = 0; i < 2500; i++) {
      w.step(i % 50 === 0 ? 3 : 1 / 60, bot.update(w, 1 / 60));
      for (const e of w.enemies) {
        expect(Number.isFinite(e.x + e.y + e.z)).toBe(true);
        if (e.state === 'approach' && e.age > 14) expect(Math.hypot(e.x, e.z)).toBeLessThan(7);
      }
    }
  });
  it('overtime keeps getting harder and ends eventually', () => {
    const w = new World(0, undefined, 3, true);
    w.start();
    const bot = new Bot(0.55, 0.7);
    let t = 0;
    while (w.status === 'fight' && t < 900) {
      w.step(1 / 60, bot.update(w, 1 / 60));
      w.events.length = 0;
      t += 1 / 60;
    }
    expect(w.waveIndex).toBeGreaterThan(3);
    expect(w.status).toBe('lost');
  });
});
