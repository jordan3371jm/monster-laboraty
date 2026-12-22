import * as THREE from 'three'
import { G, part, merge, toonMat, glowMat, dotTexture } from '../gfx/toon'
import { Sky, CloudSea, plantGeometry, skyColors, addLights, mixVivid } from '../gfx/world'
import { makeCloudling } from '../creatures/cloudling'
import { plantFor, splitKey, ELEMENT_COLOR, MAX_PLOTS } from '../creatures/species'
import type { Save } from '../save/saveManager'
import { decorMesh, balloonMesh } from '../gfx/decor'
import { xmasIsland } from '../gfx/xmas'
import { theme } from '../core/theme'
import { DECOR, decorGrowth } from '../meta/progress'
import { WEATHERS, weatherAt, slotOf, SLOT_MS, type Weather } from '../meta/weather'
import { buildIsle, type IsleView } from './isleArt'
import { isleById, growAll, pairBonus, plantRate } from '../meta/isles'
import { now } from '../core/time'

/** where visitors float around the island (world space) */
export const VISITOR_SPOTS: [number, number, number][] = [[-7.4, 3.2, 3.6], [7.6, 3.6, 2.4], [-2.5, 4.4, -8.2]]
const WP = 260

export interface IslandEvents {
  onPlotTap(index: number, ready: boolean): void
  onNestTap(): void
}

const PLOT_POS: [number, number][] = []
for (const z of [0, -2.5, 2.5]) for (const x of [-1.25, 1.25, -3.75, 3.75]) PLOT_POS.push([x, z])

const eggGeo = merge([part(G.ball1, '#fff6e0', { s: [0.42, 0.55, 0.42] }), part(G.ball0, '#ffd0e0', { p: [0.15, 0.2, 0.3], s: 0.1 }), part(G.ball0, '#c9e6ff', { p: [-0.2, -0.05, 0.32], s: 0.12 })])
/** the drop that says "ready to harvest": a big shiny drop with a white sticker outline, over the Cloudling */
const readyDropGeo = merge([
  part(G.ball2, '#3fb4ff', { s: 0.34 }), part(G.cone, '#3fb4ff', { p: [0, 0.4, 0], s: [0.3, 0.5, 0.3] }),
  part(G.ball1, '#ffffff', { p: [-0.12, 0.08, 0.26], s: [0.07, 0.11, 0.05] }),
])
const readyEdgeGeo = merge([part(G.ball2, '#ffffff', { s: 0.42 }), part(G.cone, '#ffffff', { p: [0, 0.44, 0], s: [0.37, 0.62, 0.37] })])
const readyEdgeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide })
const readyRingGeo = new THREE.RingGeometry(1.08, 1.3, 32).rotateX(-Math.PI / 2)
const BURST = 48
const rainbowGeo = (() => {
  const parts: THREE.BufferGeometry[] = []
  const cols = ['#ff7a7a', '#ffb866', '#ffe866', '#8fe08a', '#7ab8ff', '#b094f0']
  cols.forEach((c, i) => parts.push(part(new THREE.TorusGeometry(6.4 - i * 0.22, 0.11, 4, 22, Math.PI), c)))
  return merge(parts)
})()

interface PlotView { group: THREE.Group; base: THREE.Mesh; cloud: THREE.Mesh | null; cloudKey: string | null; plant: THREE.Mesh | null; plantId: string
  /** ready to harvest: drop + halo over the Cloudling, a glowing ring round the bed */
  gem: THREE.Group; ring: THREE.Mesh; hop: number }

