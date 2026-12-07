// Multi-day playtest: simulated players come back a few times a day and play with the real game rules.
// Usage: npx tsx tools/sim/days-sim.ts [days] [sessionsPerDay] [flightsPerSession] [skill]
/* eslint-disable @typescript-eslint/no-explicit-any */
let SIMT = Date.UTC(2026, 10, 2, 7, 0, 0)
Date.now = () => SIMT

import { Flight, type FlightMode } from '../../src/flight/flight'
import { checkSave } from './invariants'
import { currentEvent, tintedSky, eventProgress, noteEventCatch, EVENT_REWARD } from '../../src/meta/events'
import { formsClaimable, formReward } from '../../src/meta/progress'
import { BotInput, SKILLS } from './bot'
import { growAll, buyIsle, isleFind, ISLES, isleById } from '../../src/meta/isles'
import { refreshJournal, chapterView, claimTask, mileReady, mileReward, MILES, CHAPTER_COUNT } from '../../src/meta/journal'
import { ISLE_SPECIES, JOURNAL_SPECIES, WEATHER_SPECIES, GUARDIAN_SPECIES, WEATHER_CL_LEVEL, GUARDIAN_LEVEL, GUARDIAN_CHANCE, weatherSpecies, guardianOf } from '../../src/creatures/species'
import { seeded, utcDay } from '../../src/core/time'
import { freshSave, type Save } from '../../src/save/saveManager'
import {
  BIOMES, SPECIES, splitKey, addCloudling, removeCloudling, fuse, plantFor, unlockedBiomes, xpNeed,
  plotCost, upgradeCost, MAX_PLOTS, MAX_UPGRADE, plotsForLevel, releaseValue, KEEP, upgradeCap, hurryCost,
  MUTATIONS,
} from '../../src/creatures/species'
import { bulletin, startDay, commitLogin, missionProgress, hatchEgg } from '../../src/meta/daily'
import { weatherAt, slotOf, SLOT_MS, growthFor } from '../../src/meta/weather'
import { updateVisitors, greetGift } from '../../src/meta/visitors'
import { market, balloonReady, balloonReward, BALLOON_MS, DECOR, decorGrowth, checkAchievements, chestReady, dailyChallenge, earnMedals, MEDAL_REWARD, rollChallengeDay } from '../../src/meta/progress'

const DAYS = Number(process.argv[2] || 14)
const SPD = Number(process.argv[3] || 3)
const FPS = Number(process.argv[4] || 2)
const skill = SKILLS.find((s) => s.name === (process.argv[5] || 'casual'))!
const rng = seeded(42)
const s: Save = freshSave()
const log: string[] = []
const income: Record<string, number> = {}
const earn = (src: string, n: number) => { s.drops += n; income[src] = (income[src] || 0) + n }

