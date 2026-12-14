// Flight scenes: every sky has its classic look plus two more places, each with its own colours,
// scenery and things floating in the air. A flight picks one, so the same sky rarely looks the same twice.
// Scenes are only looks: species, hazards and scores still come from the sky (Biome).
import * as THREE from 'three'
import { G, part, merge, dotTexture } from '../gfx/toon'
import { PROPS } from './biomeKit'
import { treeParts, presentParts, snowmanParts } from '../gfx/xmas'

export interface Ambient {
  /** fall: petals, snow, rain · rise: seeds, bubbles · float: fireflies, dust, sparkles */
  kind: 'fall' | 'rise' | 'float'
  colors: string[]; size: number; n: number
  /** vertical speed (units/s) */
  speed?: number
  glow?: boolean
}
export interface Scene {
  id: string
  /** the sky (Biome id) it belongs to */
  sky: string
  /** sky and cloud-sea colours, mixed into the sky's own (time of day still shows) */
  top?: string; hor?: string; sea?: string
  fog?: number
  /** scenery islets drifting past */
  props: string[]
  amb?: Ambient
  /** bigger sun / moon disc */
  sun?: number
  /** coloured clouds of light high in the sky (nebula) */
  nebula?: string
}

// ---------------------------------------------------------------- scenery shapes
const halfBall = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2)
const islet = (top: string, side: string, extra: THREE.BufferGeometry[]) => merge([
  part(new THREE.CylinderGeometry(2.2, 2.4, 0.6, 9), top),
  part(new THREE.ConeGeometry(2.3, 3, 8), side, { p: [0, -1.8, 0], r: [Math.PI, 0, 0] }),
  ...extra,
])
const stripes = (n: number, a: string, b: string, r: number, h: number, y0 = 0) =>
  Array.from({ length: n }, (_, i) => part(G.cyl, i % 2 ? b : a, { p: [0, y0 + (i + 0.5) * (h / n), 0], s: [r * (1 - i * 0.03), h / n, r * (1 - i * 0.03)] }))

