// Shapes for the sky-specific hazards, pickups and scenery (built once, shared by every flight).
import * as THREE from 'three'
import { G, part, merge, toonMat } from '../gfx/toon'
import { starGeo } from '../creatures/cloudling'

/** Ice spire rising from the cloud sea (Frozen Peaks). Origin at the tip. */
export const pillarGeo = merge([
  part(G.cone, '#bfeaff', { p: [0, -3, 0], s: [1.1, 6, 1.1] }),
  part(G.cone, '#e6f8ff', { p: [0.35, -2.2, 0.2], s: [0.55, 4.2, 0.55] }),
  part(G.cone, '#9fd8f5', { p: [-0.4, -3.8, -0.1], s: [0.7, 4.5, 0.7] }),
  part(G.cone, '#ffffff', { p: [0, -0.35, 0], s: [0.35, 0.7, 0.35] }),
])

/** Lightning lane (Storm Lagoon): a tall column, faint while it warns, bright when it strikes. */
export const boltGeo = merge([
  ...Array.from({ length: 7 }, (_, i) => part(G.box, '#fff3a0', { p: [(i % 2 ? 0.25 : -0.25), 0.9 + i * 1.6, 0], s: [0.22, 1.8, 0.22], r: [0, 0, i % 2 ? 0.35 : -0.35] })),
])
export const boltMat = () => new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.18, depthWrite: false })

/** Rising warm air (Golden Desert): stacked swirls. */
export const updraftGeo = merge(Array.from({ length: 6 }, (_, i) => part(G.torus, i % 2 ? '#ffd9a0' : '#ffb870', { p: [0, i * 1.7, 0], s: [1.6 - i * 0.1, 1.6 - i * 0.1, 1.6], r: [Math.PI / 2, 0, i] })))
export const updraftMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false })

/** Shooting star (Aurora Night). */
export const meteorGeo = merge([
  part(starGeo, '#ffe680', { s: 0.75 }),
  part(G.ball1, '#fff6c8', { s: 0.42 }),
])
export const meteorMat = new THREE.MeshBasicMaterial({ vertexColors: true })

/** Constellation star pickup. */
export const starPickGeo = merge([part(starGeo, '#fff2a0', { s: 0.42 })])

/** Butterfly (Fluffy Meadows): two wings and a body. */
export const butterflyGeo = (() => {
  const w = new THREE.BufferGeometry()
  w.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.55, 0.35, 0, -0.45, -0.3, 0, 0, 0, 0, 0.45, -0.3, 0, 0.55, 0.35, 0], 3))
  w.computeVertexNormals()
  return merge([part(w, '#ffb3d1'), part(G.box, '#6a4a6a', { s: [0.06, 0.4, 0.06] }), part(G.ball0, '#ffe680', { p: [-0.3, 0.12, 0.01], s: 0.07 }), part(G.ball0, '#ffe680', { p: [0.3, 0.12, 0.01], s: 0.07 })])
})()
export const butterflyMat = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: toonMat.gradientMap })

/** Rainbow gate (Rainbow Archipelago). */
export const colorGateGeo = (() => {
  const cols = ['#ff7a7a', '#ffb866', '#ffe866', '#8fe08a', '#7ab8ff', '#b094f0']
  return merge(cols.map((c, i) => part(new THREE.TorusGeometry(2.6 - i * 0.14, 0.09, 4, 30), c)))
})()