function addXp(n: number) { s.xp += n; while (s.xp >= xpNeed(s.level)) { s.xp -= xpNeed(s.level); s.level++; earn('levelup', 20 * s.level) } }
function pairBonus() {
  const els = s.plots.filter((p) => p.cloud).map((p) => splitKey(p.cloud!).sp.el)
  return els.some((e) => e.includes('rain')) && els.some((e) => e.includes('sun')) ? 1.2 : 1
}
function grow(fromT: number, toT: number) {
  let t = fromT
  while (t < toT) {
    const slot = slotOf(t), step = Math.min(toT, (slot + 1) * SLOT_MS) - t, w = weatherAt(slot)
    growAll(s, step / 1000, w)
    t += step
  }
}
const perMode: Record<string, { n: number; secs: number; drops: number; stars: number }> = {}
const problems: string[] = []
const spent: Record<string, number> = {}
let evDone = 0, isleFinds = 0
function flight(challenge = false, mode: FlightMode = 'classic') {
  const input = new BotInput(skill, seeded(Math.floor(rng() * 1e9)))
  const fl = new Flight(input as any, { onDown() {}, onLanded() {}, onSfx() {}, onHit() {}, onWow() {}, onPop() {} } as any, true)
  const b = bulletin(), c = dailyChallenge()
  const w = weatherAt(slotOf(SIMT))
  if (challenge) fl.start({ biome: c.biome, otherBiomes: [], tutorial: false, inSeason: b.inSeason, rare: b.rare, goal: c.goal, maxEnergy: 100, magnet: 1.7, dashCooldown: 5, lowQuality: true, seed: c.seed } as any)
  else {
    const bs = unlockedBiomes(s.level), biome = bs[Math.floor(rng() * bs.length)]
    fl.start({ biome, otherBiomes: bs.filter((x) => x !== biome), tutorial: s.flights === 0, guaranteed: s.flights === 1 ? 'sunny' : undefined,
      inSeason: s.flights < 2 ? [] : b.inSeason, rare: b.rare, goal: 1300 + 120 * Math.min(s.flights, 14),
      maxEnergy: 100 + 15 * s.up.energy, magnet: 1.7 + 0.22 * s.up.magnet, dashCooldown: 5 - 0.35 * s.up.dash, lowQuality: true,
      weather: s.flights === 0 ? undefined : w, ease: s.flights < 3 ? 1 : s.flights < 6 ? 0.5 : 0, mode: s.flights < 2 ? 'classic' : mode, starScale: 1 + 0.03 * (s.up.energy + s.up.magnet + s.up.dash), flockEase: Math.max(0, 1 - s.stats.flock / 5),
      event: s.flights >= 2 ? currentEvent(SIMT).ev.species : undefined, eventBoost: biome.id === currentEvent(SIMT).sky.id ? 1.6 : 1,
      weatherSpecies: s.level >= WEATHER_CL_LEVEL ? weatherSpecies(w.id) : undefined,
      guardian: s.level >= GUARDIAN_LEVEL && mode !== 'zen' ? guardianOf(biome.id)?.id : undefined, guardianChance: GUARDIAN_CHANCE } as any)
  }
  let t = 0
  while (t < 900) { input.think(fl as any, 1 / 60); fl.update(1 / 60); t += 1 / 60; if (fl.state === 'down' || fl.state === 'done' || (fl.state === 'landing' && (fl as any).landT > 1.5)) break }
  const r = fl.result
  if (r.mode === 'flock') s.stats.flock++
  if (!r.landed && !fl.revived) { /* no ad in the sim */ }
  for (const [k, n] of Object.entries(r.caught)) { addCloudling(s, k, n); for (const el of new Set(splitKey(k).sp.el)) missionProgress(s, 'catch', n, el) }
  // weekly event and collection milestones
  s.stats.evCaught += noteEventCatch(s, Object.keys(r.caught), currentEvent(SIMT)).length
  s.stats.golden += r.golden
  const ep = eventProgress(s, currentEvent(SIMT))
  if (ep.done && !ep.claimed) { s.evWeek.claimed = true; earn('event', EVENT_REWARD(s).drops); addCloudling(s, hatchEgg('rare')); evDone++ }
  while (formsClaimable(s)) { const rw = formReward(s.formsClaimed); s.formsClaimed++; earn('forms', rw.drops); if (rw.egg) addCloudling(s, hatchEgg('rare')) }
  if (challenge) { s.challenge.tries++; for (const i of earnMedals(s, r.score)) { earn('challenge', MEDAL_REWARD[i].drops); s.stats.medals++; if (i === 2) s.stats.gold++; const e = (MEDAL_REWARD[i] as any).egg; if (e) addCloudling(s, hatchEgg(e)) } }
  else {
    const got = Math.round(r.drops * (r.landed || r.mode === 'rush' ? 1.5 : 1)) + (r.mode === 'flock' ? r.delivered * 8 : 0)
    earn('flight_' + r.mode, got)
    const pm = (perMode[r.mode] ||= { n: 0, secs: 0, drops: 0, stars: 0 }); pm.n++; pm.secs += t; pm.drops += got; pm.stars += r.stars
    const key = r.mode === 'classic' ? r.biome : r.mode + ':' + r.biome
    s.bests[key] = Math.max(s.bests[key] || 0, r.mode === 'endless' ? Math.round(r.distance) : r.score)
  }
  missionProgress(s, 'fly', r.distance); missionProgress(s, 'drops', r.dropCount); missionProgress(s, 'stars', r.stars)
  s.flights++; s.stats.caught += Object.values(r.caught).reduce((a, b) => a + b, 0); s.stats.combo = Math.max(s.stats.combo, r.bestCombo)
  if (r.stars === 3) s.stats.stars3++
  addXp(4 + r.stars * 4)
  SIMT += t * 1000 + 20000
  return r
}
const invList = () => Object.entries(s.inv).sort((a, b) => b[1] - a[1])

