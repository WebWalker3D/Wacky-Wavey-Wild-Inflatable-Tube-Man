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
export type EnemyType =
  | 'attendant' | 'sales' | 'supervisor' | 'cart' | 'consultant' | 'hr' | 'legal' | 'snipper' | 'exec' | 'board'
  | 'gary' | 'brenda' | 'sterling' | 'ceo';

export interface EnemyDef {
  name: string;
  hp: number;
  speed: number;
  /** Plug lost per second while pulling on the cord. */
  tug: number;
  scale: number;
  value: number;
  shield?: number;
  boss?: boolean;
  barks: string[];
}

export const ENEMIES: Record<EnemyType, EnemyDef> = {
  attendant: { name: 'Lot Attendant', hp: 7, speed: 1.55, tug: 4.5, scale: 1, value: 120, barks: ['Just gonna unplug this real quick.', 'It looked at me.', 'I get paid either way.', 'Nobody trained me for this.'] },
  sales: { name: 'Salesman', hp: 10, speed: 2.35, tug: 4.5, scale: 1.02, value: 180, barks: ['What would it take to unplug you today?', 'Let me talk to my manager!', 'This offer ends NOW.', 'Zero percent air, my friend!'] },
  supervisor: { name: 'Shift Supervisor', hp: 14, speed: 1.6, tug: 6, scale: 1.05, value: 240, shield: 1, barks: ['I have a clipboard!', 'This is going in the binder.', 'Per the checklist...', 'That is NOT in your job description.'] },
  cart: { name: 'Golf Cart Security', hp: 20, speed: 6.4, tug: 7, scale: 1, value: 320, barks: ['BEEP BEEP!', 'I was told there would be a badge.', 'Coming through the cord!'] },
  consultant: { name: 'Consultant', hp: 5, speed: 2.7, tug: 2.6, scale: 0.94, value: 110, barks: ['Let us circle back to the plug.', 'Quick win!', 'Low-hanging cord.', 'I bill by the yank.'] },
  hr: { name: 'Human Resources', hp: 10, speed: 1.7, tug: 5, scale: 1, value: 220, barks: ['Please sign here. And here.', 'This is a safe space!', 'Mandatory training!', 'We are a family.'] },
  legal: { name: 'Legal', hp: 16, speed: 1.35, tug: 6.5, scale: 1.04, value: 300, shield: 2, barks: ['CEASE. And desist.', 'You will be hearing from me.', 'Objection!', 'Allegedly sentient.'] },
  snipper: { name: 'Facilities', hp: 12, speed: 2.1, tug: 12, scale: 1, value: 280, barks: ['Work order says snip.', 'Red wire or orange wire?', 'I have a guy. I am the guy.'] },
  exec: { name: 'Executive', hp: 16, speed: 1.9, tug: 8, scale: 1.04, value: 400, barks: ['Golden parachute, baby!', 'I am pivoting!', 'My bonus depends on this!', 'Synergy from above!'] },
  board: { name: 'Board Member', hp: 18, speed: 3.6, tug: 8, scale: 1, value: 500, barks: ['I move to unplug.', 'Seconded!', 'All in favor?', 'My chair has lumbar support!'] },
  gary: { name: 'Gary, Store Manager', hp: 460, speed: 1.9, tug: 9, scale: 1.28, value: 5000, boss: true, barks: ['I will blow you back to the warehouse!', 'You are a DECORATION!', 'I have a district call at four!', 'Who is running the grill?!'] },
  brenda: { name: 'Brenda, District Manager', hp: 640, speed: 7.2, tug: 10, scale: 1.25, value: 9000, boss: true, barks: ['Numbers are DOWN and so are YOU!', 'I run eleven stores!', 'Move the metrics!', 'I will write up everyone here!'] },
  sterling: { name: 'Sterling, Regional VP', hp: 780, speed: 2.5, tug: 11, scale: 1.34, value: 14000, boss: true, barks: ['Time for some CUTS.', 'I cut ribbons. And budgets.', 'You are a redundancy.', 'Snip snip, people.'] },
  ceo: { name: 'Preston Vanderbluff III, CEO', hp: 950, speed: 2.2, tug: 12, scale: 1.36, value: 25000, boss: true, barks: ['Fore!', 'Do you know who my father is?', 'I will buy the wind!', 'I have a yacht MEETING.'] },
};

export type Side = 'L' | 'R' | 'B' | 'F' | 'S' | '*';
export interface Spawn { type: EnemyType; n: number; from: Side; gap: number; at: number }
export interface Wave { name: string; spawns: Spawn[] }
export type Place = 'lot' | 'expo' | 'office' | 'roof' | 'boardroom';

export interface LevelDef {
  place: Place;
  title: string;
  sub: string;
  cord: [number, number][];
  waves: Wave[];
  boss: EnemyType | 'chairman';
  /** Who keeps turning up while the boss is fighting. */
  help: { types: EnemyType[]; every: number; max: number };
}

const s = (type: EnemyType, n: number, from: Side, gap = 1.6, at = 0): Spawn => ({ type, n, from, gap, at });

