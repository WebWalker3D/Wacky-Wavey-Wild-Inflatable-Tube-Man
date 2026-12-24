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
import type { Place as PlaceId } from '../sim/levels';
import type { Box } from '../sim/person';
import { neutralInput, Tube, TUBE_DT } from '../sim/tube';
import { CAR_SIZE, CarPark, type CarSpot } from './cars';
import { makeGround, type Engine } from './engine';
import { ball, BODY_FONT, box, cyl, DISPLAY, drawn, fitText, Kit, plane, rand, sign } from './kit';
import { officeChair } from './parts';
import { balloons, lampPost, makeSky, palm, pennants, plant, setSway, stripes, towers, traffiCone, type SkyOpts } from './scenery';
import { TubeMesh } from './tubeMesh';

export interface Stage {
  id: PlaceId;
  group: THREE.Group;
  boxes: Box[];
  cars: CarPark | null;
  glow: number;
  dust: number;
  update(dt: number, t: number): void;
  dispose(): void;
}

interface Light { sky: SkyOpts; sun: number; sunPower: number; sunPos: [number, number, number]; hemi: [number, number, number]; exposure: number; env: number; fog: [number, number, number] }

const PENNANT = [0xff3b1f, 0xffc91f, 0x16b8a6, 0xffffff, 0x2f7bff];
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function light(e: Engine, l: Light, group: THREE.Group, cards: (k: Kit) => void): void {
  e.sun.color.set(l.sun);
  e.sun.intensity = l.sunPower;
  e.sun.position.set(...l.sunPos);
  e.sun.target.position.set(0, 0, 0);
  e.hemi.color.set(l.hemi[0]);
  e.hemi.groundColor.set(l.hemi[1]);
  e.hemi.intensity = l.hemi[2];
  e.renderer.toneMappingExposure = l.exposure;
  e.scene.fog = new THREE.Fog(l.fog[0], l.fog[1], l.fog[2]);
  group.add(makeSky(l.sky));
  const env = new THREE.Scene();
  env.add(makeSky({ ...l.sky, sunPower: l.sky.sunPower * 1.5 }));
  const k = new Kit();
  cards(k);
  env.add(k.build());
  e.bakeEnv(env, l.env);
}

const neon = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, max: number, tube: string, halo: string): void => {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  let s = size;
  do g.font = `${s}px ${DISPLAY}`; while (g.measureText(text).width > max && (s -= 4) > 8);
  g.strokeStyle = halo;
  g.lineWidth = s * 0.17;
  g.strokeText(text, x, y);
  g.fillStyle = tube;
  g.fillText(text, x, y);
};

// ---------------------------------------------------------------------------------------------

