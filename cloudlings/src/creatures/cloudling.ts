import * as THREE from 'three'
import { G, part, merge, toonMat, lighten } from '../gfx/toon'
import { splitKey, ELEMENT_COLOR, type Element } from './species'
import { theme } from '../core/theme'
import { santaHat } from '../gfx/xmas'

const cache = new Map<string, THREE.BufferGeometry>()

/** five-point star, extruded a little */
export const starGeo = (() => {
  const sh = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.42 : 1
    i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: false })
  g.translate(0, 0, -0.175)
  return g
})()

function accent(el: Element, side: number, out: THREE.BufferGeometry[]) {
  const c = ELEMENT_COLOR[el]
  const x = side * 0.34
  switch (el) {
    case 'rain':
      for (const dx of [-0.18, 0.16]) {
        out.push(part(G.ball0, c, { p: [x + dx, -0.62, 0.05], s: 0.085 }))
        out.push(part(G.cone, c, { p: [x + dx, -0.52, 0.05], s: [0.075, 0.16, 0.075] }))
      }
      break
    case 'sun':
      for (let i = 0; i < 5; i++) {
        const a = (i / 4 - 0.5) * 2.2 + side * 0.5
        out.push(part(G.cone, c, { p: [Math.sin(a) * 0.62 + x * 0.3, 0.2 + Math.cos(a) * 0.52, -0.1], s: [0.09, 0.26, 0.09], r: [0, 0, -a] }))
      }
      break
    case 'snow':
      for (let i = 0; i < 3; i++)
        out.push(part(G.box, '#ffffff', { p: [x, 0.72, 0], s: [0.34, 0.06, 0.06], r: [0, 0, (i * Math.PI) / 3] }))
      out.push(part(G.octa, c, { p: [x, 0.72, 0], s: 0.09 }))
      break
    case 'wind':
      out.push(part(G.torus, c, { p: [x * 1.9 || 0.62, 0.02, -0.05], s: [0.2, 0.2, 0.2], r: [0, Math.PI / 2.4, 0] }))
      out.push(part(G.torus, c, { p: [(x * 1.9 || 0.62) + side * 0.14, 0.2, -0.1], s: [0.11, 0.11, 0.11], r: [0, Math.PI / 2.4, 0] }))
      break
    case 'thunder':
      out.push(part(G.box, '#ffe14d', { p: [x + 0.04, -0.55, 0.1], s: [0.09, 0.26, 0.07], r: [0, 0, 0.5] }))
      out.push(part(G.box, '#ffe14d', { p: [x - 0.03, -0.76, 0.1], s: [0.08, 0.24, 0.07], r: [0, 0, 0.5] }))
      out.push(part(G.box, '#ffe14d', { p: [x + 0.01, -0.66, 0.1], s: [0.2, 0.07, 0.07] }))
      break
    case 'heat':
      // a little flame on top and heat shimmer below
      out.push(part(G.cone, '#ff7a45', { p: [x, 0.72, 0], s: [0.13, 0.3, 0.13] }))
      out.push(part(G.cone, '#ffd23f', { p: [x, 0.68, 0.04], s: [0.07, 0.18, 0.07] }))
      for (const dx of [-0.16, 0.16]) out.push(part(G.box, '#ffb38a', { p: [x + dx, -0.6, 0.08], s: [0.04, 0.2, 0.04], r: [0, 0, dx * 2] }))
      break
    case 'star':
      out.push(part(starGeo, c, { p: [x, 0.72, 0], s: 0.17 }))
      out.push(part(G.ball0, '#fff6c0', { p: [x - 0.3, 0.5, 0.05], s: 0.05 }), part(G.ball0, '#fff6c0', { p: [x + 0.32, 0.6, 0.02], s: 0.04 }))
      break
    case 'fog':
      out.push(part(G.ball0, c, { p: [x - 0.1, -0.5, 0.12], s: [0.36, 0.07, 0.14] }))
      out.push(part(G.ball0, c, { p: [x + 0.16, -0.62, 0.02], s: [0.28, 0.06, 0.12] }))
      break
  }
}

