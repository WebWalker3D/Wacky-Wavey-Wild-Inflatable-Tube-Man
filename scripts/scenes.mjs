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
// Staged moments for screenshots. Each takes a Playwright page showing the dev build.
const wait = (p, ms) => p.waitForTimeout(ms);
/** Start a level straight in the fight, with a bot at the wheel, then freeze after `secs`. */
const fight = (level, secs, opt = {}) => async (p) => {
  await p.evaluate(async ({ level, secs, opt }) => {
    const g = window.__game;
    await g.level(level, true);
    await new Promise((r) => setTimeout(r, 500));
    const { World } = await import('/src/sim/world.ts');
    const { Bot } = await import('/src/sim/bot.ts');
    void World;
    g.setup(level, g.mods(), false, opt.seed ?? 4);
    g.world.start(!!opt.boss);
    g.bossTalk = async () => {};
    g.fight();
    const bot = new Bot(0.34, 0.3);
    g.input.update = () => Object.assign(g.input.control, bot.update(g.world, 1 / 60));
    // fast-forward the simulation, then let it run live for the camera
    for (let t = 0; t < secs; t += 1 / 60) { g.world.step(1 / 60, bot.update(g.world, 1 / 60)); g.world.events.length = 0; }
  }, { level, secs, opt });
  await wait(p, opt.live ?? 1500);
};
export const SCENES = {
  title: (p) => wait(p, 3500),
  lot: fight(0, 14),
  expo: fight(1, 16),
  office: fight(2, 14),
  roof: fight(3, 13),
  boardroom: fight(4, 12),
  gary: fight(0, 9, { boss: true }),
  brenda: fight(1, 5, { boss: true }),
  sterling: fight(2, 9, { boss: true }),
  ceo: fight(3, 8, { boss: true }),
  chairman: fight(4, 9, { boss: true }),
  /** Boss close-ups, as seen while they make their speech. */
  ...Object.fromEntries([['garyTalk', 0], ['brendaTalk', 1], ['sterlingTalk', 2], ['ceoTalk', 3], ['chairmanTalk', 4]].map(([n, i]) => [n, async (p) => {
    await p.evaluate(async (i) => {
      const g = window.__game;
      await g.level(i, true);
      await new Promise((r) => setTimeout(r, 300));
      g.setup(i, g.mods(), false, 4);
      g.world.start(true);
      g.fight();
    }, i);
    await wait(p, 5200);
  }])),
  upgrades: async (p) => { await fight(0, 3)(p); await p.evaluate(async () => { const g = window.__game; const { UPGRADES } = await import('/src/sim/upgrades.ts'); g.mode = 'menu'; g.ui.root.querySelector('.hud').remove(); g.ui.upgrades(g.world, 18450, 'Promoted. Sort of.', UPGRADES.slice(1, 4), () => {}); }); await wait(p, 400); },
  lost: async (p) => { await fight(0, 6)(p); await p.evaluate(() => { window.__game.world.plug = 0.001; window.__game.world.enemies.forEach((e) => { e.state = 'tug'; }); }); await wait(p, 4200); },
  pause: async (p) => { await fight(0, 6)(p); await p.evaluate(() => window.__game.togglePause()); await wait(p, 400); },
  free: async (p) => { await p.evaluate(async () => { const g = window.__game; await g.level(4, true); await new Promise((r) => setTimeout(r, 400)); g.setup(4, g.mods(), false); g.ui.clear(); g.world.rival.state = 'down'; void g.finale('free'); }); for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await wait(p, 350); } await wait(p, 3500); },
  chair: async (p) => { await p.evaluate(async () => { const g = window.__game; await g.level(4, true); await new Promise((r) => setTimeout(r, 400)); g.setup(4, g.mods(), false); g.ui.clear(); g.world.rival.state = 'down'; void g.finale('chair'); }); await wait(p, 2500); },
  intro: async (p) => { await p.evaluate(() => void window.__game.level(0)); await wait(p, 2200); await p.keyboard.press('Space'); await p.keyboard.press('Space'); await wait(p, 900); await p.keyboard.press('Space'); await p.keyboard.press('Space'); await wait(p, 2600); },
};