function lot(e: Engine): Stage {
  const group = new THREE.Group();
  const sunDir = v3(-0.62, 0.13, -0.78);
  light(e, {
    sky: { top: 0x1c2b66, mid: 0xc2568c, low: 0xff9a4a, sunDir, sun: 0xffd9a0, sunSize: 0.9988, sunPower: 1.6, cloud: 0x54356e, cloudLit: 0xff8f6a, cloudAmount: 0.56, stars: 0.5, floor: 0x3a2a3c },
    sun: 0xffb070, sunPower: 3.6, sunPos: [-13, 11, 9], hemi: [0x9a8ae0, 0x6a3a34, 1.5], exposure: 1.05, env: 0.85, fog: [0xd0748a, 40, 190],
  }, group, (k) => { k.add(box(40, 5, 1), 0xffd9a0, { at: [0, 4, -24] }, 'glow', 2.4).add(box(30, 1, 6), 0xfff2dc, { at: [0, 14, 10] }, 'glow', 3); });

  const ground = makeGround(e, { size: 240, color: 0x474854, roughness: 0.82, wet: 0.95, puddles: true });
  group.add(ground);
  e.ground = ground;
  e.reflective = true;

  const k = new Kit();
  const glow = new Kit();
  // stall lines, slightly worn
  for (let i = -6; i <= 6; i++) if (Math.abs(i) > 0) k.add(plane(0.1, 4.6), 0xe9e2cc, { at: [i * 2.6 + (i > 0 ? 2.4 : -2.4), 0.012, -7.6], rot: [-Math.PI / 2, 0, 0] });
  k.add(plane(38, 0.12), 0xe9e2cc, { at: [0, 0.012, -9.9], rot: [-Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) k.add(plane(0.16, 9), 0xffc91f, { at: [s * 7.2, 0.012, 1], rot: [-Math.PI / 2, 0, 0] });

  // the showroom
  const Z = -19;
  k.add(box(27, 0.5, 9), 0xf3ead8, { at: [0, 5.3, Z] }).add(box(27.6, 0.34, 9.6), 0xff3b1f, { at: [0, 5.7, Z] }, 'gloss').add(box(27, 0.4, 9), 0x8f8a86, { at: [0, 0.2, Z] });
  k.add(box(5, 5, 8.6), 0xe8d8bc, { at: [-10.9, 2.7, Z] }).add(box(26, 5, 0.3), 0xf6e3bf, { at: [0, 2.7, Z - 4] });
  glow.add(box(17.6, 0.08, 7), 0xffe9c0, { at: [2.4, 5.0, Z] }, 'glow', 2.6);
  glow.add(box(21, 4.6, 0.1), 0xffdcae, { at: [2.4, 2.7, Z - 3.7] }, 'glow', 0.95);
  for (let i = 0; i < 8; i++) k.add(box(0.14, 4.8, 0.18), 0x3a3f4a, { at: [-8.2 + i * 3.02, 2.75, Z + 4.3] }, 'metal');
  k.add(box(21.4, 0.12, 0.18), 0x3a3f4a, { at: [2.4, 3.5, Z + 4.3] }, 'metal');
  group.add(k.build(), glow.build());
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(21, 4.7), new THREE.MeshStandardMaterial({ color: 0x22303c, roughness: 0.04, metalness: 0.4, transparent: true, opacity: 0.28 }));
  glass.position.set(2.4, 2.75, Z + 4.35);
  group.add(glass);

  const main = sign({ w: 19, h: 3.6, glow: 1.15, px: 96, draw: (g, w, h) => {
    neon(g, "BIG DALE'S", w * 0.36, h * 0.5, h * 0.74, w * 0.6, '#ffe7b0', '#c22412');
    neon(g, 'AUTO-RAMA', w * 0.825, h * 0.42, h * 0.38, w * 0.32, '#b9fff0', '#0a7468');
    g.font = `700 ${h * 0.13}px ${BODY_FONT}`;
    g.fillStyle = '#ffd98a';
    g.fillText('WE FINANCE FEELINGS', w * 0.825, h * 0.75);
  } });
  main.position.set(0.5, 7.9, Z + 4.2);
  group.add(main);
  const back = new Kit();
  for (let i = 0; i < 6; i++) back.add(box(0.14, 2.6, 0.14), 0x3a3f4a, { at: [-8 + i * 3.4, 7, Z + 3.9] }, 'metal');

  // roadside pole sign with chasing bulbs
  back.add(box(0.36, 9.5, 0.36), 0x2fa39a, { at: [-12.4, 4.7, -12.5] }, 'gloss').add(box(0.36, 9.5, 0.36), 0x2fa39a, { at: [-10.4, 4.7, -12.5] }, 'gloss');
  back.add(box(4.6, 2.9, 0.5, 0.2), 0xff3b1f, { at: [-11.4, 9.3, -12.5] }, 'gloss').add(box(3.8, 1.2, 0.45, 0.1), 0xfff2d4, { at: [-11.4, 7.0, -12.5] });
  group.add(back.build());
  const pole = sign({ w: 4.4, h: 2.7, glow: 1.35, px: 150, draw: (g, w, h) => { neon(g, 'USED', w / 2, h * 0.3, h * 0.42, w * 0.86, '#fff', '#b3180a'); neon(g, 'CARS', w / 2, h * 0.7, h * 0.46, w * 0.86, '#ffe36a', '#b3180a'); } });
  pole.position.set(-11.4, 9.3, -12.22);
  const reader = sign({ w: 3.7, h: 1.1, glow: 1, px: 150, draw: (g, w, h) => {
    g.fillStyle = '#fff6df';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1230';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitText(g, 'NOW HIRING: AIR', w / 2, h * 0.32, w * 0.92, h * 0.4, BODY_FONT, '700');
    fitText(g, 'TUBE MAN IS FINE', w / 2, h * 0.72, w * 0.92, h * 0.4, BODY_FONT, '700');
  } });
  reader.position.set(-11.4, 7.0, -12.26);
  group.add(pole, reader);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial(), 44);
  const bp: [number, number][] = [];
  for (let i = 0; i < 14; i++) bp.push([-13.6 + (i / 13) * 4.4, 10.72], [-13.6 + (i / 13) * 4.4, 7.86]);
  for (let i = 0; i < 8; i++) bp.push([-13.68, 8.05 + i * 0.35], [-9.12, 8.05 + i * 0.35]);
  const im = new THREE.Matrix4();
  bp.forEach(([x, y], i) => { bulbs.setMatrixAt(i, im.makeTranslation(x, y, -12.18)); bulbs.setColorAt(i, new THREE.Color(1, 1, 1)); });
  group.add(bulbs);

  const deco = new Kit();
  const lamps = new Kit();
  for (const [x, z] of [[-15, -4], [15, -4], [-8.4, -12], [8.4, -12]] as const) lampPost(deco, lamps, x, z, 7.6, 0xfff0d0, 3);
  palm(deco, 13.6, -11.5, 8.2, 5, 0x2a5f4e, 0x4a3440);
  palm(deco, 17, -14, 9.6, 9, 0x28584a, 0x4a3440);
  palm(deco, -17.5, -13, 8.8, 14, 0x28584a, 0x4a3440);
  palm(deco, 21, -20, 10, 21, 0x28584a, 0x4a3440);
  for (const [x, z] of [[-6.6, -3.4], [6.8, -3.2], [-7.6, 5], [7.6, 5.2]] as const) traffiCone(deco, x, z);
  balloons(deco, -7.4, 0.9, -5.4, PENNANT, 6, 2);
  balloons(deco, 6.2, 0.9, -5.4, PENNANT, 6, 5);
  balloons(deco, 13.8, 0.9, -5.6, PENNANT, 5, 8);
  group.add(deco.build(), lamps.build());
  group.add(pennants([
    { a: [-15, 7.4, -4], b: [-0.6, 7.0, -10.5], sag: 1.1 }, { a: [15, 7.4, -4], b: [0.6, 7.0, -10.5], sag: 1.1 },
    { a: [-15, 7.4, -4], b: [-16, 6.5, 9], sag: 0.8 }, { a: [15, 7.4, -4], b: [16, 6.5, 9], sag: 0.8 },
    { a: [-8.4, 7.4, -12], b: [8.4, 7.4, -12], sag: 1.3 },
  ], PENNANT, 0.5));

  const r = rand(11);
  const city = Array.from({ length: 46 }, (_, i) => ({ x: -110 + i * 4.9 + r() * 2, z: -85 - r() * 30, w: 4 + r() * 5, h: 5 + r() * r() * 26, d: 5 }));
  group.add(towers(city, { wall: '#3a2850', lit: ['#ffcf7a', '#ffe9b0', '#ff9a5a'], on: 0.34, glow: 0.9 }));

  const paint = [0xe02b20, 0x1f6fd1, 0xf2b01e, 0xf4f1ea, 0x1d8f7e, 0x22252c, 0xb23a86, 0x8a97a6];
  const kinds = ['sedan', 'suv', 'hatch', 'pickup'] as const;
  const price = ['$3,999', 'LOW MILES*', '$899?', 'RUNS!', 'NO REFUNDS', '$7,250', 'ONE OWNER', 'SMELLS OK'];
  const spots: CarSpot[] = [];
  [-16.4, -13.8, -11.2, -8.6, -6.0, 0, 6.0, 8.6, 11.2, 13.8, 16.4].forEach((x, i) => spots.push({ kind: kinds[(i * 3 + 1) % 4]!, x, z: -7.6, yaw: -Math.PI / 2 + (r() - 0.5) * 0.05, color: paint[i % 8]!, price: price[i % 8] }));
  spots.push({ kind: 'sedan', x: 3, z: Z, yaw: -0.5, color: 0xffc91f }, { kind: 'pickup', x: 9, z: Z + 0.5, yaw: -2.4, color: 0xe02b20 });
  spots.push({ kind: 'suv', x: -13.2, z: -0.5 - 3.6, yaw: -0.35, color: 0x1d8f7e }, { kind: 'pickup', x: 13.4, z: -4, yaw: Math.PI + 0.35, color: 0x1f6fd1 });
  const cars = new CarPark(spots);
  group.add(cars.group);
  for (const c of spots) if (c.price) {
    const s = sign({ w: 1.15, h: 0.42, glow: 1.15, px: 200, draw: (g, w, h) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#e6ff3a';
      fitText(g, c.price!, w / 2, h * 0.54, w * 0.96, h * 0.86);
    } });
    const high = c.kind === 'suv' || c.kind === 'pickup';
    s.position.set(c.x, high ? 1.44 : 1.2, c.z + (c.kind === 'pickup' ? 1.1 : c.kind === 'suv' ? 0.84 : c.kind === 'sedan' ? 0.96 : 0.86));
    s.rotation.x = high ? -0.72 : -0.95;
    group.add(s);
  }
  const boxes: Box[] = spots.map((c, i) => ({ x: c.x, z: c.z, yaw: c.yaw, car: i, ...CAR_SIZE(c.kind) }));
  const col = new THREE.Color();
  return {
    id: 'lot', group, boxes, cars, glow: 0.42, dust: 0x8a8088,
    update(dt, t) {
      setSway(t);
      cars.update(dt, t);
      for (let i = 0; i < 44; i++) {
        const on = (i + Math.floor(t * 9)) % 4 < 2;
        bulbs.setColorAt(i, col.setRGB(on ? 3.2 : 0.35, on ? 2.4 : 0.2, on ? 0.9 : 0.05));
      }
      bulbs.instanceColor!.needsUpdate = true;
      (main.material as THREE.MeshBasicMaterial).color.setScalar(Math.sin(t * 31) > 0.985 ? 0.5 : 1.15);
    },
    dispose: () => {},
  };
}

