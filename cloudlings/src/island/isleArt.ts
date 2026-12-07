// The look of every sky island: ground, cliffs, underside, house, plants and small animated details.
// Everything is merged into a few meshes (one toon mesh + one glowing mesh + a few animated pieces).
import * as THREE from 'three'
import { G, part, merge, toonMat, glowMat } from '../gfx/toon'
import { starGeo } from '../creatures/cloudling'
import { seeded } from '../core/time'

type Geo = THREE.BufferGeometry
type V3 = [number, number, number]

/** island themes sold in the Workshop (cosmetic only, Meadow Isle) */
export const ISLAND_THEMES: Record<string, { grass: string; lip: string; roof: string; leaf: [string, string]; flower: string[] }> = {
  '': { grass: '#8fd67a', lip: '#6fbf5f', roof: '#ff8a70', leaf: ['#5fbf6a', '#7fd47a'], flower: ['#ff8fb8', '#fff3a0', '#ffffff', '#8fb8ff', '#ffb866'] },
  island_snow: { grass: '#eef6ff', lip: '#cfe3f5', roof: '#7ab8ff', leaf: ['#cfe8f5', '#e6f2fb'], flower: ['#bfe6ff', '#ffffff', '#d9d0ff'] },
  island_blossom: { grass: '#a8e08a', lip: '#86c96f', roof: '#ff8fc4', leaf: ['#ffb3d9', '#ffc8e6'], flower: ['#ff8fc4', '#ffd0e6', '#ffffff', '#fff3a0'] },
}

export interface IsleView {
  group: THREE.Group
  /** garden bed geometry for this island */
  plot: Geo
  update(t: number, dt: number): void
  dispose(): void
}

// ---------------------------------------------------------------- shape helpers
/** a cylinder with a soft, wobbly outline (so the island is not a perfect polygon) */
function blob(rTop: number, rBot: number, h: number, y: number, seed: number, amp = 0.04, seg = 30): Geo {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x)
    const f = 1 + amp * (Math.sin(3 * a + seed) * 0.6 + Math.sin(7 * a + seed * 2.3) * 0.4)
    p.setXYZ(i, x * f, p.getY(i) + y, z * f)
  }
  g.computeVertexNormals()
  return g
}
/** the rocky bottom of the island: an upside-down cone with bumps */
function underside(r: number, h: number, top: number, seed: number, amp = 0.16): Geo {
  const g = new THREE.ConeGeometry(r, h, 22, 5)
  g.rotateX(Math.PI)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x)
    const k = (h / 2 - y) / h // 0 at the top ring
    const f = k < 0.02 ? 1 : 1 + amp * Math.sin(5 * a + seed + y * 1.7) * Math.sin(3 * a - seed)
    p.setXYZ(i, x * f, y + top - h / 2, z * f)
  }
  g.computeVertexNormals()
  return g
}
const polar = (a: number, r: number, y = 0): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]

/** places where the ground is free (not on the beds, the house, the nest or the path) */
function freeSpot(x: number, z: number, R: number, avoid: [number, number, number][]): boolean {
  if (Math.hypot(x, z) > R) return false
  if (Math.abs(x) < 5.1 && Math.abs(z) < 3.9) return false
  if (Math.abs(x) < 0.5 && z > -4.4 && z < 4.4) return false
  if (Math.hypot(x, z + 5.2) < 2.1 || Math.hypot(x, z - 5) < 1.7) return false
  return avoid.every(([ax, az, ar]) => Math.hypot(x - ax, z - az) > ar)
}
function scatter(rng: () => number, n: number, R: number, avoid: [number, number, number][], tries = 400): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i < tries && out.length < n; i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * R
    const x = Math.sin(a) * r, z = Math.cos(a) * r
    if (freeSpot(x, z, R, avoid) && out.every(([ox, oz]) => Math.hypot(ox - x, oz - z) > 0.35)) out.push([x, z])
  }
  return out
}

