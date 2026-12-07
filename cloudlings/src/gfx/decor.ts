import * as THREE from 'three'
import { G, part, merge, toonMat } from './toon'

const wood = '#a8754a', dark = '#7a5236', cream = '#f5ead0', coral = '#ff8a70', sun = '#ffcf40', sky = '#7ab8ff', leaf = '#5fbf6a'

/** Island decorations: small hand-built low-poly props (one merged mesh each, origin on the ground). */
export function decorMesh(id: string): THREE.Object3D {
  const p: THREE.BufferGeometry[] = []
  const g = new THREE.Group()
  switch (id) {
    case 'lantern':
      p.push(part(G.cyl, dark, { p: [0, 0.9, 0], s: [0.07, 1.8, 0.07] }), part(G.box, dark, { p: [0.25, 1.75, 0], s: [0.5, 0.06, 0.06] }))
      p.push(part(G.box, '#fff0a0', { p: [0.45, 1.45, 0], s: [0.26, 0.34, 0.26] }), part(G.cone, coral, { p: [0.45, 1.7, 0], s: [0.24, 0.18, 0.24] }))
      p.push(part(G.cyl, cream, { p: [0, 0.04, 0], s: [0.25, 0.08, 0.25] }))
      break
    case 'mailbox':
      p.push(part(G.box, wood, { p: [0, 0.5, 0], s: [0.1, 1, 0.1] }), part(G.box, sky, { p: [0, 1.1, 0], s: [0.36, 0.3, 0.55] }))
      p.push(part(G.cyl, sky, { p: [0, 1.25, 0], s: [0.18, 0.55, 0.18], r: [Math.PI / 2, 0, 0] }), part(G.box, coral, { p: [0.2, 1.3, 0.12], s: [0.04, 0.3, 0.08] }))
      break
    case 'bench':
      p.push(part(G.box, wood, { p: [0, 0.45, 0], s: [1.5, 0.08, 0.45] }), part(G.box, wood, { p: [0, 0.8, -0.2], s: [1.5, 0.35, 0.06] }))
      for (const x of [-0.6, 0.6]) p.push(part(G.box, dark, { p: [x, 0.22, 0], s: [0.08, 0.45, 0.4] }))
      break
    case 'kite': {
      p.push(part(G.cyl, dark, { p: [0, 1.4, 0], s: [0.05, 2.8, 0.05] }))
      const k = new THREE.BufferGeometry()
      k.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, -0.35, 0, 0, 0, -0.6, 0, 0, 0.5, 0, 0, -0.6, 0, 0.35, 0, 0], 3))
      k.computeVertexNormals()
      p.push(part(k, coral, { p: [0.5, 3.2, 0], r: [0, 0, -0.3] }), part(G.box, sun, { p: [0.62, 2.5, 0], s: [0.05, 0.6, 0.05], r: [0, 0, 0.4] }))
      break
    }
    case 'fountain':
      p.push(part(G.cyl, '#c9c2b8', { p: [0, 0.2, 0], s: [0.85, 0.4, 0.85] }), part(G.cyl, '#8fd9ff', { p: [0, 0.38, 0], s: [0.72, 0.06, 0.72] }))
      p.push(part(G.cyl, '#c9c2b8', { p: [0, 0.7, 0], s: [0.14, 0.7, 0.14] }), part(G.cyl, '#c9c2b8', { p: [0, 1.05, 0], s: [0.4, 0.1, 0.4] }))
      p.push(part(G.ball1, '#bfeaff', { p: [0, 1.3, 0], s: [0.18, 0.3, 0.18] }))
      break
    case 'windmill': {
      p.push(part(G.cyl, cream, { p: [0, 1.1, 0], s: [0.55, 2.2, 0.55] }), part(G.cone, coral, { p: [0, 2.55, 0], s: [0.75, 0.7, 0.75] }))
      p.push(part(G.box, dark, { p: [0, 0.35, 0.5], s: [0.3, 0.6, 0.06] }))
      const blades = new THREE.Mesh(merge([0, 1, 2, 3].map((i) => part(G.box, i % 2 ? '#fff3c4' : '#ffffff', { p: [Math.cos(i * Math.PI / 2) * 0.7, Math.sin(i * Math.PI / 2) * 0.7, 0], s: [i % 2 ? 0.22 : 1.4, i % 2 ? 1.4 : 0.22, 0.04] }))), toonMat)
      blades.position.set(0, 2.1, 0.62)
      blades.userData.spin = 1.2
      g.add(blades)
      break
    }
    case 'swing':
      for (const x of [-0.7, 0.7]) p.push(part(G.box, wood, { p: [x, 0.9, 0], s: [0.09, 1.8, 0.09] }))
      p.push(part(G.box, dark, { p: [0, 1.8, 0], s: [1.6, 0.1, 0.1] }))
      for (const x of [-0.25, 0.25]) p.push(part(G.box, cream, { p: [x, 1.2, 0], s: [0.02, 1.1, 0.02] }))
      p.push(part(G.box, coral, { p: [0, 0.65, 0], s: [0.6, 0.06, 0.25] }))
      break
    case 'arch': {
      const cols = ['#ff7a7a', '#ffb866', '#ffe866', '#8fe08a', '#7ab8ff']
      cols.forEach((c, i) => p.push(part(new THREE.TorusGeometry(1.05 - i * 0.09, 0.05, 4, 16, Math.PI), c, { p: [0, 0.1, 0] })))
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI
        p.push(part(G.ball0, i % 2 ? '#ffd0e0' : '#fff6a8', { p: [Math.cos(a) * 1.05, 0.1 + Math.sin(a) * 1.05, 0.06], s: 0.1 }))
      }
      p.push(part(G.ball1, leaf, { p: [-1.05, 0.15, 0], s: 0.22 }), part(G.ball1, leaf, { p: [1.05, 0.15, 0], s: 0.22 }))
      break
    }
    case 'lighthouse':
      for (let i = 0; i < 4; i++) p.push(part(G.cyl, i % 2 ? coral : cream, { p: [0, 0.35 + i * 0.6, 0], s: [0.5 - i * 0.06, 0.6, 0.5 - i * 0.06] }))
      p.push(part(G.cyl, '#fff3a0', { p: [0, 2.75, 0], s: [0.3, 0.4, 0.3] }), part(G.cone, coral, { p: [0, 3.15, 0], s: [0.42, 0.45, 0.42] }))
      break
    case 'gazebo':
      p.push(part(G.cyl, cream, { p: [0, 0.08, 0], s: [1.1, 0.16, 1.1] }), part(G.cone, sky, { p: [0, 2.05, 0], s: [1.35, 0.8, 1.35] }))
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.push(part(G.cyl, cream, { p: [Math.cos(a) * 0.9, 0.9, Math.sin(a) * 0.9], s: [0.06, 1.6, 0.06] })) }
      break
    case 'treehouse':
      p.push(part(G.cyl, wood, { p: [0, 1.2, 0], s: [0.32, 2.4, 0.32] }), part(G.ball1, leaf, { p: [0, 3.0, 0], s: [1.3, 0.95, 1.3] }))
      p.push(part(G.box, dark, { p: [0, 2.2, 0.55], s: [1.1, 0.7, 0.8] }), part(G.cone, coral, { p: [0, 2.75, 0.55], s: [0.85, 0.45, 0.65] }))
      p.push(part(G.box, '#fff0a0', { p: [0.2, 2.25, 0.96], s: [0.22, 0.22, 0.02] }))
      break
    case 'observatory':
      p.push(part(G.cyl, cream, { p: [0, 0.6, 0], s: [0.85, 1.2, 0.85] }), part(G.ball2, '#c9d4ee', { p: [0, 1.25, 0], s: [0.85, 0.75, 0.85] }))
      p.push(part(G.cyl, dark, { p: [0.35, 1.75, 0.2], s: [0.12, 0.9, 0.12], r: [0.5, 0, -0.6] }), part(G.box, sun, { p: [0, 1.2, 0.84], s: [0.3, 0.45, 0.04] }))
      break
  }
  g.add(new THREE.Mesh(merge(p), toonMat))
  return g
}

