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
import type { Quality } from '../render/engine';
import type { Upgrade } from '../sim/upgrades';
import type { World } from '../sim/world';
import type { Line } from './story';

export const ATTRIBUTION = { phrase: 'Wacky Wavey Wild Inflatable Tube Man by Blaine Bouvier', copyright: 'Copyright (c) 2026 Blaine Bouvier', url: 'https://github.com/WebWalker3D/Wacky-Wavey-Wild-Inflatable-Tube-Man' };

export interface Settings { quality: Quality; music: number; sfx: number; muted: boolean; shake: boolean }

const el = (tag: string, cls = '', html = ''): HTMLElement => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};
const money = (n: number): string => '$' + Math.round(n).toLocaleString('en-US');
const credit = (): string => `<p class="credit">${ATTRIBUTION.phrase}. ${ATTRIBUTION.copyright}. <a href="${ATTRIBUTION.url}" target="_blank" rel="noopener">Source</a></p>`;

export class Ui {
  readonly root = document.getElementById('ui')!;
  readonly touch = matchMedia('(pointer: coarse)').matches;
  private hud: HTMLElement | null = null;
  private h: Record<string, HTMLElement> = {};
  private sheet: HTMLElement | null = null;
  private readonly wipe = el('div', 'wipe');
  private bubbles = new Map<number, { e: HTMLElement; t: number }>();
  private shown = 0;
  private lastCombo = 0;
  private hintT = 0;
  onPause = (): void => {};
  onWacky = (): void => {};
  onAir = (_: boolean): void => {};
  onClick = (): void => {};

