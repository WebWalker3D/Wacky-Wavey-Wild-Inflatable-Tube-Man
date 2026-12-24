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
import { ARM, BODY, neutralInput, Tube, TUBE_DT } from '../src/sim/tube';

const run = (t: Tube, inp = neutralInput(), secs = 1, each?: () => void) => {
  for (let i = 0; i < secs / TUBE_DT; i++) {
    t.step(inp);
    each?.();
  }
};
const head = (t: Tube) => ({ x: t.p[(BODY - 1) * 3]!, y: t.p[(BODY - 1) * 3 + 1]!, z: t.p[(BODY - 1) * 3 + 2]! });

describe('tube man', () => {
  it('dances upright on his own', () => {
    const t = new Tube();
    let lo = 9, hi = -9, ySum = 0, n = 0;
    run(t, neutralInput(), 1);
    run(t, neutralInput(), 6, () => { const h = head(t); lo = Math.min(lo, h.x); hi = Math.max(hi, h.x); ySum += h.y; n++; });
    expect(ySum / n).toBeGreaterThan(5);
    expect(hi - lo).toBeGreaterThan(0.6);
    expect(hi - lo).toBeLessThan(5);
  });

  it('crumples when the air is cut and springs back with a blast', () => {
    const t = new Tube();
    const inp = neutralInput();
    run(t, inp, 1);
    inp.cut = true;
    run(t, inp, 1.4);
    expect(head(t).y).toBeLessThan(3);
    inp.cut = false;
    let top = 0, fast = 0, blast = 0;
    for (let i = 0; i < 0.9 / TUBE_DT; i++) {
      blast = Math.max(blast, t.step(inp));
      top = Math.max(top, head(t).y);
      for (let j = BODY; j < t.n; j++) fast = Math.max(fast, t.speed(j));
    }
    expect(blast).toBeGreaterThan(0.9);
    expect(top).toBeGreaterThan(5);
    expect(fast).toBeGreaterThan(18);
  });

  it('puts the head near any ground point the player aims at', () => {
    for (const d of [1.6, 2.5, 3.5, 4.5])
      for (let a = 0; a < 6; a++) {
        const t = new Tube();
        const inp = neutralInput();
        inp.fold = 1;
        inp.ground = { x: Math.cos(a) * d, y: 0.4, z: Math.sin(a) * d };
        run(t, inp, 1.2);
        let near = 99;
        run(t, inp, 1, () => { const h = head(t); near = Math.min(near, Math.hypot(h.x - inp.ground.x, h.z - inp.ground.z)); });
        expect(near, `d=${d} a=${a}`).toBeLessThan(1);
        expect(head(t).y).toBeLessThan(2);
      }
  });

  it('whips much faster in a slam than when resting on the target', () => {
    const t = new Tube();
    const inp = neutralInput();
    run(t, inp, 1);
    inp.fold = 1;
    inp.ground = { x: 3.5, y: 0.4, z: 0.5 };
    let slam = 0, rest = 0;
    run(t, inp, 0.6, () => { slam = Math.max(slam, t.speed(BODY - 1)); });
    run(t, inp, 1);
    run(t, inp, 1, () => { rest = Math.max(rest, t.speed(BODY - 1)); });
    expect(slam).toBeGreaterThan(13);
    expect(rest).toBeLessThan(slam * 0.6);
  });

  it('survives wild input without exploding or stretching', () => {
    const t = new Tube();
    const inp = neutralInput();
    let s = 1;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let i = 0; i < 120 * 40; i++) {
      if (i % 9 === 0) {
        inp.ground = { x: rnd() * 40, y: 0.4, z: rnd() * 40 };
        inp.up = { x: rnd() * 40, y: rnd() * 9, z: rnd() * 5 };
        inp.fold = rnd() > 0 ? 1 : 0;
        inp.cut = rnd() > 0.5;
        inp.wind = { x: rnd() * 90, y: 0, z: rnd() * 90 };
        inp.wacky = rnd() > 0.8;
        inp.heavy = Math.abs(rnd());
      }
      t.step(inp);
    }
    for (const v of t.p) expect(Number.isFinite(v)).toBe(true);
    for (let i = 0; i < BODY - 1; i++) {
      const d = Math.hypot(t.p[i * 3]! - t.p[i * 3 + 3]!, t.p[i * 3 + 1]! - t.p[i * 3 + 4]!, t.p[i * 3 + 2]! - t.p[i * 3 + 5]!);
      expect(d).toBeLessThan((t.cfg.length / (BODY - 1)) * 1.6);
    }
    expect(ARM).toBe(9);
  });

  it('collapses for good when unplugged', () => {
    const t = new Tube();
    run(t);
    t.powered = false;
    run(t, neutralInput(), 5);
    expect(head(t).y).toBeLessThan(2);
    expect(t.inflation).toBeLessThan(0.1);
  });
});