const SHAPES: Record<string, () => THREE.BufferGeometry> = {
  windmill: () => islet('#8fd67a', '#a8825f', [
    part(G.cyl, '#fff4e0', { p: [0, 1.6, 0], s: [0.55, 3, 0.55] }),
    part(G.cone, '#d8584a', { p: [0, 3.4, 0], s: [0.75, 0.8, 0.75] }),
    part(G.box, '#7ab8ff', { p: [0, 1.4, 0.5], s: [0.3, 0.45, 0.1] }),
    part(G.ball0, '#8a5a3c', { p: [0, 2.7, 0.62], s: 0.16 }),
    ...[0, 1, 2, 3].map((i) => part(G.box, '#f5ead0', { p: [Math.cos(i * Math.PI / 2 + 0.4) * 0.9, 2.7 + Math.sin(i * Math.PI / 2 + 0.4) * 0.9, 0.7], s: [1.7, 0.32, 0.05], r: [0, 0, i * Math.PI / 2 + 0.4] })),
    part(G.ball1, '#ffd23f', { p: [1.3, 0.45, 0.6], s: 0.18 }), part(G.ball1, '#ff9db5', { p: [-1.2, 0.45, -0.5], s: 0.18 }),
  ]),
  haybales: () => islet('#c8e07a', '#a8825f', [
    ...[[-0.9, 0.3], [0.7, -0.4], [0.2, 0.9]].map(([x, z]) => part(G.cyl, '#f2d27a', { p: [x, 0.65, z], s: [0.5, 0.75, 0.5], r: [Math.PI / 2, 0, x] })),
    part(G.cyl, '#8a5a3c', { p: [-0.2, 0.9, -1.1], s: [0.06, 1.3, 0.06] }), part(G.box, '#ff8a70', { p: [-0.2, 1.3, -1.1], s: [0.8, 0.08, 0.08] }),
    part(G.ball1, '#f5d6a8', { p: [-0.2, 1.65, -1.1], s: 0.2 }), part(G.cone, '#e8c060', { p: [-0.2, 1.88, -1.1], s: [0.32, 0.2, 0.32] }),
  ]),
  blossom: () => islet('#9fe08a', '#b08a6a', [
    part(G.cyl, '#8a5a3c', { p: [0, 1, 0], s: [0.22, 1.8, 0.22], r: [0, 0, 0.1] }),
    part(G.cyl, '#8a5a3c', { p: [0.45, 1.6, 0], s: [0.1, 0.9, 0.1], r: [0, 0, -0.7] }),
    part(G.ball1, '#ffb3d1', { p: [0, 2.3, 0], s: [1.25, 0.9, 1.15] }),
    part(G.ball1, '#ffc9de', { p: [0.85, 2.05, 0.2], s: 0.75 }),
    part(G.ball1, '#ff9ec4', { p: [-0.75, 2.0, -0.2], s: 0.7 }),
    part(G.ball1, '#ffd8e6', { p: [0.1, 2.85, 0.3], s: 0.6 }),
    ...[[1.2, 0.6], [-1, -0.8], [0.3, 1.3]].map(([x, z]) => part(G.ball0, '#ffc9de', { p: [x, 0.34, z], s: [0.3, 0.05, 0.3] })),
  ]),
  pond: () => islet('#9fe08a', '#b08a6a', [
    part(G.cyl, '#6fc0ff', { p: [0, 0.34, 0], s: [1.6, 0.1, 1.4] }),
    ...[[-0.6, 0.3], [0.5, -0.4], [0.3, 0.6]].map(([x, z]) => part(G.cyl, '#5fbf6a', { p: [x, 0.42, z], s: [0.42, 0.05, 0.42] })),
    part(G.ball1, '#ff9ec4', { p: [0.5, 0.48, -0.4], s: 0.13 }), part(G.ball1, '#ffffff', { p: [-0.6, 0.48, 0.3], s: 0.12 }),
    part(G.box, '#c98a5a', { p: [0, 0.75, 0], s: [2.8, 0.12, 0.5] }),
    part(G.box, '#d8584a', { p: [-1.2, 1.0, 0], s: [0.14, 0.6, 0.55] }), part(G.box, '#d8584a', { p: [1.2, 1.0, 0], s: [0.14, 0.6, 0.55] }),
  ]),
  icecrystal: () => islet('#f2f8ff', '#a8c4e0', [
    part(G.octa, '#9fe8ff', { p: [0, 1.4, 0], s: [0.55, 1.6, 0.55] }),
    part(G.octa, '#c9f4ff', { p: [0.8, 0.9, 0.3], s: [0.35, 1.0, 0.35], r: [0, 0, -0.4] }),
    part(G.octa, '#7fd0f0', { p: [-0.75, 0.8, -0.2], s: [0.32, 0.9, 0.32], r: [0, 0, 0.45] }),
    part(G.octa, '#e6fbff', { p: [0.2, 0.6, 0.9], s: [0.22, 0.6, 0.22], r: [0.4, 0, 0] }),
  ]),
  iceberg: () => merge([
    part(G.cone, '#e6f8ff', { p: [0, 1.2, 0], s: [1.6, 2.6, 1.6] }),
    part(G.cone, '#ffffff', { p: [0.9, 0.7, 0.3], s: [0.9, 1.6, 0.9] }),
    part(G.cone, '#bfeaff', { p: [-0.8, 0.5, -0.2], s: [0.8, 1.3, 0.8] }),
    part(G.cone, '#9fd8f5', { p: [0, -1.4, 0], s: [1.7, 2.8, 1.7], r: [Math.PI, 0, 0] }),
  ]),
  chalet: () => islet('#f2f8ff', '#9aa6c0', [
    part(G.box, '#c98a5a', { p: [0, 0.85, 0], s: [1.4, 1.1, 1.1] }),
    part(new THREE.ConeGeometry(1, 1, 4), '#d8584a', { p: [0, 1.75, 0], s: [1.25, 0.8, 1.0], r: [0, Math.PI / 4, 0] }),
    part(new THREE.ConeGeometry(1, 1, 4), '#ffffff', { p: [0, 2.0, 0], s: [0.9, 0.35, 0.7], r: [0, Math.PI / 4, 0] }),
    part(G.box, '#fff0a0', { p: [0.35, 0.9, 0.56], s: [0.3, 0.3, 0.04] }), part(G.box, '#6a4a3a', { p: [-0.35, 0.65, 0.56], s: [0.3, 0.6, 0.04] }),
    part(G.box, '#8a8a9a', { p: [0.45, 2.0, -0.2], s: [0.2, 0.5, 0.2] }),
    part(G.cone, '#2f8a6a', { p: [-1.3, 1.0, 0.5], s: [0.5, 1.4, 0.5] }), part(G.cone, '#ffffff', { p: [-1.3, 1.6, 0.5], s: [0.22, 0.3, 0.22] }),
  ]),
  lighthouse: () => islet('#7a8a9a', '#5a6470', [
    ...stripes(5, '#ffffff', '#e85a5a', 0.5, 3, 0.3),
    part(G.cyl, '#3a3f55', { p: [0, 3.45, 0], s: [0.62, 0.1, 0.62] }),
    part(G.cyl, '#fff3a0', { p: [0, 3.75, 0], s: [0.36, 0.5, 0.36] }),
    part(G.cone, '#e85a5a', { p: [0, 4.25, 0], s: [0.5, 0.5, 0.5] }),
    part(G.ball0, '#8a96a8', { p: [1.2, 0.5, 0.4], s: [0.6, 0.4, 0.5] }), part(G.ball0, '#9aa6b8', { p: [-1.1, 0.45, -0.6], s: [0.5, 0.35, 0.5] }),
  ]),
  seastack: () => merge([
    part(G.ball0, '#7a8696', { p: [0, 0.6, 0], s: [1.3, 2.2, 1.1] }),
    part(G.ball0, '#8a96a8', { p: [1.1, 0, 0.3], s: [0.8, 1.4, 0.8] }),
    part(G.ball0, '#5fae8a', { p: [0.1, 2.6, 0], s: [0.9, 0.25, 0.8] }),
    part(G.cone, '#6a7686', { p: [0, -2.2, 0], s: [1.4, 2.4, 1.2], r: [Math.PI, 0, 0] }),
  ]),
  jelly: () => merge([
    part(halfBall, '#ff9ed8', { s: [1.2, 0.9, 1.2] }),
    part(halfBall, '#ffd0ee', { p: [0, 0.02, 0], s: [0.8, 0.6, 0.8] }),
    part(G.cyl, '#ff9ed8', { p: [0, 0, 0], s: [1.25, 0.08, 1.25] }),
    ...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * Math.PI * 2; return part(G.cyl, i % 2 ? '#ffc0e6' : '#c9a8ff', { p: [Math.cos(a) * 0.7, -0.9 - (i % 3) * 0.2, Math.sin(a) * 0.7], s: [0.05, 1.8 + (i % 3) * 0.4, 0.05], r: [Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15] }) }),
  ]),
  coral: () => islet('#3f6a9a', '#2a4a70', [
    part(G.cyl, '#ff8a70', { p: [0, 0.9, 0], s: [0.16, 1.4, 0.16] }),
    part(G.cyl, '#ff8a70', { p: [0.35, 1.2, 0], s: [0.12, 0.9, 0.12], r: [0, 0, -0.6] }),
    part(G.cyl, '#ff8a70', { p: [-0.3, 1.1, 0.1], s: [0.12, 0.8, 0.12], r: [0, 0, 0.6] }),
    part(G.ball1, '#ffb070', { p: [0, 1.65, 0], s: 0.2 }), part(G.ball1, '#ffb070', { p: [0.62, 1.55, 0], s: 0.16 }),
    part(G.ball1, '#ff9ed8', { p: [-1.0, 0.55, -0.4], s: [0.5, 0.35, 0.5] }), part(G.ball1, '#7ae0d0', { p: [1.0, 0.5, 0.6], s: [0.45, 0.3, 0.45] }),
    part(G.cone, '#5fd0a0', { p: [0.9, 0.8, -0.8], s: [0.2, 1.0, 0.2] }), part(G.cone, '#5fd0a0', { p: [1.1, 0.7, -0.6], s: [0.16, 0.8, 0.16] }),
  ]),
  mesa: () => merge([
    part(G.cyl, '#d8704a', { p: [0, 0, 0], s: [2.0, 1.2, 1.8] }),
    part(G.cyl, '#e89060', { p: [0, 1.0, 0], s: [1.85, 0.8, 1.65] }),
    part(G.cyl, '#c8603a', { p: [0, 1.8, 0], s: [1.7, 0.8, 1.5] }),
    part(G.cyl, '#f0b080', { p: [0, 2.25, 0], s: [1.65, 0.12, 1.45] }),
    part(G.cone, '#b85a3a', { p: [0, -2.3, 0], s: [2.0, 3.4, 1.8], r: [Math.PI, 0, 0] }),
    part(G.cyl, '#5fae5a', { p: [0.6, 2.7, 0.3], s: [0.14, 0.8, 0.14] }),
  ]),
  arch: () => islet('#e8a070', '#c8603a', [
    part(G.box, '#d8704a', { p: [-1.1, 1.4, 0], s: [0.7, 2.6, 0.8] }),
    part(G.box, '#d8704a', { p: [1.1, 1.4, 0], s: [0.7, 2.6, 0.8] }),
    part(G.box, '#e89060', { p: [0, 2.9, 0], s: [3.0, 0.6, 0.85] }),
    part(G.box, '#c8603a', { p: [0, 2.55, 0], s: [1.6, 0.2, 0.75] }),
  ]),
  pyramid: () => islet('#f6dfb4', '#d8b080', [
    part(new THREE.ConeGeometry(1, 1, 4), '#f0c878', { p: [0, 1.4, 0], s: [1.6, 2.2, 1.6], r: [0, Math.PI / 4, 0] }),
    part(new THREE.ConeGeometry(1, 1, 4), '#ffe066', { p: [0, 2.35, 0], s: [0.35, 0.35, 0.35], r: [0, Math.PI / 4, 0] }),
    part(new THREE.ConeGeometry(1, 1, 4), '#e8b860', { p: [1.3, 0.65, 0.8], s: [0.6, 0.8, 0.6], r: [0, Math.PI / 4, 0] }),
    part(G.cyl, '#5fae5a', { p: [-1.3, 0.9, 0.5], s: [0.1, 1.2, 0.1], r: [0, 0, 0.15] }),
    ...[0, 1, 2, 3].map((i) => part(G.ball0, '#5fbf6a', { p: [-1.3 + Math.cos(i * 1.6) * 0.4, 1.5, 0.5 + Math.sin(i * 1.6) * 0.4], s: [0.5, 0.1, 0.2], r: [0, -i * 1.6, 0.3] })),
  ]),
  obelisk: () => islet('#f6dfb4', '#d8b080', [
    part(G.box, '#e8d0a0', { p: [0, 1.7, 0], s: [0.55, 3, 0.55] }),
    part(new THREE.ConeGeometry(1, 1, 4), '#ffe066', { p: [0, 3.45, 0], s: [0.4, 0.5, 0.4], r: [0, Math.PI / 4, 0] }),
    part(G.box, '#d8b880', { p: [0, 0.4, 0], s: [1.0, 0.25, 1.0] }),
    part(G.ball0, '#e8c98e', { p: [1.2, 0.4, 0.5], s: [0.7, 0.3, 0.5] }),
  ]),
  glowshroom: () => islet('#3a4a8a', '#2b3170', [
    part(G.cyl, '#d8f0ff', { p: [0, 0.8, 0], s: [0.2, 1.1, 0.2] }), part(halfBall, '#6dffc4', { p: [0, 1.3, 0], s: [0.9, 0.6, 0.9] }),
    part(G.cyl, '#d8f0ff', { p: [0.9, 0.6, 0.4], s: [0.13, 0.7, 0.13] }), part(halfBall, '#8fd0ff', { p: [0.9, 0.9, 0.4], s: [0.5, 0.35, 0.5] }),
    part(G.cyl, '#d8f0ff', { p: [-0.8, 0.55, -0.3], s: [0.12, 0.6, 0.12] }), part(halfBall, '#d8ff8a', { p: [-0.8, 0.82, -0.3], s: [0.45, 0.3, 0.45] }),
    ...[[0.3, 1.5], [-0.2, 1.55], [0.9, 1.05]].map(([x, y]) => part(G.ball0, '#ffffff', { p: [x, y, 0.2], s: 0.07 })),
  ]),
  crystalisle: () => islet('#4a4f9e', '#2b2d6a', [
    part(G.octa, '#c9a8ff', { p: [0, 1.2, 0], s: [0.5, 1.4, 0.5] }),
    part(G.octa, '#8fd0ff', { p: [0.7, 0.8, 0.3], s: [0.3, 0.9, 0.3], r: [0, 0, -0.4] }),
    part(G.octa, '#ffb3f0', { p: [-0.7, 0.7, -0.2], s: [0.28, 0.8, 0.28], r: [0, 0, 0.45] }),
  ]),
  planet: () => merge([
    part(G.ball2, '#ff9f6f', { s: 1.6 }),
    part(G.cyl, '#ffc08a', { p: [0, 0.5, 0], s: [1.62, 0.25, 1.62] }),
    part(G.cyl, '#e8805a', { p: [0, -0.4, 0], s: [1.66, 0.3, 1.66] }),
    part(G.ball1, '#e8e0ff', { p: [2.4, 1.2, 0], s: 0.35 }),
  ]),
  ringplanet: () => merge([
    part(G.ball2, '#8fd0ff', { s: 1.3 }),
    part(G.ball1, '#b8e4ff', { p: [0.3, 0.5, 0.6], s: 0.5 }),
    part(new THREE.TorusGeometry(2.1, 0.16, 4, 36), '#fff0a0', { s: [1, 1, 0.35], r: [Math.PI / 2 - 0.35, 0, 0.2] }),
    part(new THREE.TorusGeometry(2.5, 0.08, 4, 36), '#ffc9e6', { s: [1, 1, 0.35], r: [Math.PI / 2 - 0.35, 0, 0.2] }),
  ]),
  // ---- Christmas (shown among the scenery while the Christmas look is on)
  xmastree: () => islet('#f4fbff', '#cfe3f5', [...treeParts(3.4), ...presentParts(1.0, 0.7, 0.5, '#ff4a5a', '#ffd23f', 0.3), ...presentParts(-0.9, 0.6, 0.4, '#5fb8ff', '#ffffff', -0.5)]),
  snowman: () => islet('#f4fbff', '#cfe3f5', [...snowmanParts(2.2).map((g) => g.translate(0, 0.3, 0)), ...presentParts(1.2, 0.5, 0.45, '#8fe08a', '#ff4a5a', 0.4)]),
  presents: () => islet('#f4fbff', '#cfe3f5', [...presentParts(-0.6, 0, 0.9, '#ff4a5a', '#ffd23f', 0.2), ...presentParts(0.7, 0.4, 0.7, '#b094f0', '#ffffff', -0.4), ...presentParts(0.1, -0.9, 0.55, '#ffd23f', '#e8333f', 0.8), ...presentParts(0.3, 0.2, 0.45, '#5fb8ff', '#ff9ad5', 0.1).map((g) => g.translate(0, 0.7, 0))]),
  candycane: () => islet('#ffe0f0', '#ffb3d1', [
    ...stripes(6, '#ffffff', '#ff5a7a', 0.22, 2.4, 0.3),
    part(new THREE.TorusGeometry(0.5, 0.22, 6, 12, Math.PI), '#ff5a7a', { p: [0.5, 2.7, 0] }),
    part(G.ball1, '#8fe0c8', { p: [1.1, 0.55, 0.6], s: 0.35 }), part(G.ball1, '#ffe866', { p: [-1.0, 0.55, -0.5], s: 0.3 }),
  ]),
  lollipop: () => merge([
    part(G.cyl, '#ffffff', { p: [0, -1.2, 0], s: [0.1, 2.6, 0.1] }),
    part(G.cyl, '#ff7ab8', { p: [0, 0.8, 0], s: [1.2, 0.25, 1.2], r: [Math.PI / 2, 0, 0] }),
    part(new THREE.TorusGeometry(0.85, 0.12, 4, 20), '#ffffff', { p: [0, 0.8, 0.13] }),
    part(new THREE.TorusGeometry(0.45, 0.12, 4, 16), '#ffe866', { p: [0, 0.8, 0.13] }),
  ]),
  cupcake: () => merge([
    part(new THREE.CylinderGeometry(1.2, 0.85, 1.1, 10), '#8fd0ff', { p: [0, 0, 0] }),
    part(G.ball1, '#fff0f6', { p: [0, 0.75, 0], s: [1.3, 0.65, 1.3] }),
    part(G.ball1, '#ffc9e6', { p: [0, 1.15, 0], s: [0.85, 0.45, 0.85] }),
    part(G.ball1, '#ff4a6a', { p: [0, 1.65, 0], s: 0.25 }),
    ...[0, 1, 2, 3, 4].map((i) => part(G.box, ['#ffe866', '#7ab8ff', '#8fe08a', '#ff9a5a', '#b094f0'][i], { p: [Math.cos(i * 1.3) * 0.7, 1.1, Math.sin(i * 1.3) * 0.7], s: [0.18, 0.05, 0.05], r: [0, i, 0] })),
  ]),
  balloon: () => merge([
    part(G.ball2, '#ff7a7a', { p: [0, 1.4, 0], s: [1.5, 1.8, 1.5] }),
    part(G.cyl, '#ffe866', { p: [0, 1.4, 0], s: [1.55, 0.35, 1.55] }),
    part(G.cyl, '#7ab8ff', { p: [0, 2.3, 0], s: [1.25, 0.3, 1.25] }),
    part(G.cone, '#ff7a7a', { p: [0, 0.05, 0], s: [0.75, 0.8, 0.75], r: [Math.PI, 0, 0] }),
    ...[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].map(([x, z]) => part(G.cyl, '#8a5a3c', { p: [x, -0.55, z], s: [0.02, 0.6, 0.02] })),
    part(G.box, '#a8754a', { p: [0, -0.95, 0], s: [0.65, 0.4, 0.65] }),
  ]),
  kite: () => merge([
    part(G.octa, '#7ab8ff', { s: [1.8, 2.4, 0.12] }),
    part(G.octa, '#ffe866', { p: [0, 0, 0.05], s: [0.8, 1.1, 0.1] }),
    ...[0, 1, 2, 3, 4].map((i) => part(G.box, ['#ff7a7a', '#ffe866', '#8fe08a', '#ff9db5', '#b094f0'][i], { p: [Math.sin(i * 1.1) * 0.4, -2.7 - i * 0.7, 0], s: [0.42, 0.18, 0.06], r: [0, 0, i % 2 ? 0.5 : -0.5] })),
    part(G.cyl, '#ffffff', { p: [0, -4.2, 0], s: [0.02, 3.4, 0.02] }),
  ]),
}
/** pieces that float in the air rather than sit on an islet (placed higher, closer) */
/** Christmas scenery mixed into every scene while the Christmas look is on */
export const XMAS_PROPS = ['xmastree', 'snowman', 'presents', 'candycane']
/** gentle snow for scenes without particles of their own, while the Christmas look is on */
export const XMAS_SNOW: Ambient = { kind: 'fall', colors: ['#ffffff', '#f0f8ff'], size: 0.3, n: 90, speed: 1.3 }
export const FLOATERS = new Set(['jelly', 'planet', 'ringplanet', 'lollipop', 'balloon', 'kite'])
const built = new Map<string, THREE.BufferGeometry>()
/** geometry of a scenery piece: a scene shape, or one of the classic skies' islets */
export function sceneProp(id: string): THREE.BufferGeometry | undefined {
  if (PROPS[id]) return PROPS[id]
  let g = built.get(id)
  if (!g && SHAPES[id]) { g = SHAPES[id](); built.set(id, g) }
  return g
}

