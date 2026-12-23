// "Share" postcard: a square picture of a Cloudling or a record, made on a canvas in the game.
// Where the platform has a share API (Bridge social.share) we use it; where outside links are allowed and the
// device has a share sheet we share the picture; everywhere else the player can save it.
import * as THREE from 'three'
import { makeCloudling } from '../creatures/cloudling'
import { splitKey } from '../creatures/species'
import { platform } from '../platform/bridge'

const FONT = "'Trebuchet MS', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif"

/** a Cloudling drawn big (the portraits are only 128 px) */
function bigCloudling(key: string, size = 560): HTMLCanvasElement {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  r.setSize(size, size)
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight('#ffffff', '#b0b8e0', 2.2))
  const d = new THREE.DirectionalLight('#ffffff', 1.6); d.position.set(2, 4, 5); scene.add(d)
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(0.5, 0.35, 4.2); cam.lookAt(0, 0, 0)
  const m = makeCloudling(key, splitKey(key).mut === 'giant' ? 0.78 : 1); m.rotation.y = -0.25
  scene.add(m)
  r.render(scene, cam)
  const out = document.createElement('canvas'); out.width = out.height = size
  out.getContext('2d')!.drawImage(r.domElement, 0, 0)
  r.dispose(); r.forceContextLoss() // browsers allow few 3D contexts: give this one back now
  return out
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(' '); let line = ''
  for (const w of words) {
    const test = line ? line + ' ' + w : w
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w } else line = test
  }
  ctx.fillText(line, x, y)
}

export async function makeCard(o: { key?: string; title: string; line: string; footer: string; sky?: string }): Promise<Blob | null> {
  const S = 1080, c = document.createElement('canvas'); c.width = c.height = S
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, S)
  g.addColorStop(0, o.sky ?? '#8fd3ff'); g.addColorStop(1, '#fff6e8')
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S)
  // soft clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  for (const [x, y, r] of [[120, 900, 170], [330, 960, 200], [620, 930, 190], [900, 880, 210], [980, 180, 90], [90, 230, 70]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill() }
  if (o.key) ctx.drawImage(bigCloudling(o.key), (S - 560) / 2, 230)
  ctx.textAlign = 'center'; ctx.fillStyle = '#2b2d4a'
  ctx.font = `700 76px ${FONT}`; wrap(ctx, o.title, S / 2, 140, S - 120, 84)
  ctx.font = `700 50px ${FONT}`; ctx.fillStyle = '#3d4170'; wrap(ctx, o.line, S / 2, o.key ? 860 : 520, S - 160, 60)
  ctx.font = `700 40px ${FONT}`; ctx.fillStyle = '#ff7a5c'; ctx.fillText(o.footer, S / 2, S - 50)
  return new Promise((res) => c.toBlob((b) => res(b), 'image/png'))
}

/** true when something was shared or saved */
export async function shareCard(bridgeShareId: string, card: Parameters<typeof makeCard>[0], fileName: string): Promise<boolean> {
  if (platform.isShareSupported) return platform.share(bridgeShareId)
  const blob = await makeCard(card)
  if (!blob) return false
  const file = new File([blob], fileName, { type: 'image/png' })
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean }
  if (platform.externalLinksAllowed && nav.share && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], text: card.line }); return true } catch { /* cancelled */ }
  }
  // save the picture
  try {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = fileName
    document.body.append(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    return true
  } catch { return false }
}
