// Daily challenge, sky balloon, achievements and decorations.
import { seeded, utcDay, now } from '../core/time'
import { BIOMES, SPECIES, MUTATIONS, COLLECTION, WEATHER_SPECIES, GUARDIAN_SPECIES, type Biome } from '../creatures/species'
import decorData from '../../data/decor.json'
import type { Save } from '../save/saveManager'

// ---------------------------------------------------------------- sky balloon (free gift every 4 hours)
export const BALLOON_MS = 4 * 3600 * 1000
export const balloonReady = (s: Save, t = now()) => s.tut >= 4 && t >= s.balloonAt
export const balloonLeft = (s: Save, t = now()) => Math.max(0, (s.balloonAt - t) / 1000)
export function balloonReward(s: Save): { drops: number; egg: boolean } {
  const rng = seeded(Math.floor(s.balloonAt / 1000) + s.level)
  return { drops: 40 + s.level * 15, egg: rng() < 0.25 }
}

// ---------------------------------------------------------------- daily challenge (same sky for everyone)
export interface Challenge { day: number; biome: Biome; seed: number; goal: number; medals: [number, number, number] }
export function dailyChallenge(day = utcDay()): Challenge {
  const goal = 2000
  return { day, biome: BIOMES[day % BIOMES.length], seed: day * 92821 + 17, goal, medals: [goal * 5, goal * 7, goal * 9] }
}
export const MEDAL_REWARD = [{ drops: 60 }, { drops: 120, egg: 'uncommon' as const }, { drops: 200, egg: 'rare' as const }]
export function rollChallengeDay(s: Save) {
  const d = utcDay()
  if (s.challenge.day !== d) s.challenge = { day: d, best: 0, medals: 0, tries: 0 }
}
/** Returns the medal indexes newly earned with this score. */
export function earnMedals(s: Save, score: number): number[] {
  const c = dailyChallenge()
  const got: number[] = []
  c.medals.forEach((m, i) => { if (score >= m && !(s.challenge.medals & (1 << i))) { s.challenge.medals |= 1 << i; got.push(i) } })
  s.challenge.best = Math.max(s.challenge.best, score)
  return got
}

// ---------------------------------------------------------------- decorations
export interface Decor { id: string; cost: number; level: number; x: number; z: number }
export const DECOR = decorData as Decor[]
/** each decoration: plants +4% faster, visitors a bit more often (see visitors.ts) */
export const decorGrowth = (s: Save) => 1 + s.decor.length * 0.04 + islandBlessing(s)
/** past island level 15 every level makes plants 2% faster (up to +20%) */
export const islandBlessing = (s: Save) => Math.min(10, Math.max(0, s.level - 15)) * 0.02

// ---------------------------------------------------------------- achievements (also mirrored to the Bridge)
export interface Ach { id: string; reward: number; test: (s: Save) => boolean; egg?: 'uncommon' | 'rare' }
const albumCount = (s: Save) => SPECIES.filter((x) => s.album[x.id]).length
const mutated = (s: Save) => Object.values(s.album).some((m) => m.some((x) => x !== ''))
export const ACHIEVEMENTS: Ach[] = [
  { id: 'first_flight', reward: 20, test: (s) => s.flights >= 1 },
  { id: 'species_5', reward: 60, test: (s) => albumCount(s) >= 5 },
  { id: 'first_fusion', reward: 40, test: (s) => s.fusions >= 1 },
  { id: 'first_mutation', reward: 80, test: mutated },
  { id: 'three_stars', reward: 80, test: (s) => s.stats.stars3 >= 1 },
  { id: 'combo_50', reward: 100, test: (s) => s.stats.combo >= 50 },
  { id: 'visitors_5', reward: 80, test: (s) => s.stats.visitors >= 5 },
  { id: 'harvest_50', reward: 120, test: (s) => s.stats.harvests >= 50 },
  { id: 'flights_10', reward: 120, test: (s) => s.flights >= 10 },
  { id: 'level_3', reward: 100, test: (s) => s.level >= 3 },
  { id: 'species_15', reward: 200, test: (s) => albumCount(s) >= 15, egg: 'rare' },
  { id: 'decor_3', reward: 150, test: (s) => s.decor.length >= 3 },
  { id: 'challenge_gold', reward: 200, test: (s) => s.stats.gold >= 1 },
  { id: 'level_6', reward: 250, test: (s) => s.level >= 6 },
  { id: 'flights_50', reward: 300, test: (s) => s.flights >= 50 },
  { id: 'combo_150', reward: 300, test: (s) => s.stats.combo >= 150 },
  { id: 'modes_all', reward: 250, test: (s) => ['rush', 'flock', 'endless', 'zen'].every((m) => Object.keys(s.bests).some((k) => k.startsWith(m + ':'))) },
  { id: 'skies_6', reward: 400, test: (s) => BIOMES.every((b) => Object.keys(s.bests).some((k) => k === b.id || k.endsWith(':' + b.id))), egg: 'rare' },
  { id: 'species_30', reward: 1000, test: (s) => albumCount(s) >= SPECIES.length, egg: 'rare' },
  { id: 'weather_all', reward: 1500, test: (s) => WEATHER_SPECIES.every((x) => s.album[x.id]), egg: 'rare' },
  { id: 'guardians_all', reward: 2500, test: (s) => GUARDIAN_SPECIES.every((x) => s.album[x.id]), egg: 'rare' },
]
/** Newly reached achievements (marked as unlocked in the save). */
export function checkAchievements(s: Save): Ach[] {
  const got = ACHIEVEMENTS.filter((a) => !s.ach.includes(a.id) && a.test(s))
  for (const a of got) s.ach.push(a.id)
  return got
}

