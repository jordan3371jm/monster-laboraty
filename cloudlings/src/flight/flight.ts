import * as THREE from 'three'
import { G, part, merge, toonMat, glowMat, dotTexture } from '../gfx/toon'
import { Sky, CloudSea, makeGlider, skyColors, addLights, mixVivid } from '../gfx/world'
import { scenesOf, sceneProp, AmbientField, FLOATERS, XMAS_PROPS, XMAS_SNOW, type Scene } from './scenes'
import { theme } from '../core/theme'
import { treeParts, presentParts } from '../gfx/xmas'
import { makeCloudling } from '../creatures/cloudling'
import { BASE, SPECIES, ELEMENT_COLOR, makeKey, rollMutation, splitKey, type Biome, type Species } from '../creatures/species'
import { seeded } from '../core/time'
import type { Weather } from '../meta/weather'
import type { FlightInput } from './input'
import { pillarGeo, boltGeo, boltMat, updraftGeo, updraftMat, meteorGeo, meteorMat, starPickGeo, butterflyGeo, butterflyMat, colorGateGeo, PROPS, auroraRibbons } from './biomeKit'
import type { Hazard } from '../creatures/species'

export interface FlightOpts {
  biome: Biome; otherBiomes: Biome[]; tutorial: boolean; guaranteed?: string
  /** force a scene (tests); otherwise each flight picks one of its sky's scenes */
  scene?: string
  inSeason: Species[]; rare: Species; goal: number
  maxEnergy: number; magnet: number; dashCooldown: number; lowQuality: boolean
  /** same seed = same sky for everyone (daily challenge) */
  seed?: number
  /** 0 = normal, up to 1 = gentle first flights (fewer hazards, slower breath) */
  ease?: number
  /** classic: reach the island · rush: 60 s against the clock · flock: bring the lost Cloudlings home
   *  endless: no island, it only gets harder · zen: no hazards, no breath, half the drops */
  mode?: FlightMode
  /** star lines grow with the upgrades, so 3 stars stay a feat (1 = no upgrades) */
  starScale?: number
  /** this week's limited Cloudlings and how much more often they show up (more in the event sky) */
  event?: Species[]; eventBoost?: number
  /** 1 on the first Lost Flock flights, 0 after five: fewer birds and storms, a hit scatters one Cloudling */
  flockEase?: number
  weather?: Weather
  /** the Weather Cloudling of the current weather (it only flies while that weather lasts) */
  weatherSpecies?: Species
  /** the Guardian of this sky: after a combo of GUARDIAN_COMBO it may come down (chance guardianChance) */
  guardian?: string; guardianChance?: number
  /** 0 normal · 1 hard · 2 extreme (see DIFFS) */
  diff?: number
}
/** Flight difficulty: harder skies pay more points, more drops and more rare Cloudlings */
export interface Difficulty {
  id: 'normal' | 'hard' | 'extreme'; level: number; icon: string
  /** score, drops, rare Cloudlings, mutations */
  score: number; drops: number; rare: number; mut: number
  /** extra hazard chance per row, chance of a second hazard, breath drain, hit damage, speed */
  hazard: number; double: number; drain: number; dmg: number; speed: number
  /** rows between breath rings (added), breath a ring gives, golden drop chance, today's rare in a cloud row */
  ringGap: number; ringBreath: number; gold: number; rareCloud: number
}
export const DIFFS: Difficulty[] = [
  { id: 'normal', level: 1, icon: 'wing', score: 1, drops: 1, rare: 1, mut: 1, hazard: 0, double: 0, drain: 1, dmg: 1, speed: 1, ringGap: 0, ringBreath: 26, gold: 0.04, rareCloud: 0 },
  { id: 'hard', level: 2, icon: 'bolt', score: 1.6, drops: 1.6, rare: 2.2, mut: 1.8, hazard: 0.16, double: 0.2, drain: 1.0, dmg: 1.15, speed: 1.12, ringGap: 0, ringBreath: 26, gold: 0.07, rareCloud: 0.1 },
  { id: 'extreme', level: 4, icon: 'flame', score: 2.6, drops: 2.4, rare: 3.5, mut: 2.8, hazard: 0.26, double: 0.4, drain: 1.0, dmg: 1.3, speed: 1.2, ringGap: 0, ringBreath: 26, gold: 0.1, rareCloud: 0.18 },
]
export const GUARDIAN_COMBO = 60
export type FlightMode = 'classic' | 'rush' | 'flock' | 'endless' | 'zen'
/** Calm flight: Cloudlings to gather for 2 and 3 stars */
export const ZEN_GOAL = [8, 15]
export const RUSH_SECONDS = 60
export const FLOCK_SIZE = 8
/** Distance lines (m) for 1, 2 and 3 stars in Endless Sky */
export const ENDLESS_STARS = [900, 1700, 2600]
export interface FlightResult {
  mode: FlightMode; delivered: number; lost: number
  caught: Record<string, number>; drops: number; dropCount: number; distance: number; landed: boolean; biome: string
  score: number; stars: number; bestCombo: number; nearMiss: number; golden: number; hits: number
}
export interface FlightHud { energy: number; flock: number; drops: number; progress: number; dash: number; combo: number; mult: number; comboT: number; score: number; rush: number; time: number; dist: number }
export interface FlightEvents {
  onDown(): void; onLanded(): void; onSfx(name: string, rate?: number): void; onHit(): void; onWow(kind: string): void
  /** the place the flight is in now (at the start and after a sky gate) */
  onScene?(id: string): void
  /** short world-space popup: 'near' | 'gold' | 'combo' | 'scatter' */
  onPop(kind: string, x: number, y: number, z: number, value?: number): void
}
/** Score thresholds for 2 and 3 stars (1 star = landing). */
export const starLine = (goal: number) => [Math.round(goal * 6), Math.round(goal * 8.5)]
export const comboMult = (c: number) => (c >= 60 ? 5 : c >= 35 ? 4 : c >= 18 ? 3 : c >= 8 ? 2 : 1)

type Kind = 'cloud' | 'ring' | 'spike' | 'storm' | 'hail' | 'bird' | 'gust' | 'trail' | 'goal' | 'gate' | 'pillar' | 'bolt' | 'updraft' | 'meteor' | 'star' | 'butterfly' | 'cgate' | 'prop'
interface Ent { kind: Kind; mesh: THREE.Object3D; x: number; y: number; z: number; r: number; vx: number; vy: number; key?: string; t: number; biome?: Biome; set?: number; vz?: number }

const FX = 8, FY0 = 1.2, FY1 = 9
const SPAWN_Z = -150
const MAX_DROPS = 72, MAX_SHOWN = 15

