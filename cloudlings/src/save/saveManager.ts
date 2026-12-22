import { platform } from '../platform/bridge'
import { now, utcDay } from '../core/time'
import { knownKey, BIOMES } from '../creatures/species'

export const SAVE_VERSION = 2
const KEY = 'cloudlings_save'

export interface Plot { cloud: string | null; progress: number }
export interface Nest { a: string; b: string; result: string; remaining: number; total: number }
export interface Mission { type: 'catch' | 'harvest' | 'fly' | 'fuse' | 'drops' | 'stars' | 'visitor'; el?: string; target: number; progress: number; reward: number; claimed: boolean }

export interface Save {
  v: number
  lastSeen: number
  drops: number
  xp: number
  level: number
  /** owned cloudlings, key = "species" or "species:mutation" */
  inv: Record<string, number>
  /** discovered species -> mutations seen ("" = normal form) */
  album: Record<string, string[]>
  plots: Plot[]
  nest: Nest | null
  up: { energy: number; magnet: number; dash: number }
  flights: number
  best: number
  fusions: number
  tut: number
  daily: { day: number; missions: Mission[]; adNest: number }
  login: { lastDay: number; streak: number }
  settings: { music: boolean; sfx: boolean; lang: string | null; stats: boolean; saver: boolean
    /** v2.11: the Christmas look (in season); false = the usual look */
    xmas: boolean }
  // v2: reasons to come back several times a day
  visitors: { key: string; leave: number }[]
  nextVisit: number
  /** drops left behind by visitors nobody greeted (never a loss) */
  notes: number
  balloonAt: number
  challenge: { day: number; best: number; medals: number; tries: number }
  ach: string[]
  decor: string[]
  bests: Record<string, number>
  stats: { caught: number; harvests: number; visitors: number; golden: number; combo: number; stars3: number; gold: number; medals: number; flock: number
    /** v2.7: island Cloudlings found, harvests away from Meadow Isle, daily missions taken, event Cloudlings caught */
    isleFinds: number; isleHarv: number; missions: number; evCaught: number
    /** v2.10.1: Hard or Extreme skies landed */
    hard: number }
  chest: number
  /** market offers bought today: 'day:id' */
  bought: string[]
  /** the next hatch from the Nest gets a mutation */
  charm: boolean
  // v2.4
  /** this week's sky event: limited Cloudlings caught, reward taken */
  evWeek: { week: number; caught: string[]; claimed: boolean }
  /** collection milestones (species x mutation forms) already paid */
  formsClaimed: number
  /** cosmetics bought (glider skins, island themes) and the ones in use */
  owned: string[]
  skin: string
  theme: string
  /** best score sent to each mode's leaderboard */
  lbBest: Record<string, number>
  // v2.6
  /** the island in view, and the garden beds of every island owned (plots === isles[isle]) */
  isle: string
  isles: Record<string, Plot[]>
  // v2.7
  /** Sky Journal: volume, day it started, counters at each chapter's opening, tasks taken ('ch:i'), milestones taken */
  /** harvests on each island since its last new Cloudling (see isleFind) */
  isleDry: Record<string, number>
  /** v2.9: flight scenes (places) seen at least once */
  scenes: string[]
  /** v2.11: last day the Christmas gift was opened */
  xmasGift: number
  /** v2.12: difficulty chosen for the next Classic flight (0 normal, 1 hard, 2 extreme) */
  flightDiff: number
  /** v2.10.1: First steps goals (start day, goals collected) */
  starter: { start: number; done: number[] }
  journal: { vol: number; start: number; base: Record<number, Record<string, number>>; done: string[]; miles: number; endDay: number }
}

export function freshSave(): Save {
  const plots: Plot[] = Array.from({ length: 4 }, () => ({ cloud: null, progress: 0 }))
  return {
    v: SAVE_VERSION, lastSeen: now(), drops: 0, xp: 0, level: 1, inv: {}, album: {},
    plots,
    nest: null, up: { energy: 0, magnet: 0, dash: 0 }, flights: 0, best: 0, fusions: 0, tut: 0,
    daily: { day: -1, missions: [], adNest: 0 }, login: { lastDay: -1, streak: 0 },
    settings: { music: true, sfx: true, lang: null, stats: false, saver: false, xmas: true },
    visitors: [], nextVisit: 0, notes: 0, balloonAt: 0,
    challenge: { day: -1, best: 0, medals: 0, tries: 0 },
    ach: [], decor: [], bests: {},
    stats: { caught: 0, harvests: 0, visitors: 0, golden: 0, combo: 0, stars3: 0, gold: 0, medals: 0, flock: 0, isleFinds: 0, isleHarv: 0, missions: 0, evCaught: 0, hard: 0 },
    chest: -1, bought: [], charm: false,
    evWeek: { week: -1, caught: [], claimed: false }, formsClaimed: 0, owned: [], skin: '', theme: '', lbBest: {},
    isle: 'meadow', isles: { meadow: plots },
    isleDry: {},
    scenes: [],
    xmasGift: -1,
    flightDiff: 0,
    starter: { start: utcDay(), done: [] },
    journal: { vol: 1, start: utcDay(), base: {}, done: [], miles: 0, endDay: -1 },
  }
}

