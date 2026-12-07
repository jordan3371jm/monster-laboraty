// Real-time helpers. The device clock is not trusted: elapsed time is clamped.
export const OFFLINE_CAP_S = 8 * 3600
export const DAY_MS = 86400000

export const now = () => Date.now()
/** UTC day index: everything "daily" rolls over at midnight UTC. */
export const utcDay = (t = now()) => Math.floor(t / DAY_MS)

/** Seconds away since lastSeen. Clock moved back -> 0. Jumps are capped by the callers. */
export function secondsAway(lastSeen: number, t = now()): number {
  const s = (t - lastSeen) / 1000
  return s > 0 && isFinite(s) ? s : 0
}

/** Local hour 0..24 as float, used only for the sky colours. */
export function localHour(): number {
  const d = new Date()
  return d.getHours() + d.getMinutes() / 60
}

export function fmtTime(sec: number): string {
  sec = Math.max(0, Math.ceil(sec))
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

/** Small seeded RNG (mulberry32) for daily content: same day -> same result for everyone. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
