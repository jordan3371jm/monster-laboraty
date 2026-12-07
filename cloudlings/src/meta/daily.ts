import { seeded, utcDay } from '../core/time'
import { SPECIES, unlockedBiomes, makeKey, type Species, type Element } from '../creatures/species'
import type { Save, Mission } from '../save/saveManager'

export interface Bulletin { inSeason: Species[]; rare: Species; weather: Element }

/** The "sky report": same for every player on the same UTC day. */
export function bulletin(day = utcDay()): Bulletin {
  const rng = seeded(day * 7919 + 13)
  // only the weather of the first three skies: Heat and Stars stay a discovery of the later skies
  const base = ['rain', 'sun', 'snow', 'wind', 'thunder', 'fog']
  const pool = SPECIES.filter((s) => (s.rarity === 'common' || s.rarity === 'uncommon') && s.el.every((e) => base.includes(e)))
  const inSeason: Species[] = []
  while (inSeason.length < 3) {
    const s = pool[Math.floor(rng() * pool.length)]
    if (!inSeason.includes(s)) inSeason.push(s)
  }
  const rares = SPECIES.filter((s) => (s.rarity === 'rare' || s.rarity === 'epic') && s.el.every((e) => base.includes(e)))
  return { inSeason, rare: rares[Math.floor(rng() * rares.length)], weather: inSeason[0].el[0] }
}

export type LoginReward = { drops: number } | { egg: 'uncommon' | 'rare' }
export const LOGIN_REWARDS: LoginReward[] = [{ drops: 20 }, { egg: 'uncommon' }, { drops: 60 }, { drops: 100 }, { egg: 'uncommon' }, { drops: 200 }, { egg: 'rare' }]

/** Random species of at least the given rarity, for login eggs (never sold). */
export function hatchEgg(min: 'uncommon' | 'rare'): string {
  const ok = min === 'rare' ? ['rare', 'epic'] : ['uncommon', 'uncommon', 'rare']
  const pool = SPECIES.filter((s) => ok.includes(s.rarity))
  return makeKey(pool[Math.floor(Math.random() * pool.length)].id)
}

function makeMissions(save: Save, day: number): Mission[] {
  const rng = seeded(day * 104729 + 7)
  const els = unlockedBiomes(save.level).flatMap((b) => b.elements)
  const el = els[Math.floor(rng() * els.length)]
  const L = Math.min(10, save.level)
  const all: Mission[] = [
    { type: 'catch', el, target: 6 + L * 2, progress: 0, reward: 30 + L * 10, claimed: false },
    { type: 'harvest', target: 4 + L, progress: 0, reward: 25 + L * 10, claimed: false },
    { type: 'fly', target: 2500 + L * 500, progress: 0, reward: 30 + L * 10, claimed: false },
    { type: 'drops', target: 120 + L * 30, progress: 0, reward: 25 + L * 8, claimed: false },
    { type: 'stars', target: 3 + Math.floor(L / 3), progress: 0, reward: 40 + L * 10, claimed: false },
    { type: 'visitor', target: 2, progress: 0, reward: 40 + L * 10, claimed: false },
    { type: 'fuse', target: 1, progress: 0, reward: 40 + L * 10, claimed: false },
  ]
  if (save.fusions === 0 && save.flights < 2) all.pop()
  const out: Mission[] = [all[0]]
  const rest = all.slice(1)
  while (out.length < 3) out.push(rest.splice(Math.floor(rng() * rest.length), 1)[0])
  return out
}

/** Roll the daily missions over. Returns the login gift still to collect today, if any (not committed yet). */
export function startDay(save: Save): { reward: LoginReward; dayIndex: number } | null {
  const day = utcDay()
  if (save.daily.day !== day) save.daily = { day, missions: makeMissions(save, day), adNest: 0 }
  if (save.login.lastDay === day) return null
  // streaks pause, they never reset: a missed day just continues the 7-day cycle
  const dayIndex = (save.login.streak % 7) + 1
  return { reward: LOGIN_REWARDS[dayIndex - 1], dayIndex }
}
/** Called when the player collects the gift. */
export function commitLogin(save: Save, dayIndex: number) {
  save.login.lastDay = utcDay()
  save.login.streak = dayIndex
}

export function missionProgress(save: Save, type: Mission['type'], amount: number, el?: string) {
  for (const m of save.daily.missions) {
    if (m.type !== type || m.claimed) continue
    if (m.type === 'catch' && m.el && m.el !== el) continue
    m.progress = Math.min(m.target, m.progress + amount)
  }
}
export const claimable = (save: Save) => save.daily.missions.filter((m) => !m.claimed && m.progress >= m.target).length