export const LEVELS: LevelDef[] = [
  {
    place: 'lot', title: "Big Dale's Auto-Rama", sub: 'The lot. Tuesday. Closing time.',
    cord: [[0, 0.55], [-1.5, 1.5], [-2.9, 0.9], [-3.1, 2.4], [-0.9, 3.1], [1.6, 2.7], [3.4, 1.5], [3.9, -0.4]],
    waves: [
      { name: 'Closing shift', spawns: [s('attendant', 5, '*', 3)] },
      { name: 'Sales floor', spawns: [s('attendant', 5, 'L', 2.2), s('sales', 4, 'R', 2.8, 2)] },
      { name: 'Commission only', spawns: [s('sales', 7, '*', 1.9), s('attendant', 6, 'B', 2.1, 2)] },
      { name: 'Everyone on the lot', spawns: [s('attendant', 9, '*', 1.5), s('sales', 7, '*', 2, 1)] },
    ],
    boss: 'gary', help: { types: ['attendant', 'sales'], every: 3.6, max: 3 },
  },
  {
    place: 'expo', title: 'District Sales-A-Bration', sub: 'You were moved here "for observation."',
    cord: [[0, 0.55], [1.7, 1.3], [3.3, 2.3], [1.2, 3.4], [-1.4, 2.6], [-3.3, 2.2], [-4, 0.1]],
    waves: [
      { name: 'Clipboard patrol', spawns: [s('supervisor', 4, '*', 3), s('sales', 6, '*', 2, 1)] },
      { name: 'Event security', spawns: [s('cart', 2, 'L', 7), s('attendant', 11, '*', 1.4, 1)] },
      { name: 'Middle management', spawns: [s('supervisor', 7, '*', 2), s('sales', 5, 'F', 2.4, 2), s('cart', 1, 'R', 1, 6)] },
      { name: 'All hands', spawns: [s('cart', 3, '*', 5), s('supervisor', 5, '*', 2.4, 1), s('sales', 9, 'B', 1.5, 3)] },
    ],
    boss: 'brenda', help: { types: ['sales', 'supervisor', 'attendant'], every: 2.4, max: 5 },
  },
  {
    place: 'office', title: 'Regional Office, Floor 9', sub: 'Casual Friday has been cancelled.',
    cord: [[0, 0.55], [-1.2, 1.9], [-3.4, 1.7], [-2.7, 3.3], [0.4, 3.2], [2.3, 1.8], [3.7, 2.3], [4.1, 0]],
    waves: [
      { name: 'Onboarding', spawns: [s('hr', 5, '*', 2.6), s('consultant', 9, 'L', 1.1, 2)] },
      { name: 'Legal review', spawns: [s('legal', 5, '*', 3), s('snipper', 4, 'B', 3, 2), s('consultant', 6, 'R', 0.7, 6)] },
      { name: 'Reply all', spawns: [s('hr', 7, '*', 1.8), s('supervisor', 5, '*', 2.4, 2), s('snipper', 3, 'L', 3, 5)] },
      { name: 'Reorg', spawns: [s('hr', 5, '*', 2.4), s('snipper', 6, '*', 2.4, 1), s('legal', 4, 'F', 2.6, 3), s('consultant', 9, 'L', 0.9, 6)] },
    ],
    boss: 'sterling', help: { types: ['consultant', 'supervisor', 'hr', 'snipper'], every: 1.8, max: 6 },
  },
  {
    place: 'roof', title: 'DaleCorp Tower, Rooftop', sub: '62 floors up. Excellent wind.',
    cord: [[0, 0.55], [1.6, 1.6], [3.5, 0.9], [3.2, 2.8], [0.5, 3.4], [-2.1, 2.5], [-3.6, 1.2], [-4.1, -0.6]],
    waves: [
      { name: 'Golden parachutes', spawns: [s('exec', 8, 'S', 2.1), s('consultant', 9, 'L', 1, 3)] },
      { name: 'Hostile takeover', spawns: [s('exec', 7, 'S', 2), s('legal', 5, '*', 2.4, 1), s('snipper', 5, 'B', 2.2, 4)] },
      { name: 'Quarterly results', spawns: [s('cart', 3, '*', 4), s('hr', 6, '*', 2, 1), s('exec', 7, 'S', 1.8, 3)] },
      { name: 'Shareholder value', spawns: [s('exec', 9, 'S', 1.7), s('cart', 3, '*', 5, 1), s('snipper', 6, 'F', 2, 4), s('legal', 4, '*', 3, 5)] },
    ],
    boss: 'ceo', help: { types: ['exec', 'consultant', 'snipper', 'exec'], every: 2.5, max: 4 },
  },
  {
    place: 'boardroom', title: 'The Boardroom', sub: 'It is above the clouds. Of course it is.',
    cord: [[0, 0.55], [-1.6, 1.4], [-3.2, 0.6], [-3.6, 2.4], [-1.6, 3.3], [0.7, 2.6], [-0.4, 4.1], [-3, 4.3], [-4.6, 3.4]],
    waves: [
      { name: 'Quorum', spawns: [s('board', 8, '*', 1.8), s('legal', 5, 'L', 2.4, 3)] },
      { name: 'Old business', spawns: [s('board', 7, '*', 1.7), s('exec', 6, 'S', 2, 2), s('hr', 4, 'F', 2.4, 3)] },
      { name: 'Motion to unplug', spawns: [s('board', 10, '*', 1.5), s('exec', 6, 'S', 2, 2), s('snipper', 6, 'L', 2, 4)] },
    ],
    boss: 'chairman', help: { types: ['board', 'consultant', 'exec'], every: 2.4, max: 4 },
  },
];
