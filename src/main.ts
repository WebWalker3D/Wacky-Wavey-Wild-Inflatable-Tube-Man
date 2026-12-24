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
import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import './ui/style.css';
import { Game } from './game';
import { Ui } from './ui/ui';

async function main(): Promise<void> {
  // signs are painted onto canvases, so the lettering has to be here first
  await Promise.all(['64px "Bagel Fat One"', '700 32px "Barlow Semi Condensed"', '600 32px "Barlow Semi Condensed"'].map((f) => document.fonts.load(f))).catch(() => {});
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  let game: Game;
  try {
    game = new Game(canvas);
  } catch (e) {
    console.error(e);
    new Ui().fail('This game needs WebGL 2, which this browser has turned off or does not support. Try an up-to-date Chrome, Edge, Firefox or Safari.');
    return;
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
  await game.toTitle(false);
  let last = performance.now();
  const loop = (now: number) => {
    game.frame(Math.max(0, (now - last) / 1000));
    last = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const w = window as unknown as Record<string, unknown>;
  w.__ready = true;
  if (import.meta.env.DEV) w.__game = game;
}
void main();
