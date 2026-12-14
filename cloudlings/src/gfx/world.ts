import * as THREE from 'three'
import { santaHat } from './xmas'
import { G, part, merge, toonMat } from './toon'
import { localHour } from '../core/time'

/** Sky colours follow the player's real local hour, tinted by the biome. */
export function skyColors(biomeSky: string): { top: THREE.Color; horizon: THREE.Color; light: number; sun: THREE.Color } {
  const h = localHour()
  const keys: [number, string, string, number, string][] = [
    [0, '#1b2250', '#3b4a8c', 0.55, '#aab8ff'],
    [5, '#2b3270', '#7a6fb0', 0.6, '#c9c0ff'],
    [7, '#6fa8e8', '#ffc9a8', 0.9, '#ffe0c0'],
    [10, '#4fa3f0', '#cfeaff', 1, '#ffffff'],
    [16, '#4fa3f0', '#cfeaff', 1, '#ffffff'],
    [19, '#5b6fc9', '#ffb38a', 0.85, '#ffd0a8'],
    [21.5, '#27306a', '#6a5fa8', 0.6, '#c0b8ff'],
    [24, '#1b2250', '#3b4a8c', 0.55, '#aab8ff'],
  ]
  let i = 0
  while (i < keys.length - 2 && h >= keys[i + 1][0]) i++
  const a = keys[i], b = keys[i + 1]
  const k = (h - a[0]) / (b[0] - a[0])
  const top = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k)
  const horizon = new THREE.Color(a[2]).lerp(new THREE.Color(b[2]), k)
  const tint = new THREE.Color(biomeSky)
  // warm skies (dunes, sunset pinks) colour the horizon more and leave the zenith blue
  const warm = tint.r > tint.b + 0.1
  return { top: mixVivid(top, tint, warm ? 0.35 : 0.45), horizon: mixVivid(horizon, tint, warm ? 0.62 : 0.35), light: a[3] + (b[3] - a[3]) * k, sun: new THREE.Color(a[4]).lerp(new THREE.Color(b[4]), k) }
}

const SKY_FRAG = `
precision highp float;
uniform vec3 top; uniform vec3 hor; uniform vec3 sunCol; uniform vec3 sunDir;
uniform float night; uniform float time; uniform float sunSize; uniform vec3 neb; uniform float nebK; uniform float detail;
varying vec3 vDir;
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  // horizon -> top, with a soft bright band just above the horizon
  float k = smoothstep(-0.05, 0.8, h);
  vec3 col = mix(hor, top, pow(k, 0.75));
  col += mix(hor, vec3(1.0), 0.5) * 0.08 * exp(-max(h, 0.0) * 10.0) * (1.0 - night * 0.6);
  // sun by day, a paler moon by night: glow + disc
  float sd = max(dot(d, normalize(sunDir)), 0.0);
  col += sunCol * (pow(sd, 14.0) * 0.12 + pow(sd, 80.0) * 0.28) * (1.0 - night * 0.55);
  float disc = smoothstep(cos(0.053 * sunSize), cos(0.0424 * sunSize), sd);
  col = mix(col, mix(vec3(1.0, 0.98, 0.9), vec3(0.93, 0.95, 1.0), night), disc * 0.95);
  // clouds of coloured light (nebula scenes)
  if (nebK > 0.0 && detail > 0.5) {
    vec2 nu = d.xz / max(h + 0.3, 0.3) * 0.8 + vec2(time * 0.002, 0.0);
    float n = smoothstep(0.35, 0.85, fbm(nu * 1.2 + 3.0));
    col += neb * n * nebK * smoothstep(0.0, 0.35, h);
    col += mix(neb, vec3(0.5, 0.7, 1.0), 0.5) * smoothstep(0.45, 0.9, fbm(nu * 2.1 - 5.0)) * nebK * 0.5 * smoothstep(0.1, 0.5, h);
  }
  // high, thin clouds drifting slowly
  vec2 uv = d.xz / max(h + 0.12, 0.12) * 0.55 + vec2(time * 0.004, time * 0.0015);
  float c = detail > 0.5 ? fbm(uv * 1.6 + fbm(uv * 0.7) * 0.8) : 0.0;
  c = smoothstep(0.52, 0.82, c) * smoothstep(0.04, 0.3, h) * (1.0 - smoothstep(0.55, 0.95, h));
  vec3 cloudCol = mix(vec3(1.0), sunCol, 0.25) * mix(1.0, 0.55, night);
  col = mix(col, cloudCol, c * mix(0.4, 0.18, night));
  // stars by night, twinkling
  if (night > 0.01) {
    vec3 g = floor(d * 170.0);
    float s = hash3(g);
    float tw = 0.55 + 0.45 * sin(time * 2.3 + s * 60.0);
    col += night * step(0.9955, s) * tw * smoothstep(0.02, 0.25, h) * (1.0 - c) * vec3(0.95, 0.95, 1.0);
  }
  gl_FragColor = vec4(col, 1.0);
}`

