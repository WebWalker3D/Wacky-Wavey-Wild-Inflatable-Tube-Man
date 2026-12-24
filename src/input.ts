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
import * as THREE from 'three';
import { clamp, smooth } from './sim/rng';
import type { Vec3 } from './sim/tube';
import { idleControl, type Control } from './sim/world';

/** Turns mouse, touch, keyboard or gamepad into "where does my head want to be". */
export class Input {
  readonly control: Control = idleControl();
  private readonly ndc = new THREE.Vector2(0, 0.3);
  private readonly keys = new Set<string>();
  private mode: 'pointer' | 'keys' | 'pad' = 'pointer';
  private down = false;
  private air = false;
  private wacky = false;
  private padWas = false;
  private padStartWas = false;
  onPause = (): void => {};
  onMute = (): void => {};
  onAny = (): void => {};
  /** Keys and sticks are coarse, so they lock on to someone in roughly that direction. */
  assist: (dx: number, dz: number) => Vec3 | null = () => null;
  /** Told apart from play so a click on a menu never cuts the air. */
  active = false;
  private readonly ray = new THREE.Raycaster();

  constructor(canvas: HTMLElement) {
    const move = (e: PointerEvent) => {
      this.mode = 'pointer';
      this.ndc.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    };
    addEventListener('pointermove', (e) => { if (!(e.target as HTMLElement).closest?.('.airbtn')) move(e); });
    canvas.addEventListener('pointerdown', (e) => {
      this.onAny();
      move(e);
      if (e.pointerType === 'mouse' && this.active) this.down = true;
    });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if ((e as PointerEvent).pointerType === 'mouse') this.down = false; });
    addEventListener('pointerdown', () => this.onAny(), true);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => {
      this.onAny();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const c = e.code;
      if (c === 'KeyM' && !e.repeat) this.onMute();
      if ((c === 'Escape' || c === 'KeyP') && !e.repeat) this.onPause();
      if (!this.active) return;
      if (c === 'Space') e.preventDefault();
      if (c === 'KeyE' && !e.repeat) this.wacky = true;
      if (/^(Arrow|Key[WASD]$)/.test(c)) {
        this.mode = 'keys';
        e.preventDefault();
      }
      this.keys.add(c);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  setAir(v: boolean): void {
    this.air = v;
  }
  goWacky(): void {
    this.wacky = true;
  }
  /** Let go of everything, for pauses and lost focus. */
  release(): void {
    this.keys.clear();
    this.down = this.air = this.wacky = false;
    this.control.cut = false;
    this.control.goWacky = false;
  }

  private slam(x: number, z: number): void {
    const c = this.control;
    const l = Math.hypot(x, z);
    if (l < 0.25) {
      c.fold = 0;
      c.up = { x: x * 4, y: 6, z: 0 };
      return;
    }
    const t = this.assist(x / l, z / l);
    if (t) {
      if (t.y > 1.8) {
        c.fold = 0;
        c.up = t;
      } else {
        c.fold = 1;
        c.ground = { x: t.x, y: 0.45, z: t.z };
      }
      return;
    }
    const r = 3.5 * Math.min(1, l);
    c.fold = 1;
    c.ground = { x: (x / l) * r, y: 0.45, z: (z / l) * r * 0.85 + 0.3 };
  }

  update(camera: THREE.PerspectiveCamera): Control {
    const c = this.control;
    c.goWacky = this.wacky;
    this.wacky = false;
    let cut = this.down || this.air || this.keys.has('Space');
    const pad = navigator.getGamepads?.().find((p) => p?.connected);
    let px = 0;
    let pz = 0;
    if (pad) {
      px = pad.axes[0] ?? 0;
      pz = pad.axes[1] ?? 0;
      if (Math.hypot(px, pz) > 0.3) this.mode = 'pad';
      if (pad.buttons[0]?.pressed || pad.buttons[7]?.pressed) cut = true;
      const b = !!pad.buttons[2]?.pressed || !!pad.buttons[3]?.pressed;
      if (b && !this.padWas) c.goWacky = true;
      this.padWas = b;
      const st = !!pad.buttons[9]?.pressed;
      if (st && !this.padStartWas) this.onPause();
      this.padStartWas = st;
    }
    c.cut = cut && this.active;
    if (this.mode === 'pad') {
      this.slam(px, pz);
      return c;
    }
    if (this.mode === 'keys') {
      const k = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
      this.slam(k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), k('ArrowDown', 'KeyS') - k('ArrowUp', 'KeyW'));
      return c;
    }
    this.ray.setFromCamera(this.ndc, camera);
    const { origin: o, direction: d } = this.ray.ray;
    let near = 0;
    if (d.y < -1e-3) {
      const t = (0.45 - o.y) / d.y;
      const x = o.x + d.x * t;
      const z = o.z + d.z * t;
      near = smooth(-7.2, -4.6, z);
      const r = Math.hypot(x, z);
      const f = Math.min(1, 6.2 / (r || 1));
      c.ground = { x: x * f, y: 0.45, z: z * f };
    }
    const t = -o.z / d.z;
    c.up = { x: clamp(o.x + d.x * t, -9, 9), y: Math.max(1.4, o.y + d.y * t), z: 0 };
    c.fold = near;
    return c;
  }
}
