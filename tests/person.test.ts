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
import { describe, expect, it } from 'vitest';
import { JOINTS, LINK_LENGTHS, LINK_TABLE, pose, ragdollStep, type Anim, type RagHit } from '../src/sim/person';

describe('people', () => {
  it('keep every joint above ground and finite in every pose', () => {
    const p = new Float64Array(JOINTS * 3);
    const anims: Anim[] = ['walk', 'tug', 'confused', 'shield', 'throw', 'chute', 'sit', 'blow', 'snip', 'snipWind', 'stagger', 'cheer', 'club', 'stand', 'talk'];
    for (const a of anims) for (let t = 0; t < 3; t += 0.1) {
      pose(p, a, 1, 0, 2, t, 1.1, t * 5, t, 1);
      for (let j = 0; j < JOINTS; j++) {
        expect(Number.isFinite(p[j * 3]!)).toBe(true);
        expect(p[j * 3 + 1]!, `${a} joint ${j}`).toBeGreaterThan(0);
      }
    }
  });
  it('stay in one piece as ragdolls and come to rest on the ground', () => {
    const p = new Float64Array(JOINTS * 3);
    pose(p, 'walk', 0, 0, 0, 0, 1, 0, 0, 1);
    const q = p.map((v, i) => v - [14, 9, -6][i % 3]! / 120 + (i % 7) * 0.004);
    const hit: RagHit = { ground: 0, car: -1, speed: 0 };
    const box = { x: 5, z: -2, hx: 2, hz: 1, h: 1.3, yaw: 0.4, car: 3 };
    for (let i = 0; i < 120 * 4; i++) ragdollStep(p, q, 1, 1 / 120, [box], hit);
    LINK_TABLE.forEach(([a, b], i) => {
      const d = Math.hypot(p[a * 3]! - p[b * 3]!, p[a * 3 + 1]! - p[b * 3 + 1]!, p[a * 3 + 2]! - p[b * 3 + 2]!);
      expect(Math.abs(d - LINK_LENGTHS[i]!)).toBeLessThan(0.12);
    });
    for (let j = 0; j < JOINTS; j++) expect(p[j * 3 + 1]!).toBeGreaterThan(0);
    expect(hit.ground).toBeGreaterThan(3);
  });
});
