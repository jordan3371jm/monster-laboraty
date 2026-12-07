// Sky islands: the player starts on Meadow Isle and can buy more islands. Each island has its own garden beds,
// its own look and makes the plants of two elements grow faster.
import { plantFor, splitKey, makeKey, rollMutation, ISLE_SPECIES, type Element } from '../creatures/species'
import type { Save, Plot } from '../save/saveManager'
import { decorGrowth } from './progress'
import { growthFor, type Weather } from './weather'

export interface IsleDef {
  id: string
  /** island level needed to buy it, and its price in drops */
  level: number
  cost: number
  /** plants of these elements grow 50% faster here */
  boost: Element[]
  /** sky tint, cloud sea colour and the colours used for the panel card */
  sky: string
  sea: string
  card: [string, string]
}

export const ISLES: IsleDef[] = [
  { id: 'meadow', level: 1, cost: 0, boost: [], sky: '#8fd3ff', sea: '#ffffff', card: ['#8fd67a', '#cfeaff'] },
  { id: 'frost', level: 4, cost: 1500, boost: ['snow', 'fog'], sky: '#b8dcff', sea: '#eef6ff', card: ['#cfe8ff', '#f4faff'] },
  { id: 'dune', level: 7, cost: 4000, boost: ['heat', 'sun'], sky: '#ffcf8f', sea: '#fff1dc', card: ['#f2c27a', '#fff0d0'] },
  { id: 'lagoon', level: 10, cost: 9000, boost: ['rain', 'wind'], sky: '#6fd8e0', sea: '#e6fffb', card: ['#5fd0c8', '#e0fffa'] },
  { id: 'star', level: 13, cost: 16000, boost: ['star', 'thunder'], sky: '#5a4fb0', sea: '#d8d0ff', card: ['#6a5fc0', '#d8d0ff'] },
]
export const isleById = (id: string) => ISLES.find((x) => x.id === id) ?? ISLES[0]
export const ISLE_BOOST = 1.5
/** how many garden beds a new island starts with */
export const ISLE_START_PLOTS = 4

export const ownedIsles = (s: Save) => ISLES.filter((x) => s.isles[x.id])

/** rain + sun on the same island make a little rainbow: +20% */
export function pairBonus(plots: Plot[]): number {
  let rain = false, sun = false
  for (const p of plots) if (p.cloud) { const el = splitKey(p.cloud).sp.el; rain ||= el.includes('rain'); sun ||= el.includes('sun') }
  return rain && sun ? 1.2 : 1
}
/** speed of one plant on one island */
export function plantRate(s: Save, isle: string, plots: Plot[], key: string, w: Weather): number {
  const el = splitKey(key).sp.el[0]
  return pairBonus(plots) * decorGrowth(s) * growthFor(w, el) * (isleById(isle).boost.includes(el) ? ISLE_BOOST : 1)
}
/** advance every plant of every island */
export function growAll(s: Save, seconds: number, w: Weather) {
  for (const [id, plots] of Object.entries(s.isles)) {
    for (const p of plots) if (p.cloud) p.progress = Math.min(plantFor(p.cloud).seconds, p.progress + seconds * plantRate(s, id, plots, p.cloud, w))
  }
}
export const readyOn = (plots: Plot[]) => plots.filter((p) => p.cloud && p.progress >= plantFor(p.cloud).seconds).length

/** Move to another island: s.plots always points at the beds of the island in view. */
export function travel(s: Save, id: string) {
  if (!s.isles[id]) return
  s.isle = id
  s.plots = s.isles[id]
}
export function buyIsle(s: Save, id: string): boolean {
  const d = isleById(id)
  if (s.isles[id] || s.level < d.level || s.drops < d.cost) return false
  s.drops -= d.cost
  s.isles[id] = Array.from({ length: ISLE_START_PLOTS }, () => ({ cloud: null, progress: 0 }))
  return true
}

// ---------------------------------------------------------------- island Cloudlings
/** chance to find one of the island's own Cloudlings when harvesting a boosted plant there (and any other plant) */
export const ISLE_FIND = 0.05
export const ISLE_FIND_OTHER = 0.015
const FIND_WEIGHT: Record<string, number> = { uncommon: 6, rare: 3, epic: 1 }
export const isleSpecies = (isle: string) => ISLE_SPECIES.filter((x) => x.isle === isle)

/** After a harvest on an island: maybe a Cloudling of that island comes out of the plant (key) or nothing. */
/** after this many harvests on an island without a new Cloudling of its own, the next harvest brings one for sure */
export const ISLE_DRY_MAX = 150
/** After a harvest on an island: maybe a Cloudling of that island comes out of the plant (key) or nothing. */
export function isleFind(s: Save, isle: string, plant: string, rng = Math.random): string | null {
  const pool = isleSpecies(isle)
  if (!pool.length) return null
  const missing = pool.filter((x) => !s.album[x.id])
  const dry = (s.isleDry[isle] = (s.isleDry[isle] || 0) + 1)
  const pick = (list: typeof pool) => {
    let r = rng() * list.reduce((a, x) => a + FIND_WEIGHT[x.rarity], 0)
    return list.find((x) => (r -= FIND_WEIGHT[x.rarity]) < 0) ?? list[0]
  }
  let sp: (typeof pool)[number]
  if (missing.length && dry >= ISLE_DRY_MAX) sp = pick(missing)
  else {
    const boosted = isleById(isle).boost.includes(splitKey(plant).sp.el[0])
    if (rng() >= (boosted ? ISLE_FIND : ISLE_FIND_OTHER)) return null
    sp = pick(pool)
  }
  if (!s.album[sp.id]) s.isleDry[isle] = 0
  return makeKey(sp.id, rollMutation(rng))
}
