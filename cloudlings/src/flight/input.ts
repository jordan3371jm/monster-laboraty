// Flight input: floating joystick wherever a finger lands, mouse steering, WASD/arrows, dash.
export class FlightInput {
  ax = 0; ay = 0
  /** mouse steering target in NDC (-1..1), null when keyboard/touch was used last */
  mouse: { x: number; y: number } | null = null
  usedTouch = false
  moved = false
  private dashQueued = false
  private keys = new Set<string>()
  private touchId = -1
  private ox = 0; private oy = 0
  private stick: HTMLDivElement; private knob: HTMLDivElement
  enabled = false

  constructor(private el: HTMLElement, uiRoot: HTMLElement) {
    this.stick = document.createElement('div'); this.stick.className = 'stick'
    this.knob = document.createElement('div'); this.knob.className = 'knob'
    this.stick.appendChild(this.knob); uiRoot.appendChild(this.stick)
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return
      if (e.pointerType === 'mouse') { if (e.button === 0) this.dashQueued = true; return }
      this.usedTouch = true; this.mouse = null
      if (this.touchId !== -1) return
      this.touchId = e.pointerId; this.ox = e.clientX; this.oy = e.clientY
      this.stick.style.display = 'block'
      this.stick.style.left = e.clientX + 'px'; this.stick.style.top = e.clientY + 'px'
      this.knob.style.transform = 'translate(-50%,-50%)'
    })
    window.addEventListener('pointermove', (e) => {
      if (!this.enabled) return
      if (e.pointerType === 'mouse') {
        if (this.touchId !== -1) return
        const r = el.getBoundingClientRect()
        this.mouse = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1) }
        this.moved = true
        return
      }
      if (e.pointerId !== this.touchId) return
      const R = 56
      let dx = e.clientX - this.ox, dy = e.clientY - this.oy
      const d = Math.hypot(dx, dy)
      if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R }
      this.ax = dx / R; this.ay = -dy / R
      if (d > 8) this.moved = true
      this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`
    })
    const up = (e: PointerEvent) => {
      if (e.pointerId !== this.touchId) return
      this.touchId = -1; this.ax = this.ay = 0; this.stick.style.display = 'none'
    }
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
      if (e.code === 'Space' && !e.repeat) this.dashQueued = true
      this.keys.add(e.code)
      if (/^(Key[WASD]|Arrow)/.test(e.code)) { this.mouse = null; this.moved = true }
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => this.reset())
  }
  /** the UI root was rebuilt (language change): re-attach the joystick element */
  rebind(uiRoot: HTMLElement) { uiRoot.appendChild(this.stick) }
  reset() { this.keys.clear(); this.touchId = -1; this.ax = this.ay = 0; this.stick.style.display = 'none'; this.dashQueued = false }
  dash() { this.dashQueued = true }
  takeDash(): boolean { const d = this.dashQueued; this.dashQueued = false; return d }
  /** steering vector from keys or stick */
  axis(): { x: number; y: number } {
    const k = this.keys
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0)
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0)
    if (x || y) { const d = Math.hypot(x, y); return { x: x / d, y: y / d } }
    x = this.ax; y = this.ay
    return { x, y }
  }
}