function session(day: number, k: number) {
  const found: string[] = []
  const login = startDay(s); rollChallengeDay(s)
  if (login && s.tut >= 4) { commitLogin(s, login.dayIndex); const r = login.reward as any; if (r.drops) earn('login', r.drops); else addCloudling(s, hatchEgg(r.egg)); found.push('login') }
  const v = updateVisitors(s, SIMT, (x) => weatherAt(slotOf(x)))
  if (s.notes) { found.push(`notes ${s.notes}`); earn('notes', s.notes); s.notes = 0 }
  if (s.visitors.length) found.push(`${s.visitors.length} visitors`)
  for (const vis of s.visitors.splice(0)) { addCloudling(s, vis.key); earn('visitors', greetGift(s)); s.stats.visitors++; missionProgress(s, 'visitor', 1) }
  if (balloonReady(s, SIMT)) { const r = balloonReward(s); earn('balloon', r.drops); if (r.egg) addCloudling(s, hatchEgg('uncommon')); s.balloonAt = SIMT + BALLOON_MS; found.push('balloon') }
  let ready = 0
  for (const [isle, plots] of Object.entries(s.isles)) for (const p of plots) if (p.cloud && p.progress >= plantFor(p.cloud).seconds) {
    const d = plantFor(p.cloud); earn('harvest', d.yield); addXp(d.xp); p.progress = 0; s.stats.harvests++; ready++; missionProgress(s, 'harvest', 1)
    if (isle !== 'meadow') { s.stats.isleHarv++; const f = isleFind(s, isle, p.cloud, rng); if (f) { s.stats.isleFinds++; addCloudling(s, f); isleFinds++ } }
  }
  if (ready) found.push(`${ready} plants`)
  if (s.nest && s.nest.remaining <= 0) { addCloudling(s, s.nest.result); found.push('hatch ' + splitKey(s.nest.result).sp.rarity); s.nest = null; addXp(10) }
  // play
  if (s.flights === 0) { flight(); s.tut = 1 }
  for (let f = 0; f < FPS; f++) {
    // players try the modes they have unlocked, classic most of the time
    const modes: [FlightMode, number, number][] = [['classic', 1, 3], ['rush', 2, 2], ['flock', 4, 1.2], ['endless', 5, 1.2], ['zen', 1, 0.4]]
    const open = modes.filter(([, lvl]) => s.level >= lvl)
    let r = rng() * open.reduce((a, m) => a + m[2], 0), pick: FlightMode = 'classic'
    for (const [m, , w] of open) if ((r -= w) <= 0) { pick = m; break }
    flight(false, pick)
  }
  if (s.challenge.tries === 0 && s.flights > 3) flight(true)
  // replant: anything empty gets the best plant that is ready by the next session
  const gap = (24 / SPD) * 3600
  for (const [isle, plots] of Object.entries(s.isles)) for (const p of plots) {
    if (p.cloud) continue
    const opts = invList().map(([key]) => key).filter((key) => plantFor(key).seconds <= gap * 1.1)
    const boost = (key: string) => isleById(isle).boost.includes(splitKey(key).sp.el[0]) ? 2 : 1
    opts.sort((a, b) => plantFor(b).yield * boost(b) - plantFor(a).yield * boost(a))
    if (opts[0]) { removeCloudling(s, opts[0]); p.cloud = opts[0]; p.progress = 0 }
  }
  if (s.tut < 4 && s.flights >= 2) s.tut = 4
  // nest: fuse two different elements if possible
  if (!s.nest) {
    const inv = invList()
    if (inv.reduce((a, b) => a + b[1], 0) >= 2) {
      const a = inv[0][0], b = (inv.find(([key]) => splitKey(key).sp.el[0] !== splitKey(a).sp.el[0]) || inv[0])[0]
      if (a !== b || s.inv[a] >= 2) { const r = fuse(a, b); if (s.charm && !r.key.includes(':')) { r.key += ':' + MUTATIONS[0]; s.charm = false }; removeCloudling(s, a); removeCloudling(s, b); s.nest = { a, b, result: r.key, remaining: s.fusions === 0 ? 600 : r.seconds, total: r.seconds }; s.fusions++; missionProgress(s, 'fuse', 1) }
    }
  }
  for (const m of s.daily.missions) if (!m.claimed && m.progress >= m.target) { m.claimed = true; s.stats.missions++; earn('missions', m.reward) }
  if (chestReady(s)) { s.chest = utcDay(); earn('chest', 100 + s.level * 20); addCloudling(s, hatchEgg('uncommon')) }
  // spend: plots, then decorations, then the cheapest upgrade
  for (let guard = 0; guard < 20; guard++) {
    if (s.plots.length < plotsForLevel(s.level) && s.drops >= plotCost(s.plots.length)) { s.drops -= plotCost(s.plots.length); s.plots.push({ cloud: null, progress: 0 }); continue }
    const isle = ISLES.find((x) => !s.isles[x.id] && s.level >= x.level && s.drops >= x.cost + 500)
    if (isle) { buyIsle(s, isle.id); found.push('isle ' + isle.id); continue }
    const d = DECOR.find((x) => !s.decor.includes(x.id) && s.level >= x.level && s.drops >= x.cost)
    if (d) { s.drops -= d.cost; s.decor.push(d.id); continue }
    const ups = (['energy', 'magnet', 'dash'] as const).filter((u) => s.up[u] < Math.min(MAX_UPGRADE, upgradeCap(s.level))).sort((a, b) => s.up[a] - s.up[b])
    if (ups[0] && s.drops >= upgradeCost(s.up[ups[0]]) + 50) { s.drops -= upgradeCost(s.up[ups[0]]); s.up[ups[0]]++; continue }
    const offer = market(s).find((o) => !s.bought.includes(utcDay() + ':' + o.id) && !(o.kind === 'charm' && s.charm) && s.drops >= o.price + 300)
    if (offer) { s.drops -= offer.price; s.bought.push(utcDay() + ':' + offer.id); spent[offer.kind] = (spent[offer.kind] || 0) + offer.price; if (offer.kind === 'charm') s.charm = true; else addCloudling(s, offer.key); continue }
    // spare drops: hurry the nest when rich
    if (s.nest && s.nest.remaining > 0 && s.drops > 4 * hurryCost(s.nest.remaining) + 2000) { income.spentHurry = (income.spentHurry || 0); s.drops -= hurryCost(s.nest.remaining); s.nest.remaining = 0; addCloudling(s, s.nest.result); s.nest = null; continue }
    break
  }
  // let extras fly home (keep a few of each, and never the last copies needed for fusions)
  for (const [key, n] of Object.entries(s.inv)) if (n > KEEP) { earn('release', (n - KEEP) * releaseValue(key)); s.inv[key] = KEEP }
  // Sky Journal: take every finished task and milestone
  refreshJournal(s)
  for (let ch = 0; ch < CHAPTER_COUNT; ch++) if (s.journal.base[ch]) for (const x of chapterView(s, ch)) if (x.done && !x.claimed) { claimTask(s, ch, x.i); income.journal = (income.journal || 0) + x.reward }
  while (mileReady(s)) {
    const rw = mileReward(s, s.journal.miles) as any
    s.journal.miles++; if (s.journal.miles >= MILES.length) s.journal.endDay = utcDay()
    if (rw.drops) earn('journal', rw.drops)
    if (rw.egg) addCloudling(s, hatchEgg('rare')); if (rw.charm) s.charm = true
    if (rw.cloud) { addCloudling(s, rw.cloud); found.push('JOURNAL PRIZE ' + rw.cloud) }
  }
  for (const a of checkAchievements(s)) { earn('trophies', a.reward); if (a.egg) addCloudling(s, hatchEgg(a.egg)) }
  for (const pb of checkSave(s)) problems.push(`day ${day} session ${k}: ${pb}`)
  // the nest keeps counting while away
  return found
}