// ---------------------------------------------------------------------------------------------

function tent(k: Kit, x: number, z: number, w: number, a: number, b: number): void {
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const g = new THREE.ConeGeometry(w, 1.9, 2, 1, true, a0, (Math.PI * 2) / n);
    k.add(g, i % 2 ? a : b, { at: [x, 3.75, z] });
    k.add(new THREE.CylinderGeometry(w, w, 0.42, 2, 1, true, a0, (Math.PI * 2) / n), i % 2 ? a : b, { at: [x, 2.6, z] });
  }
  for (let i = 0; i < 6; i++) k.add(cyl(0.05, 0.05, 2.6, 6), 0xf4f1ea, { at: [x + Math.cos(i * 1.047) * w * 0.95, 1.3, z + Math.sin(i * 1.047) * w * 0.95] });
  k.add(cyl(0.03, 0.03, 1, 6), 0xd8b04a, { at: [x, 5, z] }).add(ball(0.12), 0xffc91f, { at: [x, 5.5, z] }, 'gloss');
}

function expo(e: Engine): Stage {
  const group = new THREE.Group();
  light(e, {
    sky: { top: 0x1767c9, mid: 0x4fa6ee, low: 0xcdeaf8, sunDir: v3(0.45, 0.72, 0.5), sun: 0xfff6dc, sunSize: 0.9995, sunPower: 1, cloud: 0xb9cde2, cloudLit: 0xffffff, cloudAmount: 0.55, stars: 0, floor: 0x9fb39a },
    sun: 0xfff0d2, sunPower: 4.2, sunPos: [12, 20, 13], hemi: [0xbfe0ff, 0x8a9a6a, 1.5], exposure: 0.86, env: 0.7, fog: [0xcfe6f2, 60, 220],
  }, group, (k) => k.add(box(30, 1, 10), 0xffffff, { at: [6, 18, 10] }, 'glow', 4));
  const map = drawn(1024, 1024, (g, w, h) => {
    g.fillStyle = '#7fae4e';
    g.fillRect(0, 0, w, h);
    const r = rand(5);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = ['#6f9f42', '#8dbb58', '#79a84a', '#9cc666'][i % 4]!;
      g.fillRect(r() * w, r() * h, 2, 5 + r() * 6);
    }
  }, [26, 26]);
  const ground = makeGround(e, { size: 240, map, color: 0xffffff, roughness: 0.95, wet: 0, puddles: false });
  group.add(ground);
  e.ground = ground;
  e.reflective = false;
  const k = new Kit();
  k.add(cyl(8.8, 8.8, 0.04, 64), 0xd9c39a, { at: [0, 0.0, 0.8] }).add(cyl(8.1, 8.1, 0.05, 64), 0xe6d2aa, { at: [0, 0.0, 0.8] });

  tent(k, -11.5, -11, 3, 0xff3b1f, 0xfff6e4);
  tent(k, 11, -12, 3.2, 0x16a89a, 0xfff6e4);
  tent(k, -17, -5.5, 2.6, 0xffc91f, 0xfff6e4);
  tent(k, 17.4, -5, 2.6, 0x2f7bff, 0xfff6e4);
  // stage
  k.add(box(11, 1, 4), 0x6b4a34, { at: [0, 0.5, -13] }).add(box(11.2, 0.12, 4.2), 0xb98a5c, { at: [0, 1.04, -13] });
  for (const s of [-1, 1]) {
    k.add(box(0.4, 6, 0.4), 0xc9ced6, { at: [s * 5.6, 3, -13.6] }, 'metal').add(box(1, 1.9, 0.9, 0.06), 0x17181d, { at: [s * 4.6, 2.05, -12] });
    for (let i = 0; i < 2; i++) k.add(cyl(0.34, 0.34, 0.05, 20), 0x3a3d46, { at: [s * 4.6, 1.6 + i * 0.85, -11.52], rot: [Math.PI / 2, 0, 0] });
  }
  k.add(box(12, 0.4, 0.5), 0xc9ced6, { at: [0, 6.1, -13.6] }, 'metal');
  // food truck
  k.add(box(4.6, 2.5, 2.1, 0.2), 0xff7ab0, { at: [8.6, 1.75, -7.4], rot: [0, -0.3, 0] }, 'gloss').add(box(2.6, 1.0, 0.1), 0x2a1a24, { at: [8.25, 2.1, -6.36], rot: [0, -0.3, 0] });
  k.add(box(3, 0.08, 1.1), 0xffffff, { at: [8.1, 2.85, -5.9], rot: [0.25, -0.3, 0] });
  for (const x of [7.1, 10]) k.add(cyl(0.42, 0.42, 0.3, 18), 0x18181c, { at: [x, 0.42, -6.6 + (x - 7.1) * 0.3], rot: [Math.PI / 2, 0, -0.3] });
  // hay bales, fence, cones
  for (const [x, z, a] of [[-8.2, -4.2, 0.3], [-9.4, -3.6, -0.2], [-8.8, -4, 0.1]] as const) k.add(box(1.3, 0.62, 0.7, 0.06), 0xe0b64e, { at: [x, a === 0.1 ? 0.93 : 0.31, z], rot: [0, a, 0] });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.add(box(1.7, 0.09, 0.06), 0xffffff, { at: [s * (8.2 + i * 1.8), 0.85, -9] }).add(box(1.7, 0.09, 0.06), 0xffffff, { at: [s * (8.2 + i * 1.8), 0.45, -9] }).add(box(0.12, 1.1, 0.12), 0xffffff, { at: [s * (7.4 + i * 1.8), 0.55, -9] });
  for (const s of [-1, 1]) balloons(k, s * 5.6, 5.9, -13.4, PENNANT, 9, s + 4);
  // balloon arch
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * Math.PI;
    k.add(ball(0.34, 12, 10), PENNANT[i % 5]!, { at: [Math.cos(a) * 4.4, 1 + Math.sin(a) * 5.2, -11.6 + (i % 2) * 0.24] }, 'gloss');
  }
  const r = rand(4);
  for (let i = 0; i < 46; i++) {
    const x = -90 + i * 4 + r() * 3;
    const s = 2.2 + r() * 2.4;
    k.add(ball(s, 9, 7), [0x4c8a45, 0x5a9a4c, 0x3f7a3e][i % 3]!, { at: [x, s * 0.6, -44 - r() * 14], scale: [1, 1.1, 1] });
  }
  group.add(k.build());
  const banner = sign({ w: 10.6, h: 1.9, px: 100, draw: (g, w, h) => {
    g.fillStyle = '#ff3b1f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffc91f';
    g.fillRect(0, h * 0.88, w, h * 0.12);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff6e0';
    fitText(g, 'DISTRICT SALES-A-BRATION', w / 2, h * 0.38, w * 0.94, h * 0.6);
    g.fillStyle = '#1b1230';
    fitText(g, 'ATTENDANCE IS OPTIONAL (IT IS NOT OPTIONAL)', w / 2, h * 0.73, w * 0.9, h * 0.2, BODY_FONT, '700');
  } });
  banner.position.set(0, 5.1, -13.3);
  const menu = sign({ w: 2.4, h: 0.7, px: 140, draw: (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1b1230'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc91f'; fitText(g, 'CORN DOG(S)', w / 2, h / 2, w * 0.95, h * 0.8); } });
  menu.position.set(8.05, 3.32, -6.0);
  menu.rotation.y = -0.3;
  group.add(banner, menu, pennants([
    { a: [-17, 5.4, -5.5], b: [-5.6, 6, -13], sag: 0.9 }, { a: [17.4, 5.4, -5], b: [5.6, 6, -13], sag: 0.9 },
    { a: [-17, 5.4, -5.5], b: [-15, 5.4, 9], sag: 0.8 }, { a: [17.4, 5.4, -5], b: [15, 5.4, 9], sag: 0.8 },
  ], PENNANT, 0.5));

  // ferris wheel
  const wheel = new THREE.Group();
  const wk = new Kit();
  for (const z of [-0.6, 0.6]) {
    wk.add(new THREE.TorusGeometry(8, 0.13, 8, 48), 0xffffff, { at: [0, 0, z] }).add(new THREE.TorusGeometry(5, 0.08, 6, 40), 0xffc91f, { at: [0, 0, z] });
    for (let i = 0; i < 12; i++) wk.add(box(0.12, 16, 0.08), i % 2 ? 0xff3b1f : 0xffffff, { at: [0, 0, z], rot: [0, 0, (i / 12) * Math.PI] });
  }
  wk.add(cyl(0.6, 0.6, 1.6, 16), 0xff3b1f, { rot: [Math.PI / 2, 0, 0] });
  wheel.add(wk.build({ shadow: false }));
  wheel.position.set(20, 10.4, -36);
  const cabins = Array.from({ length: 12 }, (_, i) => {
    const ck = new Kit().add(cyl(0.95, 0.75, 1, 12), PENNANT[i % 5]!, { at: [0, -1.1, 0] }).add(cyl(0.2, 1.05, 0.5, 12), 0xffffff, { at: [0, 0.2, 0] });
    const c = ck.build({ shadow: false });
    group.add(c);
    return c;
  });
  const legs = new Kit().add(box(0.3, 12, 0.3), 0xd9dde2, { at: [17.4, 5.2, -36], rot: [0, 0, -0.45] }).add(box(0.3, 12, 0.3), 0xd9dde2, { at: [22.6, 5.2, -36], rot: [0, 0, 0.45] });
  group.add(wheel, legs.build({ shadow: false }));

  // two of your kind, still asleep on their feet
  const kin = [[-7.2, -9.6, 0x2f7bff, 0xffffff, 0.2], [5.9, -10.2, 0x3fbf5a, 0xffe14a, 0.7]].map(([x, z, a, b, ph]) => {
    const tube = new Tube({ base: { x: x!, y: 0.7, z: z! }, length: 5, armLength: 2.1, radius: 0.36, armRadius: 0.14, phase: ph! });
    const mesh = new TubeMesh(tube, { main: a!, trim: b!, suit: false });
    mesh.u.uGlow.value = 0.2;
    const inp = neutralInput();
    inp.up = { x: x!, y: 7, z: z! };
    group.add(mesh.mesh);
    const fk = new Kit().add(box(0.9, 0.7, 0.9, 0.12), 0x2a2e36, { at: [x!, 0.35, z!] });
    group.add(fk.build());
    return { tube, mesh, inp };
  });
  let acc = 0;
  const spots: CarSpot[] = [{ kind: 'hatch', x: -12.8, z: -4.6, yaw: -0.4, color: 0xff3b1f }, { kind: 'pickup', x: 13.6, z: -4.4, yaw: Math.PI + 0.4, color: 0xffc91f }];
  const cars = new CarPark(spots);
  group.add(cars.group);
  const boxes: Box[] = spots.map((c, i) => ({ x: c.x, z: c.z, yaw: c.yaw, car: i, ...CAR_SIZE(c.kind) }));
  boxes.push({ x: 8.6, z: -7.4, hx: 2.3, hz: 1.05, h: 3, yaw: -0.3 }, { x: 0, z: -13, hx: 5.5, hz: 2, h: 1.1, yaw: 0 });
  return {
    id: 'expo', group, boxes, cars, glow: 0.16, dust: 0xe0cda4,
    update(dt, t) {
      setSway(t);
      cars.update(dt, t);
      wheel.rotation.z = t * 0.12;
      cabins.forEach((c, i) => { const a = t * 0.12 + (i / 12) * Math.PI * 2; c.position.set(20 + Math.cos(a) * 8, 10.4 + Math.sin(a) * 8, -36); });
      acc = Math.min(acc + dt, 0.05);
      while (acc >= TUBE_DT) {
        acc -= TUBE_DT;
        for (const b of kin) b.tube.step(b.inp);
      }
      for (const b of kin) b.mesh.update(dt, e.sun.position.clone().normalize().transformDirection(e.camera.matrixWorldInverse));
    },
    dispose: () => {},
  };
}