/** Scenery islets that drift past on both sides, one look per sky. */
const islet = (top: string, side: string, extra: THREE.BufferGeometry[]) => merge([
  part(new THREE.CylinderGeometry(2.2, 2.4, 0.6, 9), top, { p: [0, 0, 0] }),
  part(new THREE.ConeGeometry(2.3, 3, 8), side, { p: [0, -1.8, 0], r: [Math.PI, 0, 0] }),
  ...extra,
])
export const PROPS: Record<string, THREE.BufferGeometry> = {
  flowers: islet('#8fd67a', '#a8825f', [
    ...[[-0.8, 0.4], [0.6, -0.5], [0.9, 0.7], [-0.2, -0.9]].flatMap(([x, z], i) => [
      part(G.cyl, '#5fae5a', { p: [x, 0.6, z], s: [0.05, 0.6, 0.05] }),
      part(G.ball1, ['#ffd23f', '#ff9db5', '#7ab8ff', '#ffffff'][i], { p: [x, 0.95, z], s: 0.2 })]),
  ]),
  pines: islet('#f2f8ff', '#9aa6c0', [
    part(G.cone, '#2f8a6a', { p: [0, 1.3, 0], s: [0.9, 2, 0.9] }), part(G.cone, '#ffffff', { p: [0, 2.2, 0], s: [0.4, 0.5, 0.4] }),
    part(G.cone, '#3f9a78', { p: [1.1, 0.9, 0.4], s: [0.55, 1.3, 0.55] }),
  ]),
  mushrooms: islet('#9a8fd0', '#6a6098', [
    part(G.cyl, '#f5ead0', { p: [0, 0.8, 0], s: [0.25, 1.2, 0.25] }),
    part(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#d66a8a', { p: [0, 1.35, 0], s: [1, 0.7, 1] }),
    part(G.cyl, '#f5ead0', { p: [1.1, 0.5, 0.3], s: [0.15, 0.6, 0.15] }),
    part(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#8f7ad6', { p: [1.1, 0.8, 0.3], s: [0.55, 0.4, 0.55] }),
  ]),
  cacti: islet('#f2d29b', '#c99a62', [
    part(G.cyl, '#5fae5a', { p: [0, 1.0, 0], s: [0.3, 1.8, 0.3] }), part(G.cyl, '#5fae5a', { p: [0.45, 1.2, 0], s: [0.18, 0.7, 0.18] }),
    part(G.cyl, '#5fae5a', { p: [0.28, 0.9, 0], s: [0.18, 0.18, 0.4], r: [0, 0, Math.PI / 2] }), part(G.ball0, '#ff7aa8', { p: [0, 1.95, 0], s: 0.16 }),
    part(G.ball0, '#e8c98e', { p: [-1.1, 0.35, 0.5], s: [0.7, 0.35, 0.5] }),
  ]),
  lanterns: islet('#5a5f9e', '#3b3f7a', [
    part(G.cyl, '#2b2d4a', { p: [0, 1.1, 0], s: [0.07, 2, 0.07] }), part(G.box, '#fff0a0', { p: [0, 2.15, 0], s: [0.45, 0.55, 0.45] }),
    part(G.cone, '#ff8a70', { p: [0, 2.55, 0], s: [0.4, 0.3, 0.4] }), part(starGeo, '#f5c542', { p: [1.2, 0.7, 0.3], s: 0.3 }),
  ]),
  palms: islet('#ffe6b0', '#d8a878', [
    part(G.cyl, '#a8754a', { p: [0, 1.1, 0], s: [0.14, 2, 0.14], r: [0, 0, 0.15] }),
    ...[0, 1, 2, 3, 4].map((i) => part(G.ball0, '#5fbf6a', { p: [Math.cos(i * 1.25) * 0.7 + 0.15, 2.15, Math.sin(i * 1.25) * 0.7], s: [0.75, 0.12, 0.3], r: [0, -i * 1.25, 0.3] })),
    part(new THREE.TorusGeometry(0.9, 0.08, 4, 14, Math.PI), '#ff7a7a', { p: [-1.1, 0.3, 0] }), part(new THREE.TorusGeometry(0.75, 0.08, 4, 14, Math.PI), '#7ab8ff', { p: [-1.1, 0.3, 0] }),
  ]),
}

/** Aurora ribbons for the night sky (no fog, additive). */
export function auroraRibbons(): THREE.Group {
  const g = new THREE.Group()
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })
  for (let r = 0; r < 3; r++) {
    const geo = new THREE.PlaneGeometry(420, 60, 40, 1)
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i)
      pos.setZ(i, Math.sin(x * 0.02 + r) * 30)
      pos.setY(i, y + Math.sin(x * 0.015 + r * 2) * 12)
      // soft at both edges, brightest a little below the middle
      const k = Math.pow(Math.sin(Math.PI * (y / 60 + 0.5)), 1.6) * (1 - Math.abs(x) / 230)
      c.set(r === 1 ? '#b38cff' : '#6dffc4').multiplyScalar(Math.max(0, k) * 0.9)
      col.set([c.r, c.g, c.b], i * 3)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const m = new THREE.Mesh(geo, mat)
    m.position.set(r * 40 - 40, 90 + r * 18, -260 + r * 30)
    m.rotation.x = 0.25
    g.add(m)
  }
  g.renderOrder = -5
  return g
}
