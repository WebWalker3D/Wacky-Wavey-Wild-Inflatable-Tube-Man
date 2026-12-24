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

export type Quality = 'low' | 'medium' | 'high';

/** Renderer, camera, light rig and the mirrored pass that makes wet ground reflect. */
export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.3, 400);
  readonly sun = new THREE.DirectionalLight(0xffffff, 3);
  readonly hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  readonly pmrem: THREE.PMREMGenerator;
  quality: Quality = 'high';
  private readonly mirrorCam = new THREE.PerspectiveCamera();
  private mirror: THREE.WebGLRenderTarget | null = null;
  readonly mirrorUniforms = {
    uMirror: { value: null as THREE.Texture | null },
    uMirrorMat: { value: new THREE.Matrix4() },
    uMirrorOn: { value: 0 },
  };
  /** Set by the current place: the ground that should not appear in its own reflection. */
  ground: THREE.Object3D | null = null;
  reflective = false;
  width = 1;
  height = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = false;
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const s = this.sun.shadow;
    s.mapSize.set(2048, 2048);
    s.camera.left = -14;
    s.camera.right = 14;
    s.camera.top = 12;
    s.camera.bottom = -12;
    s.camera.near = 1;
    s.camera.far = 70;
    s.bias = -0.0004;
    s.normalBias = 0.03;
    this.sun.castShadow = true;
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.camera.layers.enable(1);
  }

  setQuality(q: Quality): void {
    this.quality = q;
    this.sun.castShadow = q !== 'low';
    const size = q === 'high' ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.resize();
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.width = w;
    this.height = h;
    // only Low, meant for machines that cannot cope otherwise, renders below native sharpness
    const cap = this.quality === 'high' ? 1.5 : this.quality === 'medium' ? 1 : 0.8;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.mirror?.dispose();
    this.mirror = null;
    if (this.quality === 'high') {
      const k = 0.45;
      const pr = this.renderer.getPixelRatio();
      this.mirror = new THREE.WebGLRenderTarget(Math.max(2, Math.round(w * pr * k)), Math.max(2, Math.round(h * pr * k)), { type: THREE.HalfFloatType });
      this.mirrorUniforms.uMirror.value = this.mirror.texture;
    }
  }

  /** Mirror the camera through y = 0 and clip everything below it. */
  private renderMirror(): void {
    const { camera, mirrorCam: m } = this;
    const pos = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    m.position.set(pos.x, -pos.y, pos.z);
    m.up.set(up.x, -up.y, up.z);
    m.lookAt(pos.x + dir.x, -(pos.y + dir.y), pos.z + dir.z);
    m.near = camera.near;
    m.far = camera.far;
    m.updateMatrixWorld();
    m.projectionMatrix.copy(camera.projectionMatrix);
    const tm = this.mirrorUniforms.uMirrorMat.value;
    tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    tm.multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    // oblique near plane so nothing under the ground leaks in
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02).applyMatrix4(m.matrixWorldInverse);
    const c = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = m.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(c.x) + e[8]!) / e[0]!, (Math.sign(c.y) + e[9]!) / e[5]!, -1, (1 + e[10]!) / e[14]!);
    c.multiplyScalar(2 / c.dot(q));
    e[2] = c.x;
    e[6] = c.y;
    e[10] = c.z + 1;
    e[14] = c.w;
    const g = this.ground;
    if (g) g.visible = false;
    this.renderer.setRenderTarget(this.mirror);
    this.renderer.clear();
    this.renderer.render(this.scene, m);
    this.renderer.setRenderTarget(null);
    if (g) g.visible = true;
  }

  render(): void {
    this.renderer.info.reset();
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.renderer.shadowMap.needsUpdate = true;
    const on = this.reflective && this.mirror !== null;
    this.mirrorUniforms.uMirrorOn.value = on ? 1 : 0;
    if (on) this.renderMirror();
    this.renderer.render(this.scene, this.camera);
  }

  /** Bake what shiny things should reflect. */
  bakeEnv(env: THREE.Scene, intensity: number): void {
    const old = this.scene.environment;
    this.scene.environment = this.pmrem.fromScene(env, 0.02, 0.1, 400).texture;
    this.scene.environmentIntensity = intensity;
    old?.dispose();
  }
}

export interface GroundOpts {
  size: number;
  map?: THREE.Texture;
  color: THREE.ColorRepresentation;
  roughness: number;
  /** 0 dry … 1 mirror. */
  wet: number;
  /** true: scattered puddles. false: evenly polished. */
  puddles: boolean;
}

export function makeGround(e: Engine, o: GroundOpts): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({ color: o.color, map: o.map ?? null, roughness: o.roughness, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, e.mirrorUniforms, { uWet: { value: o.wet }, uPud: { value: o.puddles ? 1 : 0 } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec4 vM; uniform mat4 uMirrorMat;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp4 = modelMatrix * vec4(transformed, 1.0); vW = wp4.xyz; vM = uMirrorMat * wp4;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vW; varying vec4 vM; uniform sampler2D uMirror; uniform float uMirrorOn, uWet, uPud;
float gh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y); }
float wetMask(){ if (uPud < 0.5) return 1.0; float n = gn(vW.xz * 0.42) * 0.62 + gn(vW.xz * 1.3 + 7.0) * 0.28 + gn(vW.xz * 4.1) * 0.1; float far = length(vW.xz); n += 0.16 * (1.0 - smoothstep(2.5, 6.5, far)); return mix(0.3, 1.0, smoothstep(0.47, 0.56, n)) * (1.0 - 0.94 * smoothstep(9.0, 26.0, far)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float wetM = wetMask() * uWet;
float grain = gn(vW.xz * 34.0) * 0.6 + gn(vW.xz * 90.0) * 0.4;
if (uPud > 0.5) { diffuseColor.rgb *= (0.86 + 0.28 * grain) * (1.0 - 0.42 * wetM); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, wetM * 0.8);')
      .replace('#include <opaque_fragment>', `
if (uMirrorOn > 0.5) {
  vec2 muv = vM.xy / vM.w;
  float rough = uPud * (1.0 - smoothstep(0.35, 0.95, wetM));
  muv += (vec2(gn(vW.xz * 9.0), gn(vW.xz * 9.0 + 31.0)) - 0.5) * (0.004 + 0.022 * rough);
  vec3 mc = texture2D(uMirror, muv).rgb;
  float fr = 0.05 + 0.95 * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.2);
  outgoingLight = mix(outgoingLight, mc, clamp(wetM * (0.16 + fr * 1.1), 0.0, 0.92));
}
#include <opaque_fragment>`);
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.size, o.size), mat);
  m.rotation.x = -Math.PI / 2;
  // its shader is the dearest one, so let everything standing on it hide it first
  m.renderOrder = 5;
  m.receiveShadow = true;
  return m;
}
