// Weekly sky event: the same for every player. One sky changes colour for 7 days and three limited
// Cloudlings fly in every sky; catching all three in the week pays a reward. Events come back every 8 weeks.
import { utcDay, now } from '../core/time'
import { EVENTS, BIOMES, type SkyEvent, type Biome } from '../creatures/species'
import type { Save } from '../save/saveManager'
import { xmasEventOn, xmasYear } from '../core/theme'

/** the weekly rotation (Christmas has its own dates) */
const WEEKLY = EVENTS.filter((e) => !e.special)
export const XMAS_EVENT = EVENTS.find((e) => e.id === 'christmas')!

const DAY = 86400000
/** weeks start on Monday (UTC day 4 of 1970 was a Monday) */
export const weekOf = (day = utcDay()) => Math.floor((day - 4) / 7)

export interface ActiveEvent { ev: SkyEvent; week: number; endsAt: number; sky: Biome }
export function currentEvent(t = now()): ActiveEvent {
  const day = Math.floor(t / DAY), week = weekOf(day)
  // Christmas: 14 December to 6 January, its progress kept for the whole season
  if (xmasEventOn(t)) {
    const y = xmasYear(t)
    return { ev: XMAS_EVENT, week: 100000 + y, endsAt: Date.UTC(y + 1, 0, 7), sky: BIOMES.find((b) => b.id === XMAS_EVENT.sky)! }
  }
  const ev = WEEKLY[((week % WEEKLY.length) + WEEKLY.length) % WEEKLY.length]
  return { ev, week, endsAt: (week * 7 + 4 + 7) * DAY, sky: BIOMES.find((b) => b.id === ev.sky)! }
}

/** The event sky with its weekly colour, for the flight. */
export const tintedSky = (a: ActiveEvent): Biome => ({ ...a.sky, sky: a.ev.tint })

/** This week's progress (resets when a new week starts). */
export function eventProgress(s: Save, a = currentEvent()) {
  if (s.evWeek.week !== a.week) s.evWeek = { week: a.week, caught: [], claimed: false }
  const caught = a.ev.species.filter((x) => s.evWeek.caught.includes(x.id))
  return { caught, total: a.ev.species.length, done: caught.length === a.ev.species.length, claimed: s.evWeek.claimed }
}

/** Note the event Cloudlings gathered in a flight. Returns the ids caught for the first time this week. */
export function noteEventCatch(s: Save, keys: string[], a = currentEvent()): string[] {
  eventProgress(s, a)
  const fresh: string[] = []
  for (const k of keys) {
    const id = k.split(':')[0]
    if (a.ev.species.some((x) => x.id === id) && !s.evWeek.caught.includes(id)) { s.evWeek.caught.push(id); fresh.push(id) }
  }
  return fresh
}

export const EVENT_REWARD = (s: Save) => ({ drops: 800 + s.level * 120, egg: 'rare' as const })
