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
// Usage: node scripts/flow.mjs
// Plays the whole campaign through the real interface: title, speeches, five levels, upgrades,
// both endings, then losing, retrying, pausing and overtime. A bot does the flailing, and frames
// are run faster than real time. Fails on any page error or if the game gets stuck.
import { chromium } from 'playwright';
const url = process.env.URL ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--mute-audio'] });
let bad = 0;
const open = async (size) => {
  const ctx = await browser.newContext({ viewport: size ?? { width: 960, height: 540 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { bad++; console.log('PAGEERROR', e.message); });
  page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('ERROR', m.text().slice(0, 400)); } });
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true);
  await page.evaluate(async () => {
    const { Bot } = await import('/src/sim/bot.ts');
    const g = window.__game;
    let bot = new Bot(0.3, 0.3);
    window.__bot = true;
    const real = g.input.update.bind(g.input);
    g.input.update = (cam) => (window.__bot ? Object.assign(g.input.control, bot.update(g.world, 1 / 60)) : real(cam));
    const draw = g.engine.render.bind(g.engine);
    // several frames per tick, drawing only the last
    setInterval(() => {
      if (!window.__fast) return;
      g.engine.render = () => {};
      for (let i = 0; i < 14; i++) g.frame(1 / 60);
      g.engine.render = draw;
    }, 16);
    window.__fast = true;
  });
  return page;
};
const skip = async (page) => { await page.waitForSelector('.talk', { timeout: 40000 }); await page.click('.talk .next button'); };
// Read a speech to the end the way a player does. Skipping hides bugs in what the lines set up.
const read = async (page, how) => {
  await page.waitForSelector('.talk', { timeout: 40000 });
  const box = await page.$('.talk');
  for (let i = 0; i < 80 && (await box.evaluate((e) => e.isConnected)); i++) {
    if (how === 'space') await page.keyboard.press('Space');
    else await page.mouse.click(480, 150);
    await page.waitForTimeout(30);
  }
  if (await box.evaluate((e) => e.isConnected)) throw new Error('speech never ended: ' + how);
};
// The campaign is split so the parts can run side by side; later parts resume from a save.
const campaign = async (from, to) => {
  const p = await open();
  if (from === 0) await p.click('text=Wake up');
  else await p.evaluate((l) => { const g = window.__game; g.save.level = l; void g.level(l); }, from);
  for (let i = from; i <= to; i++) {
    const how = i % 2 ? 'click' : 'space';
    await read(p, how);
    await read(p, how); // the boss speech
    await read(p, how); // parting words
    if (i < 4) {
      await p.waitForSelector('.card');
      console.log(`level ${i + 1} cleared, score`, await p.textContent('.stats b'));
      await p.locator('.card').nth(i % 3).click();
    }
  }
  if (to < 4) return;
  await p.click('text=Pull your own plug');
  await p.waitForSelector('.talk');
  await skip(p);
  await p.waitForSelector('.end');
  console.log('ending:', await p.textContent('.end h2'));
  await p.click('text=Try the other ending');
  await skip(p);
  await p.waitForSelector('.end');
  console.log('ending:', await p.textContent('.end h2'));
  await p.click('.end >> text=Title');
  await p.waitForSelector('.title');
  console.log('back at title');
};
const extras = async () => {
  const p = await open();
  await p.click('text=Wake up');
  await skip(p);
  await p.evaluate(() => { window.__fast = false; });
  await p.keyboard.press('Escape');
  await p.waitForSelector('text=On break');
  const t0 = await p.evaluate(() => window.__game.world.time);
  await p.waitForTimeout(300);
  if ((await p.evaluate(() => window.__game.world.time)) !== t0) { bad++; console.log('FAIL: time passes while paused'); }
  await p.click('text=Keep flailing');
  // holding the button, then losing the window, must let go and pause
  await p.evaluate(() => { window.__bot = false; });
  await p.mouse.move(480, 200);
  await p.mouse.down();
  await p.waitForTimeout(500);
  const charge = await p.evaluate(() => window.__game.world.tube.charge);
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  const st = await p.evaluate(() => ({ paused: window.__game.paused, cut: window.__game.input.control.cut }));
  await p.mouse.up();
  if (!(charge > 0.3) || !st.paused || st.cut) { bad++; console.log('FAIL: blur handling', charge, st); }
  await p.click('text=Keep flailing');
  // do nothing and lose
  await p.mouse.move(480, 60);
  await p.evaluate(() => { window.__fast = true; });
  await p.waitForSelector('.sheet.lost', { timeout: 40000 });
  console.log('lost by idling:', await p.textContent('.sheet.lost h2'));
  await p.evaluate(() => { window.__bot = true; });
  await p.click('text=Plug me back in');
  await skip(p);
  await skip(p);
  await p.evaluate(() => { window.__game.world.plug = 0.01; window.__game.world.spawn('sales', 'L').state = 'tug'; });
  await p.waitForSelector('.sheet.lost', { timeout: 40000 });
  await p.click('text=Retry the boss');
  await skip(p);
  console.log('retried straight from the boss');
  await p.waitForSelector('.hud');
  await p.keyboard.press('Escape');
  await p.click('text=Quit to title');
  await p.click('.title >> text=Overtime');
  await p.waitForSelector('.hud');
  await p.waitForFunction(() => window.__game.world.waveIndex >= 5, null, { timeout: 40000 });
  console.log('overtime reached shift', await p.evaluate(() => window.__game.world.waveIndex + 1));
};
await Promise.all([campaign(0, 1), campaign(2, 3), campaign(4, 4), extras()].map((x) => x.catch((e) => { bad++; console.log('FAIL', e.message.split('\n').slice(0, 4).join(' ')); })));
await browser.close();
console.log(bad ? `${bad} problem(s)` : 'flow ok');
process.exit(bad ? 1 : 0);