export class Island {
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(45, 1, 0.5, 600)
  private sky = new Sky()
  private sea: CloudSea
  private plots: PlotView[] = []
  private egg = new THREE.Mesh(eggGeo, toonMat)
  private rainbow = new THREE.Mesh(rainbowGeo, glowMat)
  private particles: THREE.Points
  private pPos: Float32Array; private pCol: Float32Array
  /** harvest burst: drops that jump out of the bed */
  private burst: THREE.Points
  private bPos = new Float32Array(BURST * 3); private bVel = new Float32Array(BURST * 3); private bLife = new Float32Array(BURST); private bNext = 0
  private ray = new THREE.Raycaster()
  private az = 0.5; private pol = 1.0; private dist = 24; private zoom = 1
  private t = 0
  private pointers = new Map<number, { x: number; y: number; sx: number; sy: number }>()
  private pinch = 0
  enabled = false
  /** growth multiplier from the rain + sun pair (the little rainbow) */
  bonus = 1
  weather: Weather = WEATHERS[0]
  private view!: IsleView
  private viewKey = ''
  /** cosmetic island theme bought in the Workshop (Meadow Isle) */
  setTheme(_theme: string) { this.buildView() }
  /** (re)build the island in view: its look, its beds; decorations only on Meadow Isle */
  private buildView() {
    const s = this.save, key = s.isle + '|' + (s.isle === 'meadow' ? s.theme : '')
    if (key === this.viewKey) return
    this.viewKey = key
    if (this.view) { this.scene.remove(this.view.group); this.view.dispose() }
    this.view = buildIsle(s.isle, s.theme)
    this.scene.add(this.view.group)
    for (const v of this.plots) this.scene.remove(v.group)
    this.plots = []
    this.decorGroup.visible = s.isle === 'meadow'
    if (this.xmasGroup) this.xmasGroup.visible = theme.xmas && s.isle === 'meadow'
    this.refreshSky()
  }
  /** the Christmas look was turned on or off: decorations, snow and the Cloudlings' hats */
  refreshTheme() {
    if (theme.xmas && !this.xmasGroup) { this.xmasGroup = xmasIsland(); this.scene.add(this.xmasGroup) }
    if (this.xmasGroup) this.xmasGroup.visible = theme.xmas && this.save.isle === 'meadow'
    for (const v of this.plots) v.cloudKey = '\u0000'
    this.visitorKeys = [null, null, null]
    for (const m of this.visitorMeshes) if (m) this.scene.remove(m)
    this.refreshSky()
    this.sync()
  }
  /** show another island (the save already points at it) */
  showIsle() { this.buildView(); this.sync() }
  private decorGroup = new THREE.Group()
  /** Christmas tree, snowman and presents (Meadow Isle, while the Christmas look is on) */
  private xmasGroup: THREE.Group | null = null
  /** weather particles in use (the Christmas look adds snow to a clear sky) */
  private pt = 'none'
  private decorShown = ''
  private visitorMeshes: (THREE.Mesh | null)[] = [null, null, null]
  private visitorKeys: (string | null)[] = [null, null, null]
  balloon = balloonMesh()
  private wPts: THREE.Points
  private wPos = new Float32Array(WP * 3)
  private wMat: THREE.PointsMaterial