/** the accessory that marks the Cloudlings of a weekly event */
function eventDeco(deco: string, out: THREE.BufferGeometry[]) {
  const [kind, tint = '#ffd23f'] = deco.split(':')
  switch (kind) {
    case 'flower':
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; out.push(part(G.ball0, '#ff8fc4', { p: [-0.4 + Math.cos(a) * 0.1, 0.4 + Math.sin(a) * 0.1, 0.24], s: 0.07 })) }
      out.push(part(G.ball0, '#ffe066', { p: [-0.4, 0.4, 0.29], s: 0.055 }))
      break
    case 'lantern':
      out.push(part(G.box, '#8a5a3c', { p: [0.42, -0.5, 0.15], s: [0.02, 0.3, 0.02] }))
      out.push(part(G.box, '#ffd56b', { p: [0.42, -0.72, 0.15], s: [0.16, 0.2, 0.16] }), part(G.cone, '#e8644f', { p: [0.42, -0.58, 0.15], s: [0.14, 0.08, 0.14] }))
      break
    case 'hat': // earmuffs
      out.push(part(G.torus, '#ff7f9f', { p: [0, 0.1, 0], s: [0.5, 0.5, 0.35], r: [0, 0, 0] }))
      for (const x of [-0.5, 0.5]) out.push(part(G.ball1, '#ffffff', { p: [x, 0.08, 0.02], s: 0.13 }))
      break
    case 'pumpkin':
      out.push(part(G.ball1, '#ff9a3d', { p: [0.36, 0.5, 0.05], s: [0.17, 0.12, 0.17] }), part(G.cyl, '#5f8a3a', { p: [0.36, 0.64, 0.05], s: [0.025, 0.08, 0.025] }))
      break
    case 'shell':
      out.push(part(G.cone, '#ffd9e0', { p: [-0.38, 0.42, 0.18], s: [0.14, 0.16, 0.06], r: [0, 0, 0.5] }), part(G.ball0, '#ffffff', { p: [-0.44, 0.34, 0.22], s: 0.035 }))
      break
    case 'bow':
      out.push(part(G.cone, '#ff5f8f', { p: [0.24, 0.5, 0.1], s: [0.1, 0.16, 0.06], r: [0, 0, -1.57] }), part(G.cone, '#ff5f8f', { p: [0.44, 0.5, 0.1], s: [0.1, 0.16, 0.06], r: [0, 0, 1.57] }))
      out.push(part(G.ball0, '#ff3f73', { p: [0.34, 0.5, 0.12], s: 0.05 }))
      break
    case 'scarf':
      out.push(part(G.torus, '#e8464f', { p: [0, -0.28, 0.02], s: [0.46, 0.46, 0.5], r: [Math.PI / 2, 0, 0] }))
      out.push(part(G.box, '#e8464f', { p: [0.24, -0.46, 0.36], s: [0.1, 0.24, 0.05], r: [0, 0, 0.3] }))
      break
    case 'holly': // Christmas: a big sprig of holly and a golden bell
      out.push(part(G.ball1, '#2f9a5a', { p: [-0.26, 0.56, 0.14], s: [0.24, 0.07, 0.11], r: [0, 0, 0.6] }), part(G.ball1, '#3aab66', { p: [-0.52, 0.48, 0.14], s: [0.24, 0.07, 0.11], r: [0, 0, -0.5] }))
      for (const [x, y] of [[-0.38, 0.56], [-0.45, 0.64], [-0.32, 0.65]]) out.push(part(G.ball0, '#e8333f', { p: [x, y, 0.22], s: 0.07 }))
      out.push(part(G.ball1, '#ffd23f', { p: [0, -0.42, 0.36], s: [0.13, 0.14, 0.13] }), part(G.ball0, '#c98a1a', { p: [0, -0.54, 0.4], s: 0.045 }), part(G.torus, '#e8333f', { p: [0, -0.28, 0.32], s: [0.08, 0.08, 0.08] }))
      break
    case 'leaf':
      out.push(part(G.ball1, '#5fbf6a', { p: [0.1, 0.66, 0], s: [0.2, 0.05, 0.11], r: [0, 0, 0.4] }), part(G.cyl, '#3f8f4a', { p: [-0.04, 0.58, 0], s: [0.02, 0.1, 0.02] }))
      break
    // ---- island Cloudlings
    case 'snowcap': // knitted cap with a pompom
      out.push(part(G.ball1, '#5f8fe0', { p: [0, 0.5, -0.02], s: [0.36, 0.2, 0.34] }), part(G.torus, '#ffffff', { p: [0, 0.38, 0], s: [0.36, 0.36, 0.3], r: [Math.PI / 2, 0, 0] }))
      out.push(part(G.ball0, '#ffffff', { p: [0, 0.72, 0], s: 0.09 }))
      break
    case 'sunhat': // wide straw hat
      out.push(part(G.cyl, '#f0d08a', { p: [0, 0.46, 0], s: [0.5, 0.02, 0.5] }), part(G.ball1, '#f0d08a', { p: [0, 0.52, 0], s: [0.24, 0.14, 0.24] }))
      out.push(part(G.cyl, '#e8644f', { p: [0, 0.5, 0], s: [0.25, 0.035, 0.25] }))
      break
    case 'starfish':
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; out.push(part(G.cone, '#ff9a6b', { p: [0.36 + Math.cos(a) * 0.07, 0.44 + Math.sin(a) * 0.07, 0.2], s: [0.05, 0.11, 0.03], r: [0, 0, a - Math.PI / 2] })) }
      out.push(part(G.ball0, '#ffb98f', { p: [0.36, 0.44, 0.22], s: 0.05 }))
      break
    case 'moon': // a little crescent moon floating above the head
      for (let i = 0; i < 6; i++) { const a = -1.1 + (i / 5) * 2.2; out.push(part(G.ball0, '#fff3a0', { p: [Math.sin(a) * 0.16, 0.82 + Math.cos(a) * 0.16, 0], s: 0.06 - Math.abs(a) * 0.012 })) }
      break
    // ---- Weather Cloudlings
    case 'kite': // a little kite on a string
      out.push(part(G.box, '#ff6f61', { p: [0.52, 0.72, -0.1], s: [0.16, 0.16, 0.02], r: [0, 0, 0.785] }), part(G.box, '#ffd23f', { p: [0.52, 0.72, -0.08], s: [0.03, 0.22, 0.02], r: [0, 0, 0.785] }))
      out.push(part(G.cyl, '#ffffff', { p: [0.42, 0.42, -0.06], s: [0.008, 0.26, 0.008], r: [0, 0, 0.4] }))
      break
    case 'umbrella':
      out.push(part(G.ball1, '#ffd23f', { p: [0.28, 0.62, 0], s: [0.34, 0.14, 0.34] }), part(G.cyl, '#8a5a3c', { p: [0.28, 0.4, 0], s: [0.02, 0.24, 0.02] }))
      break
    case 'shades': // sunglasses
      for (const x of [-0.16, 0.16]) out.push(part(G.cyl, '#2b2d4a', { p: [x, 0.06, 0.47], s: [0.1, 0.02, 0.08], r: [Math.PI / 2, 0, 0] }))
      out.push(part(G.box, '#2b2d4a', { p: [0, 0.08, 0.47], s: [0.14, 0.02, 0.02] }))
      break
    case 'pinwheel':
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; out.push(part(G.cone, ['#ff6f9f', '#4fc9a4', '#ffd23f', '#58a6f0'][i], { p: [0.42 + Math.cos(a) * 0.08, 0.62 + Math.sin(a) * 0.08, 0.1], s: [0.06, 0.12, 0.02], r: [0, 0, a] })) }
      out.push(part(G.cyl, '#8a5a3c', { p: [0.42, 0.42, 0.1], s: [0.015, 0.2, 0.015] }))
      break
    case 'flake': // a big snowflake floating above
      for (let i = 0; i < 3; i++) out.push(part(G.box, '#ffffff', { p: [0, 0.8, 0], s: [0.03, 0.3, 0.03], r: [0, 0, (i / 3) * Math.PI] }))
      out.push(part(G.ball0, '#bfe8ff', { p: [0, 0.8, 0.02], s: 0.05 }))
      break
    case 'rod': // a lightning-rod antenna
      out.push(part(G.cyl, '#b0b4c8', { p: [0, 0.66, 0], s: [0.02, 0.24, 0.02] }), part(G.ball0, '#ffe066', { p: [0, 0.92, 0], s: 0.07 }))
      break
    case 'specs': // round spectacles
      for (const x of [-0.16, 0.16]) out.push(part(G.torus, '#8a6a4a', { p: [x, 0.05, 0.46], s: [0.11, 0.11, 0.06] }))
      break
    case 'fan': // a paper hand fan
      for (let i = 0; i < 5; i++) out.push(part(G.box, i % 2 ? '#ff7a45' : '#fff1d6', { p: [0.46, -0.34, 0.24], s: [0.04, 0.22, 0.01], r: [0, 0, -0.6 + i * 0.3] }))
      break
    case 'wishstar': // a wishing star above the head
      out.push(part(starGeo, '#fff3a0', { p: [0, 0.86, 0], s: 0.2 }))
      for (let i = 0; i < 3; i++) out.push(part(G.ball0, '#fff3a0', { p: [0.18 + i * 0.1, 0.76 - i * 0.06, -0.05], s: 0.03 - i * 0.006 }))
      break
    case 'coins': // a ring of gold coins
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; out.push(part(G.cyl, '#ffcf40', { p: [Math.cos(a) * 0.32, 0.72, Math.sin(a) * 0.32], s: [0.07, 0.015, 0.07], r: [Math.PI / 2, a, 0] })) }
      break
    case 'ribbon': // an aurora ribbon waving around
      for (let i = 0; i < 7; i++) out.push(part(G.ball1, ['#7af5c8', '#8fd9ff', '#c9a8ff'][i % 3], { p: [-0.48 + i * 0.16, 0.66 + Math.sin(i) * 0.08, -0.05], s: [0.09, 0.05, 0.04] }))
      break
    case 'rainbow': // a tiny rainbow arc
      ;['#ff6f61', '#ffb829', '#ffe066', '#5fbf6a', '#58a6f0', '#8a6fe8'].forEach((c, k) => { for (let i = 0; i < 7; i++) { const a = -1.3 + (i / 6) * 2.6, r = 0.36 - k * 0.035; out.push(part(G.ball0, c, { p: [Math.sin(a) * r, 0.5 + Math.cos(a) * r, -0.12], s: 0.03 })) } })
      break
    // ---- Sky Guardians: a crown in the colour of their sky
    case 'crown':
      out.push(part(G.cyl, tint, { p: [0, 0.6, 0], s: [0.24, 0.07, 0.24] }))
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; out.push(part(G.cone, tint, { p: [Math.cos(a) * 0.2, 0.7, Math.sin(a) * 0.2], s: [0.05, 0.11, 0.05] }), part(G.ball0, '#ffffff', { p: [Math.cos(a) * 0.2, 0.79, Math.sin(a) * 0.2], s: 0.025 })) }
      break
    // ---- Sky Journal prizes
    case 'quill': // a feather pen behind the ear
      out.push(part(G.cone, '#ffffff', { p: [0.4, 0.46, 0], s: [0.07, 0.34, 0.04], r: [0, 0, -0.6] }), part(G.cyl, '#3f4fa0', { p: [0.27, 0.27, 0], s: [0.02, 0.1, 0.02], r: [0, 0, -0.6] }))
      out.push(part(G.box, '#3f4fa0', { p: [-0.44, -0.4, 0.2], s: [0.16, 0.2, 0.06], r: [0, 0, 0.2] }))
      break
    case 'compass':
      out.push(part(G.cyl, '#d9a640', { p: [0, -0.36, 0.44], s: [0.14, 0.03, 0.14], r: [Math.PI / 2, 0, 0] }), part(G.cyl, '#fffaf0', { p: [0, -0.36, 0.47], s: [0.11, 0.01, 0.11], r: [Math.PI / 2, 0, 0] }))
      out.push(part(G.cone, '#e8464f', { p: [0, -0.31, 0.49], s: [0.025, 0.06, 0.01] }))
      break
  }
}

