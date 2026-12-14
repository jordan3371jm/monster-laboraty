// Christmas pieces: tree, presents, snowman, Santa hat, string lights.
import * as THREE from 'three'
import { G, part, merge, toonMat, dotTexture } from './toon'

const ORN = ['#ff4a5a', '#ffd23f', '#5fb8ff', '#ff9ad5', '#ffffff']

/** decorated fir, ~h tall, origin at the ground */
export function treeParts(h = 2.6, lit = true): THREE.BufferGeometry[] {
  const p: THREE.BufferGeometry[] = [part(G.cyl, '#8a5a3c', { p: [0, h * 0.08, 0], s: [h * 0.06, h * 0.16, h * 0.06] })]
  const tiers = 4
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, r = h * (0.36 - k * 0.07), y = h * (0.2 + k * 0.19)
    p.push(part(G.cone, i % 2 ? '#2f9a5a' : '#3aab66', { p: [0, y + h * 0.12, 0], s: [r, h * 0.3, r] }))
    if (!lit) continue
    const n = 7 - i
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + i
      p.push(part(G.ball0, ORN[(i + j) % ORN.length], { p: [Math.sin(a) * r * 0.88, y + h * 0.02, Math.cos(a) * r * 0.88], s: h * 0.035 }))
    }
  }
  p.push(part(G.octa, '#ffd23f', { p: [0, h * 1.02, 0], s: [h * 0.07, h * 0.1, h * 0.04] }))
  return p
}
export function presentParts(x: number, z: number, s: number, box: string, ribbon: string, rot = 0): THREE.BufferGeometry[] {
  return [
    part(G.box, box, { p: [x, s * 0.5, z], s: [s, s, s], r: [0, rot, 0] }),
    part(G.box, ribbon, { p: [x, s * 0.5, z], s: [s * 1.02, s * 1.02, s * 0.18], r: [0, rot, 0] }),
    part(G.box, ribbon, { p: [x, s * 0.5, z], s: [s * 0.18, s * 1.02, s * 1.02], r: [0, rot, 0] }),
    part(G.ball1, ribbon, { p: [x, s * 1.05, z], s: [s * 0.22, s * 0.14, s * 0.22] }),
  ]
}
export function snowmanParts(h = 1.6): THREE.BufferGeometry[] {
  return [
    part(G.ball2, '#ffffff', { p: [0, h * 0.25, 0], s: h * 0.27 }),
    part(G.ball2, '#ffffff', { p: [0, h * 0.62, 0], s: h * 0.2 }),
    part(G.ball2, '#ffffff', { p: [0, h * 0.9, 0], s: h * 0.14 }),
    part(G.cone, '#ff8a3d', { p: [0, h * 0.9, h * 0.15], s: [h * 0.03, h * 0.12, h * 0.03], r: [Math.PI / 2, 0, 0] }),
    part(G.ball0, '#2b2d4a', { p: [-h * 0.05, h * 0.94, h * 0.12], s: h * 0.018 }), part(G.ball0, '#2b2d4a', { p: [h * 0.05, h * 0.94, h * 0.12], s: h * 0.018 }),
    part(G.cyl, '#2b2d4a', { p: [0, h * 1.03, 0], s: [h * 0.16, h * 0.02, h * 0.16] }), part(G.cyl, '#2b2d4a', { p: [0, h * 1.1, 0], s: [h * 0.1, h * 0.13, h * 0.1] }),
    part(G.cyl, '#e8464f', { p: [0, h * 1.06, 0], s: [h * 0.105, h * 0.03, h * 0.105] }),
    part(G.torus, '#e8464f', { p: [0, h * 0.78, 0], s: [h * 0.15, h * 0.15, h * 0.2], r: [Math.PI / 2, 0, 0] }),
    part(G.box, '#e8464f', { p: [h * 0.08, h * 0.68, h * 0.14], s: [h * 0.06, h * 0.18, h * 0.03], r: [0, 0, 0.3] }),
    ...[0.55, 0.65, 0.48].map((y) => part(G.ball0, '#2b2d4a', { p: [0, h * y, h * (y > 0.5 ? 0.19 : 0.26)], s: h * 0.022 })),
    part(G.cyl, '#8a5a3c', { p: [-h * 0.28, h * 0.68, 0], s: [h * 0.015, h * 0.3, h * 0.015], r: [0, 0, 1.0] }),
    part(G.cyl, '#8a5a3c', { p: [h * 0.28, h * 0.68, 0], s: [h * 0.015, h * 0.3, h * 0.015], r: [0, 0, -1.0] }),
  ]
}
/** Santa hat: red cone with a white brim and pompom, sitting at (x, y, z) */
export function santaHat(x: number, y: number, z: number, s: number, tilt = 0.25): THREE.BufferGeometry[] {
  return [
    part(G.cone, '#e8333f', { p: [x + Math.sin(tilt) * s * 0.3, y + s * 0.42, z], s: [s * 0.62, s * 0.95, s * 0.62], r: [0, 0, -tilt] }),
    part(G.torus, '#ffffff', { p: [x, y, z], s: [s * 0.66, s * 0.66, s * 0.9], r: [Math.PI / 2, 0, 0] }),
    part(G.ball1, '#ffffff', { p: [x + Math.sin(tilt) * s * 0.95, y + s * 0.88, z], s: s * 0.17 }),
  ]
}

/** The Christmas corner of Meadow Isle: lit tree with presents, a snowman and a few presents by the house. */
export function xmasIsland(): THREE.Group {
  const g = new THREE.Group()
  const tree = new THREE.Mesh(merge([...treeParts(3.2),
    ...presentParts(0.8, 0.6, 0.42, '#ff4a5a', '#ffd23f', 0.3), ...presentParts(-0.7, 0.7, 0.34, '#5fb8ff', '#ffffff', -0.4),
    ...presentParts(0.1, 1.0, 0.3, '#8fe08a', '#ff4a5a', 0.8), ...presentParts(-0.2, -0.85, 0.38, '#ffd23f', '#e8333f', 0.1)]), toonMat)
  tree.position.set(-2.6, 0, -6.1)
  const snow = new THREE.Mesh(merge(snowmanParts(1.5)), toonMat)
  snow.position.set(6.0, 0, 2.0); snow.rotation.y = -1.0
  const gifts = new THREE.Mesh(merge([...presentParts(0, 0, 0.34, '#b094f0', '#ffffff', 0.5), ...presentParts(0.45, 0.2, 0.26, '#ff9ad5', '#ffd23f', -0.3)]), toonMat)
  gifts.position.set(1.4, 0, 5.4)
  g.add(tree, snow, gifts)
  // twinkling lights on the tree (their own glowing points)
  const n = 18, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const k = i / n, a = k * Math.PI * 7, r = 1.1 * (1 - k * 0.8), y = 0.9 + k * 2.4
    pos.set([-2.6 + Math.sin(a) * r, y, -6.1 + Math.cos(a) * r], i * 3)
    c.set(['#fff3a0', '#ff6b6b', '#8fd9ff', '#a8ff9a'][i % 4]); col.set([c.r, c.g, c.b], i * 3)
  }
  const lg = new THREE.BufferGeometry()
  lg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); lg.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const lights = new THREE.Points(lg, new THREE.PointsMaterial({ size: 0.38, map: dotTexture, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  lights.userData.twinkle = true
  g.add(lights)
  return g
}
