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
