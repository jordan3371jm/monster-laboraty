// A simple "player" that steers through the real Flight code. Skill = reaction + precision + caution.
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Skill { name: string; look: number; noise: number; avoid: number; react: number; dashUse: number }
export const SKILLS: Skill[] = [
  { name: 'novice', look: 22, noise: 0.55, avoid: 0.45, react: 0.35, dashUse: 0.0 },
  { name: 'casual', look: 32, noise: 0.3, avoid: 0.75, react: 0.18, dashUse: 0.3 },
  { name: 'skilled', look: 45, noise: 0.12, avoid: 0.95, react: 0.08, dashUse: 0.8 },
]

export class BotInput {
  ax = 0; ay = 0; mouse: { x: number; y: number } | null = null; usedTouch = false; moved = true; enabled = true
  private dashQ = false
  private tx = 0; private ty = 0; private wait = 0
  constructor(public skill: Skill, private rng: () => number) {}
  reset() { this.dashQ = false }
  rebind() {}
  dash() { this.dashQ = true }
  takeDash() { const d = this.dashQ; this.dashQ = false; return d }
  axis() { return { x: this.ax, y: this.ay } }
  /** decide where to go, looking at the flight's entities */
  think(f: any, dt: number) {
    this.wait -= dt
    if (this.wait <= 0) {
      this.wait = this.skill.react * (0.6 + this.rng() * 0.8)
      const px = f.px, py = f.py, energyLow = f.energy / f.o.maxEnergy < 0.45
      let best: { x: number; y: number; s: number } | null = null
      const consider = (x: number, y: number, z: number, value: number) => {
        if (z > -1.5 || z < -this.skill.look) return
        const d = Math.hypot(x - px, y - py)
        const s = value / (1 + d * 0.35) / (1 + -z * 0.02)
        if (!best || s > best.s) best = { x, y, s }
      }
      for (const e of f.ents) {
        if (e.kind === 'cloud') consider(e.x, e.y, e.z, 3)
        if (e.kind === 'ring') consider(e.x, e.y, e.z, energyLow ? 9 : 2)
        if (e.kind === 'gate') consider(e.x, e.y, e.z, 2)
        if (e.kind === 'star' || e.kind === 'butterfly' || e.kind === 'cgate') consider(e.x, e.y, e.z, 3)
      }
      for (const d of f.drops) if (d.live) consider(d.x, d.y, d.z, 1)
      this.tx = best ? (best as any).x : 0; this.ty = best ? (best as any).y : 5
      // hazards ahead: push the target away (cautious players notice more of them)
      for (const e of f.ents) {
        if (!['storm', 'hail', 'bird', 'pillar', 'meteor'].includes(e.kind) && !(e.kind === 'bolt' && e.z > -40)) continue
        if (e.z > 1 || e.z < -this.skill.look * 0.8) continue
        if (this.rng() > this.skill.avoid) continue
        const dx = this.tx - e.x, dy = this.ty - e.y, d = Math.hypot(dx, dy)
        const r = e.r + 1.6
        if (d < r) {
          const nx = d > 0.01 ? dx / d : (this.rng() < 0.5 ? -1 : 1), ny = d > 0.01 ? dy / d : 0
          this.tx = e.x + nx * r; this.ty = e.y + ny * r
          if (e.kind === 'storm' && e.z > -12 && this.rng() < this.skill.dashUse) this.dashQ = true
        }
      }
      this.tx += (this.rng() - 0.5) * this.skill.noise * 4
      this.ty += (this.rng() - 0.5) * this.skill.noise * 3
    }
    const ex = this.tx - f.px, ey = this.ty - f.py
    this.ax = Math.max(-1, Math.min(1, ex * 0.9)); this.ay = Math.max(-1, Math.min(1, ey * 0.9))
  }
}