// ---- shared geometries (built once) ----
const ringGeo = (() => {
  const g = new THREE.TorusGeometry(1.35, 0.14, 6, 28).toNonIndexed()
  g.deleteAttribute('uv')
  const n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(g.attributes.position.getY(i), g.attributes.position.getX(i))
    c.setHSL((a / (Math.PI * 2) + 1) % 1, 0.85, 0.68)
    col.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
})()
const stormGeo = merge([
  part(G.ball1, '#5a5f8a', { s: [1.5, 1.05, 1.1] }), part(G.ball1, '#4a4f78', { p: [-1.3, -0.2, 0], s: 0.95 }),
  part(G.ball1, '#4a4f78', { p: [1.35, -0.25, 0], s: 0.9 }), part(G.ball1, '#6a6f9a', { p: [0.4, 0.75, -0.1], s: 0.85 }),
  part(G.ball1, '#6a6f9a', { p: [-0.6, 0.6, -0.2], s: 0.7 }),
  part(G.box, '#ffe14d', { p: [0.1, -1.25, 0.3], s: [0.22, 0.7, 0.14], r: [0, 0, 0.5] }),
  part(G.box, '#ffe14d', { p: [-0.1, -1.8, 0.3], s: [0.2, 0.65, 0.14], r: [0, 0, 0.5] }),
  part(G.box, '#ffe14d', { p: [0, -1.52, 0.3], s: [0.5, 0.16, 0.14] }),
  part(G.ball0, '#ffffff', { p: [-0.5, 0.05, 1.0], s: [0.2, 0.12, 0.08] }), part(G.ball0, '#ffffff', { p: [0.5, 0.05, 1.0], s: [0.2, 0.12, 0.08] }),
  part(G.ball0, '#2b2d4a', { p: [-0.48, 0.02, 1.08], s: 0.07 }), part(G.ball0, '#2b2d4a', { p: [0.52, 0.02, 1.08], s: 0.07 }),
  part(G.box, '#2b2d4a', { p: [-0.5, 0.26, 1.0], s: [0.34, 0.07, 0.06], r: [0, 0, -0.35] }),
  part(G.box, '#2b2d4a', { p: [0.5, 0.26, 1.0], s: [0.34, 0.07, 0.06], r: [0, 0, 0.35] }),
])
const birdGeo = (() => {
  const w = new THREE.BufferGeometry()
  w.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.25, -1.1, 0.25, 0.1, 0, 0, 0.3, 0, 0, -0.25, 0, 0, 0.3, 1.1, 0.25, 0.1], 3))
  w.computeVertexNormals()
  return merge([part(w, '#3fb0c0'), part(G.ball0, '#2f98a8', { s: [0.26, 0.24, 0.5] }), part(G.cone, '#ffb040', { p: [0, 0, -0.6], s: [0.09, 0.26, 0.09], r: [-Math.PI / 2, 0, 0] }),
    part(G.ball0, '#ffffff', { p: [-0.13, 0.1, -0.3], s: 0.07 }), part(G.ball0, '#ffffff', { p: [0.13, 0.1, -0.3], s: 0.07 })])
})()
const birdMat = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: toonMat.gradientMap })
const hailGeo = merge([part(G.ball0, '#e6f6ff', { s: 0.42 })])
/** thorn ball: bobs up and down in hard skies */
const spikeGeo = merge([
  part(G.ball1, '#5b3d7a', { s: 0.75 }),
  ...[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0]].map(([x, y, z]) =>
    part(G.cone, '#c94f7c', { p: [x * 0.78, y * 0.78, z * 0.78], s: [0.24, 0.55, 0.24], r: [z ? Math.PI / 2 * Math.sign(z) : 0, 0, x || y ? -Math.atan2(x, y) : 0] })),
  part(G.ball0, '#ffffff', { p: [-0.26, 0.15, 0.66], s: 0.16 }), part(G.ball0, '#ffffff', { p: [0.26, 0.15, 0.66], s: 0.16 }),
  part(G.ball0, '#2b1d3a', { p: [-0.26, 0.13, 0.78], s: 0.08 }), part(G.ball0, '#2b1d3a', { p: [0.26, 0.13, 0.78], s: 0.08 }),
  part(G.box, '#2b1d3a', { p: [-0.27, 0.36, 0.7], s: [0.28, 0.06, 0.06], r: [0, 0, -0.4] }), part(G.box, '#2b1d3a', { p: [0.27, 0.36, 0.7], s: [0.28, 0.06, 0.06], r: [0, 0, 0.4] }),
])
const trailGeo = merge([part(G.ball0, '#fff3a0', { s: 0.2 })])
const gustGeo = merge([0, 1, 2, 3, 4].map((i) => part(G.box, '#ffffff', { p: [(i % 2) * 1.2 - 0.6, (i - 2) * 0.9, (i % 3) - 1], s: [3.2, 0.07, 0.07] })))
const gustMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false })
const goalGeo = merge([
  part(G.cyl, '#8fd67a', { p: [0, 0, 0], s: [9, 1, 5] }), part(G.cone, '#a8825f', { p: [0, -3.4, 0], s: [8.6, 6, 4.8], r: [Math.PI, 0, 0] }),
  part(G.cyl, '#f5ead0', { p: [-4.5, 1.6, 0], s: [0.12, 2.4, 0.12] }), part(G.box, '#ff8a70', { p: [-3.9, 2.4, 0], s: [1.1, 0.6, 0.06] }),
  part(G.cyl, '#f5ead0', { p: [4.5, 1.6, 0], s: [0.12, 2.4, 0.12] }), part(G.box, '#ffd23f', { p: [5.1, 2.4, 0], s: [1.1, 0.6, 0.06] }),
  part(G.cone, '#2f8a6a', { p: [6.5, 1.6, -1.5], s: [1, 2.4, 1] }), part(G.cone, '#3f9a78', { p: [-6.8, 1.4, -1], s: [0.9, 2, 0.9] }),
])
/** Christmas look: a lit tree and presents wait on the landing island (built the first time it is needed) */
let goalXmasGeo: THREE.BufferGeometry | null = null
const goalXmas = () => (goalXmasGeo ??= merge([
  ...treeParts(3.4).map((g) => g.translate(3.4, 0.5, -2.2)),
  ...presentParts(2.0, -0.6, 0.6, '#ff4a5a', '#ffd23f', 0.3).map((g) => g.translate(0, 0.5, 0)),
  ...presentParts(4.6, -0.4, 0.45, '#5fb8ff', '#ffffff', -0.5).map((g) => g.translate(0, 0.5, 0)),
  ...presentParts(-2.6, -1.6, 0.55, '#b094f0', '#ffffff', 0.6).map((g) => g.translate(0, 0.5, 0)),
  ...presentParts(-3.3, -0.7, 0.4, '#8fe08a', '#ff4a5a', -0.2).map((g) => g.translate(0, 0.5, 0)),
]))
const gateGeo = new THREE.TorusGeometry(3.4, 0.35, 6, 24)
const dropGeo = merge([part(G.octa, '#8fd9ff', { s: [0.24, 0.36, 0.24] })])
const goldGeo = merge([part(G.octa, '#ffd23f', { s: [0.34, 0.5, 0.34] }), part(G.octa, '#fff3b0', { s: [0.16, 0.24, 0.16], p: [0, 0, 0.08] })])
const lineGeo = new THREE.BoxGeometry(0.03, 0.03, 3.2)
const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false, fog: false })
const MAX_PARTS = 220, LINES = 26

/** Cheap particle bursts and the glider's sparkle trail (one draw call). */
class Particles {
  points: THREE.Points
  private pos = new Float32Array(MAX_PARTS * 3); private col = new Float32Array(MAX_PARTS * 3)
  private vel = new Float32Array(MAX_PARTS * 3); private life = new Float32Array(MAX_PARTS)
  private next = 0
  constructor() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3))
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.3, map: dotTexture, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }))
    this.points.frustumCulled = false
  }
  private c = new THREE.Color()
  emit(x: number, y: number, z: number, color: string, n: number, speed = 4, up = 0) {
    this.c.set(color)
    for (let i = 0; i < n; i++) {
      const k = this.next++ % MAX_PARTS
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, sp = speed * (0.4 + Math.random() * 0.6)
      this.pos.set([x, y, z], k * 3)
      this.vel.set([Math.cos(a) * Math.cos(b) * sp, Math.sin(b) * sp + up, Math.sin(a) * Math.cos(b) * sp], k * 3)
      this.col.set([this.c.r, this.c.g, this.c.b], k * 3)
      this.life[k] = 0.5 + Math.random() * 0.35
    }
  }
  update(dt: number, dz: number) {
    let alive = 0
    for (let k = 0; k < MAX_PARTS; k++) {
      if (this.life[k] <= 0) { this.pos[k * 3 + 1] = -999; continue }
      this.life[k] -= dt
      this.pos[k * 3] += this.vel[k * 3] * dt
      this.pos[k * 3 + 1] += this.vel[k * 3 + 1] * dt
      this.pos[k * 3 + 2] += this.vel[k * 3 + 2] * dt + dz * 0.35
      if (this.pos[k * 3 + 2] > 5) this.life[k] = 0
      this.vel[k * 3 + 1] -= dt * 3
      alive++
    }
    this.points.visible = alive > 0
    this.points.geometry.attributes.position.needsUpdate = true
    this.points.geometry.attributes.color.needsUpdate = true
  }
  clear() { this.life.fill(0) }
}

export class Flight {
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(60, 1, 0.5, 500)
  hud: FlightHud = { energy: 1, flock: 0, drops: 0, progress: 0, dash: 1, combo: 0, mult: 1, comboT: 0, score: 0, rush: 0, time: 0, dist: 0 }
  state: 'idle' | 'fly' | 'down' | 'landing' | 'done' = 'idle'
  result: FlightResult = Flight.emptyResult('')
  revived = false
  /** gameplay randomness (seeded for the daily challenge); visuals keep Math.random */
  rng: () => number = Math.random
  private parts = new Particles()
  private lines: THREE.InstancedMesh
  private lineData = new Float32Array(LINES * 3)
  private goldMesh: THREE.InstancedMesh
  private combo = 0; private comboT = 0; private invuln = 0; private trailT = 0; private pts = 0
  private fovBase = 60; private fovKick = 0
  private mirageMesh: THREE.InstancedMesh
  private mirageMat = new THREE.MeshBasicMaterial({ color: '#ffb870', transparent: true, opacity: 0.5, depthWrite: false })
  private aurora = auroraRibbons()
  /** sky signature timers */
  private guardianTried = false
  private sandT = 0; private rushT = 0; private propRow = 0; private stars = new Map<number, number>(); private starSet = 0
  mode: FlightMode = 'classic'
  /** this flight's difficulty */
  df: Difficulty = DIFFS[0]
  private dropAcc = 0
  /** seconds left in Rainbow Rush */
  timeLeft = 0
  /** which skies were visited in this flight */
  visited = new Set<string>()
  static emptyResult(biome: string): FlightResult {
    return { mode: 'classic', delivered: 0, lost: 0, caught: {}, drops: 0, dropCount: 0, distance: 0, landed: false, biome, score: 0, stars: 0, bestCombo: 0, nearMiss: 0, golden: 0, hits: 0 }
  }
  private sky = new Sky()
  /** the look of this flight (see scenes.ts) and the one each sky showed last */
  place!: Scene
  private lastScene = new Map<string, string>()
  private amb: AmbientField
  private fogBase = 1
  private sea: CloudSea
  private lights: ReturnType<typeof addLights>
  private glider = makeGlider()
  /** cosmetic glider skin bought in the Workshop */
  private skin = ''
  setSkin(skin: string) { this.skin = skin; const old = this.glider.geometry; this.glider.geometry = makeGlider(skin, theme.xmas).geometry; old.dispose() }
  /** the Christmas look changed (settings): rebuild the glider */
  refreshTheme() { this.setSkin(this.skin) }
  private ents: Ent[] = []
  private followers: THREE.Mesh[] = []
  private caughtOrder: string[] = []
  private drops: { x: number; y: number; z: number; live: boolean; gold: boolean; mirage: boolean }[] = []
  private dropMesh: THREE.InstancedMesh
  private dummy = new THREE.Object3D()
  private px = 0; private py = 5; private vx = 0; private vy = 0
  private energy = 100; private dist = 0; private speed = 16; private t = 0
  private dashT = 0; private dashCd = 0; private shake = 0
  private nextRow = 40; private rowsSinceRing = 0; private nextWow = 32; private wowCount = 0
  private o!: FlightOpts
  private biome!: Biome
  private goalSpawned = false
  private trailLeft = 0
  private landT = 0

