// Global sky weather: the same for every player at the same time (UTC slots), like a shared server event.
// It changes every 2 hours, so there is always "something now that will be gone later".
import { seeded, now } from '../core/time'
import type { Element } from '../creatures/species'

export const SLOT_MS = 2 * 3600 * 1000

export interface Weather {
  id: string
  /** element whose plants grow x2 and whose Cloudlings appear twice as often */
  el?: Element
  /** growth multiplier for every plant */
  growth: number
  /** mutation chance multiplier, and which mutation is favoured */
  mut: number
  favour?: string
  /** drops multiplier in flight */
  drops: number
  /** rare species (today's rare + fusions) appear this many times more often */
  rare: number
  /** island tint and particle colour */
  tint: string
  particle: 'rain' | 'snow' | 'sparkle' | 'none' | 'mist' | 'leaf'
  weight: number
  special?: boolean
}

export const WEATHERS: Weather[] = [
  { id: 'clear', growth: 1, mut: 1, drops: 1, rare: 1, tint: '#ffffff', particle: 'none', weight: 18 },
  { id: 'shower', el: 'rain', growth: 1, mut: 1, drops: 1.2, rare: 1, tint: '#cfe3ff', particle: 'rain', weight: 12 },
  { id: 'sunny', el: 'sun', growth: 1, mut: 1, drops: 1, rare: 1, tint: '#fff2cc', particle: 'sparkle', weight: 12 },
  { id: 'snowfall', el: 'snow', growth: 1, mut: 1.5, favour: 'crystal', drops: 1, rare: 1, tint: '#eef6ff', particle: 'snow', weight: 9 },
  { id: 'breezy', el: 'wind', growth: 1, mut: 1, drops: 1.1, rare: 1, tint: '#e8fff6', particle: 'leaf', weight: 9 },
  { id: 'storm', el: 'thunder', growth: 1, mut: 2, drops: 1, rare: 1.5, tint: '#c9c6ea', particle: 'rain', weight: 8 },
  { id: 'mist', el: 'fog', growth: 1, mut: 1, favour: 'night', drops: 1, rare: 2, tint: '#e3e6f2', particle: 'mist', weight: 8 },
  { id: 'heatwave', el: 'heat', growth: 1, mut: 1.5, favour: 'golden', drops: 1.1, rare: 1, tint: '#ffe0c0', particle: 'sparkle', weight: 5 },
  { id: 'starfall', el: 'star', growth: 1.25, mut: 2, favour: 'night', drops: 1.2, rare: 2, tint: '#d8d0ff', particle: 'sparkle', weight: 3, special: true },
  { id: 'golden', growth: 1.5, mut: 4, favour: 'golden', drops: 1.5, rare: 1.5, tint: '#ffe39a', particle: 'sparkle', weight: 4, special: true },
  { id: 'aurora', growth: 1.25, mut: 3, favour: 'crystal', drops: 1.25, rare: 3, tint: '#b8f5e0', particle: 'sparkle', weight: 3, special: true },
  { id: 'rainbow', growth: 2, mut: 2, drops: 1.5, rare: 2, tint: '#ffd6ec', particle: 'sparkle', weight: 3, special: true },
]
const byId = new Map(WEATHERS.map((w) => [w.id, w]))
export const weatherById = (id: string) => byId.get(id) || WEATHERS[0]

export const slotOf = (t = now()) => Math.floor(t / SLOT_MS)

/** Weather of a 2-hour slot. Two special weathers never come back to back. */
export function weatherAt(slot: number): Weather {
  const pick = (s: number) => {
    const rng = seeded(s * 7907 + 3)
    let r = rng() * WEATHERS.reduce((a, w) => a + w.weight, 0)
    for (const w of WEATHERS) if ((r -= w.weight) <= 0) return w
    return WEATHERS[0]
  }
  const w = pick(slot)
  if (w.special && pick(slot - 1).special) return WEATHERS[1 + (slot % 6)]
  return w
}

export function currentWeather(t = now()) {
  const slot = slotOf(t)
  return { w: weatherAt(slot), endsIn: ((slot + 1) * SLOT_MS - t) / 1000 }
}

/** Next n slots after the current one, with their start time. */
export function forecast(n = 4, t = now()) {
  const slot = slotOf(t)
  return Array.from({ length: n }, (_, i) => ({ w: weatherAt(slot + 1 + i), startsIn: ((slot + 1 + i) * SLOT_MS - t) / 1000 }))
}

/** Growth speed of one plant under a given weather. */
export function growthFor(w: Weather, el: Element): number {
  return w.growth * (w.el === el ? 2 : 1)
}
