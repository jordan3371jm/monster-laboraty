import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// 3-step toon ramp shared by every material
const ramp = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat)
ramp.minFilter = ramp.magFilter = THREE.NearestFilter
ramp.needsUpdate = true

/** One shared vertex-coloured toon material = few draw-call state changes. */
export const toonMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp })
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true })
export function toon(color: string | number, opts: Partial<THREE.MeshToonMaterialParameters> = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...opts })
}

export interface PartOpts { p?: [number, number, number]; s?: number | [number, number, number]; r?: [number, number, number] }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3()
const _c = new THREE.Color()

/** Clone a base geometry, bake a transform and a flat vertex colour into it. */
export function part(base: THREE.BufferGeometry, color: string | number, o: PartOpts = {}): THREE.BufferGeometry {
  const g = base.index ? base.toNonIndexed() : base.clone()
  g.deleteAttribute('uv')
  const s = o.s ?? 1
  _s.set(...(typeof s === 'number' ? [s, s, s] as [number, number, number] : s))
  _e.set(...(o.r ?? [0, 0, 0]))
  _q.setFromEuler(_e)
  _v.set(...(o.p ?? [0, 0, 0]))
  g.applyMatrix4(_m.compose(_v, _q, _s))
  _c.set(color)
  const n = g.attributes.position.count
  const col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}

export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts, false)!
  parts.forEach((p) => p.dispose())
  g.computeBoundingSphere()
  return g
}

// shared low-poly primitives
export const G = {
  ball2: new THREE.IcosahedronGeometry(1, 2),
  ball1: new THREE.IcosahedronGeometry(1, 1),
  ball0: new THREE.IcosahedronGeometry(1, 0),
  cone: new THREE.ConeGeometry(1, 1, 6),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 7),
  box: new THREE.BoxGeometry(1, 1, 1),
  octa: new THREE.OctahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.22, 5, 14),
}

export function lighten(hex: string, k: number): string {
  const c = new THREE.Color(hex)
  c.lerp(new THREE.Color(k > 0 ? '#ffffff' : '#20244a'), Math.abs(k))
  return '#' + c.getHexString()
}

/** Soft round sprite for every particle system (points are squares without it). */
export const dotTexture = (() => {
  if (typeof document === 'undefined') return null // headless playtests
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.45, 'rgba(255,255,255,0.9)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 64, 64)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
})()