  /** quality: 0 = saver (old phones), 1 = low, 2 = full */
  constructor(private input: FlightInput, private ev: FlightEvents, quality: number | boolean) {
    const q = typeof quality === 'boolean' ? (quality ? 1 : 2) : quality
    this.sea = new CloudSea(q === 0 ? 70 : q === 1 ? 110 : 200, 240, 150, -8)
    this.lights = addLights(this.scene)
    this.amb = new AmbientField(q)
    this.sky.setQuality(q)
    this.scene.add(this.sky.mesh, this.sea.mesh, this.glider)
    this.dropMesh = new THREE.InstancedMesh(dropGeo, glowMat, MAX_DROPS)
    this.dropMesh.frustumCulled = false
    this.goldMesh = new THREE.InstancedMesh(goldGeo, glowMat, 12)
    this.goldMesh.frustumCulled = false
    this.lines = new THREE.InstancedMesh(lineGeo, lineMat, LINES)
    this.lines.frustumCulled = false
    for (let i = 0; i < LINES; i++) this.lineData.set([(Math.random() - 0.5) * 22, Math.random() * 11 - 1, -Math.random() * 60], i * 3)
    this.mirageMesh = new THREE.InstancedMesh(dropGeo, this.mirageMat, 24)
    this.mirageMesh.frustumCulled = false
    this.aurora.visible = false
    this.scene.add(this.dropMesh, this.goldMesh, this.mirageMesh, this.lines, this.parts.points, this.aurora, this.amb.points)
    this.scene.fog = new THREE.Fog('#ffffff', 70, 175)
  }

  start(o: FlightOpts) {
    this.o = o
    for (const e of this.ents) this.scene.remove(e.mesh)
    for (const f of this.followers) this.scene.remove(f)
    this.ents = []; this.followers = []; this.caughtOrder = []; this.drops = []
    this.rng = o.seed !== undefined ? seeded(o.seed) : Math.random
    this.result = Flight.emptyResult(o.biome.id)
    this.px = 0; this.py = 5; this.vx = this.vy = 0
    this.energy = o.maxEnergy; this.dist = 0; this.speed = 16; this.t = 0
    this.dashT = 0; this.dashCd = 0; this.shake = 0; this.revived = false
    this.combo = 0; this.comboT = 0; this.invuln = 0; this.fovKick = 0; this.pts = 0
    this.mode = o.tutorial ? 'classic' : o.mode ?? 'classic'
    this.df = DIFFS[o.tutorial || this.mode === 'zen' ? 0 : o.diff ?? 0] ?? DIFFS[0]
    this.timeLeft = RUSH_SECONDS; this.dropAcc = 0
    this.sandT = 0; this.rushT = 0; this.propRow = 0; this.stars.clear(); this.visited.clear()
    this.parts.clear()
    this.nextRow = o.tutorial ? 30 : 45; this.rowsSinceRing = 0; this.nextWow = 26 + this.rng() * 8; this.wowCount = 0
    this.goalSpawned = false; this.landT = 0; this.guardianTried = false
    this.trailLeft = o.tutorial ? 5 : 0
    this.setBiome(o.biome)
    this.glider.rotation.set(0, 0, 0)
    this.glider.visible = true
    this.input.reset(); this.input.moved = false
    this.state = 'fly'
    this.result.mode = this.mode
    if (o.guaranteed) this.spawnCloud(o.guaranteed, 0, 5, -70)
    if (this.mode === 'flock') {
      // eight lost Cloudlings start right behind the glider
      for (let k = 0; k < FLOCK_SIZE; k++) {
        const key = makeKey(this.pickSpecies())
        const m = makeCloudling(key, 0.95)
        m.position.set(this.px, this.py, 1.5 + k * 0.4)
        this.scene.add(m)
        this.caughtOrder.push(key)
        this.result.caught[key] = (this.result.caught[key] || 0) + 1
        m.userData.pop = 0.5
        this.followers.push(m)
      }
    }
    // the sky starts full: something to catch within the first seconds
    if (o.tutorial) { this.spawnRow(-46); this.nextRow = 70 }
    else for (let z = -36; z > SPAWN_Z; z -= 17) this.spawnRow(z, z > -90)
    this.update(0)
  }

  private setBiome(b: Biome) {
    this.biome = b
    this.visited.add(b.id)
    const c = skyColors(b.sky)
    if (b.night) {
      // Aurora Night is always night, whatever the local time
      c.top.set('#0d1238'); c.horizon.set('#2b3170'); c.light = 0.62; c.sun.set('#b8c4ff')
    }
    // the place: the sky's classic look or one of its other scenes, not the same one twice in a row
    const all = scenesOf(b.id)
    let sc = all.find((x) => x.id === this.o?.scene)
    if (!sc) {
      const pool = this.o?.tutorial ? all.slice(0, 1) : all.filter((x) => all.length < 2 || x.id !== this.lastScene.get(b.id))
      sc = pool[Math.floor(Math.random() * pool.length)] ?? all[0]
    }
    this.place = sc
    this.lastScene.set(b.id, sc.id)
    if (sc.top) c.top.copy(mixVivid(c.top, new THREE.Color(sc.top), 0.65))
    if (sc.hor) c.horizon.copy(mixVivid(c.horizon, new THREE.Color(sc.hor), 0.65))
    this.aurora.visible = !!b.night && !sc.nebula
    this.fogBase = sc.fog ?? b.fog ?? 1
    const f = this.scene.fog as THREE.Fog
    f.near = 70 * this.fogBase; f.far = 175 * this.fogBase
    this.sky.set(c.top, c.horizon, c.sun)
    this.sky.extras(sc.sun ?? 1, sc.nebula)
    ;(this.scene.fog as THREE.Fog).color.copy(c.horizon)
    this.sea.setColor(new THREE.Color(sc.sea ?? b.sea).lerp(c.horizon, 0.25))
    this.amb.set(sc.amb ?? (theme.xmas ? XMAS_SNOW : undefined), Math.random)
    this.ev.onScene?.(sc.id)
    this.lights.hemi.intensity = 1.9 * c.light
    this.lights.dir.intensity = 1.5 * c.light
    this.lights.dir.color.copy(c.sun)
  }

  resize(w: number, h: number) {
    const a = w / h
    this.camera.aspect = a
    // phones held upright: a narrower view from a little closer and higher (see the camera in update)
    this.fovBase = a < 0.8 ? 66 : a < 1.25 ? 68 : 60
    this.camera.fov = this.fovBase
    this.camera.updateProjectionMatrix()
  }

  revive() {
    this.revived = true
    this.energy = this.o.maxEnergy
    this.py = Math.max(this.py, 4)
    this.state = 'fly'
    // clear nearby hazards so the continue is fair
    for (const e of this.ents) if ((e.kind === 'storm' || e.kind === 'hail') && e.z > -40) e.z = 99
  }
  /** player chose to land after running out of breath */
  giveUp() { this.state = 'done' }

  // ---------- spawning ----------
  private add(kind: Kind, mesh: THREE.Object3D, x: number, y: number, z: number, r: number, extra: Partial<Ent> = {}): Ent {
    const e: Ent = { kind, mesh, x, y, z, r, vx: 0, vy: 0, t: Math.random() * 6, ...extra }
    mesh.position.set(x, y, z)
    this.scene.add(mesh)
    this.ents.push(e)
    return e
  }
  private spawnCloud(id: string, x: number, y: number, z: number) {
    const w = this.o.weather
    const key = makeKey(id, this.o.tutorial ? '' : rollMutation(this.rng, '', (w?.mut ?? 1) * this.df.mut, w?.favour ?? ''))
    this.add('cloud', makeCloudling(key, 0.95), x, y, z, 0.6, { key })
  }
  private spawnDrop(x: number, y: number, z: number, mirage = false) {
    const gold = !mirage && !this.o.tutorial && this.rng() < this.df.gold
    if (this.drops.length < MAX_DROPS) this.drops.push({ x, y, z, live: true, gold, mirage })
    else { const d = this.drops.find((q) => !q.live); if (d) Object.assign(d, { x, y, z, live: true, gold, mirage }) }
  }
  private pickSpecies(): string {
    const b = this.biome, tab: [string, number][] = []
    for (const el of b.elements) tab.push([BASE[el].id, 10])
    const wel = this.o.weather?.el
    if (wel) tab.push([BASE[wel].id, 10])
    for (const s of this.o.inSeason) tab.push([s.id, 3])
    for (const ob of this.o.otherBiomes) for (const el of ob.elements) tab.push([BASE[el].id, 1])
    const fusion = SPECIES.find((s) => s.rarity !== 'legendary' && s.el.length === 2 && s.el.includes(b.elements[0]) && s.el.includes(b.elements[1]) && s.el[0] !== s.el[1])
    if (fusion) tab.push([fusion.id, 0.8 * (this.o.weather?.rare ?? 1) * (b.rare ?? 1) * this.df.rare])
    const ws = this.o.weatherSpecies
    if (ws && !this.o.tutorial) tab.push([ws.id, (({ uncommon: 1.1, rare: 0.9, epic: 1.4 } as Record<string, number>)[ws.rarity] ?? 0.5) * this.df.rare])
    if (!this.o.tutorial) for (const s of this.o.event ?? []) tab.push([s.id, (({ uncommon: 2.4, rare: 0.8, epic: 0.28 } as Record<string, number>)[s.rarity] ?? 0.5) * (this.o.eventBoost ?? 1) * this.df.rare])
    let r = this.rng() * tab.reduce((a, c) => a + c[1], 0)
    for (const [id, w] of tab) if ((r -= w) <= 0) return id
    return tab[0][0]
  }
  private rx = () => (this.rng() * 2 - 1) * (FX - 1.5)
  private ry = () => FY0 + 1 + this.rng() * (FY1 - FY0 - 2)

