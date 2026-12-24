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
// Usage: node scripts/perf.mjs [WxH] [place ...]
// Real cost of a busy fight on this machine's GPU: each frame is forced to finish before timing stops.
import { chromium } from 'playwright';
const [size = '1920x1080', ...only] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width, height } });
await page.goto(process.env.URL ?? 'http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__ready === true);
for (const [i, name] of ['lot', 'expo', 'office', 'roof', 'boardroom'].entries()) {
  if (only.length && !only.includes(name)) continue;
  for (const q of (process.env.Q ?? 'high').split(',')) {
    const r = await page.evaluate(async ({ i, q }) => {
      const g = window.__game;
      const { Bot } = await import('/src/sim/bot.ts');
      g.paused = true;
      g.engine.setQuality(q);
      g.setup(i, g.mods(), false, 4);
      g.bossTalk = async () => {};
      g.world.start();
      g.fight();
      const bot = new Bot(0.34, 0.3);
      g.input.update = () => Object.assign(g.input.control, bot.update(g.world, 1 / 60));
      for (let t = 0; t < 12; t += 1 / 60) { g.world.step(1 / 60, bot.update(g.world, 1 / 60)); g.world.events.length = 0; }
      g.watchSpeed = () => {};
      const gl = g.engine.renderer.getContext();
      const px = new Uint8Array(4);
      const cost = [];
      g.paused = false;
      for (let n = 0; n < 130; n++) {
        await new Promise((r) => setTimeout(r, 0));
        const t0 = performance.now();
        g.frame(1 / 60);
        const t1 = performance.now();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (n > 20) cost.push([performance.now() - t0, t1 - t0]);
      }
      const info = g.engine.renderer.info.render;
      g.paused = true;
      const col = (k) => cost.map((c) => c[k]).sort((a, b) => a - b);
      const a = col(0), c = col(1);
      return { ms: a[a.length >> 1], p95: a[Math.floor(a.length * 0.95)], cpu: c[c.length >> 1], calls: info.calls, tris: info.triangles };
    }, { i, q });
    console.log(`${name.padEnd(10)} ${q.padEnd(7)} median ${r.ms.toFixed(1)} ms  p95 ${r.p95.toFixed(1)} ms  cpu ${r.cpu.toFixed(1)} ms  ${r.calls} calls  ${(r.tris / 1000).toFixed(0)}k tris`);
  }
}
await browser.close();