// ---------------------------------------------------------------------------------------------

function office(e: Engine): Stage {
  const group = new THREE.Group();
  light(e, {
    sky: { top: 0x24407a, mid: 0x7d9cc8, low: 0xf0c9a0, sunDir: v3(0.4, 0.16, -0.9), sun: 0xffe2b8, sunSize: 0.999, sunPower: 1, cloud: 0x6d7ea6, cloudLit: 0xf5cfae, cloudAmount: 0.5, stars: 0, floor: 0x5a6678 },
    sun: 0xfff4e2, sunPower: 2.7, sunPos: [5, 20, 10], hemi: [0xeef4ff, 0x7a8a96, 1.9], exposure: 0.92, env: 0.75, fog: [0xc9d3de, 40, 200],
  }, group, (k) => { for (let i = 0; i < 4; i++) k.add(box(3, 0.1, 14), 0xffffff, { at: [-9 + i * 6, 8.4, 0] }, 'glow', 5); });
  const map = drawn(512, 512, (g, w, h) => {
    const r = rand(8);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const odd = (x + y) % 2;
      g.fillStyle = odd ? '#4d6f86' : '#46667c';
      g.fillRect(x * 128, y * 128, 128, 128);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = ['#5c8099', '#3d5a6e', '#6a8ea6'][i % 3]!;
        if (odd) g.fillRect(x * 128 + r() * 126, y * 128 + r() * 118, 2, 9);
        else g.fillRect(x * 128 + r() * 118, y * 128 + r() * 126, 9, 2);
      }
    }
  }, [40, 40]);
  map.repeat.set(16, 15);
  const ground = makeGround(e, { size: 160, map, color: 0xffffff, roughness: 0.9, wet: 0, puddles: false });
  ground.geometry = new THREE.PlaneGeometry(64, 60);
  ground.position.z = 18;
  group.add(ground);
  e.ground = ground;
  e.reflective = false;

  const k = new Kit();
  const glow = new Kit();
  const shell = new Kit();
  const Z = -12;
  shell.add(box(60, 1.1, 0.4), 0xe9ecef, { at: [0, 0.55, Z] }).add(box(60, 1.6, 0.4), 0xe9ecef, { at: [0, 9.1, Z] });
  for (let i = 0; i <= 12; i++) shell.add(box(i % 3 === 0 ? 0.9 : 0.16, 8.2, 0.42), i % 3 === 0 ? 0xe9ecef : 0x4a525e, { at: [-24 + i * 4, 4.6, Z] });
  shell.add(box(60, 0.12, 0.3), 0x4a525e, { at: [0, 4.9, Z] });
  shell.add(box(60, 0.2, 40), 0xdfe4e8, { at: [0, 9.6, 4] });
  for (let x = -4; x <= 4; x++) for (let z = 0; z < 4; z++) glow.add(box(2.6, 0.06, 1), 0xf6fbff, { at: [x * 5, 9.46, -9 + z * 4.4] }, 'glow', 2.2);
  group.add(shell.build({ shadow: false }));

  // cubicle farm
  const cube = (x: number, z: number, c: number, seed: number) => {
    const r = rand(seed * 31 + 3);
    k.add(box(2.7, 1.35, 0.09, 0.03), c, { at: [x, 0.7, z + 1.1] }).add(box(2.72, 0.05, 0.11), 0xd5dade, { at: [x, 1.4, z + 1.1] });
    for (const s of [-1, 1]) k.add(box(0.09, 1.35, 2.2, 0.03), c, { at: [x + s * 1.35, 0.7, z] }).add(box(0.11, 0.05, 2.22), 0xd5dade, { at: [x + s * 1.35, 1.4, z] });
    k.add(box(2.5, 0.06, 0.8), 0xe8dfcf, { at: [x, 0.76, z + 0.62] });
    k.add(box(0.72, 0.46, 0.05, 0.02), 0x1b1e24, { at: [x - 0.3, 1.2, z + 0.75], rot: [0, 0.25, 0] }).add(box(0.1, 0.2, 0.08), 0x1b1e24, { at: [x - 0.3, 0.88, z + 0.75] });
    glow.add(box(0.64, 0.38, 0.01), [0x6fc7ff, 0xa9e08a, 0xffd27a][seed % 3]!, { at: [x - 0.3, 1.2, z + 0.715], rot: [0, 0.25, 0] }, 'glow', 1.2);
    k.add(cyl(0.05, 0.045, 0.12, 12), [0xff3b1f, 0xffc91f, 0x16b8a6][seed % 3]!, { at: [x + 0.5, 0.85, z + 0.6] });
    for (let i = 0; i < 4; i++) k.add(box(0.2, 0.2, 0.012), [0xffe14a, 0xff9ab8, 0x9be7ff, 0xc4f27a][i]!, { at: [x - 0.9 + r() * 1.8, 0.95 + r() * 0.3, z + 1.155], rot: [0, 0, (r() - 0.5) * 0.4] });
    k.add(officeChairPlain(), 0x2b323c, { at: [x + 0.2, 0, z - 0.25], rot: [0, r() * 2, 0] });
  };
  [-14.6, -11.8, -9, -6.2, 0, 6.2, 9, 11.8, 14.6].forEach((x, i) => cube(x, -6.6, [0x7f9db0, 0x8fb0a4, 0xb0a58f][i % 3]!, i + 1));
  [-14.6, -11.8, -9, -6.2, 0, 6.2, 9, 11.8, 14.6].forEach((x, i) => cube(x, -9.6, [0x8fb0a4, 0xb0a58f, 0x7f9db0][i % 3]!, i + 12));
  // copier, water cooler, plants
  k.add(box(1.2, 1.05, 0.8, 0.06), 0xe4e7ea, { at: [-9.6, 0.52, -3.4], rot: [0, 0.5, 0] }).add(box(1.24, 0.12, 0.84, 0.04), 0x4a525e, { at: [-9.6, 1.1, -3.4], rot: [0, 0.5, 0] }).add(box(0.5, 0.04, 0.36), 0xffffff, { at: [-9.1, 0.8, -2.9], rot: [0, 0.5, 0] });
  k.add(box(0.42, 1.05, 0.42, 0.04), 0xf2f4f6, { at: [9.4, 0.52, -3.3] }).add(cyl(0.2, 0.2, 0.55, 16), 0x7cc6ef, { at: [9.4, 1.35, -3.3] }, 'gloss');
  for (const [x, z] of [[-7.7, -4.2], [7.7, -4.2], [-10.8, -3], [10.8, -3.4]] as const) plant(k, x, z, 1.3);
  group.add(k.build(), glow.build());

  const poster = (title: string, sub: string, hue: string, x: number, art: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const s = sign({ w: 2.5, h: 3.2, px: 130, draw: (g, w, h) => {
      g.fillStyle = '#0c0d10';
      g.fillRect(0, 0, w, h);
      g.save();
      g.beginPath();
      g.rect(w * 0.08, h * 0.06, w * 0.84, h * 0.6);
      g.clip();
      g.fillStyle = hue;
      g.fillRect(0, 0, w, h);
      art(g, w, h * 0.66);
      g.restore();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      fitText(g, title, w / 2, h * 0.76, w * 0.84, h * 0.11);
      g.fillStyle = '#b9c0ca';
      fitText(g, sub, w / 2, h * 0.88, w * 0.84, h * 0.06, BODY_FONT, '600');
    } });
    s.position.set(x, 6.6, Z + 0.45);
    group.add(s);
  };
  const eagle = (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(w / 2, h * 0.62, w * 0.2, 0, 7); g.fill(); g.fillStyle = '#23304a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-20 + i * w * 0.3, h); g.lineTo(i * w * 0.3 + w * 0.1, h * (0.5 + (i % 2) * 0.14)); g.lineTo(i * w * 0.3 + w * 0.3, h); g.fill(); } };
  poster('SYNERGY', 'Nobody knows. Do not ask.', '#e07a4a', -12, eagle);
  poster('TEAMWORK', 'So it is never one person’s fault.', '#4a90b8', 12, (g, w, h) => { for (let i = 0; i < 5; i++) { g.fillStyle = ['#fff', '#ffc91f', '#ff3b1f'][i % 3]!; g.fillRect(w * (0.16 + i * 0.14), h * (0.72 - i * 0.1), w * 0.1, h); } });
  const wall = sign({ w: 8, h: 1.05, glow: 1.05, px: 100, draw: (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ff3b1f'; fitText(g, 'DALECORP REGIONAL', w / 2, h * 0.5, w * 0.96, h * 0.8); } });
  wall.position.set(0, 8.2, Z + 0.5);
  const banner = sign({ w: 6.4, h: 1, px: 130, draw: (g, w, h) => {
    g.fillStyle = '#fff6e0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1230';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitText(g, 'HAPPY RETIREMENT, MORALE!', w / 2, h * 0.52, w * 0.92, h * 0.62);
  } });
  banner.position.set(0, 6.6, Z + 1.6);
  group.add(wall, banner);
  const r = rand(23);
  group.add(towers(Array.from({ length: 40 }, (_, i) => ({ x: -90 + i * 4.6, z: -45 - r() * 40, w: 5 + r() * 4, h: 26 + r() * 40, d: 6, y: -34 })), { wall: '#8b9cb4', lit: ['#ffe9b0', '#fff', '#ffcf7a'], on: 0.4, glow: 0.55 }));
  const boxes: Box[] = [];
  for (const x of [-14.6, -11.8, -9, -6.2, 0, 6.2, 9, 11.8, 14.6]) boxes.push({ x, z: -8, hx: 1.4, hz: 2.6, h: 1.3, yaw: 0 });
  return { id: 'office', group, boxes, cars: null, glow: 0.2, dust: 0xbfc9d2, update: () => {}, dispose: () => {} };
}
const officeChairPlain = () => { const g = officeChair(); g.deleteAttribute('slot'); return g; };

// ---------------------------------------------------------------------------------------------

function roof(e: Engine): Stage {
  const group = new THREE.Group();
  light(e, {
    sky: { top: 0x050a22, mid: 0x14204e, low: 0x5a3a78, sunDir: v3(0.42, 0.34, -0.84), sun: 0xdfe8ff, sunSize: 0.9982, sunPower: 0.55, cloud: 0x10183a, cloudLit: 0x4a4a86, cloudAmount: 0.46, stars: 1.4, floor: 0x0a0d1e },
    sun: 0xbfd0ff, sunPower: 2.6, sunPos: [9, 16, 11], hemi: [0x6a7ae0, 0x8a3a5a, 1.5], exposure: 1.18, env: 1, fog: [0x1a1c44, 60, 260],
  }, group, (k) => { k.add(box(24, 5, 1), 0xff3b5f, { at: [0, 8, -20] }, 'glow', 3).add(box(10, 1, 10), 0xffffff, { at: [8, 16, 8] }, 'glow', 3).add(box(1, 6, 20), 0x2fd8c8, { at: [-20, 6, 0] }, 'glow', 1.4); });
  const ground = makeGround(e, { size: 200, color: 0x3b3f52, roughness: 0.7, wet: 1, puddles: true });
  // only the roof itself: the city shows past its edge
  ground.geometry = new THREE.PlaneGeometry(44, 60);
  ground.position.z = 14;
  group.add(ground);
  e.ground = ground;
  e.reflective = true;
  const k = new Kit();
  const glow = new Kit();
  k.add(new THREE.RingGeometry(7.4, 7.8, 72), 0xffd23a, { at: [0, 0.014, 0.6], rot: [-Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) k.add(plane(0.7, 5), 0xf2f4f8, { at: [s * 1.7, 0.012, 0.6], rot: [-Math.PI / 2, 0, 0] });
  k.add(plane(2.8, 0.7), 0xf2f4f8, { at: [0, 0.013, 0.6], rot: [-Math.PI / 2, 0, 0] });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; glow.add(cyl(0.09, 0.12, 0.09, 10), 0x4affc0, { at: [Math.cos(a) * 8.2, 0.05, 0.6 + Math.sin(a) * 8.2] }, 'glow', 2.4); }
  k.add(box(44, 1, 0.5), 0x565b72, { at: [0, 0.5, -15.8] }).add(box(44.2, 0.12, 0.7), 0x7a80a0, { at: [0, 1.04, -15.8] });
  for (const s of [-1, 1]) k.add(box(0.5, 1, 34), 0x565b72, { at: [s * 21.8, 0.5, 1] });
  // rooftop machinery
  const unit = (x: number, z: number, w: number, h: number, d: number) => {
    k.add(box(w, h, d, 0.06), 0x8a90a8, { at: [x, h / 2 + 0.15, z] }, 'metal');
    k.add(cyl(d * 0.34, d * 0.34, 0.2, 24), 0x23263a, { at: [x, h + 0.2, z] });
    for (let i = 0; i < 7; i++) k.add(box(w * 0.9, 0.05, 0.03), 0x3a3f58, { at: [x, 0.35 + (i * (h - 0.3)) / 7, z + d / 2 + 0.01] });
  };
  unit(-10.6, -7.2, 3, 1.7, 2.2);
  unit(-14.4, -6.4, 2.6, 2.3, 2);
  unit(10.8, -7.4, 2.8, 1.9, 2.2);
  unit(14.6, -8, 3, 1.4, 2.4);
  k.add(cyl(1.5, 1.5, 3, 24), 0x7a4a3a, { at: [15.8, 3, -12.2] }).add(cyl(0.05, 1.7, 1.1, 24), 0x5a342a, { at: [15.8, 5, -12.2] });
  for (let i = 0; i < 4; i++) k.add(box(0.14, 1.7, 0.14), 0x3a3f58, { at: [15.8 + (i % 2 ? 1 : -1), 0.8, -12.2 + (i < 2 ? 1 : -1)] });
  k.add(cyl(0.05, 0.12, 11, 8), 0xc9ced6, { at: [-16.6, 5.5, -12.4] }, 'metal');
  for (let i = 0; i < 9; i++) k.add(box(0.16, 4.4, 0.16), 0x3a3f58, { at: [-10 + i * 2.5, 2.2, -14.2] }, 'metal').add(box(2.5, 0.1, 0.1), 0x3a3f58, { at: [-8.8 + Math.min(i, 7) * 2.5, 3.4, -14.2], rot: [0, 0, i % 2 ? 0.6 : -0.6] }, 'metal');
  group.add(k.build(), glow.build());
  const neonSign = sign({ w: 15, h: 3, glow: 1.5, px: 110, draw: (g, w, h) => neon(g, 'DALECORP', w / 2, h * 0.54, h * 0.95, w * 0.94, '#ff5a80', '#6a0f2c') });
  neonSign.position.set(0, 7.3, -14.1);
  group.add(neonSign);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial());
  beacon.position.set(-16.6, 11.1, -12.4);
  group.add(beacon);

  const r = rand(61);
  const list = [];
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 34; i++) {
    const a = -1.45 + (i / 33) * 2.9;
    const d = 42 + ring * 30 + r() * 14;
    list.push({ x: Math.sin(a) * d * 1.1, z: -Math.cos(a) * d, w: 5 + r() * 7, d: 5 + r() * 7, h: 44 + r() * r() * 46 + ring * 7, y: -52 });
  }
  group.add(towers(list, { wall: '#141a38', lit: ['#ffd98a', '#fff1cf', '#9fd4ff', '#ff9ab0'], on: 0.42, glow: 1.5 }));

  // the company helicopter
  const heli = new THREE.Group();
  const hk = new Kit();
  hk.add(ball(1.2, 20, 14), 0x1d2440, { scale: [1.5, 1, 1] }, 'gloss').add(ball(0.92, 18, 12), 0x7fd4e8, { at: [0.75, 0.12, 0], scale: [1.25, 0.95, 1] }, 'gloss').add(cyl(0.14, 0.34, 4, 10), 0x1d2440, { at: [-3.2, 0.25, 0], rot: [0, 0, Math.PI / 2] }, 'gloss').add(box(0.6, 1.2, 0.08), 0xff2f5e, { at: [-5, 0.8, 0], rot: [0, 0, 0.3] }, 'gloss').add(cyl(0.1, 0.1, 0.6, 8), 0x888888, { at: [0, 1.35, 0] });
  for (const s of [-1, 1]) hk.add(cyl(0.05, 0.05, 3, 6), 0xc9ced6, { at: [0, -1.4, s * 0.7], rot: [0, 0, Math.PI / 2] }).add(cyl(0.04, 0.04, 0.7, 6), 0xc9ced6, { at: [0.6, -1.1, s * 0.6] }).add(cyl(0.04, 0.04, 0.7, 6), 0xc9ced6, { at: [-0.6, -1.1, s * 0.6] });
  heli.add(hk.build({ shadow: false }));
  const rotor = new THREE.Group();
  rotor.add(new Kit().add(box(8.4, 0.05, 0.24), 0x2a2e3a).add(box(0.24, 0.05, 8.4), 0x2a2e3a).build({ shadow: false }));
  rotor.position.y = 1.66;
  heli.add(rotor);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3.4, 18, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.055, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
  beam.layers.set(1);
  group.add(heli, beam);
  const boxes: Box[] = [{ x: -10.6, z: -7.2, hx: 1.5, hz: 1.1, h: 1.9, yaw: 0 }, { x: 10.8, z: -7.4, hx: 1.4, hz: 1.1, h: 2.1, yaw: 0 }, { x: -14.4, z: -6.4, hx: 1.3, hz: 1, h: 2.4, yaw: 0 }];
  const tip = v3(0, 0, 0);
  const foot = v3(0, 0, 0);
  return {
    id: 'roof', group, boxes, cars: null, glow: 0.5, dust: 0x7a80a0,
    update(dt, t) {
      const a = t * 0.16 + 2;
      heli.position.set(Math.cos(a) * 12, 10.4 + Math.sin(t * 0.7) * 0.5, -21 + Math.sin(a) * 4);
      heli.rotation.set(0, Math.cos(a) > 0 ? 0.3 : -0.3, Math.sin(t * 0.8) * 0.06);
      rotor.rotation.y += dt * 34;
      tip.copy(heli.position).add(v3(0.6, -1, 0));
      foot.set(Math.sin(t * 0.5) * 7, 0, -9 + Math.cos(t * 0.37) * 3);
      beam.position.copy(tip).add(foot).multiplyScalar(0.5);
      beam.quaternion.setFromUnitVectors(v3(0, 1, 0), tip.clone().sub(foot).normalize());
      beam.scale.set(1, tip.distanceTo(foot) / 18, 1);
      (beacon.material as THREE.MeshBasicMaterial).color.setRGB(Math.sin(t * 3) > 0.3 ? 5 : 0.3, 0.05, 0.05);
      (neonSign.material as THREE.MeshBasicMaterial).color.setScalar(Math.sin(t * 23) > 0.99 ? 0.6 : 1.5);
    },
    dispose: () => {},
  };
}

// ---------------------------------------------------------------------------------------------

function boardroom(e: Engine): Stage {
  const group = new THREE.Group();
  light(e, {
    sky: { top: 0x1c3a8a, mid: 0xc85a7c, low: 0xff9a4e, sunDir: v3(-0.12, 0.13, -0.98), sun: 0xffe6b8, sunSize: 0.9978, sunPower: 1.4, cloud: 0x8a4a78, cloudLit: 0xffb088, cloudAmount: 0.5, stars: 0, floor: 0xd87a6a },
    sun: 0xffe2b4, sunPower: 3.0, sunPos: [-9, 17, 12], hemi: [0xffd9c0, 0x5a2a2a, 1.25], exposure: 1.0, env: 0.95, fog: [0xf0b898, 70, 260],
  }, group, (k) => { k.add(box(30, 10, 1), 0xffc488, { at: [0, 6, -22] }, 'glow', 2.4).add(box(12, 1, 8), 0xfff0d8, { at: [0, 13, 6] }, 'glow', 3.5); });
  const map = drawn(1024, 1024, (g, w, h) => {
    const r = rand(9);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      const dark = (x + y) % 2 === 0;
      g.save();
      g.beginPath();
      g.rect(x * 512, y * 512, 512, 512);
      g.clip();
      g.fillStyle = dark ? '#1c1614' : '#4a1c1a';
      g.fillRect(x * 512, y * 512, 512, 512);
      g.strokeStyle = dark ? 'rgba(214,170,110,.28)' : 'rgba(255,190,160,.2)';
      for (let i = 0; i < 9; i++) {
        g.lineWidth = 0.6 + r() * 2.4;
        g.beginPath();
        let px = x * 512 + r() * 512;
        let py = y * 512 + r() * 512;
        g.moveTo(px, py);
        for (let j = 0; j < 9; j++) g.lineTo((px += (r() - 0.35) * 110), (py += (r() - 0.4) * 110));
        g.stroke();
      }
      g.restore();
    }
  }, [30, 30]);
  const ground = makeGround(e, { size: 120, map, color: 0xffffff, roughness: 0.22, wet: 0.8, puddles: false });
  ground.geometry = new THREE.PlaneGeometry(64, 60);
  ground.position.z = 15;
  map.repeat.set(16, 15);
  group.add(ground);
  e.ground = ground;
  e.reflective = true;
  const k = new Kit();
  const glow = new Kit();
  const shell = new Kit();
  const Z = -13;
  // colonnade in front of tall windows
  for (let i = -4; i <= 4; i++) {
    const x = i * 5.6;
    k.add(cyl(0.48, 0.52, 9.4, 24), 0x3a1512, { at: [x, 4.9, Z + 1.4] }, 'gloss');
    for (const y of [0.35, 9.3]) k.add(cyl(0.72, 0.72, 0.3, 24), 0xe0a83a, { at: [x, y, Z + 1.4] }, 'metal').add(cyl(0.6, 0.6, 0.2, 24), 0xe0a83a, { at: [x, y + (y < 1 ? 0.24 : -0.24), Z + 1.4] }, 'metal');
    k.add(box(0.7, 0.24, 0.7), 0xe0a83a, { at: [x, 0.12, Z + 1.4] }, 'metal');
  }
  for (let i = 0; i <= 28; i++) shell.add(box(i % 4 === 0 ? 0.3 : 0.08, 9.6, 0.14), 0x2a1210, { at: [-28 + i * 2, 5, Z] });
  for (const y of [3.4, 6.6]) shell.add(box(58, 0.1, 0.14), 0x2a1210, { at: [0, y, Z] });
  shell.add(box(58, 0.5, 0.4), 0x2a1210, { at: [0, 0.25, Z] }).add(box(62, 1.4, 2.6), 0x2a100e, { at: [0, 10.3, Z + 1.2] }).add(box(62, 0.16, 2.8), 0xe0a83a, { at: [0, 9.6, Z + 1.2] }, 'metal');
  shell.add(box(62, 0.4, 34), 0x2a100e, { at: [0, 11.4, 2] });
  // the longest table money can buy
  k.add(box(17, 0.18, 2.2, 0.08), 0x5a2414, { at: [-1.5, 0.98, -6.8] }, 'gloss').add(box(17.1, 0.05, 2.3), 0xe0a83a, { at: [-1.5, 0.87, -6.8] }, 'metal');
  for (let i = 0; i < 4; i++) k.add(box(0.5, 0.85, 1.2, 0.08), 0x3a1512, { at: [-8.8 + i * 4.9, 0.43, -6.8] }, 'gloss');
  for (let i = 0; i < 8; i++) {
    if (i === 3 || i === 5) continue;
    k.add(officeChairPlain(), 0x4a1c14, { at: [-8.8 + i * 2.1, 0, -8.6], rot: [0, 0.1 * (i % 3) - 0.1, 0] });
    k.add(box(0.36, 0.02, 0.48), 0xfff8e8, { at: [-8.8 + i * 2.1, 1.09, -7.2] }).add(cyl(0.05, 0.04, 0.16, 10), 0xcfe8f2, { at: [-8.4 + i * 2.1, 1.15, -7.2] }, 'gloss');
  }
  // a runner and a dais for the big chair
  k.add(box(26, 0.02, 3.6), 0x9c1420, { at: [0, 0.012, 1.6] }).add(box(26, 0.022, 0.14), 0xe0a83a, { at: [0, 0.014, 3.3] }, 'metal').add(box(26, 0.022, 0.14), 0xe0a83a, { at: [0, 0.014, -0.1] }, 'metal');
  k.add(cyl(1.9, 2.05, 0.14, 40), 0x3a1512, { at: [5.7, 0.07, -0.9] }, 'gloss').add(cyl(1.92, 1.92, 0.05, 40), 0xe0a83a, { at: [5.7, 0.15, -0.9] }, 'metal');
  // chandeliers
  for (const x of [-9, 9]) {
    k.add(cyl(0.04, 0.04, 2, 6), 0xe0a83a, { at: [x, 10, -5] }, 'metal').add(new THREE.TorusGeometry(1.4, 0.07, 8, 36), 0xe0a83a, { at: [x, 8.6, -5], rot: [Math.PI / 2, 0, 0] }, 'metal').add(new THREE.TorusGeometry(0.8, 0.06, 8, 28), 0xe0a83a, { at: [x, 9.1, -5], rot: [Math.PI / 2, 0, 0] }, 'metal');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; glow.add(ball(0.11, 10, 8), 0xffe2a0, { at: [x + Math.cos(a) * 1.4, 8.76, -5 + Math.sin(a) * 1.4] }, 'glow', 3); }
  }
  for (const [x, z] of [[-11, -3.6], [11.4, -4.4]] as const) plant(k, x, z, 1.7);
  group.add(shell.build({ shadow: false }), k.build(), glow.build());
  // the weather is something that happens to other people, further down
  const cr = rand(41);
  const cloud = new Kit();
  for (let i = 0; i < 150; i++) {
    const s = 3 + cr() * 6;
    const z = -34 - cr() * 60;
    cloud.add(ball(s, 12, 9), [0xffc9a8, 0xf7a894, 0xffdcc0, 0xe78f92][i % 4]!, { at: [(cr() - 0.5) * 150, -4.5 - s * 0.4 + cr() * 2.6 + (z + 94) * -0.02, z], scale: [1.7, 0.62, 1] });
  }
  group.add(cloud.build({ shadow: false, receive: false }));
  // founders' portraits: every one of them suspiciously tube-shaped
  const portrait = (x: number, name: string, c: string, tie: string, mood: number) => {
    const s = sign({ w: 2, h: 2.7, px: 150, draw: (g, w, h) => {
      g.fillStyle = '#d9a23a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#7a5214';
      g.fillRect(w * 0.05, h * 0.04, w * 0.9, h * 0.92);
      g.fillStyle = '#2c3a34';
      g.fillRect(w * 0.09, h * 0.07, w * 0.82, h * 0.72);
      g.fillStyle = '#14141c';
      g.beginPath();
      g.roundRect(w * 0.31, h * 0.44, w * 0.38, h * 0.4, 20);
      g.fill();
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(w * 0.32, h * 0.16, w * 0.36, h * 0.32, [w * 0.16, w * 0.16, 8, 8]);
      g.fill();
      g.fillStyle = tie;
      g.fillRect(w * 0.47, h * 0.48, w * 0.06, h * 0.26);
      for (const q of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(w * (0.5 + q * 0.08), h * 0.28, w * 0.06, h * 0.045, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(w * (0.5 + q * 0.075), h * 0.285, w * 0.026, 0, 7); g.fill(); }
      g.strokeStyle = '#111';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(w * 0.5, h * (mood > 0 ? 0.35 : 0.42), w * 0.09, mood > 0 ? 0.3 : Math.PI + 0.3, mood > 0 ? Math.PI - 0.3 : -0.3);
      g.stroke();
      g.fillStyle = '#7a5214';
      g.fillRect(w * 0.09, h * 0.79, w * 0.82, h * 0.15);
      g.fillStyle = '#ffe9b0';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      fitText(g, name, w / 2, h * 0.865, w * 0.76, h * 0.07, BODY_FONT, '700');
    } });
    s.position.set(x, 5.6, Z + 2.2);
    group.add(s);
  };
  portrait(-8.4, 'DALE I (1974)', '#e8b23a', '#a01c1c', -1);
  portrait(-2.8, 'DALE II (UNPLUGGED)', '#5a9ac8', '#e0a83a', 1);
  portrait(2.8, 'DALE III (LEAKED)', '#c86a8a', '#2a6a4a', -1);
  portrait(8.4, 'THE CHAIRMAN', '#eda884', '#e0a83a', -1);
  const crest = sign({ w: 12, h: 1.1, glow: 1.1, px: 110, draw: (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffcf6a'; fitText(g, 'DALE GLOBAL HOLDINGS', w / 2, h * 0.54, w * 0.96, h * 0.86); } });
  crest.position.set(0, 10.3, Z + 2.55);
  group.add(crest);
  const boxes: Box[] = [{ x: -1.5, z: -6.8, hx: 8.5, hz: 1.1, h: 1.07, yaw: 0 }];
  return { id: 'boardroom', group, boxes, cars: null, glow: 0.34, dust: 0xe8c8a0, update: () => {}, dispose: () => {} };
}

export function buildPlace(id: PlaceId, e: Engine): Stage {
  return { lot, expo, office, roof, boardroom }[id](e);
}
