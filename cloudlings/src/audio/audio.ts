// Audio from recorded/produced files only (ogg, mp3 fallback) - nothing is synthesized in code.
// public/audio/manifest.json lists the files that exist; missing sounds are simply skipped.
interface Manifest { sfx: string[]; music: string[] }

let ctx: AudioContext | null = null
let master: GainNode | null = null
const buffers = new Map<string, AudioBuffer>()
const lastPlayed = new Map<string, number>()
let musicEl: HTMLAudioElement | null = null
let musicName = ''
let manifest: Manifest = { sfx: [], music: [] }
let manifestLoaded = false
const ext = (() => {
  const a = document.createElement('audio')
  return a.canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'mp3'
})()

const state = { platformOn: true, paused: false, hidden: false, music: true, sfx: true }
function apply() {
  const silent = !state.platformOn || state.paused || state.hidden
  if (master && ctx) master.gain.value = silent || !state.sfx ? 0 : 1
  if (musicEl) {
    if (silent || !state.music) musicEl.pause()
    else if (musicEl.paused) void musicEl.play().catch(() => {})
  }
}

export const audio = {
  async init(music: boolean, sfx: boolean, platformOn: boolean) {
    state.music = music; state.sfx = sfx; state.platformOn = platformOn
    document.addEventListener('visibilitychange', () => { state.hidden = document.hidden; apply() })
    // iOS/Safari: (re)start audio on a user gesture, also after interruptions
    const unlock = () => { if (ctx && ctx.state !== 'running') void ctx.resume(); apply() }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    try {
      manifest = await (await fetch('./audio/manifest.json')).json()
    } catch { return }
    manifestLoaded = true
    if (!manifest.sfx?.length && !manifest.music?.length) return
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new AC()
    master = ctx.createGain()
    master.connect(ctx.destination)
    apply()
    // the game may have asked for its music before the list of files arrived (a returning player starts on the island)
    if (musicName && !musicEl) { const n = musicName; musicName = ''; audio.music(n) }
    // sound effects are tiny; load them in the background after the first frame
    for (const name of manifest.sfx) {
      fetch(`./audio/${name}.${ext}`).then((r) => r.arrayBuffer()).then((b) => ctx!.decodeAudioData(b)).then((buf) => buffers.set(name, buf)).catch(() => {})
    }
  },
  get available() { return manifest.sfx.length + manifest.music.length > 0 },
  sfx(name: string, volume = 1, rate?: number) {
    const buf = buffers.get(name)
    if (!buf || !ctx || !master || ctx.state !== 'running') return
    const now = ctx.currentTime
    if (now - (lastPlayed.get(name) || 0) < (name === 'drop' ? 0.035 : 0.05)) return
    lastPlayed.set(name, now)
    const src = ctx.createBufferSource(), g = ctx.createGain()
    src.buffer = buf
    src.playbackRate.value = rate ?? 0.94 + Math.random() * 0.12
    g.gain.value = volume
    src.connect(g).connect(master)
    src.start()
  },
  /** Streamed, looped music; loaded lazily (after game_ready). */
  music(name: string) {
    if (name === musicName) return
    musicName = name
    if (musicEl) { musicEl.pause(); musicEl = null }
    // not known yet: started by init once the list of files is in
    if (!manifestLoaded || !manifest.music.includes(name)) return
    musicEl = new Audio(`./audio/${name}.${ext}`)
    musicEl.loop = true
    musicEl.volume = 0.45
    apply()
  },
  set(part: Partial<typeof state>) { Object.assign(state, part); apply() },
}