/** Merged, vertex-coloured geometry of a cloudling (1 draw call), faces +Z. */
export function cloudlingGeometry(key: string): THREE.BufferGeometry {
  // the Christmas look puts a Santa hat on every Cloudling without an accessory of its own
  const ck = theme.xmas ? key + '|xmas' : key
  let g = cache.get(ck)
  if (g) return g
  const { sp, mut } = splitKey(key)
  let body = sp.color, eye = '#2b2d4a', cheek = '#ff9db5'
  if (mut === 'golden') body = '#ffcf40'
  if (mut === 'crystal') { body = '#bff3ff'; cheek = '#8fd9ff' }
  if (mut === 'night') { body = '#3d427a'; eye = '#ffe680'; cheek = '#7a6fd6' }
  const shade = lighten(body, -0.12), light = lighten(body, 0.35)
  const p: THREE.BufferGeometry[] = [
    part(G.ball2, body, { s: [0.5, 0.46, 0.46] }),
    part(G.ball1, shade, { p: [-0.38, -0.1, -0.02], s: 0.31 }),
    part(G.ball1, shade, { p: [0.39, -0.12, -0.02], s: 0.29 }),
    part(G.ball1, light, { p: [0.12, 0.3, -0.06], s: 0.3 }),
    part(G.ball1, light, { p: [-0.2, 0.24, -0.1], s: 0.24 }),
    part(G.ball1, shade, { p: [0, -0.05, -0.3], s: 0.38 }),
    // face
    part(G.ball1, eye, { p: [-0.16, 0.04, 0.42], s: [0.065, 0.085, 0.05] }),
    part(G.ball1, eye, { p: [0.16, 0.04, 0.42], s: [0.065, 0.085, 0.05] }),
    part(G.ball0, '#ffffff', { p: [-0.14, 0.075, 0.465], s: 0.022 }),
    part(G.ball0, '#ffffff', { p: [0.18, 0.075, 0.465], s: 0.022 }),
    part(G.ball0, cheek, { p: [-0.29, -0.07, 0.36], s: [0.07, 0.045, 0.03] }),
    part(G.ball0, cheek, { p: [0.29, -0.07, 0.36], s: [0.07, 0.045, 0.03] }),
    part(G.ball0, eye, { p: [0, -0.06, 0.455], s: [0.04, 0.025, 0.02] }),
  ]
  const els = sp.el[0] === sp.el[1] ? [sp.el[0]] : sp.el
  els.forEach((e, i) => accent(e, els.length === 1 ? 0 : i === 0 ? -1 : 1, p))
  const hat = theme.xmas && !sp.deco && !(sp.rarity === 'legendary' && !sp.guardian)
  if (hat) p.push(...santaHat(0.06, 0.5, -0.04, 0.44, 0.3))
  else if (sp.el[0] === sp.el[1]) p.push(part(G.octa, ELEMENT_COLOR[sp.el[0]], { p: [0, 0.78, 0], s: [0.1, 0.16, 0.1] }))
  if (sp.deco) eventDeco(sp.deco, p)
  if (sp.rarity === 'legendary' && !sp.guardian)
    for (let i = 0; i < 3; i++) p.push(part(G.octa, '#fff3a0', { p: [(i - 1) * 0.24, 0.74 + (i === 1 ? 0.1 : 0), 0], s: [0.07, 0.12, 0.07] }))
  g = merge(p)
  cache.set(ck, g)
  return g
}