// ---------------------------------------------------------------- the scenes
export const SCENES: Scene[] = [
  // the classic look of each sky
  { id: 'meadows', sky: 'meadows', props: ['flowers'] },
  { id: 'peaks', sky: 'peaks', props: ['pines'] },
  { id: 'lagoon', sky: 'lagoon', props: ['mushrooms'] },
  { id: 'desert', sky: 'desert', props: ['cacti'] },
  { id: 'aurora', sky: 'aurora', props: ['lanterns'] },
  { id: 'archipelago', sky: 'archipelago', props: ['palms'] },
  // Fluffy Meadows
  { id: 'windmills', sky: 'meadows', top: '#5fb0f5', hor: '#ffe7a8', sea: '#fffaf0', props: ['windmill', 'haybales', 'windmill'], amb: { kind: 'rise', colors: ['#ffffff'], size: 0.32, n: 70, speed: 0.6 } },
  { id: 'cherry', sky: 'meadows', top: '#7fc0ff', hor: '#fff0f4', sea: '#ffffff', props: ['blossom', 'pond', 'blossom'], amb: { kind: 'fall', colors: ['#ffb3d1', '#ffd0e2', '#ff9ec4'], size: 0.4, n: 100, speed: 1.1 } },
  // Frozen Peaks
  { id: 'glacier', sky: 'peaks', top: '#5fc8ec', hor: '#e8fbff', sea: '#f4fdff', fog: 0.9, props: ['icecrystal', 'iceberg'], amb: { kind: 'fall', colors: ['#ffffff'], size: 0.3, n: 120, speed: 1.6 } },
  { id: 'chalet', sky: 'peaks', top: '#7a86e0', hor: '#ffc2a0', sea: '#fff3ee', props: ['chalet', 'pines', 'chalet'], amb: { kind: 'fall', colors: ['#ffffff', '#ffe8d8'], size: 0.24, n: 70, speed: 1.2 } },
  // Storm Lagoon
  { id: 'lighthouse', sky: 'lagoon', top: '#45558a', hor: '#a4b6cc', sea: '#c8d4e0', fog: 0.75, props: ['lighthouse', 'seastack'], amb: { kind: 'fall', colors: ['#d8ecff'], size: 0.16, n: 170, speed: 16 } },
  { id: 'abyss', sky: 'lagoon', top: '#1d3c8c', hor: '#3fb0c8', sea: '#7fc0dc', props: ['jelly', 'coral', 'jelly'], amb: { kind: 'rise', colors: ['#bff4ff', '#e0fbff'], size: 0.38, n: 90, speed: 1.4, glow: true } },
  // Golden Desert
  { id: 'canyon', sky: 'desert', top: '#e0905a', hor: '#ffd0a0', sea: '#f0b890', props: ['mesa', 'arch'], amb: { kind: 'float', colors: ['#ffcf9a', '#ffe0b8'], size: 0.24, n: 80 } },
  { id: 'pyramids', sky: 'desert', top: '#4fa6ea', hor: '#ffe2a8', sea: '#fbe7c2', props: ['pyramid', 'obelisk', 'pyramid'], amb: { kind: 'float', colors: ['#fff2b0'], size: 0.3, n: 50, glow: true } },
  // Aurora Night
  { id: 'moongarden', sky: 'aurora', top: '#121a4c', hor: '#2c4c7c', sea: '#3a4c8c', sun: 2.3, props: ['glowshroom', 'crystalisle'], amb: { kind: 'float', colors: ['#d8ff8a', '#fff3a0'], size: 0.5, n: 70, glow: true } },
  { id: 'nebula', sky: 'aurora', top: '#2a1050', hor: '#6a2f8a', sea: '#5a3f90', nebula: '#ff6fd0', props: ['planet', 'ringplanet'], amb: { kind: 'float', colors: ['#ffffff', '#ffd0f0', '#b8e4ff'], size: 0.26, n: 70, glow: true } },
  // Rainbow Archipelago
  { id: 'candy', sky: 'archipelago', top: '#6fe0cc', hor: '#ffc8e8', sea: '#fff6fb', props: ['candycane', 'lollipop', 'cupcake'], amb: { kind: 'fall', colors: ['#ff9ad5', '#ffe866', '#8fe0c8', '#9fc8ff'], size: 0.3, n: 80, speed: 1.3 } },
  { id: 'festival', sky: 'archipelago', top: '#45b8f5', hor: '#fff2b8', sea: '#ffffff', props: ['balloon', 'kite', 'balloon'], amb: { kind: 'fall', colors: ['#ff7a7a', '#ffe866', '#7ab8ff', '#8fe08a', '#ff9db5'], size: 0.3, n: 70, speed: 1.0 } },
]
export const NEW_SCENES = SCENES.filter((s) => s.id !== s.sky)
export const scenesOf = (sky: string) => SCENES.filter((s) => s.sky === sky)
export const sceneById = (id: string) => SCENES.find((s) => s.id === id)

