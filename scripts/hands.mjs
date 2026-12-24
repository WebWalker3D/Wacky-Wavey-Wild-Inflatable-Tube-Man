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
// Usage: node scripts/hands.mjs
// Plays the first level with real mouse events, then with real keys, at human speed.
import { chromium } from 'playwright';
const url = process.env.URL ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--mute-audio'] });
let bad = 0;
const start = async () => {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on('pageerror', (e) => { bad++; console.log('PAGEERROR', e.message); });
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true);
  await page.click('text=Wake up');
  await page.waitForSelector('.talk');
  await page.click('.talk .next button');
  await page.waitForTimeout(1200);
  return page;
};
// what a player sees: where the most urgent person is on the screen
const look = (page) => page.evaluate(() => {
  const g = window.__game;
  const w = g.world;
  const l = w.enemies.filter((e) => e.state !== 'ko' && Math.hypot(e.x, e.z) < 5.6).sort((a, b) => (b.state === 'tug') - (a.state === 'tug') || Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  const s = { kos: w.kos, plug: Math.round(w.plugFrac * 100), wave: w.waveIndex + 1, status: w.status };
  if (!l[0]) return s;
  const v = g.engine.camera.position.clone().set(l[0].x, 0.6, l[0].z).project(g.engine.camera);
  return { ...s, x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight, wx: l[0].x, wz: l[0].z };
});
const mouse = async () => {
  const p = await start();
  // does the head land where the cursor points?
  for (const [x, z] of [[-3, 2], [3, 1], [0, 3.5], [-3.5, -1], [2.5, -2.5]]) {
    const s = await p.evaluate(([x, z]) => { const g = window.__game; const v = g.engine.camera.position.clone().set(x, 0.45, z).project(g.engine.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; }, [x, z]);
    await p.mouse.move(640, 160);
    await p.waitForTimeout(250);
    await p.mouse.move(s[0], s[1]);
    const miss = await p.evaluate(async ([x, z]) => { let m = 9; const t = performance.now(); while (performance.now() - t < 650) { await new Promise(requestAnimationFrame); const q = window.__game.world.tube.p; m = Math.min(m, Math.hypot(q[45] - x, q[47] - z)); } return m; }, [x, z]);
    if (miss > 1.1) { bad++; console.log('FAIL: head missed', x, z, miss); } else console.log(`aim (${x}, ${z}) lands within ${miss.toFixed(2)} m`);
  }
  const t0 = Date.now();
  let s;
  while (Date.now() - t0 < 38000) {
    s = await look(p);
    if (s.status !== 'fight') break;
    const side = s.x === undefined ? 0 : s.x > 640 ? -160 : 160;
    await p.mouse.move(640 + side, 150, { steps: 4 });
    await p.waitForTimeout(190);
    if (s.x !== undefined) {
      const n = await look(p);
      await p.mouse.move(n.x ?? s.x, n.y ?? s.y, { steps: 5 });
      await p.waitForTimeout(200);
    }
  }
  console.log('mouse after 38 s:', JSON.stringify({ kos: s.kos, plug: s.plug, wave: s.wave }));
  if (s.kos < 8 || s.status === 'lost') { bad++; console.log('FAIL: mouse play is not working'); }
};
const keys = async () => {
  const p = await start();
  const t0 = Date.now();
  let s;
  while (Date.now() - t0 < 38000) {
    s = await look(p);
    if (s.status !== 'fight') break;
    if (s.x !== undefined) {
      const k = [];
      if (Math.abs(s.wx) > 0.38 * Math.hypot(s.wx, s.wz)) k.push(s.wx > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (Math.abs(s.wz) > 0.38 * Math.hypot(s.wx, s.wz)) k.push(s.wz > 0 ? 'ArrowDown' : 'ArrowUp');
      for (const c of k) await p.keyboard.down(c);
      await p.waitForTimeout(230);
      for (const c of k) await p.keyboard.up(c);
    }
    await p.waitForTimeout(260);
  }
  console.log('keyboard after 38 s:', JSON.stringify({ kos: s.kos, plug: s.plug, wave: s.wave }));
  if (s.kos < 6 || s.status === 'lost') { bad++; console.log('FAIL: keyboard play is not working'); }
};
await Promise.all([mouse(), keys()].map((x) => x.catch((e) => { bad++; console.log('FAIL', e.message.split('\n')[0]); })));
await browser.close();
process.exit(bad ? 1 : 0);
