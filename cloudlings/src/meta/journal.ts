// Sky Journal: a personal season of 8 weekly chapters. Chapter k opens k weeks after the volume started;
// open chapters stay open until their 5 tasks are done. Every task done gives a stamp; 10/20/30/40 stamps
// pay a reward, the last one a Cloudling found nowhere else. When the 40 stamps are taken the next volume
// starts the day after, with bigger targets.
import { utcDay } from '../core/time'
import { JOURNAL_SPECIES, MUTATIONS, makeKey } from '../creatures/species'
import type { Save } from '../save/saveManager'

/** counters a task can follow (all only grow) */
export type JCounter = 'flights' | 'caught' | 'harvests' | 'visitors' | 'missions' | 'fusions' | 'isleHarv' | 'stars3'
  | 'isleFinds' | 'evCaught' | 'golden' | 'gold'
export interface JTask { c: JCounter; n: number }

export const counter = (s: Save, c: JCounter): number =>
  c === 'flights' ? s.flights : c === 'fusions' ? s.fusions : (s.stats as Record<string, number>)[c] ?? 0

/** targets of the first volume; later volumes multiply them */
const CHAPTERS: JTask[][] = [
  [{ c: 'flights', n: 5 }, { c: 'caught', n: 120 }, { c: 'harvests', n: 30 }, { c: 'visitors', n: 6 }, { c: 'missions', n: 3 }],
  [{ c: 'flights', n: 8 }, { c: 'harvests', n: 50 }, { c: 'fusions', n: 3 }, { c: 'isleHarv', n: 15 }, { c: 'stars3', n: 3 }],
  [{ c: 'caught', n: 300 }, { c: 'isleFinds', n: 2 }, { c: 'missions', n: 6 }, { c: 'visitors', n: 10 }, { c: 'evCaught', n: 1 }],
  [{ c: 'flights', n: 12 }, { c: 'harvests', n: 80 }, { c: 'golden', n: 5 }, { c: 'fusions', n: 5 }, { c: 'isleHarv', n: 30 }],
  [{ c: 'caught', n: 450 }, { c: 'isleFinds', n: 4 }, { c: 'stars3', n: 6 }, { c: 'missions', n: 9 }, { c: 'visitors', n: 15 }],
  [{ c: 'flights', n: 15 }, { c: 'harvests', n: 120 }, { c: 'evCaught', n: 2 }, { c: 'fusions', n: 8 }, { c: 'gold', n: 1 }],
  [{ c: 'caught', n: 600 }, { c: 'isleHarv', n: 60 }, { c: 'isleFinds', n: 6 }, { c: 'missions', n: 12 }, { c: 'golden', n: 10 }],
  [{ c: 'flights', n: 20 }, { c: 'harvests', n: 160 }, { c: 'stars3', n: 10 }, { c: 'visitors', n: 25 }, { c: 'isleFinds', n: 8 }],
]
export const CHAPTER_COUNT = CHAPTERS.length
export const TASKS_PER = 5
export const STAMPS_TOTAL = CHAPTER_COUNT * TASKS_PER
export const DAYS_PER_CHAPTER = 7
/** stamps needed for each milestone */
export const MILES = [10, 20, 30, 40]

const scale = (vol: number) => 1 + (vol - 1) * 0.5
export const chapterTasks = (vol: number, ch: number): JTask[] =>
  CHAPTERS[ch].map((x) => ({ c: x.c, n: Math.max(1, Math.round(x.n * scale(vol))) }))
export const taskReward = (vol: number, ch: number) => Math.round((100 + ch * 60) * scale(vol))

export type MileReward = { egg: 'rare' } | { charm: true } | { drops: number; egg: 'rare' } | { cloud: string }
/** what the k-th milestone gives (the last one: the volume's Cloudling, later volumes a new form of it) */
export function mileReward(s: Save, k: number): MileReward {
  const vol = s.journal.vol
  if (k === 0) return { egg: 'rare' }
  if (k === 1) return { charm: true }
  if (k === 2) return { drops: Math.round(3000 * scale(vol)), egg: 'rare' }
  const sp = JOURNAL_SPECIES[(vol - 1) % JOURNAL_SPECIES.length]
  const seen = s.album[sp.id] ?? []
  const forms = ['', ...MUTATIONS].filter((m) => !seen.includes(m))
  return { cloud: makeKey(sp.id, forms.length ? forms[0] : MUTATIONS[vol % MUTATIONS.length]) }
}

export const chapterOpenDay = (s: Save, ch: number) => s.journal.start + ch * DAYS_PER_CHAPTER
export const isOpen = (s: Save, ch: number, day = utcDay()) => day >= chapterOpenDay(s, ch)

export interface TaskView extends JTask { ch: number; i: number; progress: number; done: boolean; claimed: boolean; reward: number }
/** Task states of one chapter (the counters are measured from the day the chapter opened). */
export function chapterView(s: Save, ch: number): TaskView[] {
  const base = s.journal.base[ch]
  return chapterTasks(s.journal.vol, ch).map((x, i) => {
    const progress = base ? Math.max(0, counter(s, x.c) - (base[x.c] ?? 0)) : 0
    return { ...x, ch, i, progress: Math.min(progress, x.n), done: progress >= x.n, claimed: s.journal.done.includes(`${ch}:${i}`), reward: taskReward(s.journal.vol, ch) }
  })
}
export const stamps = (s: Save) => s.journal.done.length
export const mileReady = (s: Save) => s.journal.miles < MILES.length && stamps(s) >= MILES[s.journal.miles]

/**
 * Open the chapters whose day has come (their counters start from now) and start the next volume
 * the day after the last milestone was taken. Returns the chapters opened now.
 */
export function refreshJournal(s: Save, day = utcDay()): number[] {
  const j = s.journal
  if (j.miles >= MILES.length && day > j.endDay) {
    j.vol++; j.start = day; j.base = {}; j.done = []; j.miles = 0; j.endDay = -1
  }
  const opened: number[] = []
  for (let ch = 0; ch < CHAPTER_COUNT; ch++) {
    if (j.base[ch] || !isOpen(s, ch, day)) continue
    j.base[ch] = Object.fromEntries(CHAPTERS[ch].map((x) => [x.c, counter(s, x.c)]))
    opened.push(ch)
  }
  return opened
}

/** Take the stamp and drops of a finished task. */
export function claimTask(s: Save, ch: number, i: number): number {
  const v = chapterView(s, ch)[i]
  if (!v || !v.done || v.claimed) return 0
  s.journal.done.push(`${ch}:${i}`)
  s.drops += v.reward
  return v.reward
}

/** Something to take in the journal (for the badge on its button). */
export const journalReady = (s: Save) => mileReady(s) || s.journal.base && Object.keys(s.journal.base).some((ch) => chapterView(s, +ch).some((x) => x.done && !x.claimed))
