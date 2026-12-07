// Rules a save must always respect. Returns the list of broken rules (empty = healthy).
import { ALL_SPECIES as SPECIES, MUTATIONS, MAX_PLOTS, MAX_UPGRADE, plotsForLevel, upgradeCap, xpNeed } from '../../src/creatures/species'
import { MAX_VISITORS } from '../../src/meta/visitors'
import { DECOR, ACHIEVEMENTS } from '../../src/meta/progress'
import type { Save } from '../../src/save/saveManager'

const ids = new Set(SPECIES.map((s) => s.id))
const okKey = (k: string) => { const [id, mut = '', extra] = k.split(':'); return ids.has(id) && (mut === '' || MUTATIONS.includes(mut)) && extra === undefined }
const int = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && Math.floor(n) === n

export function checkSave(s: Save): string[] {
  const bad: string[] = []
  const fail = (m: string) => bad.push(m)
  // nothing in the save may be NaN or Infinity
  JSON.stringify(s, (k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) fail(`not a number at "${k}"`); return v })
  if (!int(s.drops) || s.drops < 0) fail(`drops ${s.drops}`)
  if (!int(s.level) || s.level < 1) fail(`level ${s.level}`)
  if (s.xp < 0 || s.xp >= xpNeed(s.level)) fail(`xp ${s.xp} out of 0..${xpNeed(s.level)}`)
  for (const [k, n] of Object.entries(s.inv)) { if (!okKey(k)) fail(`unknown Cloudling "${k}"`); if (!int(n) || n <= 0) fail(`inventory ${k} = ${n}`) }
  for (const [id, muts] of Object.entries(s.album)) { if (!ids.has(id)) fail(`album has unknown "${id}"`); if (new Set(muts).size !== muts.length) fail(`album ${id} duplicates`) }
  if (s.plots.length < 4 || s.plots.length > MAX_PLOTS) fail(`plots ${s.plots.length}`)
  if (s.plots.length > Math.max(4, plotsForLevel(s.level))) fail(`plots ${s.plots.length} above level ${s.level}`)
  for (const p of s.plots) { if (p.cloud && !okKey(p.cloud)) fail(`plot with "${p.cloud}"`); if (p.progress < 0) fail('plot progress < 0') }
  for (const k of ['energy', 'magnet', 'dash'] as const) if (s.up[k] < 0 || s.up[k] > MAX_UPGRADE || s.up[k] > Math.max(0, upgradeCap(s.level))) fail(`upgrade ${k} ${s.up[k]} at level ${s.level}`)
  if (s.visitors.length > MAX_VISITORS) fail(`${s.visitors.length} visitors`)
  for (const v of s.visitors) if (!okKey(v.key)) fail(`visitor "${v.key}"`)
  if (s.nest && (!okKey(s.nest.result) || s.nest.total <= 0)) fail('broken nest')
  if (new Set(s.decor).size !== s.decor.length) fail('decoration bought twice')
  for (const d of s.decor) if (!DECOR.some((x) => x.id === d)) fail(`unknown decoration ${d}`)
  if (new Set(s.ach).size !== s.ach.length) fail('achievement twice')
  for (const a of s.ach) if (!ACHIEVEMENTS.some((x) => x.id === a)) fail(`unknown achievement ${a}`)
  if (s.notes < 0) fail('negative notes')
  for (const m of s.daily.missions) if (m.progress < 0 || m.progress > m.target) fail(`mission ${m.type} ${m.progress}/${m.target}`)
  return bad
}
