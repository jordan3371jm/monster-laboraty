import data from '../../data/species.json'
import plants from '../../data/plants.json'
import eventsData from '../../data/events.json'
import islesData from '../../data/isles-species.json'
import skyData from '../../data/sky-species.json'
import type { Save } from '../save/saveManager'

export type Element = 'rain' | 'sun' | 'snow' | 'wind' | 'thunder' | 'fog' | 'heat' | 'star'
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
export interface Species { id: string; name: string; el: Element[]; rarity: Rarity; color: string
  /** limited Cloudlings of a weekly event (not part of the 48 of the Cloudpedia) */
  event?: string; deco?: string
  /** Cloudlings of a sky island: found only by harvesting the island's boosted plants there */
  isle?: string
  /** the prize of the n-th volume of the Sky Journal */
  journal?: number
  /** Weather Cloudlings: they fly only while this weather is in the sky */
  weather?: string
  /** Sky Guardians: one per sky, they show up after a long combo there */
  guardian?: string }
export type Hazard = 'storm' | 'hail' | 'bird' | 'gust' | 'pillar' | 'bolt' | 'updraft' | 'mirage' | 'meteor'
/** A sky the player can fly in: its own Cloudlings, hazards, scenery and signature event. */
export interface Biome {
  id: string; level: number; elements: Element[]; sky: string; sea: string
  goal: number; hazards: Partial<Record<Hazard, number>>
  feature?: 'butterflies' | 'constellation' | 'colorgate'
  props: string; special: string; night?: boolean; fog?: number; rare?: number
  /** star score lines are multiplied by this (harder-to-score skies get lower lines) */
  stars?: number
}

/** the 48 Cloudlings of the Cloudpedia (every pool, fusion and achievement uses these) */
export const SPECIES = data.species as Species[]
export interface SkyEvent { id: string; sky: string; tint: string; deco: string; species: Species[]
  /** not in the weekly rotation (Christmas) */
  special?: boolean }
export const EVENTS = eventsData as SkyEvent[]
export const EVENT_SPECIES = EVENTS.flatMap((e) => e.species)
/** 16 island Cloudlings (4 per island after Meadow Isle) and the Sky Journal prizes */
export const ISLE_SPECIES = islesData.isles as Species[]
export const JOURNAL_SPECIES = islesData.journal as Species[]
/** 12 Weather Cloudlings (one per weather) and 6 Sky Guardians (one per sky): part of the main Cloudpedia */
export const WEATHER_SPECIES = skyData.weather as Species[]
export const GUARDIAN_SPECIES = skyData.guardians as Species[]
/** the main collection of the Cloudpedia: the 48 first Cloudlings, then the weather ones and the guardians */
export const COLLECTION = [...SPECIES, ...WEATHER_SPECIES, ...GUARDIAN_SPECIES]
/** island level from which the Weather Cloudlings fly, and from which the Guardians may come down */
export const WEATHER_CL_LEVEL = 3, GUARDIAN_LEVEL = 6
export const GUARDIAN_CHANCE = 0.15
export const weatherSpecies = (weatherId: string) => WEATHER_SPECIES.find((x) => x.weather === weatherId)
export const guardianOf = (biomeId: string) => GUARDIAN_SPECIES.find((x) => x.guardian === biomeId)
export const ALL_SPECIES = [...COLLECTION, ...EVENT_SPECIES, ...ISLE_SPECIES, ...JOURNAL_SPECIES]
export const BIOMES = data.biomes as Biome[]
export const ELEMENTS = data.elements as Element[]
export const MUTATIONS = data.mutations as string[]
export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary']
export const byId = new Map(ALL_SPECIES.map((s) => [s.id, s]))
export const BASE: Record<Element, Species> = Object.fromEntries(
  SPECIES.filter((s) => s.rarity === 'common').map((s) => [s.el[0], s]),
) as Record<Element, Species>

export const ELEMENT_COLOR: Record<Element, string> = {
  rain: '#58a6f0', sun: '#ffb829', snow: '#9adcf5', wind: '#4fc9a4', thunder: '#7a6fd6', fog: '#9aa0c0', heat: '#ff7a45', star: '#f5c542',
}

