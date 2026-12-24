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
export interface Mods {
  power: number;
  arms: number;
  plugMax: number;
  damage: number;
  shock: number;
  blast: number;
  regen: number;
  bluff: number;
  wacky: number;
}

export const baseMods = (): Mods => ({ power: 1, arms: 1, plugMax: 100, damage: 1, shock: 0, blast: 1, regen: 1, bluff: 1, wacky: 1 });

export interface Upgrade {
  id: string;
  name: string;
  tag: string;
  text: string;
  apply(m: Mods): void;
}

export const UPGRADES: Upgrade[] = [
  { id: 'fan', name: 'Industrial Fan', tag: '3 HP motor', text: 'You move and whip 15% faster. The neighbors complain.', apply: (m) => { m.power *= 1.15; } },
  { id: 'arms', name: 'Extra-Long Sleeves', tag: 'Tall sizes', text: 'Your arms reach 30% further. Personal space is over.', apply: (m) => { m.arms *= 1.3; } },
  { id: 'outlet', name: 'Childproof Outlet', tag: 'Safety first', text: 'The plug holds on 35% longer. Works on adults too.', apply: (m) => { m.plugMax += 35; } },
  { id: 'mitts', name: 'Sandbag Mittens', tag: 'Not returnable', text: 'Everything you hit is hit 30% harder.', apply: (m) => { m.damage *= 1.3; } },
  { id: 'static', name: 'Static Cling', tag: 'Dryer fresh', text: 'Knockouts zap whoever is standing next to them.', apply: (m) => { m.shock += 1; } },
  { id: 'turbo', name: 'Backfiring Turbo', tag: 'As is', text: 'Your air blast reaches much further and hits 60% harder.', apply: (m) => { m.blast *= 1.6; } },
  { id: 'tape', name: 'Duct Tape', tag: 'Fixes everything', text: 'The plug works its own way back in, three times as fast.', apply: (m) => { m.regen *= 3; } },
  { id: 'acting', name: 'Community Theater', tag: 'Two free lessons', text: 'Playing dead fools people for twice as long.', apply: (m) => { m.bluff *= 2; } },
  { id: 'glitter', name: 'Glitter Lining', tag: 'Limited trim', text: 'Full Wacky fills up 60% faster.', apply: (m) => { m.wacky *= 1.6; } },
];