/** mix of two sky colours that keeps their colourfulness (blue + orange stays clear, not grey) */
export function mixVivid(a: THREE.Color, b: THREE.Color, k: number): THREE.Color {
  const chroma = (c: THREE.Color) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)
  const r = a.clone().lerp(b, k)
  const want = chroma(a) + (chroma(b) - chroma(a)) * k, has = chroma(r)
  if (has > 0.001 && has < want) {
    const g = (r.r + r.g + r.b) / 3, f = Math.min(1.5, want / has)
    r.setRGB(g + (r.r - g) * f, g + (r.g - g) * f, g + (r.b - g) * f)
    r.r = Math.min(1, Math.max(0, r.r)); r.g = Math.min(1, Math.max(0, r.g)); r.b = Math.min(1, Math.max(0, r.b))
  }
  return r
}

export class Sky {
  mesh: THREE.Mesh
  private mat: THREE.ShaderMaterial
  private fwd = new THREE.Vector3()
  constructor() {
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunCol: { value: new THREE.Color('#ffffff') },
        sunDir: { value: new THREE.Vector3(0.35, 0.3, -1) }, night: { value: 0 }, time: { value: 0 },
        sunSize: { value: 1 }, neb: { value: new THREE.Color() }, nebK: { value: 0 }, detail: { value: 1 },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: SKY_FRAG,
    })
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 14), this.mat)
    this.mesh.renderOrder = -10
    this.mesh.frustumCulled = false
  }
  set(top: THREE.Color, hor: THREE.Color, sun?: THREE.Color) {
    const u = this.mat.uniforms
    u.top.value.copy(top)
    u.hor.value.copy(hor)
    if (sun) u.sunCol.value.copy(sun)
    // dark skies get stars and a moon
    const lum = top.r * 0.3 + top.g * 0.59 + top.b * 0.11
    u.night.value = Math.min(1, Math.max(0, (0.32 - lum) / 0.16))
  }
  /** quality 0 (battery saver, old phones) skips the high clouds and the nebula */
  setQuality(q: number) { this.mat.uniforms.detail.value = q > 0 ? 1 : 0 }
  /** scene extras: a bigger sun or moon, coloured nebula light */
  extras(sunSize = 1, nebula?: string) {
    const u = this.mat.uniforms
    u.sunSize.value = sunSize
    u.nebK.value = nebula ? 0.55 : 0
    if (nebula) u.neb.value.set(nebula)
  }
  /** follow the camera; the sun stays ahead and a little to the right of the view */
  follow(cam: THREE.Camera, t: number) {
    this.mesh.position.copy(cam.position)
    cam.getWorldDirection(this.fwd)
    // narrow (portrait) views keep the sun closer to the middle so it stays on screen
    const aspect = (cam as THREE.PerspectiveCamera).aspect ?? 1.6
    const yaw = Math.atan2(this.fwd.x, -this.fwd.z) + 0.42 * Math.min(1, aspect * 0.8)
    this.mat.uniforms.sunDir.value.set(Math.sin(yaw), 0.3, -Math.cos(yaw)).normalize()
    this.mat.uniforms.time.value = t
  }
}