// ---------------------------------------------------------------- shared pieces
function nest(p: Geo[], wood = '#c9a070', ring = '#a87a4a') {
  p.push(part(G.cyl, wood, { p: [0, 0.12, 5], s: [1.15, 0.24, 1.15] }))
  p.push(part(new THREE.TorusGeometry(0.85, 0.24, 5, 12), ring, { p: [0, 0.36, 5], r: [Math.PI / 2, 0, 0] }))
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; p.push(part(G.box, ring, { p: [Math.cos(a) * 0.95, 0.42, 5 + Math.sin(a) * 0.95], s: [0.08, 0.06, 0.5], r: [0.3, a, 0] })) }
}
function pathStones(p: Geo[], rng: () => number, color: string) {
  for (let z = 4.05; z > -4.3; z -= 0.62) {
    const s = 0.17 + rng() * 0.07
    p.push(part(G.cyl, color, { p: [(rng() - 0.5) * 0.12, 0.02, z + (rng() - 0.5) * 0.12], s: [s, 0.06, s * 1.1], r: [0, rng() * 3, 0] }))
  }
}
function tree(p: Geo[], x: number, z: number, a: string, b: string, k = 1, trunk = '#8a5a3c') {
  p.push(part(G.cyl, trunk, { p: [x, 0.55 * k, z], s: [0.17 * k, 1.1 * k, 0.17 * k] }))
  p.push(part(G.box, trunk, { p: [x + 0.22 * k, 0.75 * k, z], s: [0.35 * k, 0.07 * k, 0.07 * k], r: [0, 0, 0.6] }))
  p.push(part(G.ball1, a, { p: [x, 1.55 * k, z], s: [0.95 * k, 0.8 * k, 0.95 * k] }))
  p.push(part(G.ball1, b, { p: [x + 0.35 * k, 1.95 * k, z + 0.15 * k], s: [0.6 * k, 0.55 * k, 0.6 * k] }))
  p.push(part(G.ball1, a, { p: [x - 0.4 * k, 1.85 * k, z - 0.1 * k], s: [0.55 * k, 0.5 * k, 0.55 * k] }))
}
function pine(p: Geo[], x: number, z: number, k: number, green: string, cap: string | null) {
  p.push(part(G.cyl, '#7a4f33', { p: [x, 0.25 * k, z], s: [0.1 * k, 0.5 * k, 0.1 * k] }))
  for (let i = 0; i < 3; i++) {
    p.push(part(G.cone, green, { p: [x, (0.65 + i * 0.42) * k, z], s: [(0.62 - i * 0.15) * k, 0.62 * k, (0.62 - i * 0.15) * k] }))
    if (cap) p.push(part(G.cone, cap, { p: [x, (0.82 + i * 0.42) * k, z], s: [(0.36 - i * 0.09) * k, 0.28 * k, (0.36 - i * 0.09) * k] }))
  }
}
function palm(p: Geo[], x: number, z: number, k: number, lean: number) {
  let px = x, py = 0
  for (let i = 0; i < 6; i++) {
    p.push(part(G.cyl, i % 2 ? '#b98a5a' : '#a87a4a', { p: [px, py + 0.2 * k, z], s: [0.13 * k, 0.42 * k, 0.13 * k], r: [0, 0, -lean * i * 0.08] }))
    px += Math.sin(lean * i * 0.08) * 0.4 * k; py += 0.4 * k
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    p.push(part(G.box, i % 2 ? '#4fae5a' : '#62c46a', { p: [px + Math.cos(a) * 0.55 * k, py + 0.1 * k, z + Math.sin(a) * 0.55 * k], s: [1.1 * k, 0.05 * k, 0.28 * k], r: [0, -a, -0.45] }))
  }
  for (const [dx, dz] of [[0.12, 0.05], [-0.1, 0.1], [0, -0.13]]) p.push(part(G.ball0, '#7a4f33', { p: [px + dx * k, py - 0.08 * k, z + dz * k], s: 0.1 * k }))
}
function cactus(p: Geo[], x: number, z: number, k: number) {
  p.push(part(G.cyl, '#5fae5a', { p: [x, 0.5 * k, z], s: [0.2 * k, 1 * k, 0.2 * k] }), part(G.ball1, '#5fae5a', { p: [x, 1.0 * k, z], s: 0.2 * k }))
  p.push(part(G.cyl, '#6fbf6a', { p: [x + 0.3 * k, 0.65 * k, z], s: [0.11 * k, 0.4 * k, 0.11 * k] }), part(G.cyl, '#6fbf6a', { p: [x + 0.18 * k, 0.45 * k, z], s: [0.11 * k, 0.1 * k, 0.28 * k], r: [0, 0, Math.PI / 2] }))
  p.push(part(G.ball0, '#ff7aa8', { p: [x, 1.2 * k, z], s: 0.1 * k }))
}
/** water (or sand) pouring out of a cliff, with moving foam stripes */
function fall(group: THREE.Group, a: number, r: number, top: number, color: string, foam: string, width = 1.1): (t: number) => void {
  const [x, , z] = polar(a, r)
  const sheet = new THREE.Mesh(merge([
    part(G.box, color, { p: [0, -5.6, 0], s: [width, 11, 0.18] }),
    part(G.cyl, color, { p: [0, 0.05, -0.15], s: [width * 0.5, 0.3, 0.4] }),
    part(G.ball1, '#ffffff', { p: [0, -11, 0.2], s: [1.4, 0.7, 1.1] }),
    part(G.ball1, '#ffffff', { p: [0.8, -10.8, 0.4], s: [0.8, 0.5, 0.7] }),
  ]), glowMat)
  const stripes = new THREE.Mesh(merge(Array.from({ length: 7 }, (_, i) => part(G.box, foam, { p: [((i * 37) % 7 - 3) * width * 0.11, -i * 1.6, 0.1], s: [0.09, 0.9, 0.04] }))), glowMat)
  const g = new THREE.Group()
  g.add(sheet, stripes)
  g.position.set(x, top, z)
  g.rotation.y = a
  group.add(g)
  return (t) => { stripes.position.y = -((t * 3.2) % 1.6) }
}
/** small floating islets around the big one */
function islets(group: THREE.Group, top: string, rock: string, spots: V3[]): (t: number) => void {
  const ms = spots.map(([x, y, z], i) => {
    const s = 0.6 + (i % 3) * 0.25
    const m = new THREE.Mesh(merge([
      part(G.cyl, top, { p: [0, 0, 0], s: [1.2 * s, 0.35 * s, 1.2 * s] }),
      part(G.cone, rock, { p: [0, -1.1 * s, 0], s: [1.15 * s, 1.8 * s, 1.15 * s], r: [Math.PI, 0, 0] }),
      part(G.ball0, rock, { p: [0.3 * s, -2.1 * s, 0.1 * s], s: 0.25 * s }),
    ]), toonMat)
    m.position.set(x, y, z)
    group.add(m)
    return m
  })
  return (t) => ms.forEach((m, i) => { m.position.y = spots[i][1] + Math.sin(t * 0.6 + i * 2) * 0.35; m.rotation.y = t * 0.05 * (i % 2 ? 1 : -1) })
}

