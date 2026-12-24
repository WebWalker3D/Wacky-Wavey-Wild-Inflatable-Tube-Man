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
import { idleControl, RIVAL_X, RIVAL_Z, type Control, type World } from './world';

/**
 * Plays the game the way a decent person would: pick whoever is closest to the cord, rear back,
 * slam, repeat. Used by the balance tests and by the title screen's demo.
 */
export class Bot {
  readonly c: Control = idleControl();
  private t = 0;
  private tx = 0;
  private ty = 0;
  private tz = 2;
  private mode: 'back' | 'slam' | 'hold' = 'back';
  /** Seconds of rearing back between slams: bigger is a slower, weaker player. */
  constructor(private readonly lazy = 0.34, private readonly miss = 0.35) {}

  update(w: World, dt: number): Control {
    const { c } = this;
    this.t += dt;
    c.goWacky = w.wacky >= 100 && w.enemies.length > 1;
    const s = w.enemies.find((e) => e.state === 'wind' && e.t > 0.35);
    const rv = w.rival;
    const dodge = s || (rv && rv.state === 'windup' && rv.kind === 'body' && rv.t > 0.55) || (rv && rv.state === 'slam' && rv.kind === 'body');
    if (dodge) {
      c.cut = true;
      return c;
    }
    c.cut = false;
    if (this.mode === 'back' && this.t > this.lazy) {
      this.mode = 'slam';
      this.t = 0;
      let best = 1e9;
      for (const e of w.enemies) {
        if (e.state === 'ko' || e.state === 'flee' || e.state === 'bail') continue;
        const d = Math.hypot(e.x, e.z);
        if (d > 6.4) continue;
        const pri = d + (e.state === 'tug' ? -4 : 0) - (e.def.boss ? 1 : 0) + e.y * 0.3;
        if (pri < best) {
          best = pri;
          const j = () => (w.rng.next() - 0.5) * 2 * this.miss;
          this.tx = e.x + (e.vehicle === 'cart' ? e.dir * 1.6 : 0) + j();
          this.ty = e.y;
          this.tz = e.z + j();
        }
      }
      if (best === 1e9) {
        this.mode = 'back';
        if (w.rivalAwake && rv && rv.state !== 'down') {
          this.mode = 'slam';
          this.tx = RIVAL_X;
          this.ty = 3;
          this.tz = RIVAL_Z;
        }
      }
    } else if (this.mode === 'slam' && this.t > 0.32) {
      this.mode = 'back';
      this.t = 0;
    }
    if (this.mode === 'slam') {
      if (this.ty > 1.8) {
        c.fold = 0;
        c.up = { x: this.tx, y: this.ty + 1, z: this.tz };
      } else {
        c.fold = 1;
        c.ground = { x: this.tx, y: 0.5, z: this.tz };
      }
    } else {
      c.fold = 0;
      c.up = { x: -this.tx * 0.6, y: 6, z: -this.tz * 0.4 };
    }
    return c;
  }
}