/** The gift balloon that floats over the island every 4 hours. */
export function balloonMesh(): THREE.Group {
  const g = new THREE.Group()
  const env = merge([
    part(G.ball2, coral, { p: [0, 1.15, 0], s: [0.75, 0.85, 0.75] }),
    part(G.box, '#fff1c9', { p: [0, 1.15, 0.74], s: [0.12, 1.2, 0.04] }),
    part(G.box, '#fff1c9', { p: [0.74, 1.15, 0], s: [0.04, 1.2, 0.12] }),
    part(G.box, '#fff1c9', { p: [-0.74, 1.15, 0], s: [0.04, 1.2, 0.12] }),
    part(G.cone, coral, { p: [0, 0.3, 0], s: [0.3, 0.4, 0.3], r: [Math.PI, 0, 0] }),
  ])
  const basket = merge([
    part(G.box, wood, { p: [0, -0.35, 0], s: [0.5, 0.36, 0.5] }),
    part(G.box, sun, { p: [0, -0.12, 0], s: [0.56, 0.08, 0.56] }),
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => part(G.box, dark, { p: [sx * 0.2, 0.05, sz * 0.2], s: [0.02, 0.55, 0.02] }))),
    part(G.box, '#8fe08a', { p: [0, -0.02, 0], s: [0.3, 0.2, 0.3] }),
    part(G.box, coral, { p: [0, -0.02, 0], s: [0.06, 0.21, 0.31] }),
  ])
  g.add(new THREE.Mesh(env, toonMat), new THREE.Mesh(basket, toonMat))
  return g
}
