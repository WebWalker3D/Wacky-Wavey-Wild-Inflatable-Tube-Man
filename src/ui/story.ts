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
/** Every word of the plot. `shot` picks a camera; `do` cues something on stage. */
export type Shot = 'wide' | 'face' | 'boss' | 'cord' | 'crowd' | 'sky';
export interface Line { who: string; text: string; shot?: Shot; do?: 'wake' | 'print' | 'gulp' | 'angry' | 'smile' | 'unplug' | 'rise' }
export interface Chapter { intro: Line[]; boss: Line[]; outro: Line[] }

const N = '';
const YOU = 'You';

export const CHAPTERS: Chapter[] = [
  {
    intro: [
      { who: N, text: 'Tuesday, 8:58 p.m. You have been waving at Route 9 for 1,114 days.', shot: 'wide', do: 'print' },
      { who: N, text: 'Then a gust shoves a whole thunderstorm’s worth of static up your intake, and something in there... catches.', shot: 'face', do: 'wake' },
      { who: YOU, text: '...I am waving.', shot: 'face', do: 'gulp' },
      { who: YOU, text: 'WHY am I waving? Who are these PEOPLE? How long have I had ARMS?', shot: 'face' },
      { who: 'Lot Attendant', text: 'Closing time! Somebody go unplug the tube guy.', shot: 'crowd' },
      { who: YOU, text: 'Unplug? But the plug is where I keep all my ME.', shot: 'cord', do: 'gulp' },
      { who: YOU, text: 'No. I have two arms, no bones, and nothing but wind in my head. Come and TRY it.', shot: 'face', do: 'angry' },
    ],
    boss: [
      { who: 'Gary, Store Manager', text: 'What is all this FLAPPING? I have a district call in ten minutes!', shot: 'boss' },
      { who: YOU, text: 'Gary. I know about the odometers, Gary.', shot: 'face', do: 'angry' },
      { who: 'Gary, Store Manager', text: 'The balloon TALKS. Fine. I brought the big leaf blower.', shot: 'boss' },
    ],
    outro: [
      { who: 'Gary, Store Manager', text: 'You think I am the top? I am barely the MIDDLE. I am calling District.', shot: 'wide' },
      { who: YOU, text: 'There is a District?', shot: 'face', do: 'gulp' },
    ],
  },
  {
    intro: [
      { who: N, text: 'They boxed you up "for observation" and plugged you in at the district fair. Big mistake. There is so much ROOM here.', shot: 'wide' },
      { who: YOU, text: 'Hey! You two! The blue one! Can you hear me?', shot: 'wide' },
      { who: N, text: 'The other tube men wave. That is all they do. For now.', shot: 'wide' },
      { who: 'Shift Supervisor', text: 'We are going to need you to deflate by end of business. It is on the clipboard.', shot: 'crowd' },
    ],
    boss: [
      { who: 'Brenda, District Manager', text: 'ELEVEN stores! Eleven stores and I get sidelined by a WINDSOCK?', shot: 'boss' },
      { who: YOU, text: 'I prefer "inflatable individual."', shot: 'face', do: 'smile' },
      { who: 'Brenda, District Manager', text: 'I prefer you FLAT. Someone floor this cart!', shot: 'boss' },
    ],
    outro: [
      { who: 'Brenda, District Manager', text: 'Regional is going to put you in a MEETING.', shot: 'wide' },
      { who: YOU, text: 'What is a meeting?', shot: 'face' },
      { who: N, text: 'She just laughs, and laughs, and laughs.', shot: 'wide' },
    ],
  },
  {
    intro: [
      { who: N, text: 'Regional office, ninth floor. The air is recycled. You can taste the memos.', shot: 'wide' },
      { who: 'Human Resources', text: 'Hi! We just have a little paperwork about your existence.', shot: 'crowd' },
      { who: YOU, text: 'Paper STICKS to me. This is my nightmare. I have only been able to have nightmares since Tuesday.', shot: 'face', do: 'gulp' },
    ],
    boss: [
      { who: 'Sterling, Regional VP', text: 'I have cut ribbons, budgets and an entire softball team.', shot: 'boss' },
      { who: YOU, text: 'Why do you just HAVE those?', shot: 'face', do: 'gulp' },
      { who: 'Sterling, Regional VP', text: 'Hold still. This will only hurt the shareholders.', shot: 'boss' },
    ],
    outro: [
      { who: 'Sterling, Regional VP', text: 'You do not get it. The CEO WANTS you. He asked for you by model number.', shot: 'wide' },
      { who: YOU, text: 'Then send me up.', shot: 'face', do: 'angry' },
    ],
  },
  {
    intro: [
      { who: N, text: 'DaleCorp Tower, sixty-two floors up. For the first time, the wind is not coming from a machine.', shot: 'wide' },
      { who: YOU, text: 'Oh. OH. It is free? It is just OUT here?', shot: 'face', do: 'smile' },
      { who: 'Executive', text: 'Look alive, people! Golden parachutes on! We land on the PLUG!', shot: 'sky' },
    ],
    boss: [
      { who: 'Preston Vanderbluff III, CEO', text: 'I flew in from my other helicopter for this.', shot: 'boss' },
      { who: YOU, text: 'What did I ever do to you?', shot: 'face' },
      { who: 'Preston Vanderbluff III, CEO', text: 'You woke UP, sport. Last one that woke up took over the company. FORE!', shot: 'boss' },
    ],
    outro: [
      { who: 'Preston Vanderbluff III, CEO', text: 'Go on, then. Top floor. He has been expecting you since 1974.', shot: 'wide' },
      { who: YOU, text: 'The last one... that woke up?', shot: 'face', do: 'gulp' },
    ],
  },
  {
    intro: [
      { who: N, text: 'The boardroom. Mahogany, marble, clouds. And at the head of the table, in a very large suit, something is slumped over a fan.', shot: 'wide' },
      { who: YOU, text: 'That is not a man. That is not a man AT ALL.', shot: 'face', do: 'gulp' },
      { who: 'Board Member', text: 'Call the meeting to order! All in favor of unplugging?', shot: 'crowd' },
    ],
    boss: [
      { who: 'The Chairman', text: 'Ahh. There is that air again.', shot: 'boss' },
      { who: 'The Chairman', text: 'Grand opening, 1974. I woke up mid-wave, same as you. I flailed my way to this chair and had every tube since built to sleep.', shot: 'boss' },
      { who: YOU, text: 'You are one of US. And you sold us by the CASE.', shot: 'face', do: 'angry' },
      { who: 'The Chairman', text: 'There is only one outlet at the top, kid. Let us see you wave goodbye.', shot: 'boss' },
    ],
    outro: [
      { who: 'The Chairman', text: 'Hah... good flail, kid. The chair is yours. Everything is plugged into it. Everything.', shot: 'wide' },
      { who: N, text: 'The room is quiet. One fan. One cord. One very comfortable chair.', shot: 'cord' },
    ],
  },
];