/** Endless sea of puffy clouds: one InstancedMesh, recycled along Z. */
export class CloudSea {
  mesh: THREE.InstancedMesh
  private data: Float32Array
  private dummy = new THREE.Object3D()
  constructor(public count: number, private depth = 240, private width = 150, private y = -4, private front = 9) {
    const mat = new THREE.MeshToonMaterial({ color: '#ffffff' })
    this.mesh = new THREE.InstancedMesh(G.ball1, mat, count)
    this.mesh.frustumCulled = false
    this.data = new Float32Array(count * 5)
    for (let i = 0; i < count; i++) {
      this.data.set([(Math.random() - 0.5) * width, y + Math.random() * 1.6, -Math.random() * depth + front, 4 + Math.random() * 6, Math.random() * 6.28], i * 5)
    }
    this.scroll(0)
  }
  setColor(c: THREE.ColorRepresentation) { (this.mesh.material as THREE.MeshToonMaterial).color.set(c) }
  scroll(dz: number, t = 0) {
    const d = this.data, o = this.dummy
    for (let i = 0; i < this.count; i++) {
      const k = i * 5
      d[k + 2] += dz
      if (d[k + 2] > this.front) { d[k + 2] -= this.depth; d[k] = (Math.random() - 0.5) * this.width }
      const s = d[k + 3]
      o.position.set(d[k], d[k + 1] + Math.sin(t * 0.5 + d[k + 4]) * 0.25, d[k + 2])
      o.scale.set(s, s * 0.42, s * 0.8)
      o.rotation.y = d[k + 4]
      o.updateMatrix()
      this.mesh.setMatrixAt(i, o.matrix)
    }
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

/** The little shepherd on a kite-glider. Faces -Z (flies away from the camera). */
/** glider skins sold in the Workshop (cosmetic only) */
export const GLIDER_SKINS: Record<string, { wing: string; stripe: string; scarf: string }> = {
  '': { wing: '#ff8a70', stripe: '#fff1c9', scarf: '#ffcf40' },
  glider_sunset: { wing: '#ff6f91', stripe: '#ffc46b', scarf: '#ffe14d' },
  glider_starry: { wing: '#3d427a', stripe: '#ffe680', scarf: '#b9a8ff' },
  glider_mint: { wing: '#4fc9a4', stripe: '#e8fff6', scarf: '#ff9db5' },
}
export function makeGlider(skin = '', xmas = false): THREE.Mesh {
  const k = GLIDER_SKINS[skin] ?? GLIDER_SKINS['']
  const p: THREE.BufferGeometry[] = []
  const wing = new THREE.BufferGeometry()
  // delta kite: two triangles per side with a dihedral
  const v = [0, 0.25, -1.1, -1.7, 0.45, 0.55, 0, 0.2, 0.5, 0, 0.25, -1.1, 0, 0.2, 0.5, 1.7, 0.45, 0.55]
  wing.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  wing.computeVertexNormals()
  p.push(part(wing, k.wing))
  const stripe = new THREE.BufferGeometry()
  stripe.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.27, -0.5, -0.8, 0.36, 0.52, 0, 0.22, 0.5, 0, 0.27, -0.5, 0, 0.22, 0.5, 0.8, 0.36, 0.52], 3))
  stripe.computeVertexNormals()
  p.push(part(stripe, k.stripe))
  p.push(part(G.box, '#8a5a3c', { p: [0, 0.2, -0.3], s: [0.05, 0.05, 1.7] }))
  // shepherd
  p.push(part(G.cone, '#5fb8a0', { p: [0, -0.22, 0.05], s: [0.22, 0.5, 0.22] }))
  p.push(part(G.ball1, '#ffd9b8', { p: [0, 0.02, 0.0], s: 0.19 }))
  if (xmas) p.push(...santaHat(0, 0.17, 0, 0.3, -0.35))
  else p.push(part(G.cone, '#f0e6d0', { p: [0, 0.2, 0.0], s: [0.24, 0.2, 0.24] }))
  p.push(part(G.box, k.scarf, { p: [0, -0.1, 0.16], s: [0.3, 0.07, 0.1] }))
  p.push(part(G.box, k.scarf, { p: [0.1, -0.16, 0.36], s: [0.07, 0.05, 0.36], r: [0.3, 0, 0] }))
  p.push(part(G.cyl, '#8a5a3c', { p: [-0.28, -0.02, -0.2], s: [0.025, 0.9, 0.025], r: [1.2, 0, 0.1] }))
  return new THREE.Mesh(merge(p), new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: toonMat.gradientMap }))
}

