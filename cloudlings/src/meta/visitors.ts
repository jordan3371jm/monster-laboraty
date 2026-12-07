// Sky Visitors: wild Cloudlings drop by while the player is away (Neko Atsume style appointments).
// They are attracted by the plants on the island and by today's weather. Missing one is never a loss:
// a visitor who leaves un-greeted leaves a small gift behind.
import { seeded } from '../core/time'
import { BASE, SPECIES, ELEMENTS, makeKey, rollMutation, splitKey, unlockedBiomes, type Element } from '../creatures/species'
import type { Save } from '../save/saveManager'
import type { Weather } from './weather'

export const MAX_VISITORS = 3
export const STAY_MS = 6 * 3600 * 1000
const MIN = 60 * 1000

/** Minutes between two visitors: shorter with decorations and during special weather. */
export function visitIntervalMs(save: Save, w: Weather, rng: () => number): number {
  const base = (40 + rng() * 25) * MIN
  const decor = 1 - Math.min(0.35, save.decor.length * 0.045)
  return base * decor * (w.special ? 0.7 : 1)
}

export function pickVisitor(save: Save, w: Weather, rng: () => number): string {
  const tab: [string, number][] = []
  const planted = save.plots.filter((p) => p.cloud).map((p) => splitKey(p.cloud!).sp.el[0])
  // only the elements of the skies the player can reach (or that grow on the island)
  const known = new Set<Element>([...unlockedBiomes(save.level).flatMap((b) => b.elements), ...planted])
  for (const el of ELEMENTS) if (known.has(el)) tab.push([BASE[el].id, 1 + 4 * planted.filter((x) => x === el).length + (w.el === el && known.has(el) ? 5 : 0)])
  // uncommon fusions of the elements growing on the island
  for (const s of SPECIES) {
    if (s.rarity !== 'uncommon' || !known.has(s.el[0]) || !known.has(s.el[1])) continue
    if (planted.includes(s.el[0]) && planted.includes(s.el[1])) tab.push([s.id, 2])
  }
  if (rng() < 0.04 * w.rare) {
    const rares = SPECIES.filter((s) => s.rarity === 'rare')
    return makeKey(rares[Math.floor(rng() * rares.length)].id, rollMutation(rng, '', w.mut, w.favour))
  }
  let r = rng() * tab.reduce((a, c) => a + c[1], 0)
  for (const [id, wt] of tab) if ((r -= wt) <= 0) return makeKey(id, rollMutation(rng, '', w.mut, w.favour))
  return tab[0][0]
}

export const noteGift = (save: Save) => 10 + save.level * 3
export const greetGift = (save: Save) => 15 + save.level * 4

/**
 * Bring the visitor schedule up to date. Pure function of the save and the clock,
 * so it also replays the hours the game was closed (capped to the last 12 hours).
 */
export function updateVisitors(save: Save, t: number, weatherAt: (t: number) => Weather): { arrived: number; leftGifts: number } {
  if (save.tut < 4) return { arrived: 0, leftGifts: 0 }
  if (!save.nextVisit) save.nextVisit = t + 3 * MIN // the first visitor comes soon
  if (save.nextVisit < t - 12 * 3600 * 1000) save.nextVisit = t - 12 * 3600 * 1000
  let arrived = 0, leftGifts = 0
  const expire = (at: number) => {
    const before = save.visitors.length
    save.visitors = save.visitors.filter((v) => v.leave > at)
    const gone = before - save.visitors.length
    if (gone) { save.notes += gone * noteGift(save); leftGifts += gone }
  }
  for (let guard = 0; save.nextVisit <= t && guard < 40; guard++) {
    const at = save.nextVisit
    expire(at)
    const rng = seeded(Math.floor(at / 1000))
    const w = weatherAt(at)
    if (save.visitors.length < MAX_VISITORS) { save.visitors.push({ key: pickVisitor(save, w, rng), leave: at + STAY_MS }); arrived++ }
    save.nextVisit = at + visitIntervalMs(save, w, rng)
  }
  expire(t)
  return { arrived, leftGifts }
}

export const visitorElement = (key: string): Element => splitKey(key).sp.el[0]
