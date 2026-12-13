// Headless flight playtests: runs the real Flight class at 60 fps with bot players.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Flight } from '../../src/flight/flight'
import { BIOMES, SPECIES } from '../../src/creatures/species'
import { BotInput, SKILLS } from './bot'
import { seeded } from '../../src/core/time'

const N = Number(process.argv[2] || 60)
const flightsIndex = (process.argv[3] || '2,6,12').split(',').map(Number)
const biome = BIOMES.find((b) => b.id === (process.argv[4] || 'meadows'))!
const mode = process.argv[5] || 'classic'
const diff = Number(process.argv[6] || 0)
const rows: string[] = []
for (const fi of flightsIndex) for (const sk of SKILLS) {
  let land = 0, dist = 0, deliv = 0, time = 0, drops = 0, caught = 0, hits = 0, downs = 0, maxCombo = 0, score = 0, near = 0, combo = 0
  const stars = [0, 0, 0, 0]
  for (let r = 0; r < N; r++) {
    const rng = seeded(r * 31 + fi)
    const input = new BotInput(sk, rng)
    let hitN = 0, down = false
    const fl = new Flight(input as any, { onDown: () => { down = true }, onLanded: () => {}, onSfx: () => {}, onHit: () => { hitN++ }, onWow: () => {}, onPop: () => {} } as any, true)
    fl.start({ biome, otherBiomes: [], tutorial: false, inSeason: SPECIES.slice(6, 9), rare: SPECIES[17], goal: 1300 + 120 * Math.min(fi, 14), maxEnergy: 100, magnet: 1.7, dashCooldown: 5, lowQuality: true, mode, diff } as any)
    let t = 0
    while (t < 900) {
      input.think(fl as any, 1 / 60)
      fl.update(1 / 60); t += 1 / 60
      if (fl.state === 'down' || fl.state === 'done' || (fl.state as string) === 'landing' && (fl as any).landT > 1.5) break
    }
    if (fl.result.landed) land++
    if (down) downs++
    time += t; dist += fl.result.distance; deliv += fl.result.delivered; drops += fl.result.drops; hits += hitN
    caught += Object.values(fl.result.caught).reduce((a: number, b: any) => a + b, 0)
    maxCombo = Math.max(maxCombo, fl.result.bestCombo); combo += fl.result.bestCombo; score += fl.result.score; near += fl.result.nearMiss; stars[fl.result.stars]++
  }
  rows.push([(mode + (diff ? '/' + diff : '')).padEnd(10), biome.id.padEnd(11), `dist ${(dist / N).toFixed(0)}`.padEnd(10), mode === 'flock' ? `delivered ${(deliv / N).toFixed(1)}` : '', `flight#${fi}`, sk.name.padEnd(7), `land ${(land / N * 100).toFixed(0)}%`.padEnd(9), `time ${(time / N).toFixed(0)}s`.padEnd(9), `drops ${(drops / N).toFixed(0)}`.padEnd(9), `caught ${(caught / N).toFixed(1)}`.padEnd(11), `hits ${(hits / N).toFixed(1)}`.padEnd(9), `combo avg ${(combo / N).toFixed(0)} max ${maxCombo}`.padEnd(18), `near ${(near / N).toFixed(1)}`.padEnd(9), `score ${(score / N).toFixed(0)}`.padEnd(10), `stars0-3 ${stars.map((x) => Math.round(x / N * 100) + '%').join('/')}`].join(' '))
}
console.log(rows.join('\n'))
