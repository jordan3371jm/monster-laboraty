// First steps: five small goals over the first three days, so a new player has a reason to come back.
// Goals open by day (day 1, 2, 3 from the first launch); each pays drops or a rare egg.
import { utcDay } from '../core/time'
import type { Save } from '../save/saveManager'

export interface StarterGoal { id: string; day: number; n: number; get: (s: Save) => number; reward: { drops: number } | { egg: 'rare'; drops: number } }
export const STARTER: StarterGoal[] = [
  { id: 'fly', day: 0, n: 3, get: (s) => s.flights, reward: { drops: 150 } },
  { id: 'harvest', day: 0, n: 3, get: (s) => s.stats.harvests, reward: { drops: 200 } },
  { id: 'catch', day: 1, n: 30, get: (s) => s.stats.caught, reward: { drops: 300 } },
  { id: 'stars', day: 1, n: 1, get: (s) => s.stats.stars3, reward: { egg: 'rare', drops: 0 } },
  { id: 'hard', day: 2, n: 1, get: (s) => s.stats.hard, reward: { egg: 'rare', drops: 500 } },
]
export interface StarterView extends StarterGoal { i: number; open: boolean; inDays: number; progress: number; done: boolean; claimed: boolean }
export function starterView(s: Save, day = utcDay()): StarterView[] {
  return STARTER.map((g, i) => {
    const inDays = Math.max(0, s.starter.start + g.day - day)
    const progress = Math.min(g.n, g.get(s) ?? 0)
    return { ...g, i, open: inDays === 0, inDays, progress, done: progress >= g.n, claimed: s.starter.done.includes(i) }
  })
}
export const starterLeft = (s: Save) => STARTER.length - s.starter.done.length
/** goals ready to collect now */
export const starterReady = (s: Save) => starterView(s).filter((g) => g.open && g.done && !g.claimed).length