  private spawnRow(z = SPAWN_Z, safe = false) {
    const d = this.dist / this.o.goal
    if (this.o.tutorial) {
      // light trail leading to a Drizzle, text-free tutorial
      if (this.trailLeft > 0) {
        const tx = [-3, 3.5, -1, 4, -4][5 - this.trailLeft], ty = [5, 6.5, 3.5, 5.5, 7][5 - this.trailLeft]
        const fromX = this.trailLeft === 5 ? 0 : [-3, 3.5, -1, 4, -4][4 - this.trailLeft], fromY = this.trailLeft === 5 ? 5 : [5, 6.5, 3.5, 5.5, 7][4 - this.trailLeft]
        for (let i = 0; i < 6; i++) {
          const k = i / 6
          this.add('trail', new THREE.Mesh(trailGeo, glowMat), fromX + (tx - fromX) * k, fromY + (ty - fromY) * k, z + 26 - i * 4.3, 0)
        }
        this.spawnCloud('drizzle', tx, ty, z)
        if (this.trailLeft === 3) this.add('ring', new THREE.Mesh(ringGeo, glowMat), 1, 4.5, z + 13, 1.5)
        this.trailLeft--
      } else for (let i = 0; i < 6; i++) this.spawnDrop(Math.sin(i * 0.8) * 3, 5 + Math.cos(i * 0.8) * 1.5, z - i * 3)
      return
    }
    this.rowsSinceRing++
    const ringEvery = ((this.o.ease ?? 0) > 0.5 ? 6 : 9) + this.df.ringGap + (this.mode === 'endless' ? Math.floor(this.dist / 1200) : 0)
    if (this.rowsSinceRing >= ringEvery) { this.rowsSinceRing = 0; return this.patRing(z) }
    const hazard = safe || this.mode === 'zen' ? 0 : Math.min(0.78 + this.df.hazard * 0.45, (0.26 + d * 0.34 + this.df.hazard) * (1 - 0.4 * (this.o.ease ?? 0)) * (this.mode === 'flock' ? 1 - 0.3 * (this.o.flockEase ?? 0) : 1))
    const r = this.rng()
    // scenery on the sides, a different look for every sky
    // scenes other than a sky's classic look are richer: scenery every other row
    if (++this.propRow % (this.place && this.place.id !== this.biome.id ? 2 : 3) === 0) this.patProp(z)
    if (r < hazard) {
      this.hazardAt(z, d)
      // hard skies: often a second obstacle right behind the first
      if (this.rng() < this.df.double) this.hazardAt(z - 9, d)
    } else if (this.biome.feature && r < hazard + 0.08) this.patFeature(z)
    else if (r < hazard + (this.mode === 'flock' ? 0 : this.mode === 'zen' ? 0.05 : 0.1)) this.patClouds(z)
    else if (r < hazard + 0.6) this.patDrops(z)
    else if (r < hazard + (this.mode === 'rush' ? 0.7 : 0.64)) this.patRing(z)
    else this.patDrops(z)
  }
  private hazardAt(z: number, d: number) {
    // hard skies have their own obstacles: walls of storm clouds and bobbing thorn balls
    if (this.df.hazard > 0 && this.rng() < 0.3 + this.df.hazard * 0.4) return this.rng() < 0.5 ? this.patWall(z, d) : this.patSpikes(z)
    {
      switch (this.pickHazard()) {
        case 'storm': this.patStorm(z, d); break
        case 'hail': this.patHail(z); break
        case 'bird': this.patBird(z); break
        case 'gust': this.patGust(z); break
        case 'pillar': this.patPillar(z, d); break
        case 'bolt': this.patBolt(z); break
        case 'updraft': this.patUpdraft(z); break
        case 'mirage': this.patMirage(z); break
        case 'meteor': this.patMeteor(z); break
      }
    }
  }
  /** a wall of storm clouds with one way through, and a reward in the gap */
  private patWall(z: number, d: number) {
    const gx = this.rx() * 0.8, gy = this.ry(), gap = 3.1 - Math.min(0.6, d * 0.6) - (this.df.id === 'extreme' ? 0.3 : 0)
    for (let ix = 0; ix < 6; ix++) for (let iy = 0; iy < 3; iy++) {
      const x = -FX + 0.6 + ix * ((FX * 2 - 1.2) / 5), y = FY0 + 0.6 + iy * ((FY1 - FY0 - 1.2) / 2)
      if (Math.hypot(x - gx, y - gy) < gap + 0.5) continue
      const m = new THREE.Mesh(stormGeo, toonMat)
      m.scale.setScalar(0.85)
      this.add('storm', m, x, y, z - (ix + iy) % 2 * 0.6, 1.6)
    }
    for (let i = 0; i < 5; i++) this.spawnDrop(gx, gy, z + 8 - i * 3)
  }
  /** thorn balls bobbing up and down across the way */
  private patSpikes(z: number) {
    const n = this.df.id === 'extreme' ? 4 : 3, x0 = this.rng() * 2.5
    for (let i = 0; i < n; i++) {
      const x = THREE.MathUtils.clamp(-FX + 1.5 + x0 + i * ((FX * 2 - 3) / n), -FX + 1, FX - 1)
      this.add('spike', new THREE.Mesh(spikeGeo, toonMat), x, 5, z - i * 5, 1.05, { set: i })
    }
  }
  private patClouds(z: number) {
    const n = 1 + Math.floor(this.rng() * 1.8), id = this.df.rareCloud && this.rng() < this.df.rareCloud ? this.o.rare.id : this.pickSpecies()
    const x0 = this.rx() * 0.7, y0 = this.ry(), dx = (this.rng() - 0.5) * 2.6, dy = (this.rng() - 0.5) * 1.2
    for (let i = 0; i < n; i++)
      this.spawnCloud(this.rng() < 0.85 ? id : this.pickSpecies(), THREE.MathUtils.clamp(x0 + dx * i, -FX + 1, FX - 1), THREE.MathUtils.clamp(y0 + dy * i, FY0 + 0.5, FY1 - 0.5), z - i * 4.5)
  }
  private patRing(z: number) {
    const x = this.rx(), y = this.ry()
    this.add('ring', new THREE.Mesh(ringGeo, glowMat), x, y, z, 1.5)
    for (let i = 1; i <= 3; i++) this.spawnDrop(x, y, z - i * 3)
    this.rowsSinceRing = 0
  }
  private patDrops(z: number) {
    const x = this.rx() * 0.6, y = this.ry(), ph = this.rng() * 6
    for (let i = 0; i < 7; i++) this.spawnDrop(x + Math.sin(ph + i * 0.7) * 2.2, THREE.MathUtils.clamp(y + Math.cos(ph + i * 0.7) * 1.4, FY0, FY1), z - i * 2.8)
  }
  private patStorm(z: number, d: number) {
    const x = this.rx()
    const y = this.ry()
    const m = new THREE.Mesh(stormGeo, toonMat)
    m.scale.setScalar(1.25)
    this.add('storm', m, x, y, z, 2.3, { vx: (this.rng() - 0.5) * (1 + d * 2.5) })
    if (d > 0.35 && this.rng() < 0.6) {
      const m2 = new THREE.Mesh(stormGeo, toonMat)
      m2.scale.setScalar(1.1)
      this.add('storm', m2, x > 0 ? x - 8 : x + 8, this.ry(), z - 6, 2.1)
    }
    // a tempting line of drops through the safe side
    const sx = x > 0 ? x - 4.5 : x + 4.5
    for (let i = 0; i < 4; i++) this.spawnDrop(sx, y, z + 4 - i * 3)
  }
  private patHail(z: number) {
    for (let i = 0; i < 6; i++)
      this.add('hail', new THREE.Mesh(hailGeo, toonMat), this.rx(), FY1 + 2 + this.rng() * 5, z - i * 3.5, 0.75, { vy: -1.6 - this.rng(), vx: (this.rng() - 0.5) * 1.5 })
  }
  private patBird(z: number) {
    const side = this.rng() < 0.5 ? -1 : 1
    this.add('bird', new THREE.Mesh(birdGeo, birdMat), side * 14, this.ry(), z, 1.2, { vx: -side * (2.2 + this.rng() * 1.5) })
  }
  private patGust(z: number) {
    const dir = this.rng() < 0.5 ? -1 : 1
    this.add('gust', new THREE.Mesh(gustGeo, gustMat), this.rx() * 0.5, this.ry(), z, 4.2, { vx: dir })
    this.patDrops(z - 10)
  }
  private pickHazard(): Hazard {
    const hz = (Object.entries(this.biome.hazards) as [Hazard, number][]).map(([k, w]) => [k, this.mode === 'flock' && (k === 'bird' || k === 'storm') ? w * (2 - (this.o.flockEase ?? 0) * 0.8) + 2 - (this.o.flockEase ?? 0) * 1.5 : w] as [Hazard, number])
    let r = this.rng() * hz.reduce((a, [, w]) => a + w, 0)
    for (const [k, w] of hz) if ((r -= w) <= 0) return k
    return 'storm'
  }
  // ---- sky signature patterns ----
  private patProp(z: number) {
    // which piece is only a look: Math.random keeps the seeded gameplay of the daily challenge unchanged
    const ids = this.place?.props ?? [this.biome.props]
    // Christmas: a tree, a snowman or presents now and then among the scenery
    const pool = theme.xmas && Math.random() < 0.4 ? XMAS_PROPS : ids
    const pid = pool[Math.floor(Math.random() * pool.length)], geo = sceneProp(pid)
    if (!geo) return
    const side = this.rng() < 0.5 ? -1 : 1
    const m = new THREE.Mesh(geo, toonMat)
    const fl = FLOATERS.has(pid)
    // flat floaters (kites, lollipops) face the camera more or less
    m.rotation.y = fl ? (this.rng() - 0.5) * 1.2 : this.rng() * 6
    m.scale.setScalar(0.8 + this.rng() * 0.6)
    // narrow (portrait) screens see less to the sides: bring the scenery in
    const wx = this.camera.aspect < 0.8 ? 0.68 : 1
    this.add('prop', m, side * ((fl ? 12 : 13) + this.rng() * 9) * wx, fl ? 6 + this.rng() * 8 : -2.5 + this.rng() * 4, z - this.rng() * 10, 0)
    // now and then a big one far out, for depth
    const rich = this.place && this.place.id !== this.biome.id
    if (Math.random() < (rich ? 0.6 : 0.35)) {
      const fid = ids[Math.floor(Math.random() * ids.length)]
      const far = new THREE.Mesh(sceneProp(fid)!, toonMat)
      far.rotation.y = FLOATERS.has(fid) ? (Math.random() - 0.5) * 1.2 : Math.random() * 6
      far.scale.setScalar(rich ? 2.6 + Math.random() * 1.6 : 2.2 + Math.random() * 1.4)
      this.add('prop', far, -side * (28 + Math.random() * 14) * (wx < 1 ? 0.7 : 1), -5 + Math.random() * 7, z - 20 - Math.random() * 20, 0)
    }
  }
  private patPillar(z: number, d: number) {
    const n = 1 + (d > 0.4 && this.rng() < 0.5 ? 1 : 0)
    for (let i = 0; i < n; i++) {
      const top = 3.5 + this.rng() * (FY1 - 4)
      const x = this.rx()
      this.add('pillar', new THREE.Mesh(pillarGeo, toonMat), x, top, z - i * 8, 1.15)
      // reward for flying over it
      for (let k = 0; k < 3; k++) this.spawnDrop(x, Math.min(FY1, top + 1.6), z - i * 8 + 3 - k * 3)
    }
  }
  private patBolt(z: number) {
    const x = this.rx()
    this.add('bolt', new THREE.Mesh(boltGeo, boltMat()), x, 0, z, 1.1)
    const sx = x > 0 ? x - 4 : x + 4
    for (let k = 0; k < 4; k++) this.spawnDrop(sx, this.ry(), z + 6 - k * 3)
  }
  private patUpdraft(z: number) {
    const x = this.rx() * 0.8
    this.add('updraft', new THREE.Mesh(updraftGeo, updraftMat), x, -1, z, 2)
    for (let k = 0; k < 5; k++) this.spawnDrop(x, FY1 - 0.6, z - 2 - k * 2.5)
  }
  private patMirage(z: number) {
    // a shimmering line of fake drops next to a real one
    const x = this.rx() * 0.6, y = this.ry(), off = this.rng() < 0.5 ? -3 : 3
    for (let k = 0; k < 6; k++) { this.spawnDrop(x, y, z - k * 2.8, true); this.spawnDrop(x + off, y, z - k * 2.8 - 1.4) }
  }
  private patMeteor(z: number) {
    const side = this.rng() < 0.5 ? -1 : 1
    const tx = this.rx(), ty = this.ry()
    const T = Math.abs(z) / Math.max(14, this.speed) * 0.8
    const sx = side * 16, sy = FY1 + 6
    const m = new THREE.Mesh(meteorGeo, meteorMat)
    this.add('meteor', m, sx, sy, z, 0.95, { vx: (tx - sx) / T, vy: (ty - sy) / T, vz: Math.abs(z) / T * 0.25 })
  }
  private patFeature(z: number) {
    const f = this.biome.feature
    if (f === 'butterflies') {
      const y = this.ry()
      for (let k = 0; k < 4; k++) this.add('butterfly', new THREE.Mesh(butterflyGeo, butterflyMat), this.rx(), y + (this.rng() - 0.5) * 2, z - k * 4, 0.9, { vx: (this.rng() - 0.5) * 3 })
    } else if (f === 'constellation') {
      // five stars in a little shape: catch them all for a bonus
      const id = ++this.starSet, cx = this.rx() * 0.6, cy = this.ry()
      const shape = [[0, 1.4], [1.3, 0.5], [0.8, -1.1], [-0.8, -1.1], [-1.3, 0.5]]
      shape.forEach(([dx, dy], k) => this.add('star', new THREE.Mesh(starPickGeo, glowMat), cx + dx * 1.3, THREE.MathUtils.clamp(cy + dy, FY0 + 0.3, FY1 - 0.3), z - k * 3, 1.2, { set: id }))
      this.stars.set(id, shape.length)
    } else if (f === 'colorgate') {
      this.add('cgate', new THREE.Mesh(colorGateGeo, glowMat), this.rx() * 0.6, this.ry(), z, 2.4)
    }
  }
  private special() {
    const z = SPAWN_Z, sp = this.biome.special
    if (sp === 'butterflySwarm') {
      for (let k = 0; k < 12; k++) this.add('butterfly', new THREE.Mesh(butterflyGeo, butterflyMat), this.rx(), this.ry(), z - k * 2.5, 0.9, { vx: (this.rng() - 0.5) * 4 })
    } else if (sp === 'avalanche') {
      for (let k = 0; k < 14; k++) this.add('hail', new THREE.Mesh(hailGeo, toonMat), this.rx(), FY1 + 2 + this.rng() * 6, z - k * 3, 0.75, { vy: -2.2 - this.rng(), vx: (this.rng() - 0.5) * 2 })
      for (let k = 0; k < 12; k++) this.spawnDrop(Math.sin(k) * 4, FY0 + 1, z - k * 3.5)
    } else if (sp === 'thunderRun') {
      for (let k = 0; k < 5; k++) this.add('bolt', new THREE.Mesh(boltGeo, boltMat()), (k % 2 ? 1 : -1) * (2 + this.rng() * 4), 0, z - k * 9, 1.1)
      for (let k = 0; k < 16; k++) this.spawnDrop(Math.sin(k * 0.7) * 1.5, this.ry(), z - k * 2.8)
    } else if (sp === 'sandstorm') {
      this.sandT = 8
      for (let k = 0; k < 20; k++) this.spawnDrop(Math.cos(k * 0.6) * 3, 5 + Math.sin(k * 0.6) * 2, z - 20 - k * 2)
    } else if (sp === 'meteorShower') {
      for (let k = 0; k < 6; k++) this.patMeteor(z - k * 12)
      for (let k = 0; k < 4; k++) this.patFeature(z - 30 - k * 20)
    } else if (sp === 'rainbowRush') {
      for (let k = 0; k < 3; k++) this.add('cgate', new THREE.Mesh(colorGateGeo, glowMat), Math.sin(k * 2) * 4, 5 + Math.cos(k * 2) * 2, z - k * 18, 2.4)
    }
    this.ev.onWow(sp)
  }
  private wow() {
    if (this.wowCount > 0 && this.rng() < 0.5) { this.wowCount++; return this.special() }
    const z = SPAWN_Z
    const kinds = this.mode === 'flock' ? ['cascade'] : ['flock', 'cascade']
    if (this.o.otherBiomes.length && this.wowCount > 0) kinds.push('gate')
    const kind = this.wowCount === 0 && this.mode !== 'flock' ? 'flock' : kinds[Math.floor(this.rng() * kinds.length)]
    this.wowCount++
    if (kind === 'flock') {
      // rare flock: a V of clouds led by today's rare species
      const id = this.pickSpecies(), cy = this.ry()
      this.spawnCloud(this.o.rare.id, 0, cy, z)
      for (let i = 1; i <= 2; i++) for (const s of [-1, 1]) this.spawnCloud(id, s * i * 1.25, cy + (i % 2) * 0.4, z - i * 2.6)
      for (let i = 0; i < 10; i++) this.spawnDrop(Math.sin(i) * 2, cy + Math.cos(i) * 1.2, z - 12 - i * 2.2)
    } else if (kind === 'cascade') {
      for (let i = 0; i < 36; i++) this.spawnDrop(Math.cos(i * 0.5) * 3.2, 5 + Math.sin(i * 0.5) * 2.6, z - i * 1.7)
    } else {
      const ob = this.o.otherBiomes[Math.floor(this.rng() * this.o.otherBiomes.length)]
      const all = [this.o.biome, ...this.o.otherBiomes].filter((b) => b.id !== this.biome.id)
      const target = all.includes(ob) ? ob : all[0]
      const m = new THREE.Mesh(gateGeo, new THREE.MeshBasicMaterial({ color: target.sky }))
      this.add('gate', m, 0, 5, z, 3.2, { biome: target })
      for (let i = 0; i < 8; i++) this.spawnDrop(0, 5, z + 16 - i * 2)
    }
    this.ev.onWow(kind)
  }