export function makeCloudling(key: string, scale = 1): THREE.Mesh {
  const m = new THREE.Mesh(cloudlingGeometry(key), toonMat)
  const { mut } = splitKey(key)
  m.scale.setScalar(scale * (mut === 'giant' ? 1.45 : 1))
  m.userData.key = key
  return m
}

/** Offscreen portraits for the HTML UI (album, tray, nest). Rendered once per key, lazily. */
const portraits = new Map<string, string>()
let pr: { r: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; holder: THREE.Group } | null = null
export function portrait(key: string): string {
  const pk = theme.xmas ? key + '|xmas' : key
  const hit = portraits.get(pk)
  if (hit) return hit
  if (!pr) {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    r.setSize(128, 128)
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight('#ffffff', '#b0b8e0', 2.2))
    const d = new THREE.DirectionalLight('#ffffff', 1.6)
    d.position.set(2, 4, 5)
    scene.add(d)
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20)
    cam.position.set(0.5, 0.35, 4.2)
    cam.lookAt(0, 0, 0)
    const holder = new THREE.Group()
    scene.add(holder)
    pr = { r, scene, cam, holder }
  }
  pr.holder.clear()
  const m = makeCloudling(key, splitKey(key).mut === 'giant' ? 0.78 : 1)
  m.rotation.y = -0.25
  pr.holder.add(m)
  pr.r.render(pr.scene, pr.cam)
  const url = pr.r.domElement.toDataURL('image/png')
  portraits.set(pk, url)
  return url
}
