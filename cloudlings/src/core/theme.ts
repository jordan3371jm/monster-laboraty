// Seasonal look of the game. Christmas: from 1 December to 6 January (UTC), unless the player
// turned it off in the settings. Only the look changes; the Christmas event runs for everybody.
export const theme = { xmas: false }

/** the Christmas season: 1 December to 6 January */
export function xmasSeason(t = Date.now()): boolean {
  const d = new Date(t), m = d.getUTCMonth(), day = d.getUTCDate()
  return (m === 11) || (m === 0 && day <= 6)
}
/** the Christmas event (its three Cloudlings) runs from 14 December to 6 January */
export function xmasEventOn(t = Date.now()): boolean {
  const d = new Date(t), m = d.getUTCMonth(), day = d.getUTCDate()
  return (m === 11 && day >= 14) || (m === 0 && day <= 6)
}
/** the year the season belongs to (6 January 2027 is still the 2026 season) */
export const xmasYear = (t = Date.now()) => { const d = new Date(t); return d.getUTCMonth() === 0 ? d.getUTCFullYear() - 1 : d.getUTCFullYear() }
