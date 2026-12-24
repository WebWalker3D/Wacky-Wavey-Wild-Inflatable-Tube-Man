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
// Usage: node scripts/shot.mjs <outDir> [name ...]
// Opens the dev server on the real GPU, stages each named scene and saves a screenshot.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { SCENES } from './scenes.mjs';

const [out = 'shots', ...names] = process.argv.slice(2);
const url = process.env.URL ?? 'http://127.0.0.1:5173/';
const [width, height] = (process.env.SIZE ?? '1600x900').split('x').map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--mute-audio'] });
await Promise.all((names.length ? names : Object.keys(SCENES)).map(async (n) => {
  const page = await browser.newPage({ viewport: { width, height } });
  const logs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(m.text().slice(0, 900)); });
  page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 40000 });
  await SCENES[n](page);
  await page.screenshot({ path: `${out}/${n}.png` });
  console.log(n, logs.length ? [...new Set(logs)].slice(0, 6).join('\n') : 'ok');
  await page.close();
}));
await browser.close();