  constructor(private save: Save, private canvas: HTMLCanvasElement, private ev: IslandEvents, quality: number) {
    this.sea = new CloudSea(quality === 0 ? 45 : quality === 1 ? 70 : 130, 200, 200, -11, 100)
    addLights(this.scene)
    this.scene.add(this.sky.mesh, this.sea.mesh)
    this.sky.setQuality(quality)
    this.scene.fog = new THREE.Fog('#ffffff', 60, 190)
    this.egg.position.set(0, 0.85, 5)
    this.rainbow.position.set(0, 0.2, -1.5)
    this.scene.add(this.egg, this.rainbow)
    const N = MAX_PLOTS * 8
    this.pPos = new Float32Array(N * 3); this.pCol = new Float32Array(N * 3)
    const pg = new THREE.BufferGeometry()
    pg.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3))
    pg.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3))
    this.particles = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.2, map: dotTexture, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }))
    this.particles.frustumCulled = false
    const bg = new THREE.BufferGeometry()
    bg.setAttribute('position', new THREE.BufferAttribute(this.bPos, 3))
    this.burst = new THREE.Points(bg, new THREE.PointsMaterial({ size: 0.34, map: dotTexture, color: '#7fd0ff', transparent: true, opacity: 0.95, depthWrite: false }))
    this.burst.frustumCulled = false
    this.burst.visible = false
    this.scene.add(this.particles, this.burst, this.decorGroup, this.balloon)
    this.balloon.visible = false
    // weather particles around the island
    for (let i = 0; i < WP; i++) this.wPos.set([(Math.random() - 0.5) * 22, Math.random() * 14 - 2, (Math.random() - 0.5) * 22], i * 3)
    const wg = new THREE.BufferGeometry()
    wg.setAttribute('position', new THREE.BufferAttribute(this.wPos, 3))
    this.wMat = new THREE.PointsMaterial({ size: 0.12, map: dotTexture, color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false })
    this.wPts = new THREE.Points(wg, this.wMat)
    this.wPts.frustumCulled = false
    this.scene.add(this.wPts)
    this.buildView()
    this.bind()
    this.sync()
  }

  setWeather(w: Weather) {
    if (w.id === this.weather.id) return
    this.weather = w
    this.refreshSky()
    this.sync()
  }
  refreshSky() {
    const isle = isleById(this.save.isle)
    const c = skyColors(isle.sky)
    const tint = new THREE.Color(this.weather.tint)
    const top = mixVivid(c.top, tint, this.weather.id === 'clear' ? 0 : 0.25)
    const horizon = mixVivid(c.horizon, tint, this.weather.id === 'clear' ? 0 : 0.45)
    c.top.copy(top); c.horizon.copy(horizon)
    this.sky.set(c.top, c.horizon, c.sun)
    const pt = this.pt = theme.xmas && this.weather.particle === 'none' ? 'snow' : this.weather.particle
    this.wPts.visible = pt !== 'none'
    this.wMat.color.set(pt === 'rain' ? '#9fc8f5' : pt === 'leaf' ? '#8fe08a' : pt === 'sparkle' ? (this.weather.id === 'golden' ? '#ffd23f' : '#fff6c0') : '#ffffff')
    this.wMat.size = pt === 'rain' ? 0.14 : pt === 'mist' ? 2.2 : pt === 'snow' ? 0.3 : 0.26
    this.wMat.opacity = pt === 'mist' ? 0.18 : 0.85
    ;(this.scene.fog as THREE.Fog).color.copy(c.horizon)
    this.sea.setColor(new THREE.Color(isle.sea).lerp(c.horizon, 0.25))
  }

  /** Rebuild 3D views from the save (after placing, harvesting, buying a plot...). */
  sync() {
    const s = this.save
    while (this.plots.length < s.plots.length) {
      const i = this.plots.length, [x, z] = PLOT_POS[i]
      const group = new THREE.Group()
      group.position.set(x, 0, z)
      const base = new THREE.Mesh(this.view.plot, toonMat)
      base.userData.plot = i
      const gem = new THREE.Group()
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture, color: '#fff6c0', transparent: true, opacity: 0.8, depthWrite: false }))
      halo.scale.setScalar(1.5)
      gem.add(halo, new THREE.Mesh(readyEdgeGeo, readyEdgeMat), new THREE.Mesh(readyDropGeo, glowMat))
      gem.visible = false
      const ring = new THREE.Mesh(readyRingGeo, new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.8, depthWrite: false }))
      ring.position.y = 0.06
      ring.visible = false
      group.add(base, gem, ring)
      this.scene.add(group)
      this.plots.push({ group, base, cloud: null, cloudKey: null, plant: null, plantId: '', gem, ring, hop: 0 })
    }
    s.plots.forEach((p, i) => {
      const v = this.plots[i]
      if (v.cloudKey !== p.cloud) {
        if (v.cloud) v.group.remove(v.cloud)
        if (v.plant) v.group.remove(v.plant)
        v.cloud = v.plant = null; v.cloudKey = p.cloud
        if (p.cloud) {
          v.cloud = makeCloudling(p.cloud, 0.9)
          v.cloud.userData.plot = i
          v.cloud.position.y = 2.5
          v.plantId = plantFor(p.cloud).id
          v.plant = new THREE.Mesh(plantGeometry(v.plantId), toonMat)
          v.plant.position.y = 0.18
          v.plant.userData.plot = i
          v.group.add(v.cloud, v.plant)
        }
      }
    })
    this.bonus = pairBonus(s.plots)
    this.rainbow.visible = this.bonus > 1 || this.weather.id === 'rainbow'
    this.egg.visible = !!s.nest
    // decorations
    const dk = s.decor.join(',')
    if (dk !== this.decorShown) {
      this.decorShown = dk
      this.decorGroup.clear()
      for (const d of DECOR) {
        if (!s.decor.includes(d.id)) continue
        const m = decorMesh(d.id)
        m.position.set(d.x, 0, d.z)
        m.rotation.y = Math.atan2(-d.x, -d.z) + Math.PI
        this.decorGroup.add(m)
      }
    }
    // visitors floating around the island
    for (let i = 0; i < VISITOR_SPOTS.length; i++) {
      const key = s.visitors[i]?.key ?? null
      if (this.visitorKeys[i] === key) continue
      if (this.visitorMeshes[i]) this.scene.remove(this.visitorMeshes[i]!)
      this.visitorKeys[i] = key
      this.visitorMeshes[i] = key ? makeCloudling(key, 1.15) : null
      if (this.visitorMeshes[i]) this.scene.add(this.visitorMeshes[i]!)
    }
  }

  /** speed of one plot right now */
  private rate(key: string, w = this.weather) {
    return plantRate(this.save, this.save.isle, this.save.plots, key, w)
  }
  /** Offline catch-up, slot by slot so each 2-hour weather counts for its own time. */
  growOffline(seconds: number, end = now()) {
    let t = end - seconds * 1000
    while (t < end) {
      const slot = slotOf(t)
      const step = Math.min(end, (slot + 1) * SLOT_MS) - t
      growAll(this.save, step / 1000, weatherAt(slot))
      t += step
    }
  }
  /** world position -> screen pixels */
  worldScreen(v: THREE.Vector3): { x: number; y: number; behind: boolean } {
    const p = v.clone().project(this.camera)
    const r = this.canvas.getBoundingClientRect()
    return { x: (p.x * 0.5 + 0.5) * r.width, y: (-p.y * 0.5 + 0.5) * r.height, behind: p.z > 1 }
  }
  visitorAnchor(i: number) { return this.visitorMeshes[i]?.position.clone().add(new THREE.Vector3(0, 1.1, 0)) ?? null }
  balloonAnchor() { return this.balloon.position.clone().add(new THREE.Vector3(0, 2.4, 0)) }

  /** Advance plant growth by dt seconds (also used for the offline catch-up). */
  grow(dt: number) { growAll(this.save, dt, this.weather) }
  /** a harvest: drops jump out of the bed and its Cloudling hops for joy */
  harvestFx(i: number) {
    const v = this.plots[i]
    if (!v) return
    v.hop = 1
    const x = v.group.position.x, z = v.group.position.z
    for (let k = 0; k < 14; k++) {
      const j = this.bNext++ % BURST, a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 1.6
      this.bPos.set([x, 1.2, z], j * 3)
      this.bVel.set([Math.cos(a) * sp, 4 + Math.random() * 3, Math.sin(a) * sp], j * 3)
      this.bLife[j] = 0.7 + Math.random() * 0.3
    }
    this.burst.visible = true
  }
  isReady(i: number) { const p = this.save.plots[i]; return !!p.cloud && p.progress >= plantFor(p.cloud).seconds }
  remaining(i: number) { const p = this.save.plots[i]; return p.cloud ? (plantFor(p.cloud).seconds - p.progress) / this.rate(p.cloud) : 0 }
  readyCount() { return this.save.plots.filter((_, i) => this.isReady(i)).length }

  /** Screen position of a plot (for hint arrows and popovers). */
  plotScreen(i: number, yOff = 1.2): { x: number; y: number } {
    const v = new THREE.Vector3(PLOT_POS[i][0], yOff, PLOT_POS[i][1]).project(this.camera)
    const r = this.canvas.getBoundingClientRect()
    return { x: (v.x * 0.5 + 0.5) * r.width, y: (-v.y * 0.5 + 0.5) * r.height }
  }
  /** Which plot is under a screen point (for drag & drop from the tray). */
  plotAt(clientX: number, clientY: number): number {
    const hit = this.pick(clientX, clientY)
    return hit?.kind === 'plot' ? hit.index : -1
  }
  private pick(clientX: number, clientY: number): { kind: 'plot' | 'nest'; index: number } | null {
    const r = this.canvas.getBoundingClientRect()
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1))
    this.ray.setFromCamera(ndc, this.camera)
    // generous hit test: nearest plot centre to the ray on the ground plane
    const o = this.ray.ray.origin, d = this.ray.ray.direction
    let best = -1, bestD = 1.35
    for (const h of [0.2, 1.3, 2.5]) {
      const k = (h - o.y) / d.y
      if (k <= 0) continue
      const x = o.x + d.x * k, z = o.z + d.z * k
      for (let i = 0; i < this.plots.length; i++) {
        const dd = Math.hypot(x - PLOT_POS[i][0], z - PLOT_POS[i][1]) + (h > 1 && !this.save.plots[i].cloud ? 9 : 0)
        if (dd < bestD) { bestD = dd; best = i }
      }
      if (h === 0.2 && Math.hypot(x, z - 5) < 1.5) return { kind: 'nest', index: 0 }
    }
    return best >= 0 ? { kind: 'plot', index: best } : null
  }

  private still = false
  /** freeze camera gestures (while the player drags something over the island) */
  holdStill(on: boolean) { this.still = on; this.pointers.clear(); this.pinch = 0 }
  private bind() {
    const c = this.canvas
    c.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.still || e.target !== c) return
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY })
      if (this.pointers.size === 2) { const [a, b] = [...this.pointers.values()]; this.pinch = Math.hypot(a.x - b.x, a.y - b.y) }
    })
    window.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId)
      if (!p || !this.enabled || this.still) return
      const dx = e.clientX - p.x, dy = e.clientY - p.y
      p.x = e.clientX; p.y = e.clientY
      if (this.pointers.size === 1) {
        this.az -= dx * 0.008
        this.pol = THREE.MathUtils.clamp(this.pol - dy * 0.005, 0.45, 1.3)
      } else if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (this.pinch > 0) this.zoom = THREE.MathUtils.clamp(this.zoom * (this.pinch / d), 0.6, 1.5)
        this.pinch = d
      }
    })
    const up = (e: PointerEvent) => {
      const p = this.pointers.get(e.pointerId)
      if (!p) return
      this.pointers.delete(e.pointerId)
      if (!this.enabled || e.type === 'pointercancel') return
      if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 10 && this.pointers.size === 0) {
        const hit = this.pick(e.clientX, e.clientY)
        if (hit?.kind === 'nest') this.ev.onNestTap()
        else if (hit) this.ev.onPlotTap(hit.index, this.isReady(hit.index))
      }
    }
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
    c.addEventListener('wheel', (e) => {
      if (!this.enabled) return
      e.preventDefault()
      this.zoom = THREE.MathUtils.clamp(this.zoom * (1 + Math.sign(e.deltaY) * 0.08), 0.6, 1.5)
    }, { passive: false })
    c.addEventListener('contextmenu', (e) => e.preventDefault())
  }

  resize(w: number, h: number) {
    const a = w / h
    this.camera.aspect = a
    this.camera.updateProjectionMatrix()
    // keep the whole island in view on narrow screens
    this.dist = a < 1 ? 24 / Math.max(0.45, a) * 0.92 : 24
    // short landscape screens (phones sideways): the buttons sit on the left and the tray below,
    // so the island is drawn a little smaller, right of the buttons and above the tray
    if (a >= 1 && h < 440) {
      this.dist = 26
      this.camera.setViewOffset(w, h, -Math.min(75, w * 0.08), Math.round(h * 0.06), w, h)
    } else this.camera.clearViewOffset()
  }

  update(dt: number) {
    this.t += dt
    this.grow(dt)
    this.sea.scroll(dt * 1.2, this.t)
    this.view.update(this.t, dt)
    const d = this.dist * this.zoom
    this.camera.position.set(Math.sin(this.az) * Math.sin(this.pol) * d, Math.cos(this.pol) * d + 1, Math.cos(this.az) * Math.sin(this.pol) * d)
    this.camera.lookAt(0, this.camera.aspect < 0.8 ? -2.5 : 0.6, 0)
    this.sky.follow(this.camera, performance.now() / 1000)
    this.visitorMeshes.forEach((m, i) => {
      if (!m) return
      const [x, y, z] = VISITOR_SPOTS[i]
      m.position.set(x + Math.sin(this.t * 0.5 + i) * 0.6, y + Math.sin(this.t * 1.3 + i * 2) * 0.35, z)
      m.rotation.y = Math.atan2(this.camera.position.x - x, this.camera.position.z - z)
      m.rotation.z = Math.sin(this.t * 1.7 + i) * 0.12
    })
    if (this.balloon.visible) {
      this.balloon.position.set(2.2 + Math.sin(this.t * 0.4) * 0.4, 5.6 + Math.sin(this.t * 0.9) * 0.3, -2.8)
      this.balloon.rotation.y = this.t * 0.3
    }
    this.decorGroup.traverse((o) => { if (o.userData.spin) o.rotation.z += dt * o.userData.spin })
    if (this.xmasGroup?.visible) for (const o of this.xmasGroup.children) if (o.userData.twinkle) ((o as THREE.Points).material as THREE.PointsMaterial).opacity = 0.65 + Math.sin(this.t * 5) * 0.35
    if (this.wPts.visible) {
      const pt = this.pt
      const vy = pt === 'rain' ? -11 : pt === 'snow' ? -1.3 : pt === 'mist' ? 0.1 : pt === 'leaf' ? -0.8 : 0.35
      for (let i = 0; i < WP; i++) {
        let y = this.wPos[i * 3 + 1] + vy * dt
        if (y < -2) y += 14
        if (y > 12) y -= 14
        this.wPos[i * 3 + 1] = y
        if (pt === 'leaf' || pt === 'snow') this.wPos[i * 3] += Math.sin(this.t + i) * dt * (pt === 'leaf' ? 1.5 : 0.4)
      }
      this.wPts.geometry.attributes.position.needsUpdate = true
    }
    this.egg.rotation.z = Math.sin(this.t * 2.5) * 0.12
    this.egg.position.y = 0.85 + Math.abs(Math.sin(this.t * 2.5)) * 0.08

    let n = 0
    const col = new THREE.Color()
    this.save.plots.forEach((p, i) => {
      const v = this.plots[i]
      if (!v || !p.cloud || !v.cloud || !v.plant) { if (v) v.gem.visible = v.ring.visible = false; return }
      const def = plantFor(p.cloud), k = Math.min(1, p.progress / def.seconds), ready = k >= 1
      v.hop = Math.max(0, v.hop - dt * 2.2)
      v.cloud.position.y = 2.5 + Math.sin(this.t * 1.6 + i) * 0.14 + Math.sin(v.hop * Math.PI) * 0.9
      v.cloud.rotation.y = Math.atan2(this.camera.position.x - v.group.position.x, this.camera.position.z - v.group.position.z)
      const s = 0.18 + k * 0.82
      v.plant.scale.setScalar(s * (ready ? 1 + Math.sin(this.t * 5 + i) * 0.05 : 1))
      v.gem.visible = v.ring.visible = ready
      if (ready) {
        // the drop floats over the Cloudling, faces the camera and bounces now and then; the bed's ring breathes
        const bounce = Math.max(0, Math.sin(this.t * 3.2 + i * 1.7))
        v.gem.position.y = 4.05 + Math.sin(this.t * 2.4 + i) * 0.12 + bounce * bounce * 0.28
        v.gem.rotation.y = v.cloud.rotation.y
        const pulse = 0.5 + 0.5 * Math.sin(this.t * 3 + i)
        v.gem.children[0].scale.setScalar(1.35 + pulse * 0.35)
        v.ring.scale.setScalar(0.96 + pulse * 0.08)
        ;(v.ring.material as THREE.MeshBasicMaterial).opacity = 0.45 + pulse * 0.45
      }
      // weather particles under the cloud
      const el = splitKey(p.cloud).sp.el[0]
      col.set(el === 'sun' ? '#fff0a0' : el === 'snow' || el === 'fog' ? '#ffffff' : ELEMENT_COLOR[el])
      const slow = el === 'snow' || el === 'fog' || el === 'sun'
      for (let j = 0; j < 8; j++) {
        const ph = (this.t * (slow ? 0.35 : 1.1) + j * 0.125 + i * 0.37) % 1
        const a = j * 2.4 + i
        this.pPos.set([v.group.position.x + Math.cos(a) * 0.38 + (slow ? Math.sin(this.t + j) * 0.12 : 0), 2.1 - ph * 1.8, v.group.position.z + Math.sin(a) * 0.3], n * 3)
        this.pCol.set([col.r, col.g, col.b], n * 3)
        n++
      }
    })
    // harvest burst
    if (this.burst.visible) {
      let alive = 0
      for (let j = 0; j < BURST; j++) {
        if (this.bLife[j] <= 0) { this.bPos[j * 3 + 1] = -999; continue }
        this.bLife[j] -= dt; alive++
        this.bVel[j * 3 + 1] -= 14 * dt
        for (let a = 0; a < 3; a++) this.bPos[j * 3 + a] += this.bVel[j * 3 + a] * dt
      }
      this.burst.visible = alive > 0
      this.burst.geometry.attributes.position.needsUpdate = true
    }
    const g = this.particles.geometry
    g.setDrawRange(0, n)
    g.attributes.position.needsUpdate = true
    g.attributes.color.needsUpdate = true
  }
}