/** Inventory key helpers: "species" or "species:mutation". */
export const splitKey = (key: string) => { const [id, mut = ''] = key.split(':'); return { sp: byId.get(id)!, mut } }
/** false for keys of Cloudlings this build does not know (e.g. a damaged save) */
export const knownKey = (key: string) => typeof key === 'string' && byId.has(key.split(':')[0])
export const makeKey = (id: string, mut = '') => (mut ? `${id}:${mut}` : id)

/** mult raises the chance (weather); favour makes one mutation more likely (e.g. Golden Hour). */
export function rollMutation(rng = Math.random, inherit = '', mult = 1, favour = ''): string {
  if (inherit && rng() < 0.25) return inherit
  if (rng() >= data.mutationChance * mult) return ''
  if (favour && rng() < 0.6) return favour
  return MUTATIONS[Math.floor(rng() * MUTATIONS.length)]
}

/** Add a cloudling to the inventory and to the album. Returns true when the album entry is new. */
export function addCloudling(save: Save, key: string, n = 1): boolean {
  const { sp, mut } = splitKey(key)
  save.inv[key] = (save.inv[key] || 0) + n
  const seen = (save.album[sp.id] ||= [])
  if (seen.includes(mut)) return false
  seen.push(mut)
  return true
}

export function removeCloudling(save: Save, key: string): boolean {
  if (!save.inv[key]) return false
  if (--save.inv[key] <= 0) delete save.inv[key]
  return true
}

/** Fusion: one element from each parent decides the child. Fused parents can give a legendary. */
export function fuse(aKey: string, bKey: string, rng = Math.random): { key: string; seconds: number } {
  const a = splitKey(aKey), b = splitKey(bKey)
  let child: Species | undefined
  const fancy = a.sp.rarity !== 'common' || b.sp.rarity !== 'common'
  if (fancy && rng() < 0.12) {
    const leg = SPECIES.filter((s) => s.rarity === 'legendary')
    child = leg[Math.floor(rng() * leg.length)]
  } else {
    const ea = a.sp.el[Math.floor(rng() * a.sp.el.length)]
    const eb = b.sp.el[Math.floor(rng() * b.sp.el.length)]
    const pair = [ea, eb].sort().join('+')
    child = SPECIES.find((s) => s.rarity !== 'legendary' && s.el.length === 2 && [...s.el].sort().join('+') === pair)
  }
  child ||= a.sp
  const mut = rollMutation(rng, a.mut || b.mut)
  const seconds = (data.fusionSeconds as Record<string, number>)[child.rarity] ?? 600
  return { key: makeKey(child.id, mut), seconds }
}

export interface PlantDef { id: string; seconds: number; drops: number; xp: number }
export function plantFor(key: string): PlantDef & { yield: number } {
  const { sp, mut } = splitKey(key)
  const def = (plants as Record<string, PlantDef>)[sp.el[0]]
  const mult = (data.rarityMult as Record<string, number>)[sp.rarity] * (mut ? 1.25 : 1)
  return { ...def, yield: Math.round(def.drops * mult) }
}

export const unlockedBiomes = (level: number) => BIOMES.filter((b) => level >= b.level)
export const xpNeed = (level: number) => Math.round(30 * Math.pow(level, 1.75))
export const plotCost = (count: number) => Math.round(30 * Math.pow(2, count - 4))
export const upgradeCost = (lvl: number) => Math.round(80 * Math.pow(1.8, lvl))
/** an upgrade level can not go above the island level */
export const upgradeCap = (islandLevel: number) => Math.min(8, islandLevel)
/** drops to finish the fusion now: 1 drop for every 6 seconds left */
export const hurryCost = (secondsLeft: number) => Math.max(1, Math.ceil(secondsLeft / 6))
export const MAX_PLOTS = 12
/** one more garden bed every island level (4 at level 1) */
export const plotsForLevel = (level: number) => Math.min(MAX_PLOTS, 3 + level)
/** drops for letting an extra Cloudling fly home */
export const releaseValue = (key: string) => ({ common: 2, uncommon: 5, rare: 12, epic: 25, legendary: 60 } as Record<string, number>)[splitKey(key).sp.rarity] * (splitKey(key).mut ? 2 : 1)
/** how many of each kind the release button keeps */
export const KEEP = 4
export const MAX_UPGRADE = 8