/** Upgrade old saves here when SAVE_VERSION grows. Unknown/missing fields get defaults. */
function migrate(raw: unknown): Save {
  const base = freshSave()
  if (!raw || typeof raw !== 'object') return base
  const r = raw as Partial<Save>
  // if (r.v === 1) { ...convert to 2...; r.v = 2 }
  const s: Save = { ...base, ...r, v: SAVE_VERSION }
  s.up = { ...base.up, ...(r.up || {}) }
  s.daily = { ...base.daily, ...(r.daily || {}) }
  s.login = { ...base.login, ...(r.login || {}) }
  s.settings = { ...base.settings, ...(r.settings || {}) }
  // v1 -> v2: new fields come from freshSave() through the spread above
  s.challenge = { ...base.challenge, ...(r.challenge || {}) }
  s.stats = { ...base.stats, ...(r.stats || {}) }
  s.evWeek = { ...base.evWeek, ...(r.evWeek || {}) }
  s.lbBest = { ...(r.lbBest || {}) }
  // v2.7: the Sky Journal of an older save starts on the day of the update
  if (!s.isleDry || typeof s.isleDry !== 'object' || Array.isArray(s.isleDry)) s.isleDry = {}
  s.journal = { ...base.journal, ...(r.journal || {}) }
  if (!s.journal.base || typeof s.journal.base !== 'object') s.journal.base = {}
  if (!Array.isArray(s.journal.done)) s.journal.done = []
  s.starter = { ...base.starter, ...(r.starter || {}) }
  if (!Array.isArray(s.starter.done)) s.starter.done = []
  if (!Array.isArray(s.evWeek.caught)) s.evWeek.caught = []
  for (const k of ['visitors', 'ach', 'decor', 'bought', 'owned', 'scenes'] as const) if (!Array.isArray(s[k])) (s as unknown as Record<string, unknown>)[k] = []
  if (!Array.isArray(s.plots) || s.plots.length === 0) s.plots = base.plots
  // v2.6: several islands. Older saves: the only island is Meadow Isle.
  if (!r.isles || typeof r.isles !== 'object') s.isles = { meadow: s.plots }
  for (const [k, v] of Object.entries(s.isles)) if (!Array.isArray(v) || !v.length) delete s.isles[k]
  if (!s.isles[s.isle]) { s.isle = 'meadow'; if (!s.isles.meadow) s.isles.meadow = s.plots }
  // the save stores both: the beds in view are the same array as their island's entry
  s.plots = s.isles[s.isle]
  // never let an unknown Cloudling (damaged save, removed species) stop the game from starting
  for (const beds of Object.values(s.isles)) beds.forEach((p, i) => { if (!p || typeof p !== 'object') beds[i] = { cloud: null, progress: 0 }; else if (p.cloud && !knownKey(p.cloud)) { p.cloud = null; p.progress = 0 } })
  if (!s.inv || typeof s.inv !== 'object' || Array.isArray(s.inv)) s.inv = {}
  // v2.9: skies already flown count as seen places (their classic look), so they are not 'new' again
  if (!Array.isArray(r.scenes)) s.scenes = BIOMES.filter((b) => Object.keys(s.bests || {}).some((k) => k.split(':').pop() === b.id)).map((b) => b.id)
  for (const k of Object.keys(s.inv)) if (!knownKey(k) || !(s.inv[k] > 0)) delete s.inv[k]
  s.flightDiff = [0, 1, 2].includes(s.flightDiff) ? s.flightDiff : 0
  return s
}

let dirty = false
let timer: number | undefined

export const saveManager = {
  data: freshSave(),
  /** Single read at startup. */
  async load(): Promise<Save> {
    const [v] = await platform.storageGet([KEY])
    let raw: unknown = v
    if (typeof v === 'string') {
      try { raw = JSON.parse(v) } catch { raw = null }
    }
    this.data = migrate(raw)
    return this.data
  },
  /** Mark progress as changed; the write is grouped (one call for bursts of actions). */
  touch(delayMs = 2500) {
    dirty = true
    if (timer === undefined) timer = window.setTimeout(() => this.flush(), delayMs)
  },
  /** Write now: end of flight, fusion, purchase, settings, tab hidden. */
  flush() {
    if (timer !== undefined) { clearTimeout(timer); timer = undefined }
    if (!dirty) return
    dirty = false
    this.data.lastSeen = now()
    void platform.storageSet([KEY], [JSON.stringify(this.data)])
  },
}