// ---------------------------------------------------------------- the five islands
export function buildIsle(id: string, theme = ''): IsleView {
  const group = new THREE.Group()
  const p: Geo[] = [], glow: Geo[] = []
  const anims: ((t: number, dt: number) => void)[] = []
  const rng = seeded(id.length * 977 + id.charCodeAt(0) * 13)
  let plot: Geo
  const plotOf = (rim: string, soil: string, pebble: string) => merge([
    part(new THREE.CylinderGeometry(0.92, 1.02, 0.16, 10), rim, { p: [0, 0.08, 0] }),
    part(new THREE.CylinderGeometry(0.74, 0.74, 0.05, 10), soil, { p: [0, 0.17, 0] }),
    part(G.ball0, pebble, { p: [0.85, 0.18, 0.35], s: [0.14, 0.08, 0.12] }),
    part(G.ball0, pebble, { p: [-0.7, 0.18, -0.55], s: [0.11, 0.07, 0.1] }),
  ])

  if (id === 'frost') {
    p.push(part(blob(7.2, 7.3, 0.7, -0.35, 2), '#f4f9ff'), part(blob(7.4, 7.0, 0.35, -0.6, 2.4), '#dcecfb'))
    p.push(part(blob(7.05, 6.2, 1.2, -1.35, 2), '#c4e4f7'), part(blob(6.25, 5.0, 1.3, -2.55, 2.6), '#a6cdec'))
    p.push(part(underside(5.0, 6.5, -3.2, 2), '#8fb3d9'))
    // icicles all around the rim and big crystals underneath
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + rng() * 0.1, l = 0.5 + rng() * 1.4
      p.push(part(G.cone, i % 3 ? '#d8f3ff' : '#bfe9ff', { p: polar(a, 6.95 + rng() * 0.3, -0.8 - l / 2), s: [0.16, l, 0.16], r: [Math.PI, 0, 0] }))
    }
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2, r = 1.5 + rng() * 3
      glow.push(part(G.octa, i % 2 ? '#a8ecff' : '#d6f7ff', { p: polar(a, r, -6 - rng() * 3), s: [0.35, 1.1 + rng(), 0.35], r: [rng() * 0.4, 0, rng() * 0.4] }))
    }
    // igloo with an entrance tunnel
    const dome = new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2)
    p.push(part(dome, '#ffffff', { p: [0, 0, -5.3], s: [1.55, 1.45, 1.55] }))
    for (let i = 1; i < 4; i++) { const y = i * 0.34, r = Math.sqrt(1 - (y / 1.45) ** 2) * 1.56; p.push(part(new THREE.TorusGeometry(r, 0.03, 4, 20), '#cfe3f5', { p: [0, y, -5.3], r: [Math.PI / 2, 0, 0] })) }
    p.push(part(G.ball1, '#f4faff', { p: [0, 0.1, -3.9], s: [0.78, 0.72, 0.75] }))
    p.push(part(G.ball1, '#4a5f8a', { p: [0, 0.32, -3.2], s: [0.42, 0.4, 0.1] }))
    p.push(part(G.cyl, '#8fd9ff', { p: [0.75, 1.15, -4.7], s: [0.12, 0.25, 0.12] }))
    // snowy pines, snowman, frozen pond, ice spires
    pine(p, -5, -3.6, 1.15, '#2f7a6a', '#ffffff'); pine(p, 5.2, -3.2, 1.0, '#2f7a6a', '#ffffff'); pine(p, -6, 0.9, 0.8, '#3f8a78', '#ffffff'); pine(p, 4.7, 5.0, 0.75, '#3f8a78', '#ffffff')
    p.push(part(G.ball1, '#ffffff', { p: [-5.3, 0.45, 3.1], s: 0.55 }), part(G.ball1, '#ffffff', { p: [-5.3, 1.1, 3.1], s: 0.4 }), part(G.ball1, '#ffffff', { p: [-5.3, 1.58, 3.1], s: 0.28 }))
    p.push(part(G.cone, '#ff9d4d', { p: [-5.15, 1.58, 3.38], s: [0.06, 0.3, 0.06], r: [Math.PI / 2, 0, 0] }), part(G.cyl, '#3d427a', { p: [-5.3, 1.9, 3.1], s: [0.22, 0.28, 0.22] }), part(G.cyl, '#3d427a', { p: [-5.3, 1.78, 3.1], s: [0.34, 0.04, 0.34] }))
    p.push(part(G.box, '#e85a5a', { p: [-5.3, 1.35, 3.1], s: [0.5, 0.08, 0.5] }))
    glow.push(part(G.cyl, '#cdeeff', { p: [5.4, 0.03, 2.0], s: [1.25, 0.06, 0.95] }))
    p.push(part(new THREE.TorusGeometry(1.1, 0.16, 4, 16), '#ffffff', { p: [5.4, 0.04, 2.0], r: [Math.PI / 2, 0, 0], s: [1.1, 0.85, 1] }))
    for (const [x, z, k] of [[-6.2, -1.6, 1], [6.3, -1.0, 0.8], [2.8, -6.2, 0.7]] as const)
      for (let i = 0; i < 3; i++) glow.push(part(G.octa, i ? '#bff0ff' : '#8fe4ff', { p: [x + (i - 1) * 0.3 * k, (0.6 + (i ? -0.2 : 0.3)) * k, z + (i % 2) * 0.2], s: [0.25 * k, (1 - i * 0.25) * k, 0.25 * k], r: [0, 0, (i - 1) * 0.35] }))
    for (const [x, z] of scatter(rng, 26, 6.8, [])) p.push(part(G.ball0, rng() < 0.5 ? '#e6f2fb' : '#ffffff', { p: [x, 0.04, z], s: [0.3 + rng() * 0.3, 0.12, 0.3 + rng() * 0.3] }))
    pathStones(p, rng, '#c9d8ea')
    nest(p, '#d8e8f5', '#a8c4de')
    // floating snow sparkles
    const sp = new THREE.Mesh(merge(Array.from({ length: 22 }, () => part(G.octa, '#ffffff', { p: polar(rng() * 6.3, 2 + rng() * 6, 1 + rng() * 5), s: 0.07 }))), glowMat)
    group.add(sp); anims.push((t) => { sp.rotation.y = t * 0.06; sp.position.y = Math.sin(t * 0.5) * 0.3 })
    anims.push(islets(group, '#f4f9ff', '#a6cdec', [[-11.5, -1.5, -4], [10.5, -2.8, -6.5], [9.5, -3.6, 7.5]]))
    plot = plotOf('#eaf4ff', '#8a7a9a', '#bfe3f5')
  } else if (id === 'dune') {
    p.push(part(blob(7.2, 7.3, 0.7, -0.35, 4), '#f2d49e'), part(blob(7.4, 7.0, 0.35, -0.6, 4.4), '#e6bd80'))
    const bands = ['#e3a86b', '#d6955c', '#c9864f', '#b8703f', '#a65f35']
    bands.forEach((c, i) => p.push(part(blob(7.0 - i * 0.38, 6.62 - i * 0.38, 0.5, -1.05 - i * 0.5, 4 + i * 0.3, 0.05), c)))
    p.push(part(underside(5.0, 6.0, -3.3, 4, 0.2), '#9a5530'))
    for (let i = 0; i < 6; i++) p.push(part(G.ball0, '#b8703f', { p: polar(rng() * 6.3, 2 + rng() * 3, -4 - rng() * 3), s: [0.5, 0.7, 0.5] }))
    // dunes
    for (const [x, z] of scatter(rng, 9, 6.6, [[-5.3, 2.4, 1.8]])) p.push(part(G.ball1, '#f6dcaa', { p: [x, -0.05, z], s: [0.9 + rng() * 0.6, 0.28, 0.7 + rng() * 0.5], r: [0, rng() * 3, 0] }))
    // adobe house with a dome
    p.push(part(G.box, '#e9b783', { p: [0, 0.75, -5.3], s: [2.2, 1.5, 1.7] }), part(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#f2c899', { p: [0, 1.5, -5.3], s: [0.95, 0.85, 0.8] }))
    p.push(part(G.ball0, '#ffcf40', { p: [0, 2.42, -5.3], s: 0.12 }), part(G.box, '#7a4a2a', { p: [0, 0.5, -4.44], s: [0.55, 1.0, 0.05] }), part(G.cyl, '#7a4a2a', { p: [0, 1.0, -4.44], s: [0.28, 0.05, 0.28], r: [Math.PI / 2, 0, 0] }))
    for (const x of [-0.75, 0.75]) p.push(part(G.box, '#3d6a9a', { p: [x, 1.05, -4.44], s: [0.3, 0.3, 0.04] }))
    for (const x of [-0.9, -0.3, 0.3, 0.9]) p.push(part(G.cyl, '#8a5a3c', { p: [x, 1.35, -4.4], s: [0.05, 0.4, 0.05], r: [Math.PI / 2, 0, 0] }))
    p.push(part(G.box, '#ff8a70', { p: [0, 0.03, -4.0], s: [1.2, 0.04, 0.7] }))
    // oasis
    glow.push(part(G.cyl, '#5fd0e0', { p: [-5.3, 0.04, 2.4], s: [1.3, 0.06, 1.0] }))
    p.push(part(new THREE.TorusGeometry(1.2, 0.2, 4, 18), '#8fd67a', { p: [-5.3, 0.04, 2.4], r: [Math.PI / 2, 0, 0], s: [1.05, 0.82, 1] }))
    for (let i = 0; i < 5; i++) p.push(part(G.cyl, '#5fae5a', { p: [-6.3 + i * 0.12, 0.35, 1.7 + i * 0.25], s: [0.03, 0.7, 0.03] }))
    palm(p, -5, -3.4, 1.0, 1); palm(p, 5.3, -3.0, 1.1, -1); palm(p, -6.1, 3.4, 0.85, 1.4); palm(p, 5.9, 2.6, 0.9, -0.8)
    cactus(p, 4.5, 4.8, 0.9); cactus(p, -2.8, -6.1, 0.7); cactus(p, 6.4, -0.4, 0.6)
    for (const [x, z, k] of [[2.2, 5.0, 1], [2.75, 5.3, 0.7], [-2.3, 5.1, 0.85]] as const) p.push(part(G.ball1, '#d9844e', { p: [x, 0.3 * k, z], s: [0.3 * k, 0.33 * k, 0.3 * k] }), part(G.cyl, '#c9743e', { p: [x, 0.62 * k, z], s: [0.15 * k, 0.12 * k, 0.15 * k] }))
    pathStones(p, rng, '#e8c98e')
    nest(p, '#d9a26a', '#b87a45')
    anims.push(fall(group, 0.5, 7.05, -0.7, '#f2d49e', '#fff0c8', 0.8))
    // heat shimmer: little glowing motes
    const sp = new THREE.Mesh(merge(Array.from({ length: 16 }, () => part(G.octa, '#ffe39a', { p: polar(rng() * 6.3, 2 + rng() * 6, 0.5 + rng() * 4), s: 0.06 }))), glowMat)
    group.add(sp); anims.push((t) => { sp.position.y = (t * 0.4) % 2; sp.rotation.y = t * 0.03 })
    anims.push(islets(group, '#f2d49e', '#c9864f', [[-11.5, -1.5, -4], [10.5, -2.8, -6.5], [9.5, -3.6, 7.5]]))
    plot = plotOf('#d98f55', '#a8744a', '#f2d49e')
  } else if (id === 'lagoon') {
    p.push(part(blob(6.3, 6.5, 0.7, -0.3, 6, 0.06), '#9be07f'), part(blob(7.3, 7.4, 0.6, -0.4, 6.5), '#f5e2b0'), part(blob(7.5, 7.1, 0.3, -0.7, 6.5), '#e8cf98'))
    p.push(part(blob(7.1, 6.3, 1.2, -1.4, 6), '#c9b89a'), part(blob(6.35, 5.2, 1.2, -2.6, 6.3), '#a89a80'))
    p.push(part(underside(5.2, 6.0, -3.2, 6), '#7f8fa0'))
    // tide pools on the beach
    for (const a of [1.9, 3.1, 4.4]) glow.push(part(G.cyl, '#6fe0d8', { p: polar(a, 6.6, -0.07), s: [0.7, 0.05, 0.5], r: [0, a, 0] }))
    // corals on the cliff and underneath
    const coral = ['#ff7a8a', '#ffb066', '#ff8fd0', '#ffd166']
    for (let i = 0; i < 16; i++) {
      const a = rng() * Math.PI * 2, r = 4 + rng() * 2.6, y = -1.5 - rng() * 3.5, c = coral[i % 4]
      p.push(part(G.ball1, c, { p: polar(a, r, y), s: 0.25 + rng() * 0.25 }))
      p.push(part(G.cyl, c, { p: polar(a + 0.05, r + 0.1, y - 0.35), s: [0.06, 0.6, 0.06], r: [0.4, a, 0.3] }))
    }
    // seaweed hanging from the bottom, swaying
    const weed = new THREE.Group()
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, s = new THREE.Mesh(merge([part(G.box, i % 2 ? '#3fae7c' : '#5fc48a', { p: [0, -1.2, 0], s: [0.12, 2.4, 0.04] })]), toonMat)
      s.position.set(...polar(a, 3.2 + (i % 3) * 0.5, -5 - (i % 2)))
      s.rotation.y = a
      weed.add(s)
    }
    group.add(weed)
    anims.push((t) => weed.children.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.2 + i) * 0.2 }))
    // stilt hut with a thatched roof
    for (const [x, z] of [[-0.9, -4.6], [0.9, -4.6], [-0.9, -6.0], [0.9, -6.0]]) p.push(part(G.cyl, '#8a5a3c', { p: [x, 0.4, z], s: [0.08, 0.8, 0.08] }))
    p.push(part(G.box, '#b98a5a', { p: [0, 0.85, -5.3], s: [2.3, 0.12, 1.9] }), part(G.box, '#f5ead0', { p: [0, 1.5, -5.4], s: [1.7, 1.2, 1.4] }))
    p.push(part(new THREE.ConeGeometry(1, 1, 4), '#d9b26a', { p: [0, 2.55, -5.4], s: [1.75, 1.0, 1.55], r: [0, Math.PI / 4, 0] }))
    p.push(part(G.box, '#5fbfd0', { p: [0, 1.3, -4.69], s: [0.5, 0.8, 0.04] }), part(G.box, '#5fbfd0', { p: [0.62, 1.6, -4.69], s: [0.3, 0.3, 0.04] }))
    for (let i = 0; i < 3; i++) p.push(part(G.box, '#a87a4a', { p: [0, 0.2 + i * 0.22, -4.1 + i * 0.12], s: [0.7, 0.06, 0.24] }))
    // pier and a little boat
    for (let i = 0; i < 7; i++) p.push(part(G.box, i % 2 ? '#b98a5a' : '#a87a4a', { p: polar(Math.PI / 2 - 0.25, 6.1 + i * 0.45, -0.05), s: [0.42, 0.08, 1.0], r: [0, Math.PI / 2 - 0.25, 0] }))
    const boat = new THREE.Mesh(merge([
      part(G.ball1, '#ff8a70', { p: [0, 0, 0], s: [0.5, 0.28, 1.1] }), part(G.box, '#fff1c9', { p: [0, 0.16, 0], s: [0.6, 0.06, 1.4] }),
      part(G.cyl, '#8a5a3c', { p: [0, 0.8, 0], s: [0.04, 1.3, 0.04] }), part(G.cone, '#ffffff', { p: [0, 0.95, 0.25], s: [0.05, 0.9, 0.55], r: [0, Math.PI / 2, 0] }),
    ]), toonMat)
    const [bx, , bz] = polar(Math.PI / 2 - 0.45, 8.9)
    group.add(boat)
    anims.push((t) => { boat.position.set(bx, -0.6 + Math.sin(t * 1.4) * 0.12, bz); boat.rotation.set(Math.sin(t * 1.1) * 0.08, 0.3, Math.sin(t * 1.4) * 0.06) })
    palm(p, -5, -3.4, 1.0, 1); palm(p, 5.3, -3.0, 1.1, -1); palm(p, -5.9, 2.6, 0.9, 1.3)
    // shells and starfish on the beach
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2, [x, , z] = polar(a, 6.6 + rng() * 0.4)
      if (!freeSpot(x, z, 7.3, [])) continue
      if (i % 3 === 0) p.push(part(starGeo, '#ff9d6b', { p: [x, 0.03, z], s: 0.14, r: [-Math.PI / 2, 0, a] }))
      else p.push(part(G.cone, i % 2 ? '#ffd0e0' : '#fff3e0', { p: [x, 0.08, z], s: [0.1, 0.16, 0.1], r: [Math.PI / 2, a, 0] }))
    }
    for (const [x, z] of scatter(rng, 16, 6, [])) p.push(part(G.cone, '#6fbf5f', { p: [x, 0.12, z], s: [0.08, 0.28, 0.08] }))
    pathStones(p, rng, '#f5e2b0')
    nest(p, '#e8cf98', '#c9a070')
    anims.push(fall(group, 0.5, 7.05, -0.7, '#6fe0d8', '#e6fffb', 1.0))
    // bubbles rising from the coral
    const bub = new THREE.Mesh(merge(Array.from({ length: 14 }, () => part(G.ball1, '#c8fbff', { p: polar(rng() * 6.3, 4 + rng() * 2.5, -2 - rng() * 4), s: 0.07 + rng() * 0.06 }))), glowMat)
    group.add(bub); anims.push((t) => { bub.position.y = (t * 0.6) % 2.5 })
    anims.push(islets(group, '#f5e2b0', '#a89a80', [[-11.5, -1.5, -4], [10.5, -2.8, -6.5], [9.5, -3.6, 7.5]]))
    plot = plotOf('#f0dca8', '#7a5236', '#ffd0e0')
  } else if (id === 'star') {
    p.push(part(blob(7.2, 7.3, 0.7, -0.35, 8), '#5f62a8'), part(blob(7.4, 7.0, 0.35, -0.6, 8.4), '#4a4d8f'))
    p.push(part(blob(7.0, 6.2, 1.2, -1.35, 8), '#3e4080'), part(blob(6.25, 5.0, 1.3, -2.55, 8.6), '#33346a'))
    p.push(part(underside(5.0, 6.5, -3.2, 8), '#2a2b58'))
    for (let i = 0; i < 9; i++) {
      const a = rng() * Math.PI * 2, r = 1 + rng() * 3.6
      glow.push(part(G.octa, i % 2 ? '#8ff0ff' : '#d8a8ff', { p: polar(a, r, -5.5 - rng() * 3.5), s: [0.3, 0.9 + rng() * 0.8, 0.3], r: [rng() * 0.5, 0, rng() * 0.5] }))
    }
    for (const [x, z] of scatter(rng, 12, 6.7, [])) p.push(part(G.ball1, '#7d74d0', { p: [x, -0.04, z], s: [0.5 + rng() * 0.5, 0.12, 0.4 + rng() * 0.4] }))
    // observatory
    p.push(part(G.cyl, '#e8e6ff', { p: [0, 0.7, -5.3], s: [1.25, 1.4, 1.25] }), part(G.cyl, '#b8b4e8', { p: [0, 1.42, -5.3], s: [1.35, 0.08, 1.35] }))
    p.push(part(new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), '#c9c4f2', { p: [0, 1.45, -5.3], s: 1.2 }))
    p.push(part(G.box, '#2a2b58', { p: [0, 2.2, -4.75], s: [0.35, 0.9, 0.6], r: [-0.55, 0, 0] }), part(G.cyl, '#f5c542', { p: [0, 2.6, -4.4], s: [0.13, 1.1, 0.13], r: [-0.9, 0, 0] }))
    p.push(part(G.box, '#3d427a', { p: [0, 0.5, -4.04], s: [0.5, 1.0, 0.05] }))
    glow.push(part(G.box, '#ffe680', { p: [0.7, 0.95, -4.15], s: [0.26, 0.26, 0.04] }), part(G.box, '#ffe680', { p: [-0.7, 0.95, -4.15], s: [0.26, 0.26, 0.04] }))
    // glowing mushrooms and star lamps
    for (const [x, z, k, c] of [[-5.2, -3.4, 1.2, '#7fe7ff'], [5.2, -3.1, 1.0, '#ff9de0'], [-6.0, 1.5, 0.8, '#ff9de0'], [5.9, 2.2, 0.9, '#7fe7ff'], [4.6, 5.0, 0.7, '#c9a8ff'], [-4.4, 5.2, 0.75, '#7fe7ff']] as const) {
      p.push(part(G.cyl, '#e8e6ff', { p: [x, 0.45 * k, z], s: [0.12 * k, 0.9 * k, 0.12 * k] }))
      glow.push(part(new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), c, { p: [x, 0.85 * k, z], s: [0.55 * k, 0.4 * k, 0.55 * k] }))
      glow.push(part(G.ball0, '#ffffff', { p: [x + 0.2 * k, 1.1 * k, z + 0.2 * k], s: 0.06 * k }))
    }
    for (const [x, z] of [[-2.4, 4.6], [2.4, 4.6], [6.4, -1.0], [-6.4, -1.3]]) {
      p.push(part(G.cyl, '#3d427a', { p: [x, 0.6, z], s: [0.05, 1.2, 0.05] }))
      glow.push(part(starGeo, '#ffe680', { p: [x, 1.35, z], s: 0.22 }))
    }
    pathStones(p, rng, '#9a94e0')
    nest(p, '#7d74d0', '#5a52a8')
    // a slow ring of light around the island and floating star motes
    const ring = new THREE.Mesh(merge([
      part(new THREE.TorusGeometry(9.6, 0.05, 4, 64), '#c9b8ff'),
      ...Array.from({ length: 10 }, (_, i) => part(starGeo, '#ffe680', { p: [Math.cos(i * 0.628) * 9.6, Math.sin(i * 0.628) * 9.6, 0], s: 0.18 })),
    ]), glowMat)
    ring.rotation.x = Math.PI / 2 - 0.25
    ring.position.y = -1.5
    const motes = new THREE.Mesh(merge(Array.from({ length: 26 }, () => part(G.octa, rng() < 0.5 ? '#ffffff' : '#ffe680', { p: polar(rng() * 6.3, 2 + rng() * 7, rng() * 6 - 1), s: 0.06 + rng() * 0.05 }))), glowMat)
    group.add(ring, motes)
    anims.push((t) => { ring.rotation.z = t * 0.08; motes.rotation.y = -t * 0.04; motes.position.y = Math.sin(t * 0.7) * 0.25 })
    anims.push(fall(group, 0.5, 7.0, -0.7, '#b8a8ff', '#ffffff', 0.9))
    anims.push(islets(group, '#5f62a8', '#33346a', [[-11.5, -1.5, -4], [10.5, -2.8, -6.5], [9.5, -3.6, 7.5]]))
    plot = plotOf('#8a7ad6', '#2e2850', '#c9a8ff')
  } else {
    // Meadow Isle (the home island; decorations go here)
    const k = ISLAND_THEMES[theme] ?? ISLAND_THEMES['']
    p.push(part(blob(7.25, 7.35, 0.7, -0.35, 0), k.grass), part(blob(7.45, 7.0, 0.35, -0.62, 0.4), k.lip))
    p.push(part(blob(7.1, 6.3, 1.1, -1.3, 0), '#c08f62'), part(blob(6.36, 6.26, 0.16, -1.92, 0.2, 0.04), '#a87a52'))
    p.push(part(blob(6.3, 5.0, 1.2, -2.55, 0.3), '#9a7050'))
    p.push(part(underside(5.0, 6.4, -3.15, 0), '#86603f'))
    // moss and grass hanging over the cliff, roots, rocks underneath
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + rng() * 0.2; p.push(part(G.ball0, k.lip, { p: polar(a, 7.05, -1.0 - rng() * 0.4), s: [0.34, 0.22 + rng() * 0.18, 0.22], r: [0, a, 0] })) }
    for (let i = 0; i < 10; i++) { const a = rng() * Math.PI * 2, l = 0.8 + rng() * 1.4; p.push(part(G.cyl, '#6a4a32', { p: polar(a, 6.2 + rng() * 0.3, -2.2 - l / 2), s: [0.04, l, 0.04], r: [0.06, a, 0.04] })) }
    for (let i = 0; i < 7; i++) p.push(part(G.ball0, i % 2 ? '#a89a8a' : '#8a7a6a', { p: polar(rng() * 6.3, 2 + rng() * 2.8, -4 - rng() * 3.5), s: [0.4 + rng() * 0.3, 0.5, 0.4] }))
    // cottage: stone base, walls, roof, chimney, round window, door, flower box
    p.push(part(G.cyl, '#c9c2b8', { p: [0, 0.1, -5.2], s: [1.25, 0.2, 1.25] }), part(G.cyl, '#f5ead0', { p: [0, 0.85, -5.2], s: [1.1, 1.3, 1.1] }))
    p.push(part(G.cone, k.roof, { p: [0, 2.15, -5.2], s: [1.6, 1.35, 1.6] }), part(G.ball0, '#ffcf40', { p: [0, 2.9, -5.2], s: 0.12 }))
    p.push(part(G.box, '#b87a5a', { p: [0.6, 2.35, -5.5], s: [0.3, 0.7, 0.3] }), part(G.box, '#6a4a3a', { p: [0.6, 2.72, -5.5], s: [0.36, 0.08, 0.36] }))
    p.push(part(G.box, '#8a5a3c', { p: [0, 0.6, -4.12], s: [0.52, 0.95, 0.08] }), part(G.box, '#f5d070', { p: [0.16, 0.6, -4.07], s: [0.06, 0.06, 0.04] }))
    p.push(part(G.cyl, '#8a5a3c', { p: [0, 1.08, -4.12], s: [0.26, 0.08, 0.26], r: [Math.PI / 2, 0, 0] }))
    for (const x of [-0.62, 0.62]) {
      p.push(part(G.cyl, '#bfe3ff', { p: [x, 1.05, -4.25], s: [0.2, 0.05, 0.2], r: [Math.PI / 2, 0, x] }))
      p.push(part(new THREE.TorusGeometry(0.21, 0.04, 4, 10), '#8a5a3c', { p: [x, 1.05, -4.22], r: [0, x * 0.55, 0] }))
      p.push(part(G.box, '#a8754a', { p: [x, 0.78, -4.2], s: [0.42, 0.1, 0.14], r: [0, x * 0.55, 0] }))
      for (let i = 0; i < 3; i++) p.push(part(G.ball0, k.flower[i % k.flower.length], { p: [x + (i - 1) * 0.12, 0.86, -4.16], s: 0.07 }))
    }
    tree(p, -5, -3.6, k.leaf[0], k.leaf[1], 1.05); tree(p, 5.2, -3.2, k.leaf[1], k.leaf[0], 0.9)
    // bushes, grass tufts and flowers in the free spots (decorations keep their places)
    const decorSpots: [number, number, number][] = [[-2.3, 4.7, 0.8], [2.3, 4.7, 0.8], [-5.4, 2.8, 1.1], [-6.2, 0.8, 0.7], [5.9, 0.3, 1.1], [-3.3, -5.5, 1.1], [3.4, -5.7, 1.1], [4.7, 4.3, 1.2], [-6.3, -2.4, 0.8], [6.2, -2.7, 1.3], [-0.2, -6.6, 0.9], [-5.6, 5.0, 1.0], [-5, -3.6, 1.2], [5.2, -3.2, 1.1], [5.6, 2.6, 0.8]]
    for (const [x, z] of scatter(rng, 4, 6.8, decorSpots)) for (let j = 0; j < 3; j++) p.push(part(G.ball1, k.leaf[j % 2], { p: [x + (j - 1) * 0.28, 0.25, z + (j % 2) * 0.2], s: 0.32 - j * 0.04 }))
    for (const [x, z] of scatter(rng, 34, 7.0, decorSpots)) p.push(part(G.cone, k.lip, { p: [x, 0.12, z], s: [0.07, 0.28, 0.07], r: [0, 0, (rng() - 0.5) * 0.5] }))
    for (const [x, z] of scatter(rng, 30, 6.9, decorSpots)) {
      const c = k.flower[Math.floor(rng() * k.flower.length)]
      p.push(part(G.cyl, k.lip, { p: [x, 0.1, z], s: [0.02, 0.2, 0.02] }), part(G.ball0, c, { p: [x, 0.22, z], s: [0.09, 0.06, 0.09] }), part(G.ball0, '#ffe066', { p: [x, 0.25, z], s: 0.035 }))
    }
    p.push(part(G.ball0, '#c9c2b8', { p: [5.6, 0.2, 2.6], s: [0.7, 0.5, 0.6] }), part(G.ball0, '#b9b2a8', { p: [5.1, 0.12, 3.1], s: [0.35, 0.25, 0.3] }))
    pathStones(p, rng, '#ece4d4')
    nest(p)
    anims.push(fall(group, 0.5, 7.05, -0.7, '#9fe0ff', '#ffffff', 1.1))
    // butterflies
    const flies = Array.from({ length: 4 }, (_, i) => {
      const m = new THREE.Mesh(merge([part(G.box, k.flower[i % k.flower.length], { p: [-0.09, 0, 0], s: [0.16, 0.02, 0.12] }), part(G.box, k.flower[(i + 1) % k.flower.length], { p: [0.09, 0, 0], s: [0.16, 0.02, 0.12] })]), toonMat)
      group.add(m); return m
    })
    anims.push((t) => flies.forEach((m, i) => {
      const a = t * 0.35 + i * 1.6
      m.position.set(Math.sin(a) * (5.6 + i * 0.4), 1.2 + Math.sin(t * 2 + i) * 0.4, Math.cos(a) * (5.6 + i * 0.4))
      m.rotation.set(0, a + Math.PI / 2, Math.sin(t * 18 + i) * 0.6)
    }))
    anims.push(islets(group, k.grass, '#9a7050', [[-11.5, -1.5, -4], [10.5, -2.8, -6.5], [9.5, -3.6, 7.5]]))
    plot = plotOf('#9a6a48', '#7a5236', '#c9c2b8')
  }

  const ground = new THREE.Mesh(merge(p), toonMat)
  group.add(ground)
  if (glow.length) group.add(new THREE.Mesh(merge(glow), glowMat))
  return {
    group, plot,
    update: (t, dt) => anims.forEach((f) => f(t, dt)),
    dispose: () => { group.traverse((o) => { if (o instanceof THREE.Mesh && o.geometry !== starGeo) o.geometry.dispose() }); plot.dispose() },
  }
}