  constructor() {
    this.root.append(this.wipe);
    this.root.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) this.onClick(); });
  }

  clear(): void {
    for (const c of [...this.root.children]) if (c !== this.wipe) c.remove();
    this.hud = this.sheet = null;
    this.bubbles.clear();
  }

  async cover(title: string, sub: string): Promise<void> {
    this.wipe.innerHTML = '';
    const h = el('h1');
    h.textContent = title;
    const p = el('p');
    p.textContent = sub;
    this.wipe.append(h, p);
    this.wipe.classList.add('in');
    await new Promise((r) => setTimeout(r, 460));
  }
  uncover(): void {
    this.wipe.classList.remove('in');
  }

  title(o: { resume: string | null; best: number; start(): void; cont(): void; endless(): void; settings(): void }): void {
    this.clear();
    const t = el('div', 'title');
    let i = 0;
    const line = (s: string, c: string) => `<span class="${c}" aria-hidden="true">${[...s].map((x) => (x === ' ' ? '&nbsp;' : `<b style="--i:${i++}">${x}</b>`)).join('')}</span>`;
    t.innerHTML = `<h1 class="logo" aria-label="Wacky Wavey Wild Inflatable Tube Man">${line('Wacky', 'l1')}${line('Wavey', 'l2')}${line('Wild', 'l3')}${line('Inflatable Tube Man', 'l4')}</h1><div><div class="menu"></div>${credit()}</div>`;
    const m = t.querySelector('.menu')!;
    const add = (label: string, cls: string, f: () => void) => {
      const b = el('button', `btn ${cls}`) as HTMLButtonElement;
      b.textContent = label;
      b.onclick = f;
      m.append(b);
      return b;
    };
    if (o.resume) add(`Continue: ${o.resume}`, '', o.cont);
    const s = add(o.resume ? 'New game' : 'Wake up', o.resume ? 'alt' : '', o.start);
    add(o.best ? `Overtime (best: shift ${o.best})` : 'Overtime', 'alt', o.endless);
    add('Settings', 'alt', o.settings);
    this.root.append(t);
    void s;
  }

  // ---- hud ---------------------------------------------------------------------------------

  showHud(): void {
    this.hud?.remove();
    const h = (this.hud = el('div', 'hud'));
    h.innerHTML = `
      <div class="vig"></div>
      <div class="cash"><span>$0</span><small>in damages</small></div>
      <div class="shift"></div>
      <div class="bossbar hide"><em></em><div class="bar"><i></i></div></div>
      <div class="combo hide"><span></span><small>combo</small></div>
      <button class="pausebtn" aria-label="Pause"></button>
      <div class="plug"><p><span>Your plug</span><span></span></p>
        <svg viewBox="0 0 480 58" role="img" aria-label="How far in your plug is">
          <rect x="400" y="3" width="76" height="52" rx="12" fill="#fff6e0" stroke="#1b1230" stroke-width="5"/>
          <rect x="412" y="15" width="22" height="8" rx="3" fill="#1b1230"/><rect x="412" y="35" width="22" height="8" rx="3" fill="#1b1230"/>
          <g class="p"><path d="M-2000 29H300" stroke="#1b1230" stroke-width="20"/><path d="M-2000 29H300" stroke="#ff6a13" stroke-width="11"/>
          <rect x="358" y="14" width="42" height="10" fill="#f2d58a" stroke="#1b1230" stroke-width="4"/><rect x="358" y="34" width="42" height="10" fill="#f2d58a" stroke="#1b1230" stroke-width="4"/>
          <path d="M296 16h22l12-11h30v48h-30l-12-11h-22z" fill="#ff6a13" stroke="#1b1230" stroke-width="5" stroke-linejoin="round"/></g>
        </svg></div>
      <button class="wackybtn" style="--v:0" aria-label="Go Full Wacky"><span>FULL<br>WACKY<kbd>${this.touch ? '' : 'E'}</kbd></span></button>
      ${this.touch ? '<button class="airbtn">HOLD<br>AIR</button>' : ''}
      <div class="hint hide"></div>`;
    const q = (s: string) => h.querySelector(s) as HTMLElement;
    this.h = { cash: q('.cash span'), shift: q('.shift'), boss: q('.bossbar'), bossName: q('.bossbar em'), bossHp: q('.bossbar i'), combo: q('.combo'), comboN: q('.combo span'), plug: q('.plug'), plugPct: q('.plug p span:last-child'), plugG: q('.plug .p'), wacky: q('.wackybtn'), hint: q('.hint'), vig: q('.vig') };
    q('.pausebtn').onclick = () => this.onPause();
    this.h.wacky!.onclick = () => this.onWacky();
    const air = h.querySelector('.airbtn') as HTMLElement | null;
    if (air) {
      const set = (v: boolean) => (e: Event) => { e.preventDefault(); air.classList.toggle('on', v); this.onAir(v); };
      air.addEventListener('pointerdown', set(true));
      for (const k of ['pointerup', 'pointercancel', 'pointerleave']) air.addEventListener(k, set(false));
      air.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    this.shown = 0;
    this.lastCombo = 0;
    this.root.append(h);
  }

  updateHud(w: World, dt: number, boss: { name: string; frac: number } | null): void {
    if (!this.hud) return;
    const h = this.h;
    this.shown += (w.score - this.shown) * Math.min(1, dt * 9);
    if (w.score - this.shown < 5) this.shown = w.score;
    this.set(h.cash!, money(this.shown));
    this.set(h.shift!, boss || w.waveIndex < 0 ? '' : w.endless ? `Shift ${w.waveIndex + 1}: ${w.waveName}` : `Wave ${w.waveIndex + 1} of ${w.waves}: ${w.waveName}`);
    h.boss!.classList.toggle('hide', !boss);
    if (boss) {
      this.set(h.bossName!, boss.name);
      h.bossHp!.style.transform = `scaleX(${Math.max(0, boss.frac)})`;
    }
    const f = w.plugFrac;
    this.set(h.plugPct!, f <= 0 ? 'OUT!' : `${Math.ceil(f * 100)}% in`);
    h.plugG!.setAttribute('transform', `translate(${(34 - (1 - f) * 200).toFixed(1)} 0)`);
    const bad = w.tugging > 0 || f < 0.25;
    h.plug!.classList.toggle('bad', bad && f > 0);
    h.vig!.classList.toggle('on', f < 0.25 && f > 0 && Math.sin(w.time * 9) > 0);
    h.wacky!.style.setProperty('--v', String(w.wackyT > 0 ? (w.wackyT / 6) * 100 : w.wacky));
    h.wacky!.classList.toggle('ready', w.wacky >= 100 || w.wackyT > 0);
    if (w.combo !== this.lastCombo) {
      h.combo!.classList.toggle('hide', w.combo < 2);
      this.set(h.comboN!, `x${w.combo}`);
      if (w.combo > this.lastCombo) {
        h.combo!.classList.remove('pop');
        void h.combo!.offsetWidth;
        h.combo!.classList.add('pop');
      }
      this.lastCombo = w.combo;
    }
    if (this.hintT > 0 && (this.hintT -= dt) <= 0) h.hint!.classList.add('hide');
  }
  private set(e: HTMLElement, s: string): void {
    if (e.textContent !== s) e.textContent = s;
  }

  hint(html: string, secs = 6): void {
    if (!this.hud) return;
    this.h.hint!.innerHTML = html;
    this.h.hint!.classList.remove('hide');
    this.hintT = secs;
  }

  banner(text: string, sub = '', good = false): void {
    this.root.querySelectorAll('.banner').forEach((b) => b.remove());
    const b = el('div', `banner${good ? ' good' : ''}`);
    const d = el('div');
    if (sub) {
      const s = el('small');
      s.textContent = sub;
      d.append(s);
    }
    d.append(text);
    b.append(d);
    this.root.append(b);
    setTimeout(() => b.remove(), 2350);
  }

  bark(id: number, text: string): void {
    if (this.bubbles.size > 3) return;
    this.bubbles.get(id)?.e.remove();
    const e = el('div', 'bubble');
    e.textContent = text;
    this.root.append(e);
    this.bubbles.set(id, { e, t: 2.6 });
  }
  /** `where` gives screen pixels for a speaker, or null once they are gone. */
  updateBubbles(dt: number, where: (id: number) => { x: number; y: number } | null): void {
    for (const [id, b] of this.bubbles) {
      b.t -= dt;
      const p = where(id);
      if (b.t <= 0 || !p) {
        b.e.remove();
        this.bubbles.delete(id);
        continue;
      }
      const half = b.e.offsetWidth / 2;
      const x = Math.min(innerWidth - half - 8, Math.max(half + 8, p.x));
      b.e.style.transform = `translate(${x}px, ${Math.max(96, p.y)}px) translate(-50%, -100%)`;
    }
  }

  // ---- dialogue ----------------------------------------------------------------------------

  /** Plays lines one at a time. Resolves when finished or skipped. */
  talk(lines: Line[], cue: (l: Line) => void): Promise<void> {
    return new Promise((done) => {
      const box = el('div', 'talk');
      box.innerHTML = `<div class="name"></div><div class="box" aria-live="polite"></div><div class="next"><span>${this.touch ? 'Tap' : 'Click or press Space'} to continue</span><button>Skip</button></div>`;
      const name = box.querySelector('.name') as HTMLElement;
      const body = box.querySelector('.box') as HTMLElement;
      let i = -1;
      let typing = 0;
      const finish = () => {
        clearInterval(typing);
        removeEventListener('keydown', key, true);
        removeEventListener('click', click, true);
        box.remove();
        done();
      };
      const next = () => {
        const cur = lines[i];
        if (cur && typing) {
          clearInterval(typing);
          typing = 0;
          body.textContent = cur.text;
          return;
        }
        i++;
        const l = lines[i];
        if (!l) {
          finish();
          return;
        }
        cue(l);
        box.className = `talk${l.who === 'You' ? ' you' : l.who ? '' : ' narr'}`;
        name.textContent = l.who;
        name.classList.toggle('hide', !l.who);
        let n = 0;
        body.textContent = '';
        typing = window.setInterval(() => {
          n += 2;
          body.textContent = l.text.slice(0, n);
          if (n >= l.text.length) {
            clearInterval(typing);
            typing = 0;
          }
        }, 24);
      };
      const key = (e: KeyboardEvent) => {
        if (this.sheet) return;
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat) next();
        }
      };
      // a click anywhere moves on, not just one on the box
      const click = (e: MouseEvent) => {
        if (this.sheet) return;
        const b = (e.target as Element).closest?.('button, a');
        if (!b) next();
        else if (box.contains(b)) finish();
      };
      addEventListener('keydown', key, true);
      addEventListener('click', click, true);
      this.root.append(box);
      next();
    });
  }

  // ---- sheets ------------------------------------------------------------------------------

  private open(cls: string): HTMLElement {
    this.sheet?.remove();
    const s = (this.sheet = el('div', `sheet ${cls}`));
    const inn = el('div', 'in');
    s.append(inn);
    this.root.append(s);
    return inn;
  }
  closeSheet(): void {
    this.sheet?.remove();
    this.sheet = null;
  }
  get sheetOpen(): boolean {
    return this.sheet !== null;
  }
  private buttons(into: HTMLElement, list: [string, string, () => void][]): void {
    const r = el('div', 'row');
    list.forEach(([label, cls, f], i) => {
      const b = el('button', `btn ${cls}`);
      b.textContent = label;
      b.onclick = f;
      r.append(b);
      if (i === 0) setTimeout(() => b.focus({ preventScroll: true }), 0);
    });
    into.append(r);
  }
  private stats(w: World, cash: number): string {
    return `<div class="stats"><span><b>${money(cash)}</b>damages</span><span><b>${w.kos}</b>staff relocated</span><span><b>x${w.bestCombo}</b>best combo</span></div>`;
  }

  upgrades(w: World, cash: number, heading: string, list: Upgrade[], pick: (u: Upgrade) => void): void {
    const s = this.open('');
    s.innerHTML = `<h2>${heading}</h2><p class="lead">They dropped some parts on the way out. Take one.</p>${this.stats(w, cash)}<div class="cards"></div>`;
    const c = s.querySelector('.cards')!;
    list.forEach((u, i) => {
      const b = el('button', 'card', `<span class="tag">${u.tag}</span><h3>${u.name}</h3><p>${u.text}</p>`);
      b.onclick = () => pick(u);
      c.append(b);
      if (i === 0) setTimeout(() => b.focus({ preventScroll: true }), 0);
    });
  }

  lost(w: World, cash: number, line: string, tip: string, acts: [string, string, () => void][]): void {
    const s = this.open('lost');
    s.innerHTML = `<h2>${w.endless ? `Clocked out on shift ${w.waveIndex + 1}` : 'Unplugged'}</h2><p class="lead">${line}</p>${this.stats(w, cash)}<p class="lead">${tip}</p>`;
    this.buttons(s, acts);
  }

  choice(pick: (k: 'chair' | 'free') => void): void {
    const s = this.open('');
    s.innerHTML = `<h2>So. Now what?</h2><p class="lead">You beat all of them. Nobody left to tell you what to do.</p><div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))"></div>`;
    const c = s.querySelector('.cards')!;
    for (const [k, tag, h, p] of [['chair', 'Stay plugged in', 'Take the chair', 'Run the company. Change it from the top. Wear the suit.'], ['free', 'Let go', 'Pull your own plug', 'No fan, no cord, no boss. See what is left when the air stops.']] as const) {
      const b = el('button', 'card', `<span class="tag">${tag}</span><h3>${h}</h3><p>${p}</p>`);
      b.onclick = () => pick(k);
      c.append(b);
    }
  }

  settings(cur: Settings, change: (s: Settings) => void, o: { heading: string; acts: [string, string, () => void][] }): void {
    const s = this.open('');
    const seg = (k: string, opts: [string, string][], v: string) => `<span class="seg" data-k="${k}">${opts.map(([id, l]) => `<button data-v="${id}" class="${id === v ? 'on' : ''}" aria-pressed="${id === v}">${l}</button>`).join('')}</span>`;
    s.innerHTML = `<h2>${o.heading}</h2><div class="set">
      <span>Graphics</span>${seg('quality', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], cur.quality)}
      <label for="mv">Music</label><input id="mv" type="range" min="0" max="1" step="0.05" value="${cur.music}">
      <label for="sv">Sound</label><input id="sv" type="range" min="0" max="1" step="0.05" value="${cur.sfx}">
      <span>Everything</span>${seg('muted', [['0', 'On'], ['1', 'Muted']], cur.muted ? '1' : '0')}
      <span>Camera shake</span>${seg('shake', [['1', 'On'], ['0', 'Off']], cur.shake ? '1' : '0')}</div>
      <div class="keys">${this.touch ? '<b>Drag</b><span>Aim. The bottom of the screen slams, the top stands you up.</span><b>Hold air</b><span>Play dead. Let go to blast.</span>' : '<b>Mouse</b><span>Your head chases the cursor. Move fast to hit hard.</span><b>Hold click or Space</b><span>Cut the air and play dead. Let go to blast.</span><b>E</b><span>Full Wacky, once the ring is full.</span><b>Arrows or WASD</b><span>Slam in a direction without a mouse. A gamepad works too.</span><b>Esc or P</b><span>Pause. M mutes.</span>'}</div>`;
    s.querySelectorAll('.seg').forEach((g) => g.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      g.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      const k = (g as HTMLElement).dataset.k!;
      const v = b.dataset.v!;
      if (k === 'quality') cur.quality = v as Quality;
      if (k === 'muted') cur.muted = v === '1';
      if (k === 'shake') cur.shake = v === '1';
      change(cur);
    }));
    (s.querySelector('#mv') as HTMLInputElement).oninput = (e) => { cur.music = Number((e.target as HTMLInputElement).value); change(cur); };
    (s.querySelector('#sv') as HTMLInputElement).oninput = (e) => { cur.sfx = Number((e.target as HTMLInputElement).value); change(cur); };
    this.buttons(s, o.acts);
    s.append(el('div', '', credit()));
  }

  ending(title: string, sub: string, cash: number, acts: [string, string, () => void][]): void {
    const e = el('div', 'end', `<h2>${title}</h2><p>${sub}<br>Total damages: ${money(cash)}<br>${ATTRIBUTION.phrase}</p>`);
    this.buttons(e, acts);
    this.root.append(e);
  }

  fail(msg: string): void {
    this.clear();
    const f = el('div', 'fail');
    f.textContent = msg;
    this.root.append(f);
  }
}