  // ---------- frame ----------
  update(dt: number) {
    this.t += dt
    const o = this.o
    if (this.state === 'fly') {
      const dashing = this.dashT > 0
      this.dashT -= dt; this.dashCd -= dt; this.invuln -= dt
      if (this.input.takeDash() && this.dashCd <= 0) { this.dashT = 1.1; this.dashCd = o.dashCooldown; this.fovKick = 1; this.ev.onSfx('dash') }
      const targetSpeed = (16 + Math.min(10, (this.dist / 1500) * 8)) * this.df.speed * (dashing ? 1.75 : 1)
      this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 4)

      // steering
      let tvx = 0, tvy = 0
      const m = this.input.mouse
      if (m) {
        tvx = THREE.MathUtils.clamp((m.x * (FX + 0.5) - this.px) * 5, -12, 12)
        tvy = THREE.MathUtils.clamp((5.1 + m.y * 4.6 - this.py) * 5, -10, 10)
      } else { const a = this.input.axis(); tvx = a.x * 12; tvy = a.y * 9.5 }
      const k = Math.min(1, dt * 9)
      this.vx += (tvx - this.vx) * k; this.vy += (tvy - this.vy) * k
      this.px = THREE.MathUtils.clamp(this.px + this.vx * dt, -FX, FX)
      this.py = THREE.MathUtils.clamp(this.py + this.vy * dt, FY0, FY1)

      // breath: no drain until the player has learned to steer in the tutorial
      const breathless = this.mode === 'rush' || this.mode === 'zen'
      // in Endless Sky the breath runs out faster and faster
      const endless = this.mode === 'endless' ? 1 + this.dist / 2500 : 1
      if (!breathless && !(o.tutorial && this.trailLeft > 0)) this.energy -= (o.tutorial ? 1.2 : 2.6 * endless * this.df.drain * (1 - 0.55 * (o.ease ?? 0))) * dt
      if (this.mode === 'rush') {
        this.timeLeft -= dt
        if (this.timeLeft <= 0) {
          // time is up: glide down, the run counts as completed
          this.timeLeft = 0; this.state = 'landing'; this.landT = 0.4
          this.result.landed = true; this.result.distance = this.dist; this.finish(); this.ev.onSfx('land')
        }
      }
      this.dist += this.speed * dt
      // combo window
      if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0 }
      this.pts += dt * 2
      if (this.energy <= 0) {
        this.energy = 0
        this.state = 'down'
        this.result.distance = this.dist
        this.combo = 0
        this.finish()
        this.ev.onDown()
      }
      // spawning
      if (!this.goalSpawned && this.state === 'fly') {
        if (this.dist >= this.nextRow) { this.nextRow += o.tutorial ? 26 : 17; this.spawnRow() }
        if (!o.tutorial && this.t >= this.nextWow) { this.nextWow = this.t + 28 + this.rng() * 12; this.wow(); this.nextRow += 30 }
        const tutDone = o.tutorial && this.trailLeft === 0 && this.dist > 300
        const islandAhead = this.mode !== 'rush' && this.mode !== 'endless'
        if ((islandAhead && this.dist >= o.goal * (this.o.biome.goal ?? 1) + SPAWN_Z) || tutDone) {
          this.goalSpawned = true
          const goal = new THREE.Mesh(goalGeo, toonMat)
          if (theme.xmas) goal.add(new THREE.Mesh(goalXmas(), toonMat))
          this.add('goal', goal, 0, 1.5, SPAWN_Z - 10, 0)
        }
      }
      // sparkle trail from the wing tips
      this.trailT -= dt
      if (this.trailT <= 0) {
        this.trailT = this.dashT > 0 ? 0.02 : 0.07
        const g = this.glider.rotation.z
        for (const side of [-1, 1]) this.parts.emit(this.px + side * 1.6 * Math.cos(g), this.py + 0.45 + side * 1.6 * Math.sin(g), 0.55, this.dashT > 0 ? '#fff3a0' : '#ffffff', 1, 0.3)
      }
    } else if (this.state === 'down') {
      this.speed += (5 - this.speed) * Math.min(1, dt * 2)
      this.py = Math.max(FY0 - 0.5, this.py - dt * 1.2)
    } else if (this.state === 'landing') {
      this.landT += dt
      this.speed += (0 - this.speed) * Math.min(1, dt * 3)
      this.px += (0 - this.px) * Math.min(1, dt * 3)
      this.py += (3.3 - this.py) * Math.min(1, dt * 3)
      if (this.landT > 1.6) { this.state = 'done'; this.ev.onLanded() }
    }

    const dz = this.speed * dt
    this.sea.scroll(dz, this.t)
    if (this.o) {
      if (this.rushT > 0) this.rushT -= dt
      if (this.sandT > 0) this.sandT -= dt
      // sandstorm: the horizon closes in for a few seconds
      const f = this.scene.fog as THREE.Fog, base = this.fogBase
      const sand = this.sandT > 0 ? Math.min(1, this.sandT, 8 - this.sandT) : 0
      f.near = THREE.MathUtils.lerp(70 * base, 12, sand); f.far = THREE.MathUtils.lerp(175 * base, 55, sand)
    }
    this.parts.update(dt, dz)
    this.amb.update(dt, dz, this.t)
    const magnet = this.o ? this.o.magnet * (this.dashT > 0 ? 1.4 : 1) : 1.6

    // entities
    for (let i = this.ents.length - 1; i >= 0; i--) {
      const e = this.ents[i]
      const prevZ = e.z
      e.z += dz + (e.vz ?? 0) * dt; e.t += dt
      e.x += e.vx * dt * (e.kind === 'gust' ? 0 : 1); e.y += e.vy * dt
      const dx = e.x - this.px, dy = e.y - this.py, dxy = Math.hypot(dx, dy)
      const near = Math.abs(e.z) < 1.4 + dz
      const live = this.state === 'fly'
      switch (e.kind) {
        case 'cloud':
          e.mesh.position.y = e.y + Math.sin(e.t * 2.4) * 0.18
          e.mesh.rotation.z = Math.sin(e.t * 1.7) * 0.12
          if (live && e.z > -14 && e.z < 2 && dxy < magnet * 2.4) { e.x -= dx * Math.min(1, dt * 5); e.y -= dy * Math.min(1, dt * 5) }
          if (live && near && dxy < magnet) { this.catch(e); this.ents.splice(i, 1); continue }
          break
        case 'ring':
          e.mesh.rotation.z += dt * 1.5
          if (live && near && dxy < e.r) {
            this.energy = Math.min(this.o.maxEnergy, this.energy + this.df.ringBreath); this.ev.onSfx('ring')
            if (this.mode === 'rush') { this.timeLeft += 2; this.ev.onPop('time', e.x, e.y, 0, 2) }; this.bump(e.x, e.y, 0); this.pts += 20 * comboMult(this.combo)
            this.parts.emit(e.x, e.y, 0, '#ffe680', 16, 6); e.z = 99
          }
          break
        case 'storm':
          if (e.x > FX - 1 || e.x < -FX + 1) e.vx *= -1
          e.mesh.rotation.z = Math.sin(e.t * 3) * 0.05
          if (live && near && dxy < e.r && this.dashT <= 0 && this.invuln <= 0) { this.hit(25, true); e.z = 3 }
          else if (live && prevZ < 0 && e.z >= 0 && dxy < e.r + 1.5 && this.invuln <= 0) this.nearMiss(e)
          break
        case 'spike':
          // bobs between the clouds and the top of the sky, each one out of step with the next
          e.y = 5.1 + Math.sin(e.t * 1.9 + (e.set ?? 0) * 2.1) * 3.4
          e.mesh.rotation.z += dt * 2.5
          if (live && near && dxy < e.r && this.dashT <= 0 && this.invuln <= 0) { this.hit(18, true); e.z = 3 }
          else if (live && prevZ < 0 && e.z >= 0 && dxy < e.r + 1.5 && this.invuln <= 0) this.nearMiss(e)
          break
        case 'hail':
          e.mesh.rotation.x += dt * 4
          if (e.y < FY0 - 1) e.vy = 0
          if (live && near && dxy < e.r && this.dashT <= 0 && this.invuln <= 0) { this.hit(10, false); e.z = 99 }
          break
        case 'bird':
          e.mesh.rotation.y = e.vx > 0 ? -Math.PI / 2 : Math.PI / 2
          e.mesh.rotation.z = Math.sin(e.t * 12) * 0.3
          if (live && near && dxy < e.r && this.dashT <= 0) { this.scatter(2); this.combo = 0; e.z = 99 }
          break
        case 'gust':
          e.mesh.position.x = e.x + ((e.t * 6 * e.vx) % 3)
          if (live && Math.abs(e.z) < 9 && dxy < e.r) this.vx += e.vx * 26 * dt
          break
        case 'trail':
          e.mesh.scale.setScalar(1 + Math.sin(e.t * 5) * 0.25)
          if (dxy < 1.2 && Math.abs(e.z) < 2) e.z = 99
          break
        case 'gate':
          e.mesh.rotation.z += dt * 0.6
          if (live && near && e.biome) { if (dxy < e.r) { this.setBiome(e.biome); this.energy = Math.min(this.o.maxEnergy, this.energy + 15); this.ev.onSfx('ring'); this.parts.emit(this.px, this.py, 0, e.biome.sky, 30, 8) } e.biome = undefined }
          break
        case 'pillar':
          // only the part above the clouds matters: fly over the tip or around it
          if (live && near && Math.abs(dx) < e.r && this.py < e.y + 0.25 && this.dashT <= 0 && this.invuln <= 0) { this.hit(20, true); e.z = 3 }
          else if (live && prevZ < 0 && e.z >= 0 && Math.abs(dx) < e.r + 1.5 && this.py < e.y + 1.5 && this.invuln <= 0) this.nearMiss(e)
          break
        case 'bolt': {
          // warns while far away, strikes when close
          const strike = e.z > -24
          const mat = (e.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial
          mat.opacity = strike ? 0.95 : 0.16 + Math.abs(Math.sin(e.t * 6)) * 0.12
          e.mesh.scale.x = strike ? 1.6 + Math.sin(e.t * 40) * 0.3 : 1
          if (strike && !e.set) { e.set = 1; this.ev.onSfx('hit', 1.6); this.parts.emit(e.x, 6, e.z, '#fff3a0', 10, 6) }
          if (live && strike && near && Math.abs(dx) < e.r && this.dashT <= 0 && this.invuln <= 0) { this.hit(15, true); e.z = 3 }
          else if (live && strike && prevZ < 0 && e.z >= 0 && Math.abs(dx) < e.r + 1.5 && this.invuln <= 0) this.nearMiss(e)
          break
        }
        case 'updraft':
          e.mesh.rotation.y += dt * 2
          if (live && Math.abs(e.z) < 5 && Math.abs(dx) < e.r) { this.vy += 34 * dt; if (Math.random() < 0.3) this.parts.emit(this.px, this.py - 0.5, 0.5, '#ffd9a0', 1, 1.5, 2) }
          break
        case 'meteor':
          e.mesh.rotation.z += dt * 5
          if (Math.random() < 0.7) this.parts.emit(e.x, e.y, e.z, '#ffe680', 1, 0.6)
          if (live && Math.abs(e.z) < 1.6 + dz && dxy < e.r && this.dashT <= 0 && this.invuln <= 0) { this.hit(15, false); e.z = 99 }
          else if (live && prevZ < 0 && e.z >= 0 && dxy < e.r + 1.5 && this.invuln <= 0) this.nearMiss(e)
          if (e.y < FY0 - 3) e.z = 99
          break
        case 'star':
          e.mesh.rotation.z += dt * 2
          e.mesh.scale.setScalar(1 + Math.sin(e.t * 6) * 0.15)
          if (live && e.z > -9 && e.z < 2 && dxy < magnet * 1.8) { e.x -= dx * Math.min(1, dt * 7); e.y -= dy * Math.min(1, dt * 7) }
          if (live && near && dxy < Math.max(1.2, magnet)) {
            this.bump(e.x, e.y, 0); this.pts += 25 * comboMult(this.combo); this.ev.onSfx('ring', 1.5)
            this.parts.emit(e.x, e.y, 0, '#fff2a0', 8, 4)
            const left = (this.stars.get(e.set!) ?? 1) - 1
            this.stars.set(e.set!, left)
            if (left === 0) { this.result.drops += 25; this.pts += 300; this.ev.onPop('constellation', e.x, e.y + 1, 0, 25); this.ev.onSfx('levelup') }
            e.z = 99
          }
          break
        case 'butterfly':
          e.x += Math.sin(e.t * 2) * dt * 2
          e.mesh.rotation.y = Math.sin(e.t * 18) * 0.9
          e.mesh.rotation.z = Math.sin(e.t * 2) * 0.3
          if (live && near && dxy < Math.max(1.3, magnet)) {
            this.bump(e.x, e.y, 0); this.result.drops += 3; this.pts += 40 * comboMult(this.combo)
            this.parts.emit(e.x, e.y, 0, '#ffb3d1', 10, 3, 1); this.ev.onSfx('catch', 1.3); this.ev.onPop('gold', e.x, e.y, 0, 3); e.z = 99
          }
          break
        case 'cgate':
          e.mesh.rotation.z += dt * 0.8
          if (live && near && dxy < e.r && !e.set) {
            e.set = 1; this.rushT = 8; this.energy = Math.min(this.o.maxEnergy, this.energy + 10)
            this.parts.emit(this.px, this.py, 0, '#ffb3d1', 24, 7); this.ev.onPop('rush', this.px, this.py + 1, 0); this.ev.onSfx('wow')
          }
          break
        case 'goal':
          if (live && e.z > -16) { this.state = 'landing'; this.result.landed = true; this.result.distance = this.dist; this.finish(); this.ev.onSfx('land') }
          if (this.state !== 'fly' && e.z > -12) e.z = -12
          break
      }
      if (e.z > 14) { this.scene.remove(e.mesh); this.ents.splice(i, 1); continue }
      if (e.kind !== 'cloud') e.mesh.position.y = e.y
      e.mesh.position.x = e.kind === 'gust' ? e.mesh.position.x : e.x
      e.mesh.position.z = e.z
    }

    // drops (instanced): blue ones and rare golden ones
    let n = 0, ng = 0
    const dropVal = (this.o?.weather?.drops ?? 1) * this.df.drops * (this.rushT > 0 ? 2 : 1) * (this.mode === 'zen' ? 0.35 : 1)
    let nm = 0
    for (const d of this.drops) {
      if (!d.live) continue
      d.z += dz
      if (d.z > 7) { d.live = false; continue }
      const dx = d.x - this.px, dy = d.y - this.py, dxy = Math.hypot(dx, dy)
      if (!d.mirage && this.state === 'fly' && d.z > -9 && dxy < magnet * 1.8) { d.x -= dx * Math.min(1, dt * 7); d.y -= dy * Math.min(1, dt * 7) }
      if (d.mirage && this.state === 'fly' && Math.abs(d.z) < 1.2 + dz && dxy < 1.3) {
        // a mirage: nothing there, but it does not break the combo
        d.live = false; this.parts.emit(d.x, d.y, 0, '#ffb870', 6, 2); this.ev.onPop('mirage', d.x, d.y + 0.6, 0); continue
      }
      if (!d.mirage && this.state === 'fly' && Math.abs(d.z) < 1.2 + dz && dxy < Math.max(1.1, magnet * 0.8)) {
        d.live = false
        this.bump(d.x, d.y, d.z)
        // fractions add up, so weather bonuses and the Calm Sky reduction really apply
        this.dropAcc += (d.gold ? 5 : 1) * dropVal
        const v = Math.floor(this.dropAcc); this.dropAcc -= v
        this.result.drops += v; this.result.dropCount++
        this.pts += (d.gold ? 50 : 10) * comboMult(this.combo)
        if (d.gold) { this.result.golden++; this.parts.emit(d.x, d.y, 0, '#ffd23f', 14, 5); this.ev.onPop('gold', d.x, d.y, 0, v); this.ev.onSfx('ring', 1.3) }
        else this.ev.onSfx('drop', 0.9 + Math.min(0.5, this.combo * 0.012))
        continue
      }
      this.dummy.position.set(d.x, d.y + Math.sin(this.t * 3 + d.z) * 0.1, d.z)
      this.dummy.rotation.set(0, this.t * 3 + d.x, 0)
      this.dummy.scale.setScalar(1)
      this.dummy.updateMatrix()
      if (d.mirage) { if (nm < 24) { this.dummy.position.x += Math.sin(this.t * 9 + d.z) * 0.08; this.dummy.updateMatrix(); this.mirageMesh.setMatrixAt(nm++, this.dummy.matrix) } }
      else if (d.gold && ng < 12) this.goldMesh.setMatrixAt(ng++, this.dummy.matrix)
      else this.dropMesh.setMatrixAt(n++, this.dummy.matrix)
    }
    this.dropMesh.count = n; this.goldMesh.count = ng; this.mirageMesh.count = nm
    this.mirageMesh.instanceMatrix.needsUpdate = true
    this.mirageMat.opacity = 0.35 + Math.sin(this.t * 7) * 0.15
    this.dropMesh.instanceMatrix.needsUpdate = true
    this.goldMesh.instanceMatrix.needsUpdate = true

    // speed lines while dashing or fast
    const fast = this.state === 'fly' ? Math.max(this.dashT > 0 ? 1 : 0, (this.speed - 20) / 12) : 0
    this.lines.visible = fast > 0.05
    if (this.lines.visible) {
      lineMat.opacity = 0.55 * Math.min(1, fast)
      for (let i = 0; i < LINES; i++) {
        const z = this.lineData[i * 3 + 2] + dz * 2.2
        this.lineData[i * 3 + 2] = z > 12 ? -60 : z
        this.dummy.position.set(this.px * 0.7 + this.lineData[i * 3], this.lineData[i * 3 + 1], this.lineData[i * 3 + 2])
        this.dummy.rotation.set(0, 0, 0); this.dummy.scale.set(1, 1, 1 + fast)
        this.dummy.updateMatrix()
        this.lines.setMatrixAt(i, this.dummy.matrix)
      }
      this.lines.instanceMatrix.needsUpdate = true
    }

    // glider + flock
    const g = this.glider
    const blink = this.invuln > 0 && Math.floor(this.t * 14) % 2 === 0
    g.visible = !blink
    g.position.set(this.px, this.py + Math.sin(this.t * 2) * 0.08, 0)
    g.rotation.z += (-this.vx * 0.055 - g.rotation.z) * Math.min(1, dt * 8)
    g.rotation.x += (this.vy * 0.04 + (this.state === 'down' ? -0.5 : 0) - g.rotation.x) * Math.min(1, dt * 8)
    for (let i = 0; i < this.followers.length; i++) {
      const f = this.followers[i], row = Math.floor(i / 3) + 1, col = (i % 3) - 1
      const lead = i < 3 ? g.position : this.followers[i - 3].position
      const tx = i < 3 ? this.px + col * 0.95 : lead.x
      const k = Math.min(1, dt * (i < 3 ? 9 : 12))
      f.position.x += (tx - f.position.x) * k
      f.position.y += (lead.y - 0.1 + Math.sin(this.t * 3 + i) * 0.12 - f.position.y) * k
      f.position.z = row * 0.95 + 0.4
      f.rotation.z = Math.sin(this.t * 2.2 + i) * 0.15
      const s = f.userData.pop > 0 ? (f.userData.pop -= dt * 3, 0.62 + Math.max(0, f.userData.pop) * 0.5) : 0.62
      f.scale.setScalar(s * (f.userData.giant ? 1.4 : 1))
    }

    // camera: follow, shake and a small FOV kick when dashing
    this.shake = Math.max(0, this.shake - dt * 2.5)
    this.fovKick = Math.max(0, this.fovKick - dt * 1.6)
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake
    // upright phones: the camera comes closer and a little higher, so the glider is bigger and sits lower on the
    // screen, with more of the sky ahead above it and less empty cloud sea under it
    const portraitish = this.camera.aspect < 0.8
    this.camera.position.set(this.px * 0.72 + sx, this.py * 0.6 + (portraitish ? 4.4 : 3.4) + sy, portraitish ? 9.6 : 10)
    this.camera.lookAt(this.px * (portraitish ? 0.9 : 0.86), this.py * 0.82 + (portraitish ? 1.5 : 0.4), -14)
    const fov = this.fovBase + (this.dashT > 0 ? 8 : 0) * Math.min(1, this.dashT * 3) + this.fovKick * 2
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 8); this.camera.updateProjectionMatrix() }
    this.sky.follow(this.camera, this.t)
    if (this.aurora.visible) { this.aurora.position.set(this.camera.position.x * 0.9, 0, 0); this.aurora.children.forEach((c, i) => { c.position.x = i * 40 - 40 + Math.sin(this.t * 0.1 + i) * 20 }) }

    const h = this.hud
    h.energy = this.o ? this.energy / this.o.maxEnergy : 1
    h.flock = this.caughtOrder.length
    h.drops = this.result.drops
    h.progress = !this.o ? 0 : this.mode === 'rush' ? this.timeLeft / RUSH_SECONDS : this.mode === 'endless' ? (this.dist % 500) / 500 : Math.min(1, this.dist / (this.o.goal * (this.o.biome.goal ?? 1)))
    h.time = this.timeLeft; h.dist = this.dist
    h.dash = this.o ? 1 - Math.max(0, this.dashCd) / this.o.dashCooldown : 1
    h.rush = Math.max(0, this.rushT)
    h.combo = this.combo; h.mult = comboMult(this.combo); h.comboT = Math.max(0, this.comboT / 1.1)
    h.score = this.liveScore()
  }

  get tutorialStep(): number { return this.o?.tutorial ? 5 - this.trailLeft : -1 }

  /** World position -> screen pixels, for HTML popups. */
  toScreen(x: number, y: number, z: number, w: number, hgt: number) {
    const v = new THREE.Vector3(x, y, z).project(this.camera)
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * hgt }
  }

  private liveScore() {
    return Math.round((this.pts + (this.result.landed ? 500 : 0)) * this.df.score)
  }
  /** What the stars ask for: [2 stars, 3 stars] points, or the three distances in Endless Sky. */
  starLines(): number[] {
    const k = this.o.starScale ?? 1
    if (this.mode === 'endless') return ENDLESS_STARS.map((m) => Math.round(m * k))
    const line = this.mode === 'rush' ? RUSH_SECONDS * 22 : this.o.goal * (this.o.biome.goal ?? 1) * (this.o.biome.stars ?? 1)
    return starLine(line * k * this.df.score)
  }
  private finish() {
    const r = this.result
    r.score = this.liveScore()
    r.distance = this.dist
    if (this.mode === 'endless') {
      r.score = Math.round(this.pts + this.dist)
      r.stars = this.starLines().filter((m) => this.dist >= m).length
    } else if (this.mode === 'flock') {
      r.delivered = this.caughtOrder.length
      r.lost = FLOCK_SIZE - Math.min(FLOCK_SIZE, this.caughtOrder.length)
      const k = r.delivered / FLOCK_SIZE
      r.stars = !r.landed ? 0 : k >= 1 ? 3 : k >= 0.6 ? 2 : 1
    } else if (this.mode === 'zen') {
      // a gentle goal: gather Cloudlings
      const n = Object.values(r.caught).reduce((a, b) => a + b, 0)
      r.score = n
      r.stars = !r.landed ? 0 : n >= ZEN_GOAL[1] ? 3 : n >= ZEN_GOAL[0] ? 2 : 1
    } else {
      const [two, three] = this.starLines()
      r.stars = !r.landed ? 0 : r.score >= three ? 3 : r.score >= two ? 2 : 1
    }
  }
  /** every pickup keeps the combo alive */
  private bump(x: number, y: number, z: number) {
    const before = comboMult(this.combo)
    this.combo++; this.comboT = 1.1
    this.result.bestCombo = Math.max(this.result.bestCombo, this.combo)
    if (this.o.guardian && !this.guardianTried && this.combo >= GUARDIAN_COMBO && this.state === 'fly') {
      this.guardianTried = true
      if (this.rng() < (this.o.guardianChance ?? 0.3) * (1 + this.df.rare * 0.4 - 0.4)) {
        // the Guardian of this sky comes down right ahead, big and easy to catch
        const key = makeKey(this.o.guardian, rollMutation(this.rng, '', this.o.weather?.mut ?? 1, this.o.weather?.favour ?? ''))
        this.add('cloud', makeCloudling(key, 1.3), this.px * 0.5, THREE.MathUtils.clamp(this.py, FY0 + 1, FY1 - 1), -95, 1.4, { key })
        for (let i = 0; i < 12; i++) this.spawnDrop(this.px * 0.5 + Math.sin(i) * 1.5, this.py + Math.cos(i) * 1.2, -80 - i * 1.4)
        this.ev.onWow('guardian')
      }
    }
    const after = comboMult(this.combo)
    if (after > before) { this.ev.onPop('combo', x, y, z, after); this.ev.onSfx('combo', 1 + after * 0.12) }
  }
  private nearMiss(e: Ent) {
    this.result.nearMiss++
    this.bump(e.x, e.y, 0)
    this.pts += 30 * comboMult(this.combo)
    this.parts.emit(this.px, this.py, 0, '#ffffff', 10, 5)
    this.ev.onPop('near', this.px, this.py + 1, 0, 5)
  }

  private catch(e: Ent) {
    const key = e.key!
    this.caughtOrder.push(key)
    this.result.caught[key] = (this.result.caught[key] || 0) + 1
    this.bump(e.x, e.y, 0)
    this.pts += 60 * comboMult(this.combo)
    const { sp, mut } = splitKey(key)
    this.parts.emit(e.x, e.y, 0, mut === 'golden' ? '#ffd23f' : ELEMENT_COLOR[sp.el[0]], 12, 4.5, 1)
    this.ev.onSfx('catch', 0.95 + Math.random() * 0.15)
    if (mut) this.ev.onPop('mutation', e.x, e.y + 1, 0)
    if (this.followers.length < MAX_SHOWN) {
      const f = e.mesh as THREE.Mesh
      f.userData.pop = 1
      f.userData.giant = key.endsWith(':giant')
      this.followers.push(f)
    } else this.scene.remove(e.mesh)
  }
  private hit(amount: number, big: boolean) {
    if (this.mode === 'rush') { this.timeLeft = Math.max(0, this.timeLeft - 3); this.ev.onPop('time', this.px, this.py + 1, 0, -3) }
    else this.energy -= amount * this.df.dmg
    this.shake = big ? 0.8 : 0.4
    this.invuln = 0.9
    this.combo = 0; this.comboT = 0
    this.result.hits++
    this.parts.emit(this.px, this.py, 0, '#8c8fc2', 14, 5)
    this.ev.onSfx('hit')
    this.ev.onHit()
    // a long flock is worth more but is harder to keep together
    if (this.mode === 'flock') this.scatter(big && (this.o.flockEase ?? 0) < 0.5 ? 2 : 1)
    else if (big && this.caughtOrder.length >= 4) this.scatter(Math.min(3, Math.floor(this.caughtOrder.length / 5)))
    // the extreme sky takes a Cloudling on every hit
    else if (this.df.id === 'extreme' && this.caughtOrder.length) this.scatter(1)
  }
  /** the last cloudlings of the flock fly away */
  private scatter(n: number) {
    this.shake = Math.max(this.shake, 0.35)
    this.ev.onSfx('hit')
    let lost = 0
    for (let i = 0; i < n && this.caughtOrder.length; i++) {
      const key = this.caughtOrder.pop()!
      lost++
      if (--this.result.caught[key] <= 0) delete this.result.caught[key]
      if (this.followers.length > this.caughtOrder.length) {
        const f = this.followers.pop()!
        this.scene.remove(f)
        this.add('hail', f, f.position.x, f.position.y, 2.5, 0, { vy: 5, vx: (Math.random() - 0.5) * 8 })
      }
    }
    if (lost) this.ev.onPop('scatter', this.px, this.py + 1, 0, lost)
  }
}