// ---------------------------------------------------------------- air particles
const BOX = { x: 26, y0: -3, y1: 16, z0: -95, z1: 6 }
/** petals, snow, rain, bubbles or fireflies around the glider; one Points draw call */
export class AmbientField {
  points: THREE.Points
  private mat: THREE.PointsMaterial
  private geo = new THREE.BufferGeometry()
  private pos: Float32Array
  private ph: Float32Array
  private a: Ambient | null = null
  private max = 180
  constructor(quality = 2) {
    this.max = quality === 0 ? 60 : quality === 1 ? 110 : 180
    this.pos = new Float32Array(this.max * 3)
    this.ph = new Float32Array(this.max)
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3))
    this.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.max * 3), 3))
    this.mat = new THREE.PointsMaterial({ size: 0.3, map: dotTexture, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.9 })
    this.points = new THREE.Points(this.geo, this.mat)
    this.points.frustumCulled = false
    this.points.visible = false
  }
  set(a: Ambient | undefined, rng: () => number) {
    this.a = a ?? null
    this.points.visible = !!a
    if (!a) return
    const n = Math.min(this.max, a.n)
    this.geo.setDrawRange(0, n)
    const col = this.geo.attributes.color as THREE.BufferAttribute, c = new THREE.Color()
    for (let i = 0; i < n; i++) {
      this.pos.set([(rng() - 0.5) * 2 * BOX.x, BOX.y0 + rng() * (BOX.y1 - BOX.y0), BOX.z0 + rng() * (BOX.z1 - BOX.z0)], i * 3)
      this.ph[i] = rng() * 6.28
      c.set(a.colors[i % a.colors.length])
      col.setXYZ(i, c.r, c.g, c.b)
    }
    col.needsUpdate = true
    this.mat.size = a.size * 1.7
    this.mat.blending = a.glow ? THREE.AdditiveBlending : THREE.NormalBlending
    this.mat.needsUpdate = true
  }
  update(dt: number, dz: number, t: number) {
    const a = this.a
    if (!a) return
    const n = Math.min(this.max, a.n), p = this.pos, v = a.speed ?? 0.5
    for (let i = 0; i < n; i++) {
      const k = i * 3, ph = this.ph[i]
      p[k + 2] += dz * 0.92
      if (a.kind === 'fall') { p[k + 1] -= v * dt * (0.7 + (ph % 1) * 0.6); p[k] += Math.sin(t * 1.3 + ph) * dt * (v > 5 ? 0 : 0.8) }
      else if (a.kind === 'rise') { p[k + 1] += v * dt * (0.6 + (ph % 1) * 0.8); p[k] += Math.sin(t * 0.9 + ph) * dt * 0.6 }
      else { p[k + 1] += Math.sin(t * 1.1 + ph) * dt * 0.5; p[k] += Math.cos(t * 0.7 + ph) * dt * 0.5 }
      if (p[k + 2] > BOX.z1) { p[k + 2] -= BOX.z1 - BOX.z0; p[k] = Math.sin(ph * 97 + t) * BOX.x }
      if (p[k + 1] < BOX.y0) p[k + 1] = BOX.y1
      else if (p[k + 1] > BOX.y1) p[k + 1] = BOX.y0
    }
    ;(this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true
  }
}