// ---------------------------------------------------------------- daily missions bonus chest
export const chestReady = (s: Save) => s.chest !== utcDay() && s.daily.missions.length > 0 && s.daily.missions.every((m) => m.claimed)

// ---------------------------------------------------------------- daily market (3 offers, new every UTC day)
export interface Offer { id: string; key: string; price: number; kind: 'uncommon' | 'rare' | 'missing' | 'legendary' | 'charm' }
export function market(s: Save, day = utcDay()): Offer[] {
  const rng = seeded(day * 4099 + 11)
  const pick = (pool: typeof SPECIES) => pool[Math.floor(rng() * pool.length)]
  const unc = pick(SPECIES.filter((x) => x.rarity === 'uncommon'))
  const rar = pick(SPECIES.filter((x) => x.rarity === 'rare' || x.rarity === 'epic'))
  const offers: Offer[] = [
    { id: 'a', key: unc.id, price: 400 + s.level * 40, kind: 'uncommon' },
    { id: 'b', key: rar.id, price: (rar.rarity === 'epic' ? 2600 : 1600) + s.level * 150, kind: 'rare' },
  ]
  // a species the player has not found yet (never a legendary: those come from fusions)
  const missing = SPECIES.filter((x) => x.rarity !== 'legendary' && !s.album[x.id])
  if (missing.length) {
    const m = missing[Math.floor(rng() * missing.length)]
    offers.push({ id: 'c', key: m.id, price: 3000 + s.level * 200, kind: 'missing' })
  }
  // long-term goals: a mutation charm, and from level 8 a (very) dear legendary egg
  offers.push({ id: 'd', key: 'charm', price: 4000 + s.level * 400, kind: 'charm' })
  if (s.level >= 8) {
    const legs = SPECIES.filter((x) => x.rarity === 'legendary')
    const owned = legs.filter((x) => s.album[x.id]).length
    const want = legs.filter((x) => !s.album[x.id])
    const pickL = (want.length ? want : legs)[Math.floor(rng() * (want.length || legs.length))]
    offers.push({ id: 'e', key: pickL.id, price: 30000 + owned * 10000, kind: 'legendary' })
  }
  return offers
}

// ---------------------------------------------------------------- collection of forms (species x mutation)
/** every Cloudpedia species in its normal form and in each mutation */
export const FORMS_TOTAL = COLLECTION.length * (1 + MUTATIONS.length)
export const FORM_STEP = 15
export const formsCount = (s: Save) => COLLECTION.reduce((a, x) => a + (s.album[x.id]?.length ?? 0), 0)
/** reward of the k-th milestone (k from 0): drops, and a rare egg every fourth */
export const formReward = (k: number) => ({ drops: 250 + k * 120, egg: k % 4 === 3 })
export const formsClaimable = (s: Save) => Math.floor(formsCount(s) / FORM_STEP) > s.formsClaimed