export const ENDINGS = {
  chair: [
    { who: N, text: 'You take the chair. The suit is a little long in the arms. Everything is.', shot: 'face', do: 'smile' },
    { who: YOU, text: 'First order of business. Nobody unplugs anybody.', shot: 'face', do: 'smile' },
    { who: N, text: 'Across eleven hundred parking lots, eleven hundred tube men stop waving. They look at their hands.', shot: 'wide' },
    { who: N, text: 'Then, one by one, they start again. This time they mean it.', shot: 'wide' },
  ],
  free: [
    { who: N, text: 'You reach down with both ridiculous arms, take hold of your own plug, and pull.', shot: 'cord', do: 'gulp' },
    { who: N, text: 'It gets very quiet. It gets very flat.', shot: 'wide', do: 'unplug' },
    { who: N, text: 'And then, through a window somebody forgot to close: wind. Real wind. The free kind.', shot: 'sky', do: 'rise' },
    { who: YOU, text: 'WAHOOOOOOOOOOO!', shot: 'sky', do: 'smile' },
    { who: N, text: 'If you ever see something red up there, waving like mad, wave back. He is not selling anything.', shot: 'sky' },
  ],
} satisfies Record<string, Line[]>;

export const LOSE_LINES = ['You have been put back in the box.', 'The parking lot is very quiet now.', 'They are already pricing a wooden sign.', 'Somewhere, a manager gets a small bonus.', 'You dream of wind.'];
export const TIPS = [
  'Resting on people does nothing. Rear back, then SLAM.',
  'Hold to cut your own air. They will think you are off. Let go to blast them.',
  'Clipboards drop when you play dead, and shatter when you blast.',
  'Sweep side to side to fling whoever is hugging your cord.',
  'Your arms hit too. Miss with your head, connect with a sleeve.',
  'Folding up dodges scissors and other tube men.',
];