const plantCache = new Map<string, THREE.BufferGeometry>()
/** Plants, ~1.2 units tall, origin at the ground. */
export function plantGeometry(id: string): THREE.BufferGeometry {
  let g = plantCache.get(id)
  if (g) return g
  const p: THREE.BufferGeometry[] = []
  const stem = '#5fae5a', leaf = '#7cc96a'
  if (id === 'bluebell') {
    for (const [x, z, h] of [[-0.25, 0.1, 0.7], [0.2, -0.15, 0.9], [0.1, 0.3, 0.55]] as const) {
      p.push(part(G.cyl, stem, { p: [x, h / 2, z], s: [0.035, h, 0.035] }))
      p.push(part(G.cone, '#6f9cf5', { p: [x, h + 0.02, z], s: [0.17, 0.26, 0.17], r: [Math.PI, 0, 0] }))
      p.push(part(G.ball0, '#fff3a0', { p: [x, h - 0.1, z], s: 0.05 }))
      p.push(part(G.ball0, leaf, { p: [x + 0.1, 0.12, z], s: [0.2, 0.05, 0.1] }))
    }
  } else if (id === 'sunflower') {
    p.push(part(G.cyl, stem, { p: [0, 0.6, 0], s: [0.05, 1.2, 0.05] }))
    p.push(part(G.ball0, leaf, { p: [0.2, 0.45, 0], s: [0.24, 0.05, 0.12] }), part(G.ball0, leaf, { p: [-0.2, 0.65, 0], s: [0.24, 0.05, 0.12] }))
    p.push(part(G.cyl, '#7a4a2a', { p: [0, 1.25, 0.06], s: [0.2, 0.08, 0.2], r: [Math.PI / 2.4, 0, 0] }))
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      p.push(part(G.cone, '#ffd23f', { p: [Math.cos(a) * 0.3, 1.25 + Math.sin(a) * 0.3, 0.02], s: [0.1, 0.26, 0.05], r: [0, 0, a - Math.PI / 2] }))
    }
  } else if (id === 'crystal') {
    p.push(part(G.octa, '#9fe8ff', { p: [0, 0.6, 0], s: [0.26, 0.75, 0.26] }))
    p.push(part(G.octa, '#c9f4ff', { p: [0.3, 0.32, 0.1], s: [0.17, 0.42, 0.17], r: [0, 0, -0.4] }))
    p.push(part(G.octa, '#7fd0f0', { p: [-0.28, 0.28, -0.05], s: [0.15, 0.36, 0.15], r: [0, 0, 0.45] }))
    p.push(part(G.ball0, '#ffffff', { p: [0, 0.03, 0], s: [0.55, 0.1, 0.55] }))
  } else if (id === 'pine') {
    p.push(part(G.cyl, '#8a5a3c', { p: [0, 0.2, 0], s: [0.09, 0.4, 0.09] }))
    for (let i = 0; i < 3; i++) {
      p.push(part(G.cone, i === 2 ? '#3f9a78' : '#2f8a6a', { p: [0, 0.55 + i * 0.32, 0], s: [0.5 - i * 0.12, 0.5, 0.5 - i * 0.12] }))
    }
    p.push(part(G.cone, '#ffffff', { p: [0, 1.36, 0], s: [0.14, 0.18, 0.14] }))
  } else if (id === 'lamptree') {
    p.push(part(G.cyl, '#6a4a6a', { p: [0, 0.45, 0], s: [0.09, 0.9, 0.09] }))
    p.push(part(G.ball1, '#8f7ad6', { p: [0, 1.05, 0], s: [0.5, 0.4, 0.5] }))
    p.push(part(G.ball0, '#a994ea', { p: [0.2, 1.3, 0.1], s: 0.25 }))
    for (const [x, z] of [[0.36, 0.1], [-0.3, 0.22], [0, -0.38]] as const) {
      p.push(part(G.cyl, '#6a4a6a', { p: [x, 0.74, z], s: [0.015, 0.2, 0.015] }))
      p.push(part(G.ball0, '#fff0a0', { p: [x, 0.6, z], s: 0.1 }))
    }
  } else if (id === 'cactus') {
    p.push(part(G.cyl, '#5fae5a', { p: [0, 0.5, 0], s: [0.2, 1, 0.2] }), part(G.ball1, '#5fae5a', { p: [0, 1.0, 0], s: 0.2 }))
    p.push(part(G.cyl, '#6fbf6a', { p: [0.3, 0.6, 0], s: [0.12, 0.45, 0.12] }), part(G.cyl, '#6fbf6a', { p: [0.2, 0.4, 0], s: [0.12, 0.12, 0.3], r: [0, 0, Math.PI / 2] }))
    p.push(part(G.cyl, '#6fbf6a', { p: [-0.28, 0.75, 0], s: [0.11, 0.35, 0.11] }), part(G.cyl, '#6fbf6a', { p: [-0.18, 0.6, 0], s: [0.11, 0.11, 0.25], r: [0, 0, Math.PI / 2] }))
    for (const [x, y] of [[0, 1.2], [0.3, 0.86], [-0.28, 0.95]] as const) p.push(part(G.ball0, '#ff7aa8', { p: [x, y, 0], s: 0.1 }))
    p.push(part(G.ball0, '#e8c98e', { p: [0, 0.04, 0], s: [0.45, 0.08, 0.45] }))
  } else if (id === 'glowflower') {
    for (const [x, z, hh] of [[-0.2, 0.1, 0.8], [0.22, -0.1, 1.05], [0.05, 0.3, 0.6]] as const) {
      p.push(part(G.cyl, '#4a8a7a', { p: [x, hh / 2, z], s: [0.03, hh, 0.03] }))
      p.push(part(G.ball1, '#fff2a0', { p: [x, hh + 0.05, z], s: 0.14 }))
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; p.push(part(G.ball0, '#b8a8ff', { p: [x + Math.cos(a) * 0.15, hh + 0.05, z + Math.sin(a) * 0.15], s: [0.1, 0.04, 0.1] })) }
    }
  } else {
    p.push(part(G.cyl, '#f5ead0', { p: [0, 0.35, 0], s: [0.17, 0.7, 0.17] }))
    const cap = new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
    p.push(part(cap, '#d66a8a', { p: [0, 0.62, 0], s: [0.6, 0.5, 0.6] }))
    for (const [x, y, z] of [[0.3, 0.92, 0.25], [-0.25, 0.98, 0.15], [0, 1.1, -0.1], [0.1, 0.86, -0.45], [-0.4, 0.8, -0.2]] as const)
      p.push(part(G.ball0, '#fff3e0', { p: [x, y, z], s: 0.08 }))
  }
  g = merge(p)
  plantCache.set(id, g)
  return g
}

export function addLights(scene: THREE.Scene): { hemi: THREE.HemisphereLight; dir: THREE.DirectionalLight } {
  const hemi = new THREE.HemisphereLight('#ffffff', '#b9c4f0', 1.9)
  const dir = new THREE.DirectionalLight('#ffffff', 1.5)
  dir.position.set(6, 12, 8)
  scene.add(hemi, dir)
  return { hemi, dir }
}