for (let day = 1; day <= DAYS; day++) {
  const dayStart = Date.UTC(2026, 10, 1 + day, 7, 0, 0)
  const found: string[] = []
  for (let k = 0; k < SPD; k++) {
    const t = dayStart + k * (14 / Math.max(1, SPD - 1)) * 3600 * 1000 * (SPD > 1 ? 1 : 0)
    if (t > SIMT) { grow(SIMT, t); if (s.nest) s.nest.remaining -= (t - SIMT) / 1000; SIMT = t }
    const f = session(day, k)
    found.push(`[${f.join(', ') || 'nothing new'}]`)
  }
  const album = Object.keys(s.album).length
  log.push(`day ${String(day).padStart(2)} lvl ${String(s.level).padStart(2)} album ${String(album).padStart(2)}/${SPECIES.length} drops ${String(s.drops).padStart(5)} plots ${s.plots.length} decor ${s.decor.length} up ${s.up.energy}/${s.up.magnet}/${s.up.dash} inv ${Object.values(s.inv).reduce((a, b) => a + b, 0)} ach ${s.ach.length} | isles ${Object.keys(s.isles).length} isleCl ${ISLE_SPECIES.filter((x) => s.album[x.id]).length}/16 journal v${s.journal.vol} stamps ${s.journal.done.length}/40 | wCl ${WEATHER_SPECIES.filter((x) => s.album[x.id]).length}/12 guard ${GUARDIAN_SPECIES.filter((x) => s.album[x.id]).length}/6 | on return: ${found.join(' ')}`)
}
console.log(`=== ${DAYS} days, ${SPD} sessions/day, ${FPS} flights/session, ${skill.name} ===`)
console.log(log.join('\n'))
const tot = Object.values(income).reduce((a, b) => a + b, 0)
console.log('drops income by source:', Object.entries(income).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / tot * 100)}%`).join(', '))
console.log('per mode:', Object.entries(perMode).map(([m, v]) => `${m} ${v.n} flights, ${(v.drops / v.n).toFixed(0)} drops/flight, ${(v.drops / v.secs * 60).toFixed(0)} drops/min, ${(v.stars / v.n).toFixed(1)} stars`).join(' | '))
console.log('events completed:', evDone, '| forms:', s.formsClaimed * 15, '+ | event Cloudlings:', Object.keys(s.album).length - 48 > 0 ? Object.keys(s.album).filter((k) => !SPECIES.some((x) => x.id === k)).length : 0)
const allBought = s.plots.length >= 12 && s.decor.length >= DECOR.length && s.up.energy >= 8 && s.up.magnet >= 8 && s.up.dash >= 8
console.log('everything bought:', allBought, '| skies open:', unlockedBiomes(s.level).length, '| save problems:', problems.length ? '\n  ' + problems.slice(0, 20).join('\n  ') : 'none')
console.log('market spending:', JSON.stringify(spent), '| drops at end:', s.drops)
console.log('weather missing:', WEATHER_SPECIES.filter((x) => !s.album[x.id]).map((x) => x.id + '(' + x.weather + ')').join(' '), '| guardians missing:', GUARDIAN_SPECIES.filter((x) => !s.album[x.id]).map((x) => x.id).join(' '))
console.log('isle species missing:', ISLE_SPECIES.filter((x) => !s.album[x.id]).map((x) => x.id + '(' + x.rarity + ',' + x.isle + ')').join(' '), '| ach', s.ach.length, '| decor', s.decor.length + '/' + DECOR.length, '| isles', Object.keys(s.isles).join(','))
console.log('mutations seen:', Object.values(s.album).flat().filter((m) => m).length, '| rarities:', ['common', 'uncommon', 'rare', 'epic', 'legendary'].map((r) => r + ' ' + SPECIES.filter((x) => x.rarity === r && s.album[x.id]).length + '/' + SPECIES.filter((x) => x.rarity === r).length).join(', '))
