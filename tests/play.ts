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
import { Bot } from '../src/sim/bot';
import { baseMods, UPGRADES } from '../src/sim/upgrades';
import { idleControl, World } from '../src/sim/world';

export interface Result { won: boolean; secs: number; plug: number; kos: number; score: number; combo: number; wave: number }

/** Upgrades a player would have picked by the time they reach a level. */
export const modsFor = (level: number) => {
  const m = baseMods();
  ['mitts', 'arms', 'outlet', 'fan'].slice(0, level).forEach((id) => UPGRADES.find((u) => u.id === id)!.apply(m));
  return m;
};

export function play(level: number, seed: number, who: Bot | 'idle' | 'dead', max = 420): Result {
  const w = new World(level, modsFor(level), seed);
  w.start();
  const idle = idleControl();
  idle.cut = who === 'dead';
  const dt = 1 / 60;
  let t = 0;
  while (w.status === 'fight' && t < max) {
    w.step(dt, typeof who === 'string' ? idle : who.update(w, dt));
    w.events.length = 0;
    t += dt;
  }
  return { won: w.status === 'clear', secs: Math.round(t), plug: Math.round(w.plugFrac * 100), kos: w.kos, score: w.score, combo: w.bestCombo, wave: w.waveIndex };
}
