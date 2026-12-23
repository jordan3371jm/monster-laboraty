import * as THREE from 'three'
import { showFail, hideFail } from './ui/failBox'
import { platform } from './platform/bridge'
import { saveManager, type Save } from './save/saveManager'
import { secondsAway, OFFLINE_CAP_S, fmtTime, utcDay, now } from './core/time'
import { Flight, starLine, ENDLESS_STARS, FLOCK_SIZE, RUSH_SECONDS, ZEN_GOAL, GUARDIAN_COMBO, type FlightResult, type FlightMode, DIFFS } from './flight/flight'
import { SCENES, scenesOf, sceneById } from './flight/scenes'
import { FlightInput } from './flight/input'
import { Island, VISITOR_SPOTS } from './island/island'
import { portrait } from './creatures/cloudling'
import {
  SPECIES, RARITIES, MUTATIONS, EVENTS, ELEMENT_COLOR, splitKey, addCloudling, removeCloudling, fuse, plantFor, unlockedBiomes, xpNeed,
  plotCost, upgradeCost, MAX_PLOTS, MAX_UPGRADE, BIOMES, type Biome, plotsForLevel, upgradeCap, hurryCost, releaseValue, KEEP, byId, EVENT_SPECIES, ISLE_SPECIES, JOURNAL_SPECIES,
  COLLECTION, WEATHER_SPECIES, GUARDIAN_SPECIES, WEATHER_CL_LEVEL, GUARDIAN_LEVEL, GUARDIAN_CHANCE, weatherSpecies, guardianOf,
} from './creatures/species'
import { bulletin, startDay, commitLogin, missionProgress, claimable, hatchEgg, LOGIN_REWARDS, type LoginReward } from './meta/daily'
import { currentWeather, forecast, weatherAt, slotOf, type Weather } from './meta/weather'
import { updateVisitors, greetGift } from './meta/visitors'
import {
  balloonReady, balloonLeft, balloonReward, BALLOON_MS, dailyChallenge, rollChallengeDay, earnMedals, MEDAL_REWARD,
  DECOR, checkAchievements, ACHIEVEMENTS, chestReady, market, formsCount, formReward, formsClaimable, FORMS_TOTAL, FORM_STEP,
} from './meta/progress'
import { currentEvent, tintedSky, eventProgress, noteEventCatch, EVENT_REWARD } from './meta/events'
import { theme, xmasSeason } from './core/theme'
import { starterView, starterLeft, starterReady } from './meta/starter'
import { refreshJournal, chapterView, claimTask, mileReward, mileReady, journalReady, stamps, isOpen, chapterOpenDay, MILES, STAMPS_TOTAL, CHAPTER_COUNT, type MileReward } from './meta/journal'
import { shareCard } from './ui/share'
import { ISLES, isleById, ownedIsles, readyOn, travel, buyIsle, ISLE_BOOST, isleFind, isleSpecies } from './meta/isles'
import { loreOf, loadLore } from './ui/lore'
import { audio } from './audio/audio'
import { h, btn, icon } from './ui/dom'
import { t, setLang, lang, LANGS } from './ui/i18n'
import { GAME_VERSION } from './core/version'

type Mode = 'flight' | 'island'
const RARITY_RANK = Object.fromEntries(RARITIES.map((r, i) => [r, i]))
const WEATHER_ICON: Record<string, string> = {
  clear: 'sun', shower: 'rain', sunny: 'sun', snowfall: 'snow', breezy: 'wind', storm: 'bolt', mist: 'cloud', golden: 'star', aurora: 'aurora', rainbow: 'rainbow', heatwave: 'flame', starfall: 'star',
}
/** Game modes: what each one needs to unlock and its icon */
const MODES: { id: FlightMode; level: number; icon: string }[] = [
  { id: 'classic', level: 1, icon: 'wing' }, { id: 'rush', level: 2, icon: 'clock' }, { id: 'flock', level: 4, icon: 'cloud' },
  { id: 'endless', level: 5, icon: 'wind' }, { id: 'zen', level: 1, icon: 'heart' },
]
/** cosmetics sold through the Bridge (permanent, no gameplay effect) */
const COSMETICS: { id: string; kind: 'glider' | 'island'; color: string }[] = [
  { id: 'glider_sunset', kind: 'glider', color: 'linear-gradient(135deg, #ff6f91, #ffc46b)' },
  { id: 'glider_starry', kind: 'glider', color: 'linear-gradient(135deg, #3d427a, #ffe680)' },
  { id: 'glider_mint', kind: 'glider', color: 'linear-gradient(135deg, #4fc9a4, #e8fff6)' },
  { id: 'island_snow', kind: 'island', color: 'linear-gradient(135deg, #eef6ff, #7ab8ff)' },
  { id: 'island_blossom', kind: 'island', color: 'linear-gradient(135deg, #a8e08a, #ff8fc4)' },
]
/** the icon in the header of each panel */
const HEAD_ICON: Record<string, string> = {
  sky: 'wing', album: 'book', shop: 'shop', report: 'report', nest: 'egg', settings: 'gear', pause: 'pause', event: 'star',
  results: 'trophy', starter: 'flag', rank: 'trophy', journal: 'journal', mile: 'stamp', isles: 'island', lore: 'book', reveal: 'star', login: 'gift', balloon: 'gift', weather: 'sun', away: 'home', down: 'wing', msg: 'heart',
}
/** for now only Classic has a leaderboard (rush_score, flock_score and endless_distance stay unused on the console) */
const LB_OF: Record<string, string> = { classic: 'best_flight' }
/** where each mode keeps its best */
const bestKeyOf = (mode: FlightMode, biome: string) => (mode === 'classic' ? biome : mode + ':' + biome)
const clock = (sec: number) => {
  const d = new Date(Date.now() + sec * 1000)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export class Game {
  private canvas = document.getElementById('game') as HTMLCanvasElement
  private ui = document.getElementById('ui') as HTMLDivElement
  private renderer: THREE.WebGLRenderer
  private flight: Flight
  private island: Island
  private input: FlightInput
  private mode: Mode = 'island'
  private lowQ = platform.isTouchDevice
  private pixelRatio = 1
  private userPaused = false
  private platformPaused = false
  private last = 0
  private fpsAcc = 0; private fpsN = 0; private fps = 60; private slowT = 0
  private selected: string | null = null
  private flightDouble = false
  /** a rare egg won with an ad after a Hard or Extreme landing */
  private flightEgg = false
  /** the sky picker shows the other modes (Rush, Lost Flock, Endless, Calm) */
  private moreModes = false
  private elStarterBtn!: HTMLElement; private elStarterBadge!: HTMLElement
  private challengeRun = false
  private flightMode: FlightMode = 'classic'
  /** chosen difficulty of the next Classic flight (kept in the save) */
  private get flightDiff() { return this.save.flightDiff }
  private set flightDiff(v: number) { this.save.flightDiff = v }
  private elFInfo!: HTMLSpanElement
  private pendingLogin: ReturnType<typeof startDay> = null
  private firstFrame = false
  private onFirstFrame: () => void = () => {}
  private weather: Weather
  private weatherSlot = -1
  private secT = 0
  /** panels waiting to be shown one after another */
  private queue: (() => void)[] = []
  // dom
  private elTop!: HTMLDivElement; private elDrops!: HTMLSpanElement; private elLevel!: HTMLSpanElement; private elXp!: HTMLDivElement
  private elWeather!: HTMLButtonElement; private elWName!: HTMLSpanElement; private elWTime!: HTMLSpanElement; private elWIcon!: HTMLSpanElement
  private elGift!: HTMLButtonElement; private elGiftTime!: HTMLSpanElement
  private elIsland!: HTMLDivElement; private elTray!: HTMLDivElement; private elFlight!: HTMLDivElement
  private elEnergy!: HTMLDivElement; private elProg!: HTMLDivElement; private elFlock!: HTMLSpanElement; private elFDrops!: HTMLSpanElement
  private elScore!: HTMLSpanElement; private elCombo!: HTMLDivElement; private elComboN!: HTMLSpanElement; private elComboM!: HTMLSpanElement; private elComboBar!: HTMLDivElement
  private elDash!: HTMLButtonElement; private elHint!: HTMLDivElement; private elModal!: HTMLDivElement; private elStats!: HTMLDivElement
  private elBottom!: HTMLDivElement; private elSide!: HTMLDivElement
  /** lowest point (screen y) the bottom of a visitor or balloon bubble may reach: under the top bar and the island switcher */
  private bubbleMinY = 118
  /** highest point the bottom of a bubble may reach (above the tray), and the side buttons' column bubbles keep clear of */
  private bubbleMaxY = 1e9
  private sideBox: { r: number; t: number; b: number } | null = null
  /** the platform banner on screen (cards and bubbles keep clear of it) */
  private adBox: { x: number; y: number; w: number; h: number } | null = null
  private adKey = ''
  private elGear!: HTMLButtonElement
  /** the flight's own pieces that step aside when the banner would cover them */
  private hudAd: HTMLElement[] = []
  private elPop!: HTMLDivElement; private elBadge!: HTMLSpanElement; private elJBadge!: HTMLSpanElement; private elNestBadge!: HTMLSpanElement; private elWow!: HTMLDivElement; private elPlace!: HTMLDivElement
  private elFlyBtn!: HTMLButtonElement; private elNestBtn!: HTMLButtonElement; private elFlash!: HTMLDivElement
  private elToasts!: HTMLDivElement; private elBubbles!: HTMLDivElement
  private visitorBtns: HTMLButtonElement[] = []; private balloonBtn!: HTMLButtonElement
  private elIsleNav!: HTMLDivElement; private elIsleName!: HTMLSpanElement; private elIsleBadge!: HTMLSpanElement
  private elIslePrev!: HTMLButtonElement; private elIsleNext!: HTMLButtonElement; private elFade!: HTMLDivElement
  /** real clock of the last frame: time spent in another window or tab is caught up on return */
  private lastReal = Date.now()
  private popPlot = -1
  private modalKind = ''
  private modalTick: (() => void) | null = null

  constructor(private save: Save) {
    // "Saver" graphics (settings): fewer clouds, no antialiasing, one pixel per CSS pixel
    const saver = save.settings.saver
    if (saver) this.lowQ = true
    const quality = saver ? 0 : this.lowQ ? 1 : 2
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !this.lowQ, powerPreference: saver ? 'low-power' : 'high-performance' })
    } catch {
      // some browsers refuse the full request but give a lighter one
      this.lowQ = true
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'low-power' })
    }
    this.watchGraphics()
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, saver ? 1 : this.lowQ ? 1.5 : 2)
    this.weather = currentWeather().w
    this.weatherSlot = slotOf()
    // the Christmas look, set before the first Cloudling is built
    theme.xmas = xmasSeason() && save.settings.xmas !== false
    document.body.classList.toggle('xmas', theme.xmas)
    this.buildUi()
    this.input = new FlightInput(this.canvas, this.ui)
    this.flight = new Flight(this.input, {
      onDown: () => this.onDown(),
      onLanded: () => this.showResults(),
      onSfx: (n, rate) => audio.sfx(n, n === 'drop' ? 0.45 : n === 'combo' ? 0.6 : 1, rate),
      onHit: () => { this.elFlash.classList.remove('on'); void this.elFlash.offsetWidth; this.elFlash.classList.add('on') },
      onWow: (k) => { this.wow(t(k === 'flock' ? 'wowFlock' : k === 'cascade' ? 'wowCascade' : k === 'gate' ? 'wowGate' : 'sp_' + k)); audio.sfx('wow') },
      onPop: (k, x, y, z, v) => this.flightPop(k, x, y, z, v),
      onScene: (id) => this.placeTitle(id),
    }, quality)
    this.island = new Island(save, this.canvas, {
      onPlotTap: (i, ready) => this.plotTap(i, ready),
      onNestTap: () => this.openNest(),
    }, quality)
    this.island.setWeather(this.weather)
    if (theme.xmas) this.island.refreshTheme()

    // real time kept working while the game was closed (capped, never negative)
    const away = secondsAway(save.lastSeen)
    this.island.growOffline(Math.min(away, OFFLINE_CAP_S))
    if (save.nest) save.nest.remaining = Math.max(0, save.nest.remaining - Math.min(away, 86400))
    const hadDaily = save.daily.day
    this.pendingLogin = startDay(save)
    rollChallengeDay(save)
    if (hadDaily !== save.daily.day) saveManager.touch()

    // the platform's pause (another tab, its own menu, an ad): sound off and the flight stops with the pause card
    // open; the island, the nest and the gardens keep living in real time and catch up when the game comes back
    platform.onPause((p) => { this.platformPaused = p; audio.set({ paused: p }); if (p) { saveManager.flush(); this.autoPause() } })
    platform.onAudio((a) => audio.set({ platformOn: a }))
    if (platform.isAdOpen) { this.platformPaused = true; audio.set({ paused: true }) }
    document.addEventListener('visibilitychange', () => {
      // another page in front: the flight waits with the pause card open; the island keeps its real time
      if (document.hidden) { saveManager.flush(); this.input.reset(); this.autoPause() }
      else this.tickSecond(true)
    })
    window.addEventListener('resize', () => this.resize())
    window.addEventListener('keydown', (e) => { if (e.code === 'KeyP' && this.mode === 'flight' && this.flight.state === 'fly') this.pause(!this.userPaused) })
    this.resize()
    if (location.search.includes('debug')) Object.assign(window, { __game: this, __BIOMES: BIOMES, __event: currentEvent })
  }

  /** Starts the loop; resolves once the first playable frame is on screen. */
  start(): Promise<void> {
    this.flight.setSkin(this.save.skin)
    // permanent purchases are restored at every launch (rules 2.4.5, 2.4.6)
    void platform.ownedProducts().then((ids) => {
      const s = this.save, before = s.owned.length
      for (const id of ids) if (COSMETICS.some((c) => c.id === id) && !s.owned.includes(id)) s.owned.push(id)
      if (s.owned.length !== before) { saveManager.touch(); saveManager.flush() }
    })
    if (this.save.flights === 0) {
      this.startFlight(BIOMES[0])
      platform.track('tutorial_step', { step: 1 })
    } else {
      const away = secondsAway(this.save.lastSeen)
      const v = updateVisitors(this.save, now(), (x) => weatherAt(slotOf(x)))
      this.setMode('island')
      if (away > 300) this.enqueue(() => this.openAway(away, v.arrived))
      if (this.pendingLogin && this.save.tut >= 4) { const pl = this.pendingLogin; this.enqueue(() => this.openLogin(pl)) }
      this.collectNotes()
    }
    this.startBackgroundTicker()
    return new Promise((res) => { this.onFirstFrame = res; requestAnimationFrame((ts) => this.loop(ts)) })
  }

  /** The browser stops drawing a hidden page: a worker timer (not throttled like the page's own) keeps the island's real time going meanwhile. */
  private startBackgroundTicker() {
    const tick = () => { if (document.hidden) this.backgroundStep() }
    try {
      const url = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},250)'], { type: 'text/javascript' }))
      const w = new Worker(url)
      w.onmessage = tick
      w.onerror = () => { w.terminate(); setInterval(tick, 250) }
    } catch {
      setInterval(tick, 250)
    }
  }
  private backgroundStep() {
    const real = Date.now()
    let gap = (real - this.lastReal) / 1000
    this.lastReal = real
    if (gap <= 0) return
    // a long gap (computer asleep) is handled like time away
    if (gap > 60) { this.catchUp(gap); gap = 0 }
    if (this.save.nest && this.save.nest.remaining > 0) this.save.nest.remaining = Math.max(0, this.save.nest.remaining - gap)
    this.secT += gap
    if (this.secT >= 1) { this.secT = 0; this.tickSecond(false) }
    // real time for the island while the page is hidden; a flight waits for the player (paused)
    this.island.grow(gap)
  }
  /** A flight in progress stops with the pause card when the platform pauses the game or the page is hidden. */
  private autoPause() {
    if (this.mode === 'flight' && this.flight.state === 'fly' && !this.userPaused) this.pause(true)
  }

  // ------------------------------------------------------------------ loop
  private loop(ts: number) {
    requestAnimationFrame((x) => this.loop(x))
    const dt = Math.min(0.05, (ts - this.last) / 1000 || 0)
    this.last = ts
    // an ad, the platform's pause or a hidden page stop the game; real time is caught up when it comes back
    if (this.platformPaused || platform.isAdOpen || document.hidden) {
      // a game that starts paused still shows its first frame (and gets past the loading screen)
      if (!this.firstFrame && !document.hidden) {
        this.renderer.render(this.mode === 'flight' ? this.flight.scene : this.island.scene, this.mode === 'flight' ? this.flight.camera : this.island.camera)
        this.firstFrame = true; this.onFirstFrame()
      }
      return
    }
    // another window, tab or an ad was in front: the island kept living in the meantime
    const real = Date.now(), gap = (real - this.lastReal) / 1000
    this.lastReal = real
    if (gap > 1.5) this.catchUp(gap)
    if (this.save.nest && this.save.nest.remaining > 0) this.save.nest.remaining -= dt
    this.secT += dt
    if (this.secT >= 1) { this.secT = 0; this.tickSecond(false) }
    if (this.mode === 'flight') {
      if (!this.userPaused) this.flight.update(dt)
      // the gardens keep growing while the shepherd is flying
      this.island.grow(dt)
      this.renderer.render(this.flight.scene, this.flight.camera)
      this.updateFlightHud()
    } else {
      this.island.update(dt)
      this.renderer.render(this.island.scene, this.island.camera)
      this.updateIslandHud()
      this.placeBubbles()
    }
    this.modalTick?.()
    // fps + automatic quality
    this.fpsAcc += dt; this.fpsN++
    if (this.fpsAcc >= 0.5) {
      this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0
      if (this.save.settings.stats) {
        const i = this.renderer.info.render
        this.elStats.textContent = `${this.fps.toFixed(0)} fps | ${i.triangles} tris | ${i.calls} calls | x${this.pixelRatio.toFixed(2)}`
      }
      this.slowT = this.fps < 27 ? this.slowT + 0.5 : 0
      if (this.slowT >= 3 && this.pixelRatio > 0.75) { this.pixelRatio = Math.max(0.75, this.pixelRatio - 0.25); this.slowT = 0; this.resize() }
    }
    if (!this.firstFrame) { this.firstFrame = true; this.onFirstFrame() }
  }

  /** Once per second: weather slot, visitors, balloon, day rollover. */
  private tickSecond(returning: boolean) {
    const s = this.save
    const slot = slotOf()
    if (slot !== this.weatherSlot) {
      this.weatherSlot = slot
      this.weather = weatherAt(slot)
      this.island.setWeather(this.weather)
      if (!returning) { this.toast(t('newWeather', { w: t('w_' + this.weather.id) }), WEATHER_ICON[this.weather.id]); if (this.weather.special) audio.sfx('wow') }
    }
    if (s.daily.day !== utcDay()) { this.pendingLogin = startDay(s); rollChallengeDay(s); saveManager.touch() }
    const opened = refreshJournal(s)
    if (opened.length) {
      saveManager.touch()
      if (s.tut >= 4 && opened.some((c) => c > 0)) { this.toast(t('jNewChapter', { n: Math.max(...opened) + 1 }), 'journal'); platform.track('journal_chapter', { vol: s.journal.vol, ch: Math.max(...opened) + 1 }) }
    }
    if (this.mode !== 'island') return
    const v = updateVisitors(s, now(), (x) => weatherAt(slotOf(x)))
    if (v.arrived || v.leftGifts) { this.island.sync(); saveManager.touch() }
    if (v.arrived && !returning) { this.toast(t('visitorArrived'), 'heart'); audio.sfx('visitor') }
    this.collectNotes()
    this.island.balloon.visible = balloonReady(s)
    if (this.pendingLogin && s.tut >= 4 && !this.modalKind && !this.queue.length) this.openLogin(this.pendingLogin)
  }
  /** Real time that passed without frames (other window, hidden tab, ad): grow, hatch and tick as if the game had been open. */
  private catchUp(sec: number) {
    const s = this.save
    sec = Math.min(sec, OFFLINE_CAP_S)
    this.island.growOffline(sec)
    if (s.nest) s.nest.remaining = Math.max(0, s.nest.remaining - sec)
    saveManager.touch()
    this.tickSecond(true)
  }
  private collectNotes() {
    const s = this.save
    if (s.notes <= 0) return
    this.toast(t('notesLeft', { n: s.notes }), 'drop')
    s.drops += s.notes
    s.notes = 0
    saveManager.touch()
  }

  /** The graphics card can stop answering in the middle of a game (driver reset, too many tabs): the progress is
   *  saved and the flight paused; if the picture is not back in 3 seconds, a message offers to reload. */
  private watchGraphics() {
    let timer = 0
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      saveManager.flush()
      this.autoPause()
      clearTimeout(timer)
      timer = window.setTimeout(() => showFail(t('graphicsLost')), 3000)
    })
    this.canvas.addEventListener('webglcontextrestored', () => { clearTimeout(timer); hideFail(); this.resize() })
  }
  private resize() {
    const w = window.innerWidth, hh = window.innerHeight
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.setSize(w, hh, false)
    this.flight.resize(w, hh)
    this.island.resize(w, hh)
    this.ui.classList.toggle('portrait', w / hh < 0.8)
    this.ui.classList.toggle('narrow', w < 520)
    this.hidePop()
    requestAnimationFrame(() => { this.fitSide(); this.applyAdSpace() })
    void document.fonts?.ready.then(() => this.fitSide())
  }
  /** The side buttons fit between the top bar and the tray: one column, or two or three narrower ones on short
   *  screens (desktop 720p, phones held sideways), so none of them hides behind the Cloudlings tray. */
  private fitSide() {
    const side = this.elSide
    if (!side) return
    side.classList.remove('cols2', 'cols3', 'tight', 'rows2')
    side.style.removeProperty('--sbh'); side.style.removeProperty('--sbw'); side.style.removeProperty('--sbc')
    this.ui.classList.remove('side2')
    const n = [...side.children].filter((b) => (b as HTMLElement).style.display !== 'none').length
    // narrow upright phones: two rows above the tray (one row of seven made the labels too small to read)
    if (this.ui.classList.contains('portrait')) {
      if (this.ui.classList.contains('narrow') && n > 4) { side.classList.add('rows2'); side.style.setProperty('--sbc', String(Math.ceil(n / 2))); this.ui.classList.add('side2') }
      return this.fitLabels()
    }
    side.style.removeProperty('top')
    if (this.mode !== 'island' || !n) return this.fitLabels()
    const sr = side.getBoundingClientRect()
    // the tray's label sits 14px above it
    const limit = this.elBottom.getBoundingClientRect().top - 22
    const nav = this.elIsleNav.style.display !== 'none' ? this.elIsleNav.getBoundingClientRect() : null
    const plan = (top: number) => {
      for (const cols of [1, 2, 3]) {
        const rows = Math.ceil(n / cols), gap = cols === 1 ? 10 : 6
        const hgt = Math.floor((limit - top - (rows - 1) * gap) / rows)
        if (hgt >= (cols === 1 ? 60 : 50) || cols === 3) {
          const bh = Math.max(40, Math.min(72, hgt)), bw = Math.round(Math.max(60, Math.min(84, bh * 1.2)))
          return { cols, bh, bw, right: sr.left + cols * bw + (cols - 1) * gap }
        }
      }
      return null
    }
    let p = plan(sr.top)
    // tiny windows: columns that would reach the island switcher start under it instead
    if (p && nav && nav.width && p.right > nav.left - 6 && sr.top < nav.bottom + 6) {
      side.style.top = Math.round(nav.bottom + 6) + 'px'
      p = plan(nav.bottom + 6)
    }
    if (!p) return this.fitLabels()
    if (p.cols > 1) side.classList.add('cols' + p.cols)
    if (p.bh < 60) side.classList.add('tight')
    side.style.setProperty('--sbh', p.bh + 'px')
    side.style.setProperty('--sbw', p.bw + 'px')
    this.fitLabels()
  }
  /** Keep cards and bubbles clear of the platform's banner: the modal layer gets room on the banner's side. */
  private applyAdSpace() {
    const r = platform.bannerRect()
    this.hudClearOfAd(r)
    const key = r ? [r.x, r.y, r.w, r.h].map(Math.round).join(',') : ''
    if (key === this.adKey) return
    this.adKey = key; this.adBox = r
    const W = window.innerWidth, H = window.innerHeight, m = 8
    let pt = 0, pr = 0, pb = 0, pl = 0
    if (r) {
      // the side of the screen the banner hugs: a tall one on the left or right, a wide one at the top or bottom
      if (r.h >= r.w) { if (W - (r.x + r.w) <= r.x) pr = W - r.x + m; else pl = r.x + r.w + m }
      else if (H - (r.y + r.h) <= r.y) pb = H - r.y + m
      else pt = r.y + r.h + m
    }
    const st = this.ui.style
    st.setProperty('--ad-pt', pt + 'px'); st.setProperty('--ad-pr', pr + 'px'); st.setProperty('--ad-pb', pb + 'px'); st.setProperty('--ad-pl', pl + 'px')
  }
  /** In a flight the banner only shows with a card open (pause, second chance, results), when the flight's own
   *  pieces have nothing to do: the ones it would cover (the dash under a bottom banner, the combo beside a side
   *  banner) are hidden meanwhile. Measured on every call, so leaving the flight always brings them back. */
  private hudClearOfAd(r: { x: number; y: number; w: number; h: number } | null) {
    const m = 6
    for (const el of this.hudAd) {
      let hit = false
      if (r && this.mode === 'flight') {
        const b = el.getBoundingClientRect()
        hit = b.width > 0 && b.height > 0 && b.right > r.x - m && b.left < r.x + r.w + m && b.bottom > r.y - m && b.top < r.y + r.h + m
      }
      el.classList.toggle('under-ad', hit)
    }
  }
  /** banners on the island: shown when the island is in view without a panel (panels never sit under a banner) */
  private islandBanner(on: boolean) {
    if (on) { if (this.mode === 'island' && this.adsReady() && !this.modalKind && platform.bannerPlacement !== 'island') platform.showBanners('island') }
    else if (platform.bannerPlacement === 'island') platform.hideBanners()
    this.applyAdSpace()
  }
  /** visitor and balloon bubbles stay under the top bar and the island switcher, above the tray and clear of
   *  the side buttons; the tip leaves the top bar when it would cover its pills (square and narrow windows) */
  private measureTop() {
    const nav = this.elIsleNav.style.display !== 'none' ? this.elIsleNav.getBoundingClientRect().bottom : 0
    this.bubbleMinY = Math.max(this.elTop.getBoundingClientRect().bottom, nav) + 62
    this.bubbleMaxY = this.elBottom.getBoundingClientRect().top - 24
    const portrait = this.ui.classList.contains('portrait')
    const sr = this.elSide.getBoundingClientRect()
    this.sideBox = portrait || !sr.width ? null : { r: sr.right, t: sr.top, b: sr.bottom }
    if (!portrait && this.elHint.style.display !== 'none') {
      const W = window.innerWidth, hw = this.elHint.offsetWidth
      let left = 0, right = W
      for (const el of this.elTop.children as HTMLCollectionOf<HTMLElement>) {
        if (el.classList.contains('spacer') || el.style.display === 'none') continue
        const r = el.getBoundingClientRect()
        if (r.left > W / 2) right = Math.min(right, r.left); else left = Math.max(left, r.right)
      }
      this.ui.classList.toggle('hint-low', W / 2 - hw / 2 < left + 8 || W / 2 + hw / 2 > right - 8)
    }
  }
  /** A long word (Cloudpedia, Leaderboard, Fusionsnest) is shrunk to fit its button instead of being cut in two. */
  private fitLabels() {
    for (const el of this.ui.querySelectorAll<HTMLElement>('.side-btn .lbl')) {
      el.style.fontSize = ''
      for (let k = 0.95; k >= 0.6 && el.scrollWidth > el.clientWidth; k -= 0.05) el.style.fontSize = k + 'em'
    }
  }

  // ------------------------------------------------------------------ ui skeleton
  private buildUi() {
    const u = this.ui
    this.elDrops = h('span', '', '0'); this.elLevel = h('span', '', '1'); this.elXp = h('div', 'xp-fill')
    this.elWIcon = h('span', 'w-ic'); this.elWName = h('span', 'w-name'); this.elWTime = h('span', 'w-time')
    this.elWeather = btn('pill weather', () => this.openWeather(), this.elWIcon, h('span', 'w-text', this.elWName, this.elWTime))
    this.elGiftTime = h('span', 'g-time')
    this.elGift = btn('pill gift', () => (balloonReady(this.save) ? this.openBalloon() : this.toast(t('giftIn', { t: fmtTime(balloonLeft(this.save)) }), 'gift')), icon('gift'), this.elGiftTime)
    this.elTop = h('div', 'top',
      h('div', 'pill drops', icon('drop'), this.elDrops),
      h('div', 'pill level', icon('star'), this.elLevel, h('div', 'xp', this.elXp)),
      this.elWeather, this.elGift,
      h('div', 'spacer'),
      this.elGear = btn('round', () => (this.mode === 'flight' ? this.pause(true) : this.openSettings()), icon('gear')),
    )
    // island
    this.elBadge = h('span', 'badge'); this.elNestBadge = h('span', 'badge')
    this.elNestBtn = btn('side-btn sb-nest', () => this.openNest(), icon('egg'), h('span', 'lbl', t('nest')), this.elNestBadge)
    this.elFlyBtn = btn('fly', () => this.flyPressed(), icon('wing'), h('span', '', t('fly')))
    this.elTray = h('div', 'tray')
    this.elIsleName = h('span', 'isle-name'); this.elIsleBadge = h('span', 'badge')
    this.elIslePrev = btn('round small isle-arrow', () => this.stepIsle(-1), icon('left'))
    this.elIsleNext = btn('round small isle-arrow', () => this.stepIsle(1), icon('right'))
    this.elIsleNav = h('div', 'isle-nav', this.elIslePrev, btn('pill isle-pill', () => this.openIsles(), icon('island'), this.elIsleName, this.elIsleBadge), this.elIsleNext)
    this.elIsland = h('div', 'island-ui',
      this.elIsleNav,
      this.elSide = h('div', 'side',
        btn('side-btn sb-report', () => this.openReport(), icon('report'), h('span', 'lbl', t('report')), this.elBadge),
        btn('side-btn sb-album', () => this.openAlbum(), icon('book'), h('span', 'lbl', t('album'))),
        this.elNestBtn,
        btn('side-btn sb-shop', () => this.openShop(), icon('shop'), h('span', 'lbl', t('shop'))),
        this.elStarterBtn = btn('side-btn sb-starter', () => this.openStarter(), icon('flag'), h('span', 'lbl', t('starter')), this.elStarterBadge = h('span', 'badge')),
        btn('side-btn sb-journal', () => this.openJournal(), icon('journal'), h('span', 'lbl', t('journal')), this.elJBadge = h('span', 'badge')),
        btn('side-btn sb-rank', () => this.openRank(), icon('trophy'), h('span', 'lbl', t('leaderboard'))),
      ),
      this.elBottom = h('div', 'bottom', this.elTray, this.elFlyBtn),
    )
    // flight
    this.elEnergy = h('div', 'bar-fill energy'); this.elProg = h('div', 'bar-fill prog')
    this.elFlock = h('span', '', '0'); this.elFDrops = h('span', '', '0'); this.elScore = h('span', '', '0')
    this.elComboN = h('span', 'c-n'); this.elComboM = h('span', 'c-m'); this.elComboBar = h('div', 'c-bar')
    this.elCombo = h('div', 'combo', this.elComboM, h('span', 'c-lbl', this.elComboN), h('div', 'c-track', this.elComboBar))
    this.elDash = btn('dash', () => this.input.dash(), icon('bolt'), h('span', 'key', t('dashKey')))
    this.elFlight = h('div', 'flight-ui',
      h('div', 'f-bars',
        h('div', 'f-row', icon('wing'), h('div', 'bar', this.elEnergy)),
        h('div', 'f-row', icon('flag'), h('div', 'bar thin', this.elProg), this.elFInfo = h('span', 'f-info')),
      ),
      h('div', 'f-counts', h('div', 'pill', icon('cloud'), this.elFlock), h('div', 'pill drops', icon('drop'), this.elFDrops), h('div', 'pill score', icon('star'), this.elScore)),
      this.elCombo,
      this.elDash,
    )
    this.hudAd = [this.elCombo, this.elDash, ...this.elFlight.querySelectorAll<HTMLElement>('.f-bars, .f-counts'), this.elGear]
    this.elHint = h('div', 'hint'); this.elPop = h('div', 'pop'); this.elWow = h('div', 'wow'); this.elPlace = h('div', 'place')
    this.elModal = h('div', 'modal-layer'); this.elStats = h('div', 'stats'); this.elFlash = h('div', 'flash')
    this.elToasts = h('div', 'toasts'); this.elBubbles = h('div', 'bubbles'); this.elFade = h('div', 'isle-fade')
    this.visitorBtns = VISITOR_SPOTS.map((_, i) => { const b = btn('bubble visitor', () => this.greet(i), icon('heart')); b.style.display = 'none'; return b })
    this.balloonBtn = btn('bubble balloon', () => this.openBalloon(), icon('gift'))
    this.balloonBtn.style.display = 'none'
    this.elBubbles.append(...this.visitorBtns, this.balloonBtn)
    u.append(this.elFlash, this.elFade, this.elBubbles, this.elTop, this.elIsland, this.elFlight, this.elHint, this.elPop, this.elWow, this.elPlace, this.elStats, this.elToasts, this.elModal)
    this.elStats.style.display = this.save.settings.stats ? 'block' : 'none'
    // no text selection / context menu / iOS magnifier on long press
    for (const ev of ['contextmenu', 'selectstart', 'dragstart']) u.addEventListener(ev, (e) => e.preventDefault())
    // every button gives a soft click
    u.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) audio.sfx('click', 0.5) })
  }

  /** Rebuild every label after a language change. */
  private rebuildUi() {
    const keep = this.modalKind
    this.ui.innerHTML = ''
    this.buildUi()
    this.input.rebind(this.ui)
    this.setMode(this.mode)
    this.lastDrops = -1; this.lastXp = -1; this.lastLevel = -1
    if (keep === 'settings') this.openSettings()
    requestAnimationFrame(() => this.fitSide())
  }

  private setMode(m: Mode) {
    this.mode = m
    this.elIsland.style.display = m === 'island' ? '' : 'none'
    this.elFlight.style.display = m === 'flight' ? '' : 'none'
    this.elBubbles.style.display = m === 'island' ? '' : 'none'
    this.ui.classList.toggle('in-flight', m === 'flight')
    this.input.enabled = m === 'flight'
    this.island.enabled = m === 'island'
    this.userPaused = false
    this.hidePop()
    // advanced banners: on the island (after the tutorial, never under a panel), never during a flight
    if (m === 'island' && this.adsReady() && !this.modalKind) platform.showBanners('island'); else platform.hideBanners()
    this.applyAdSpace()
    if (m === 'island') {
      this.island.refreshSky(); this.island.sync(); this.renderTray()
      this.island.balloon.visible = balloonReady(this.save)
      requestAnimationFrame(() => { this.fitSide(); this.measureTop() })
    }
    audio.music(m === 'island' ? 'music_island' : 'music_flight')
    this.refreshHint()
  }

  // ------------------------------------------------------------------ hud
  private lastDrops = -1; private lastXp = -1; private lastLevel = -1; private hudT = 0
  private updateIslandHud() {
    const s = this.save
    if (s.drops !== this.lastDrops) {
      if (this.lastDrops >= 0 && s.drops > this.lastDrops) { this.elDrops.parentElement!.classList.remove('bump'); void this.elDrops.offsetWidth; this.elDrops.parentElement!.classList.add('bump') }
      this.lastDrops = s.drops; this.elDrops.textContent = String(s.drops)
    }
    if (s.xp !== this.lastXp || s.level !== this.lastLevel) {
      this.lastXp = s.xp; this.lastLevel = s.level
      this.elLevel.textContent = String(s.level)
      this.elXp.style.width = Math.min(100, (s.xp / xpNeed(s.level)) * 100) + '%'
    }
    if ((this.hudT += 1) % 15 === 0) {
      const ep = eventProgress(s)
      const c = claimable(s) + (chestReady(s) ? 1 : 0) + (ep.done && !ep.claimed ? 1 : 0)
      this.elBadge.style.display = c ? '' : 'none'; this.elBadge.textContent = String(c)
      this.elNestBadge.style.display = s.nest && s.nest.remaining <= 0 ? '' : 'none'; this.elNestBadge.textContent = '!'
      this.elJBadge.style.display = journalReady(s) ? '' : 'none'; this.elJBadge.textContent = '!'
      const starterShow = s.tut >= 4 && starterLeft(s) > 0 ? '' : 'none'
      if (this.elStarterBtn.style.display !== starterShow) { this.elStarterBtn.style.display = starterShow; requestAnimationFrame(() => this.fitSide()) }
      const sr = starterReady(s); this.elStarterBadge.style.display = sr ? '' : 'none'; this.elStarterBadge.textContent = String(sr)
      if (this.popPlot >= 0) this.showPop(this.popPlot)
      this.updateTopChips()
      this.updateIsleNav()
      this.measureTop()
    }
  }
  private updateTopChips() {
    const cw = currentWeather()
    this.elWIcon.replaceChildren(icon(WEATHER_ICON[cw.w.id]))
    this.elWName.textContent = t('w_' + cw.w.id)
    this.elWTime.textContent = fmtTime(cw.endsIn)
    this.elWeather.classList.toggle('special', !!cw.w.special)
    const show = this.save.tut >= 4
    this.elGift.style.display = show ? '' : 'none'
    this.elWeather.style.display = this.save.flights > 0 ? '' : 'none'
    const ready = balloonReady(this.save)
    this.elGift.classList.toggle('ready', ready)
    this.elGiftTime.textContent = ready ? t('giftReady') : fmtTime(balloonLeft(this.save))
  }
  /** Keep the HTML bubbles on top of the visitors and the balloon. */
  private placeBubbles() {
    const s = this.save
    const busy = !!this.modalKind
    // where each bubble wants to be: on screen, under the top bar and the island switcher
    const spots: { b: HTMLButtonElement; x: number; y: number }[] = []
    const want = (b: HTMLButtonElement, a: THREE.Vector3 | null) => {
      if (!a || busy) { b.style.display = 'none'; return }
      const p = this.island.worldScreen(a)
      if (p.behind) { b.style.display = 'none'; return }
      b.style.display = ''
      spots.push({ b, x: Math.min(window.innerWidth - 34, Math.max(34, p.x)), y: Math.max(this.bubbleMinY, p.y) })
    }
    VISITOR_SPOTS.forEach((_, i) => want(this.visitorBtns[i], s.visitors[i] ? this.island.visitorAnchor(i) : null))
    want(this.balloonBtn, this.island.balloon.visible ? this.island.balloonAnchor() : null)
    // small screens: bubbles that would cover each other move apart sideways
    // never under the side buttons (a visitor left of the island on square windows) nor under the tray
    const sb = this.sideBox, ad = this.adBox
    const keep = (q: { x: number; y: number }) => {
      // a banner strip at the top: bubbles go under it; at the bottom: above it
      if (ad && ad.w > ad.h && q.x + 27 > ad.x && q.x - 27 < ad.x + ad.w) {
        if (ad.y < window.innerHeight / 2) q.y = Math.max(q.y, ad.y + ad.h + 60); else q.y = Math.min(q.y, ad.y - 6)
      }
      q.y = Math.min(q.y, this.bubbleMaxY)
      const minX = sb && q.y - 54 < sb.b && q.y > sb.t ? sb.r + 33 : 34
      // a banner on the right or left side: bubbles stay beside it
      let maxX = window.innerWidth - 34, lowX = minX
      if (ad && ad.h >= ad.w && q.y > ad.y && q.y - 54 < ad.y + ad.h) {
        if (ad.x > window.innerWidth / 2) maxX = Math.min(maxX, ad.x - 33); else lowX = Math.max(lowX, ad.x + ad.w + 33)
      }
      q.x = Math.min(maxX, Math.max(lowX, q.x))
    }
    for (const q of spots) keep(q)
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
        const a = spots[i], c = spots[j], dx = c.x - a.x
        if (Math.abs(dx) >= 60 || Math.abs(c.y - a.y) >= 58) continue
        const push = (60 - Math.abs(dx)) / 2, dir = dx >= 0 ? 1 : -1
        a.x -= push * dir; c.x += push * dir
      }
      for (const q of spots) keep(q)
    }
    // no room sideways (tiny windows): the later bubble goes under the other one
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const a = spots[i], c = spots[j]
      if (Math.abs(c.x - a.x) >= 56 || Math.abs(c.y - a.y) >= 56) continue
      c.y = a.y + 58 <= this.bubbleMaxY ? a.y + 58 : a.y - 58
    }
    for (const q of spots) q.b.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -100%)`
  }
  private updateFlightHud() {
    const f = this.flight.hud
    this.elEnergy.style.transform = `scaleX(${Math.max(0, f.energy)})`
    this.elEnergy.classList.toggle('low', f.energy < 0.25)
    this.elProg.style.transform = `scaleX(${f.progress})`
    this.elFlock.textContent = String(f.flock)
    this.elFDrops.textContent = String(f.drops)
    this.elScore.textContent = String(f.score)
    const m = this.flight.mode
    this.elFInfo.textContent = m === 'rush' ? Math.ceil(f.time) + 's' : m === 'endless' ? t('distance', { n: Math.round(f.dist) }) : m === 'flock' ? `${f.flock} / ${FLOCK_SIZE}` : ''
    this.elFInfo.classList.toggle('warn', (m === 'rush' && f.time < 10) || (m === 'flock' && f.flock < FLOCK_SIZE))
    this.elProg.classList.toggle('timer', m === 'rush')
    // desktop (by device type, rule 1.5.4): no touch button, only a small "Space" hint with the cooldown
    this.elDash.classList.toggle('keyhint', !(platform.isTouchDevice || this.input.usedTouch))
    this.elDash.classList.toggle('cool', f.dash < 1)
    this.elDash.style.setProperty('--cd', String(f.dash))
    const on = f.combo >= 3
    this.elCombo.classList.toggle('on', on)
    if (on) {
      this.elComboN.textContent = t('combo', { n: f.combo })
      this.elComboM.textContent = 'x' + f.mult
      this.elCombo.dataset.m = String(f.mult)
      this.elComboBar.style.transform = `scaleX(${f.comboT})`
    }
    if (this.save.flights === 0 && this.input.moved && this.elHint.dataset.k === 'steer') this.setHint('')
  }
  private flightPop(kind: string, x: number, y: number, z: number, v?: number) {
    const p = this.flight.toScreen(x, y, z, window.innerWidth, window.innerHeight)
    const txt = kind === 'near' ? t('nearMiss') : kind === 'gold' ? '+' + v : kind === 'combo' ? 'x' + v + '!' : kind === 'scatter' ? t('flockLost', { n: v ?? 1 })
      : kind === 'time' ? (v ?? 0) > 0 ? `+${v}s` : `${v}s`
      : kind === 'mirage' ? t('popMirage') : kind === 'constellation' ? t('popConstellation', { n: v ?? 0 }) : kind === 'rush' ? t('popRush') : t('mutationSeen')
    const f = h('div', 'float fp-' + kind, kind === 'gold' ? icon('drop') : null, txt)
    f.style.left = p.x + 'px'; f.style.top = p.y + 'px'
    this.ui.append(f)
    setTimeout(() => f.remove(), 1100)
  }

  private setHint(key: string, text = '', ic = 'hand') {
    this.elHint.dataset.k = key
    this.elHint.style.display = key ? '' : 'none'
    this.elHint.replaceChildren()
    if (key) this.elHint.append(icon(ic, 'wiggle'), h('span', '', text))
    if (key && this.mode === 'island') requestAnimationFrame(() => this.measureTop())
  }
  /** Tutorial without walls of text: one short hint that follows what the player should try next. */
  private refreshHint() {
    const s = this.save
    this.elFlyBtn.classList.remove('pulse'); this.elNestBtn.classList.remove('pulse'); this.elTray.classList.remove('pulse')
    if (this.mode === 'flight') {
      // no steering tip over the pause, out-of-breath or results panels
      if (s.flights === 0 && !this.modalKind) this.setHint('steer', t(this.input.usedTouch || platform.isTouchDevice ? 'hintSteerTouch' : 'hintSteerDesk'))
      else this.setHint('')
      return
    }
    if (this.modalKind) return this.setHint('')
    if (s.tut <= 1) { this.setHint('place', t('hintPlace')); this.elTray.classList.add('pulse') }
    else if (s.tut === 2) this.setHint('harvest', t('hintHarvest'))
    else if (s.tut === 3) { this.setHint('fly', t('hintFly'), 'wing'); this.elFlyBtn.classList.add('pulse') }
    else if (s.tut === 4 && !s.nest && Object.values(s.inv).reduce((a, b) => a + b, 0) >= 2) { this.setHint('nest', t('hintNest'), 'egg'); this.elNestBtn.classList.add('pulse') }
    else if (s.visitors.length && s.stats.visitors === 0) this.setHint('visitor', t('hintVisitor'), 'heart')
    else this.setHint('')
  }
  private wow(text: string) {
    this.elWow.textContent = text
    this.elWow.classList.remove('on'); void this.elWow.offsetWidth; this.elWow.classList.add('on')
  }
  /** banners: after the tutorial, or from the 3rd flight for players who skip the garden */
  private adsReady() { return this.save.tut >= 4 || this.save.flights >= 2 }
  /** name of the place the flight is in; 'New place!' the first time */
  private placeTitle(id: string) {
    const s = this.save, isNew = !s.scenes.includes(id)
    if (isNew) { s.scenes.push(id); saveManager.touch(); platform.track('scene_seen', { scene: id, n: s.scenes.length }) }
    const sc = sceneById(id)
    const name = h('span', 'pl-name', icon('wing'), h('span', '', sc && sc.id !== sc.sky ? t('scene_' + id) : t('biome_' + id)))
    this.elPlace.replaceChildren(...(isNew && s.flights > 0 ? [h('span', 'pl-new', icon('star'), h('span', '', t('placeNew'))), name] : [name]))
    this.elPlace.classList.remove('on'); void this.elPlace.offsetWidth; this.elPlace.classList.add('on')
  }
  private float(text: string, x: number, y: number) {
    const f = h('div', 'float', icon('drop'), text)
    f.style.left = x + 'px'; f.style.top = y + 'px'
    this.ui.append(f)
    setTimeout(() => f.remove(), 1000)
  }
  private toast(text: string, ic = 'star') {
    const el = h('div', 'toast', icon(ic), h('span', '', text))
    this.elToasts.append(el)
    while (this.elToasts.children.length > 3) this.elToasts.firstElementChild!.remove()
    setTimeout(() => el.classList.add('out'), 2600)
    setTimeout(() => el.remove(), 3100)
  }

  // ------------------------------------------------------------------ modal helpers
  private modal(kind: string, title: string, body: (HTMLElement | null)[], closable = true, onClose?: () => void): HTMLDivElement {
    this.hidePop()
    this.modalKind = kind
    // a panel on the island never sits under the island banner: it goes while the panel is open
    if (this.mode === 'island') this.islandBanner(false); else this.applyAdSpace()
    this.modalTick = null
    const close = () => { this.closeModal(); onClose?.() }
    const card = h('div', 'card ' + kind,
      h('div', 'card-head', HEAD_ICON[kind] ? icon(HEAD_ICON[kind], 'head-ic') : null, h('h2', '', title), closable ? btn('round small', close, icon('close')) : null),
      h('div', 'card-body', ...body),
    )
    this.elModal.replaceChildren(card)
    this.elModal.classList.add('on')
    this.elModal.onclick = (e) => { if (closable && e.target === this.elModal) close() }
    this.refreshHint()
    return card
  }
  private closeModal() {
    this.modalKind = ''; this.modalTick = null
    this.elModal.classList.remove('on')
    this.elModal.replaceChildren()
    this.refreshHint()
    const next = this.queue.shift()
    if (next) setTimeout(next, 120)
    // back to the island with nothing else to show: its banner comes back
    else setTimeout(() => { if (!this.modalKind) this.islandBanner(true) }, 300)
  }
  /** Show a panel now, or after the one already open. */
  private enqueue(fn: () => void) {
    if (this.modalKind) this.queue.push(fn)
    else fn()
  }
  private message(title: string, text: string, then?: () => void) {
    this.modal('msg', title, [h('p', 'big-text', text), btn('primary', () => { this.closeModal(); then?.() }, t('ok'))], true, then)
  }
  private chip(key: string, count = 0, onClick?: () => void, cls = ''): HTMLButtonElement {
    const { sp, mut } = splitKey(key)
    const img = h('img'); img.src = portrait(key); img.alt = sp.name; img.draggable = false
    const b = btn(`chip r-${sp.rarity} ${mut ? 'mut' : ''} ${cls}`, () => onClick?.(), img, h('span', 'chip-name' + (sp.name.length > 10 ? ' long' : ''), sp.name), count > 1 ? h('span', 'chip-n', 'x' + count) : null)
    b.dataset.key = key
    return b
  }
  private adBtn(label: string, placement: string, onReward: () => void): HTMLButtonElement | null {
    if (!platform.isRewardedSupported) return null
    const b = btn('ad', async () => {
      b.disabled = true
      const ok = await platform.rewarded(placement)
      if (ok) { onReward(); platform.track('rewarded_granted', { placement }) }
      else b.disabled = false
    }, icon('video'), h('span', '', label))
    return b
  }
  private sortedInv(): [string, number][] {
    return Object.entries(this.save.inv).sort((a, b) => RARITY_RANK[splitKey(b[0]).sp.rarity] - RARITY_RANK[splitKey(a[0]).sp.rarity] || a[0].localeCompare(b[0]))
  }
  /** Gives drops / an egg and shows it. Returns the reveal callback for eggs. */
  private grantEgg(min: 'uncommon' | 'rare', then?: () => void) {
    const key = hatchEgg(min)
    const isNew = addCloudling(this.save, key)
    this.renderTray()
    this.enqueue(() => this.reveal(key, isNew, then))
  }
  private checkAch() {
    const got = checkAchievements(this.save)
    for (const a of got) {
      this.save.drops += a.reward
      this.toast(t('achDone', { a: t('ach_' + a.id) }) + '  +' + a.reward, 'trophy')
      platform.achievement(a.id)
      platform.track('achievement', { id: a.id })
      if (a.egg) this.grantEgg(a.egg)
    }
    if (got.length) { audio.sfx('levelup'); saveManager.touch() }
  }

  // ------------------------------------------------------------------ weekly sky event
  private eventLeft(): string {
    const sec = Math.max(0, (currentEvent().endsAt - now()) / 1000)
    return sec >= 86400 ? t('daysLeft', { d: Math.floor(sec / 86400), h: Math.floor((sec % 86400) / 3600) }) : fmtTime(sec)
  }
  /** The card that leads to the event panel (sky chooser and Sky Report). */
  private eventCard(): HTMLElement | null {
    const s = this.save
    if (s.flights < 2) return null
    const a = currentEvent(), p = eventProgress(s)
    const b = btn('sky-btn event-card' + (p.done && !p.claimed ? ' ready' : ''), () => { this.closeModal(); this.openEvent() },
      h('span', 'sky-name', t('ev_' + a.ev.id)),
      h('span', 'sky-sub', t(a.ev.special ? 'eventXmas' : 'eventWeek') + ' · ' + t('eventFound', { a: p.caught.length, b: p.total }) + ' · ' + this.eventLeft()),
      h('span', 'ev-faces', ...a.ev.species.map((x) => { const i = h('img', 'ev-face' + (p.caught.includes(x) ? '' : ' unknown')); i.src = portrait(x.id); i.draggable = false; return i })))
    b.style.background = `linear-gradient(135deg, ${a.ev.tint}, #fff6e8)`
    return b
  }
  /** Christmas: a present to open every day of the event (a rare egg on 24 and 25 December) */
  private xmasGiftRow(render: () => void): HTMLElement {
    const s = this.save, today = utcDay(), open = s.xmasGift !== today
    const d = new Date(), big = d.getUTCMonth() === 11 && (d.getUTCDate() === 24 || d.getUTCDate() === 25)
    const drops = 150 + s.level * 15
    return h('div', 'chest-row xmas-gift' + (open ? ' ready' : ' done'), icon('gift', 'chest-ic'),
      h('div', 'm-text', h('span', '', t('xmasGift')), h('span', 'muted', open ? (big ? t('xmasGiftBig', { n: drops }) : t('xmasGiftSub', { n: drops })) : t('xmasGiftDone'))),
      open ? btn('primary small', () => {
        s.xmasGift = today; s.drops += drops; audio.sfx('gift'); this.toast('+' + drops, 'drop')
        platform.track('xmas_gift', { big })
        saveManager.touch(); saveManager.flush()
        if (big) { this.closeModal(); this.grantEgg('rare') } else render()
      }, icon('gift'), h('span', '', t('open'))) : null)
  }
  private openEvent() {
    const s = this.save, a = currentEvent()
    const render = () => {
      const p = eventProgress(s), rw = EVENT_REWARD(s)
      this.modal('event', t('ev_' + a.ev.id), [
        h('p', '', t('evd_' + a.ev.id)),
        h('p', 'muted', t('eventSky', { b: t('biome_' + a.sky.id) }) + ' · ' + this.eventLeft()),
        h('div', 'ev-list', ...a.ev.species.map((x) => {
          const got = p.caught.includes(x)
          const img = h('img', 'ev-big' + (got ? '' : ' unknown')); img.src = portrait(x.id); img.draggable = false
          return h('div', 'ev-cell r-' + x.rarity, img, h('span', 'ev-name', got ? x.name : '???'), h('span', 'muted', t('rar_' + x.rarity)))
        })),
        h('div', 'chest-row' + (p.done && !p.claimed ? ' ready' : p.claimed ? ' done' : ''), icon('gift', 'chest-ic'),
          h('div', 'm-text', h('span', '', t('eventReward')), h('span', 'muted', p.claimed ? t('eventDone') : t('eventRewardSub', { n: rw.drops }))),
          p.done && !p.claimed ? btn('primary small', () => {
            s.evWeek.claimed = true; s.drops += rw.drops; audio.sfx('gift')
            platform.track('event_claimed', { event: a.ev.id })
            saveManager.touch(); saveManager.flush()
            this.closeModal(); this.grantEgg(rw.egg)
          }, icon('gift'), h('span', '', t('open'))) : null),
        a.ev.id === 'christmas' ? this.xmasGiftRow(render) : null,
        h('p', 'muted small', t('eventInfo')),
        s.level >= a.sky.level ? btn('primary', () => { this.closeModal(); this.startFlight(a.sky) }, icon('wing'), h('span', '', t('eventFly', { b: t('biome_' + a.sky.id) }))) : null,
      ])
    }
    render()
  }

  // ------------------------------------------------------------------ flight flow
  private flyPressed() {
    const s = this.save
    const bs = unlockedBiomes(s.level)
    if (s.flights < 2) return this.startFlight(bs[0])
    const c = dailyChallenge()
    // Classic first; the other modes behind "More modes" (few players use them)
    const more = this.moreModes || this.flightMode !== 'classic'
    const modes = h('div', 'modes' + (more ? '' : ' few'), ...MODES.filter((m) => more || m.id === 'classic').map((m) => {
      const open = s.level >= m.level
      const b = btn('mode-btn' + (this.flightMode === m.id ? ' on' : '') + (open ? '' : ' locked'), () => {
        if (!open) { audio.sfx('error'); this.toast(t('locked', { n: m.level }), 'lock'); return }
        this.flightMode = m.id; this.closeModal(); this.flyPressed()
      }, icon(open ? m.icon : 'lock'), h('span', '', t('mode_' + m.id)))
      return b
    }), more ? null : btn('mode-btn more-modes', () => { this.moreModes = true; this.closeModal(); this.flyPressed() }, icon('plus'), h('span', '', t('moreModes'))))
    const mode = this.flightMode
    // Classic: normal, hard or extreme sky (more obstacles, more points, drops and rare Cloudlings)
    const df = DIFFS[this.flightDiff]
    const diffs = mode !== 'classic' ? null : h('div', 'modes diffs', ...DIFFS.map((d, i) => {
      const open = s.level >= d.level
      return btn('mode-btn diff-' + d.id + (this.flightDiff === i ? ' on' : '') + (open ? '' : ' locked'), () => {
        if (!open) { audio.sfx('error'); this.toast(t('locked', { n: d.level }), 'lock'); return }
        this.flightDiff = i; saveManager.touch()
        this.closeModal(); this.flyPressed()
      }, icon(open ? d.icon : 'lock'), h('span', '', t('diff_' + d.id)), i ? h('span', 'diff-x', '×' + d.score) : null)
    }))
    const medals = h('div', 'medals', ...[0, 1, 2].map((i) => h('span', 'medal m' + i + (s.challenge.medals & (1 << i) ? ' on' : ''), icon('medal'))))
    const chal = btn('sky-btn challenge', () => { this.closeModal(); this.startFlight(c.biome, true) },
      h('span', 'sky-name', t('challenge')),
      h('span', 'sky-sub', t('challengeSub', { b: t('biome_' + c.biome.id) }) + (s.challenge.best ? ' · ' + t('best', { n: s.challenge.best }) : '')),
      medals)
    this.modal('sky', t('chooseSky'), [
      this.eventCard(),
      modes,
      h('p', 'mode-desc', t('moded_' + mode)),
      diffs,
      diffs ? h('p', 'mode-desc diff-desc', t('diffd_' + df.id, { s: df.score, d: df.drops, r: df.rare })) : null,
      mode === 'classic' && !this.flightDiff ? chal : null,
      h('p', 'muted small center places-line', icon('wing'), h('span', '', t('placesFound', { a: SCENES.filter((x) => s.scenes.includes(x.id)).length, b: SCENES.length }))),
      h('div', 'sky-list', ...BIOMES.map((b) => {
        const open = bs.includes(b)
        const best = s.bests[bestKeyOf(mode, b.id)]
        const el = btn('sky-btn' + (open ? '' : ' locked'), () => { if (open) { this.closeModal(); this.startFlight(b) } },
          h('span', 'sky-name', t('biome_' + b.id)),
          h('span', 'sky-sub', open ? b.elements.map((e) => t('el_' + e)).join(' + ') + (best ? ' · ' + (mode === 'endless' ? t('bestDist', { n: best }) : t('best', { n: best })) : '') + ' · ' + t('placesSky', { a: scenesOf(b.id).filter((x) => s.scenes.includes(x.id)).length, b: scenesOf(b.id).length }) : t('locked', { n: b.level })),
          h('span', 'sky-feat', t('feat_' + b.id)),
          open ? icon('wing') : icon('lock'))
        el.style.background = `linear-gradient(135deg, ${b.sky}, ${b.sea})`
        return el
      })),
    ])
  }
  private startFlight(biome: Biome, challenge = false) {
    const s = this.save, b = bulletin()
    this.flightDouble = false; this.flightEgg = false
    this.challengeRun = challenge
    this.closeModal()
    const c = dailyChallenge()
    if (challenge) {
      s.challenge.tries++
      // same sky, same rules for everybody: no upgrades, no weather
      this.flight.start({
        biome: c.biome, otherBiomes: [], tutorial: false, inSeason: b.inSeason, rare: b.rare, goal: c.goal,
        maxEnergy: 100, magnet: 1.7, dashCooldown: 5, lowQuality: this.lowQ, seed: c.seed,
      })
    } else {
      const ae = currentEvent(), evOn = s.flights >= 2, evSky = evOn && biome.id === ae.sky.id
      this.flight.start({
        biome: evSky ? tintedSky(ae) : biome, otherBiomes: unlockedBiomes(s.level).filter((x) => x.id !== biome.id),
        event: evOn ? ae.ev.species : undefined, eventBoost: evSky ? 1.6 : 1,
        tutorial: s.flights === 0, guaranteed: s.flights === 1 ? 'sunny' : undefined,
        inSeason: s.flights < 2 ? [] : b.inSeason, rare: b.rare,
        goal: 1300 + 120 * Math.min(s.flights, 14),
        maxEnergy: 100 + 15 * s.up.energy, magnet: 1.7 + 0.22 * s.up.magnet, dashCooldown: (5 - 0.35 * s.up.dash) * (this.weather.id === 'breezy' ? 0.75 : 1),
        lowQuality: this.lowQ, weather: s.flights === 0 ? undefined : this.weather, mode: s.flights < 2 ? 'classic' : this.flightMode,
        starScale: 1 + 0.03 * (s.up.energy + s.up.magnet + s.up.dash),
        flockEase: Math.max(0, 1 - s.stats.flock / 5),
        ease: s.flights < 3 ? 1 : s.flights < 6 ? 0.5 : 0,
        weatherSpecies: s.level >= WEATHER_CL_LEVEL ? weatherSpecies(this.weather.id) : undefined,
        guardian: s.level >= GUARDIAN_LEVEL && this.flightMode !== 'zen' ? guardianOf(biome.id)?.id : undefined, guardianChance: GUARDIAN_CHANCE,
        diff: s.flights >= 2 && this.flightMode === 'classic' && s.level >= DIFFS[this.flightDiff].level ? this.flightDiff : 0,
      })
    }
    this.setMode('flight')
    platform.message('level_started', challenge ? 'challenge' : biome.id)
    platform.track('mode_started', { mode: challenge ? 'challenge' : this.flight.mode, biome: biome.id, diff: challenge ? 'normal' : this.flight.df.id })
  }
  private pause(on: boolean) {
    if (!on) { this.userPaused = false; this.closeModal(); platform.message('level_resumed'); this.applyAdSpace(); return }
    // only while actually flying: during landing, "out of breath" or the results the pause card would replace them
    if (this.flight.state !== 'fly' || this.userPaused) return
    this.userPaused = true
    platform.message('level_paused')
    this.input.reset()
    this.applyAdSpace()
    this.modal('pause', t('paused'), [
      ...this.settingsRows(),
      btn('primary', () => this.pause(false), icon('play'), h('span', '', t('resume'))),
      this.save.flights > 0 ? btn('ghost', () => { this.userPaused = false; this.flight.giveUp(); this.showResults() }, icon('home'), h('span', '', t('endFlight'))) : null,
    ], true, () => { this.userPaused = false; platform.message('level_resumed'); this.applyAdSpace() })
  }
  private onDown() {
    const ad = !this.flight.revived && !this.challengeRun ? this.adBtn(t('adRevive'), 'revive', () => { platform.hideBanners(); this.closeModal(); this.applyAdSpace(); this.flight.revive() }) : null
    if (!ad) return this.showResults()
    // opt-in continue, offered once per flight; declining is always possible
    this.modal('down', t('outOfBreath'), [ad, btn('ghost', () => this.showResults(), icon('home'), h('span', '', t('landNow')))], false)
    // small banner beside the second-chance card (not in the tutorial)
    if (this.adsReady()) platform.showBanners('revive')
    this.applyAdSpace()
  }
  private showResults() {
    const r = this.flight.result
    const s = this.save
    this.flight.giveUp()
    const mode = this.challengeRun ? 'classic' : r.mode
    const rescue = mode === 'flock' ? r.delivered * 8 : 0
    // a finished rush (the clock ran out) pays like a landing
    const base = Math.round(r.drops * (r.landed || mode === 'rush' ? 1.5 : 1)) + rescue
    const dropsEl = h('span', 'big-num', String(base))
    const keys = Object.entries(r.caught)
    const bestKey = this.challengeRun ? 'challenge' : bestKeyOf(mode, r.biome)
    // Endless Sky keeps the best distance, the other modes the best score
    const measure = mode === 'endless' ? Math.round(r.distance) : r.score
    const prevBest = this.challengeRun ? s.challenge.best : s.bests[bestKey] || 0
    const newBest = mode !== 'zen' && measure > prevBest && s.flights > 0
    const scoreEl = h('span', 'score-num', '0')
    const stars = h('div', 'stars', ...[0, 1, 2].map((i) => h('span', 'st' + (i < r.stars ? ' on' : ''), icon('star'))))
    stars.style.setProperty('--n', String(r.stars))
    const lines = starLine((this.challengeRun ? dailyChallenge().goal : this.flightGoal()) * (BIOMES.find((b) => b.id === r.biome)?.goal ?? 1) * (BIOMES.find((b) => b.id === r.biome)?.stars ?? 1))
    const medalsGot = this.challengeRun ? earnMedals(s, r.score) : []
    const ad = base > 0 && !this.challengeRun ? this.adBtn(t('adDouble'), 'double_drops', () => { this.flightDouble = true; dropsEl.textContent = String(base * 2); ad?.remove() }) : null
    // Hard and Extreme landings: watch an ad for a rare egg
    const egg = r.landed && !this.challengeRun && this.flight.df.id !== 'normal'
      ? this.adBtn(t('adRareEgg'), 'rare_egg', () => { this.flightEgg = true; egg?.remove(); this.toast(t('rareEggWon'), 'egg') }) : null
    const first = s.flights === 0
    const title = mode === 'rush' ? 'timeUp' : mode === 'zen' ? 'calmDone' : mode === 'flock' && r.landed ? 'flockHome' : r.landed ? 'flightDone' : 'outOfBreath'
    const own = this.flight.starLines()
    const next = first || r.stars >= 3 ? null
      : mode === 'endless' ? t('nextStarDist', { n: own[r.stars] })
      : mode === 'flock' ? (r.landed ? t('nextStarFlock', { n: FLOCK_SIZE }) : null)
      : mode === 'zen' ? (r.landed ? t('nextStarZen', { n: ZEN_GOAL[r.stars - 1] ?? ZEN_GOAL[1] }) : null)
      : r.landed ? t('nextStar', { n: (this.challengeRun ? lines : own)[r.stars - 1] ?? own[1] }) : null
    this.modal('results', t(title), [
      h('div', 'res-a',
        first ? null : stars,
        first || mode === 'zen' ? null : h('div', 'score-row', scoreEl, newBest ? h('span', 'tag new', t('newBest')) : null),
        this.flight.df.id !== 'normal' && !this.challengeRun ? h('div', 'mode-line diff-line diff-' + this.flight.df.id, icon(this.flight.df.icon), t('diffTag', { d: t('diff_' + this.flight.df.id), n: this.flight.df.score })) : null,
        mode === 'endless' ? h('div', 'mode-line', icon('wind'), t('distance', { n: Math.round(r.distance) }), prevBest && !newBest ? h('span', 'muted', ' · ' + t('bestDist', { n: prevBest })) : null) : null,
        mode === 'zen' ? h('div', 'mode-line', icon('cloud'), t('zenGathered', { n: r.score })) : null,
        mode === 'flock' ? h('div', 'mode-line', icon('cloud'), t('flockSaved', { a: r.delivered, b: FLOCK_SIZE }), rescue ? h('span', 'tag', t('flockBonus', { n: rescue })) : null) : null,
        next ? h('p', 'muted center', next) : null,
        h('div', 'res-grid',
          h('div', 'res-cell', icon('drop'), dropsEl, r.landed && mode !== 'rush' ? h('span', 'tag', t('landBonus')) : null),
          h('div', 'res-cell', icon('bolt'), h('span', 'mid-num', String(r.bestCombo)), h('span', 'muted', t('bestCombo'))),
          h('div', 'res-cell', icon('wind'), h('span', 'mid-num', String(r.nearMiss)), h('span', 'muted', t('nearMisses'))),
        ),
        medalsGot.length ? h('div', 'medals big', ...medalsGot.map((i) => h('span', 'medal on m' + i, icon('medal'), h('span', '', t('medal' + i))))) : null,
      ),
      h('div', 'res-b',
        h('div', 'res-label', t('caught')),
        keys.length ? h('div', 'chips', ...keys.map(([k, n]) => this.chip(k, n, undefined, s.album[splitKey(k).sp.id]?.includes(splitKey(k).mut) ? '' : 'new'))) : h('p', 'muted center', '-'),
        ad,
        egg,
        newBest && !first ? this.shareBtn('record', { title: t('shareRecord'), line: t('mode_' + mode) + ' · ' + t('biome_' + r.biome) + ' · ' + (mode === 'endless' ? t('distance', { n: Math.round(r.distance) }) : String(r.score)), footer: 'Cloudlings: Sky Shepherd', sky: BIOMES.find((b) => b.id === r.biome)?.sky }, 'record') : null,
        btn('primary', () => this.backToIsland(r, base * (this.flightDouble ? 2 : 1), medalsGot, newBest ? measure : 0), icon('home'), h('span', '', t('backIsland'))),
      ),
    ], false)
    // small banner beside the results (not in the tutorial); back on the island the island banner takes over
    if (this.adsReady()) platform.showBanners('results')
    this.applyAdSpace()
    // count the score up, then pop the stars
    const t0 = performance.now()
    this.modalTick = () => {
      const k = Math.min(1, (performance.now() - t0) / 900)
      scoreEl.textContent = String(Math.round(r.score * (1 - Math.pow(1 - k, 3))))
      if (k >= 1 && !stars.classList.contains('go')) { stars.classList.add('go'); if (r.stars) audio.sfx(r.stars === 3 ? 'levelup' : 'land') }
    }
    platform.track('flight_end', { mode, biome: r.biome, challenge: this.challengeRun, diff: this.flight.df.id, distance: Math.round(r.distance), delivered: r.delivered, landed: r.landed, stars: r.stars, score: r.score, caught: keys.reduce((a, [, n]) => a + n, 0), combo: r.bestCombo, flight: s.flights })
  }
  private flightGoal() { return 1300 + 120 * Math.min(this.save.flights, 14) }
  private backToIsland(r: FlightResult, drops: number, medals: number[], best: number) {
    const newBest = best > 0
    const s = this.save
    let total = 0
    for (const [k, n] of Object.entries(r.caught)) {
      addCloudling(s, k, n); total += n
      for (const el of new Set(splitKey(k).sp.el)) missionProgress(s, 'catch', n, el)
    }
    s.drops += drops
    const fresh = noteEventCatch(s, Object.keys(r.caught))
    s.stats.evCaught += fresh.length
    if (fresh.length) this.toast(t('eventCaught', { n: eventProgress(s).caught.length, b: eventProgress(s).total }), 'star')
    missionProgress(s, 'fly', Math.round(r.distance)); missionProgress(s, 'drops', r.dropCount); missionProgress(s, 'stars', r.stars)
    const wasTutorial = s.flights === 0
    s.flights++
    s.best = Math.max(s.best, total)
    s.stats.caught += total; s.stats.golden += r.golden; s.stats.combo = Math.max(s.stats.combo, r.bestCombo)
    if (r.stars === 3) s.stats.stars3++
    if (r.mode === 'flock' && !this.challengeRun) s.stats.flock++
    if (r.landed && !this.challengeRun && this.flight.df.id !== 'normal') s.stats.hard++
    if (this.challengeRun) {
      for (const i of medals) {
        const rw = MEDAL_REWARD[i]
        s.drops += rw.drops; s.stats.medals++
        if (i === 2) s.stats.gold++
        if ('egg' in rw && rw.egg) this.grantEgg(rw.egg)
      }
    } else if (newBest) s.bests[bestKeyOf(r.mode, r.biome)] = best
    if (!this.challengeRun && r.mode !== 'classic') s.bests[bestKeyOf(r.mode, r.biome)] = s.bests[bestKeyOf(r.mode, r.biome)] || 0
    // remember every sky visited (also through sky gates)
    if (!this.challengeRun) for (const id of this.flight.visited) s.bests[id] = s.bests[id] || 0
    // leaderboards: one per mode, sent when the player beats their own best in that mode
    if (!this.challengeRun && LB_OF[r.mode]) {
      const lb = LB_OF[r.mode], val = r.mode === 'endless' ? Math.round(r.distance) : r.score
      if (val > (s.lbBest[lb] ?? 0)) { s.lbBest[lb] = val; platform.submitScore(val, lb) }
    }
    if (s.tut === 0) s.tut = 1
    if (s.tut === 3 && s.flights >= 2) s.tut = 4
    // players who keep flying without ever planting still get the full game after a few flights
    if (s.tut < 4 && s.flights >= 4) { s.tut = 4; platform.track('tutorial_step', { step: 5 }) }
    if (wasTutorial) platform.track('tutorial_step', { step: 2 })
    platform.message(r.landed ? 'level_completed' : 'level_failed', this.challengeRun ? 'challenge' : r.biome)
    this.closeModal()
    this.setMode('island')
    if (this.flightEgg) { this.flightEgg = false; this.grantEgg('rare') }
    this.addXp(4 + r.stars * 4)
    this.checkAch()
    saveManager.touch(); saveManager.flush()
    // natural pause: Bridge decides whether an ad is really shown
    platform.interstitial('back_to_island')
    if (this.pendingLogin && s.tut >= 4) { const pl = this.pendingLogin; this.enqueue(() => this.openLogin(pl)) }
  }

  // ------------------------------------------------------------------ island actions
  private renderTray() {
    const inv = this.sortedInv()
    this.elBottom.dataset.label = t('trayLabel', { n: inv.reduce((a, [, n]) => a + n, 0) })
    this.elTray.replaceChildren(...(inv.length ? inv.map(([k, n]) => this.trayChip(k, n)) : [h('span', 'tray-empty', t('trayEmpty'))]))
  }
  private trayChip(key: string, n: number): HTMLButtonElement {
    const c = this.chip(key, n, undefined, this.selected === key ? 'sel' : '')
    c.addEventListener('pointerdown', (e) => {
      // the island must not rotate under the finger while a Cloudling is being dragged
      this.island.holdStill(true)
      this.selected = key
      this.elTray.querySelectorAll('.chip').forEach((x) => x.classList.toggle('sel', (x as HTMLElement).dataset.key === key))
      const ghost = h('img', 'drag-ghost'); ghost.src = portrait(key)
      let moved = false
      const sx = e.clientX, sy = e.clientY
      // with a finger the browser must not take the gesture (chips have touch-action: none): a sideways swipe
      // inside the tray scrolls it, anything else (or leaving the tray upwards) drags the Cloudling
      const tray = this.elTray, scroll0 = tray.scrollLeft, trayTop = tray.getBoundingClientRect().top
      let scrolling = false
      const move = (m: PointerEvent) => {
        const dx = m.clientX - sx, dy = m.clientY - sy
        if (!moved && !scrolling && Math.hypot(dx, dy) > 10) {
          if (m.pointerType !== 'mouse' && Math.abs(dx) > Math.abs(dy) * 1.2 && m.clientY > trayTop && tray.scrollWidth > tray.clientWidth + 4) scrolling = true
          else { moved = true; this.ui.append(ghost) }
        }
        if (scrolling) {
          if (m.clientY < trayTop - 20) { scrolling = false; moved = true; this.ui.append(ghost) }
          else { tray.scrollLeft = scroll0 - dx; return }
        }
        if (!moved) return
        ghost.style.left = m.clientX + 'px'; ghost.style.top = m.clientY + 'px'
      }
      const up = (m: PointerEvent) => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up)
        ghost.remove()
        this.island.holdStill(false)
        if (m.type === 'pointercancel') return
        // first garden: a simple tap on a Cloudling plants it in the first free bed
        if (!moved) {
          const free = this.save.plots.findIndex((x) => !x.cloud)
          if (this.save.tut <= 1 && free >= 0) this.place(key, free)
          return
        }
        const i = this.island.plotAt(m.clientX, m.clientY)
        if (i >= 0) this.place(key, i)
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
    })
    return c
  }
  private place(key: string, i: number) {
    const s = this.save, p = s.plots[i]
    if (!p || !s.inv[key]) return
    if (p.cloud) addCloudling(s, p.cloud)
    removeCloudling(s, key)
    p.cloud = key; p.progress = 0
    if (!s.inv[key]) this.selected = null
    const hadRainbow = this.island.bonus > 1
    this.island.sync(); this.renderTray()
    audio.sfx('place')
    if (s.tut <= 1) { s.tut = 2; platform.track('tutorial_step', { step: 3 }) }
    if (!hadRainbow && this.island.bonus > 1) this.wow(t('rainbow'))
    saveManager.touch()
    this.refreshHint()
  }
  private plotTap(i: number, ready: boolean) {
    const s = this.save, p = s.plots[i]
    if (ready && p.cloud) {
      const def = plantFor(p.cloud)
      p.progress = 0
      s.drops += def.yield
      s.stats.harvests++
      missionProgress(s, 'harvest', 1)
      // away from Meadow Isle a plant can hide one of the island's own Cloudlings
      if (s.isle !== 'meadow') {
        s.stats.isleHarv++
        const found = isleFind(s, s.isle, p.cloud)
        if (found) {
          s.stats.isleFinds++
          const isNew = addCloudling(s, found)
          this.renderTray()
          audio.sfx('wow')
          this.enqueue(() => this.reveal(found, isNew))
          platform.track('isle_find', { isle: s.isle, id: splitKey(found).sp.id })
        }
      }
      const pos = this.island.plotScreen(i)
      this.island.harvestFx(i)
      this.float('+' + def.yield, pos.x, pos.y)
      audio.sfx('harvest')
      if (s.tut === 2) { s.tut = 3; platform.track('tutorial_step', { step: 4 }) }
      this.addXp(def.xp)
      this.checkAch()
      saveManager.touch()
      this.refreshHint()
      return
    }
    if (this.selected && s.inv[this.selected] && !p.cloud) return this.place(this.selected, i)
    if (p.cloud) { this.popPlot === i ? this.hidePop() : this.showPop(i) } else this.hidePop()
  }
  private showPop(i: number) {
    const p = this.save.plots[i]
    if (!p.cloud || this.island.isReady(i)) return this.hidePop()
    const pos = this.island.plotScreen(i, 3.4)
    if (this.popPlot !== i) {
      this.popPlot = i
      const el = splitKey(p.cloud).sp.el[0]
      const boosted = this.weather.el === el
      this.elPop.replaceChildren(...([
        h('div', 'pop-name', splitKey(p.cloud).sp.name + ' · ' + t('plant_' + plantFor(p.cloud).id)),
        h('div', 'pop-time'),
        boosted ? h('div', 'pop-boost', icon(WEATHER_ICON[this.weather.id]), t('boosted')) : null,
        btn('ghost small', () => { const k = p.cloud!; p.cloud = null; p.progress = 0; addCloudling(this.save, k); this.island.sync(); this.renderTray(); this.hidePop(); saveManager.touch() }, t('takeBack')),
      ] as (HTMLElement | null)[]).filter((x): x is HTMLElement => !!x))
      this.elPop.style.display = 'flex'
    }
    this.elPop.style.left = pos.x + 'px'; this.elPop.style.top = pos.y + 'px'
    ;(this.elPop.children[1] as HTMLElement).textContent = t('plotGrowing', { t: fmtTime(this.island.remaining(i)) })
  }
  private hidePop() { this.popPlot = -1; if (this.elPop) this.elPop.style.display = 'none' }
  private addXp(n: number) {
    const s = this.save
    s.xp += n
    while (s.xp >= xpNeed(s.level)) {
      s.xp -= xpNeed(s.level); s.level++
      const bonus = 20 * s.level
      s.drops += bonus
      const biome = BIOMES.find((b) => b.level === s.level)
      const decor = DECOR.filter((d) => d.level === s.level)
      audio.sfx('levelup')
      platform.track('level_up', { level: s.level })
      const lvl = s.level
      this.enqueue(() => this.message(t('levelUp', { n: lvl }),
        [biome ? t('biomeUnlocked', { b: t('biome_' + biome.id) }) : '', decor.length ? t('decorUnlocked', { d: decor.map((d) => t('decor_' + d.id)).join(', ') }) : '', '+' + bonus + ' ' + t('dropsWord')].filter(Boolean).join(' ')))
    }
  }

  // ------------------------------------------------------------------ return loop: visitors, balloon, weather, away summary
  private greet(i: number) {
    const s = this.save, v = s.visitors[i]
    if (!v) return
    const gift = greetGift(s)
    const { sp, mut } = splitKey(v.key)
    const img = h('img', 'reveal-img'); img.src = portrait(v.key)
    const giftEl = h('span', 'big-num', '+' + gift)
    let mult = 1, done = false
    const ad = this.adBtn(t('adGift'), 'greet_extra', () => { mult = 3; giftEl.textContent = '+' + gift * 3; ad?.remove() })
    const welcome = (closed = false) => {
      if (done) return
      done = true
      // by identity: a visitor who left while the card was open shifts the others in the list
      const at = s.visitors.indexOf(v)
      if (at >= 0) s.visitors.splice(at, 1)
      addCloudling(s, v.key)
      s.drops += gift * mult
      s.stats.visitors++
      missionProgress(s, 'visitor', 1)
      audio.sfx('hatch')
      this.island.sync(); this.renderTray()
      if (!closed) this.closeModal()
      if (closed) this.toast('+' + gift * mult, 'drop')
      this.checkAch()
      saveManager.touch(); saveManager.flush()
      platform.track('visitor_greeted', { rarity: sp.rarity })
    }
    this.modal('reveal', t('visitorTitle'), [
      img,
      h('p', 'big-text', t('visitorSays', { n: sp.name })),
      h('div', 'tags', h('span', 'tag r-' + sp.rarity, t('rar_' + sp.rarity)), mut ? h('span', 'tag mut', t('mut_' + mut)) : null, s.album[sp.id]?.includes(mut) ? null : h('span', 'tag new', t('newSpecies'))),
      h('div', 'res-row', icon('drop'), giftEl),
      ad,
      btn('primary', () => welcome(), icon('heart'), h('span', '', t('welcome'))),
    // after an ad the reward is never lost: closing the card welcomes the visitor too
    ], true, () => { if (mult > 1) welcome(true) })
  }
  private openBalloon() {
    const s = this.save
    if (!balloonReady(s)) return
    const rw = balloonReward(s)
    let mult = 1, done = false
    const dropsEl = h('span', 'big-num', '+' + rw.drops)
    const ad = this.adBtn(t('adDoubleGift'), 'double_gift', () => { mult = 2; dropsEl.textContent = '+' + rw.drops * 2; ad?.remove() })
    const collect = (closed = false) => {
      if (done) return
      done = true
      if (!balloonReady(s)) { if (!closed) this.closeModal(); return }
      s.drops += rw.drops * mult
      s.balloonAt = now() + BALLOON_MS
      this.island.balloon.visible = false
      audio.sfx('gift')
      if (!closed) this.closeModal()
      this.toast('+' + rw.drops * mult, 'drop')
      if (rw.egg) this.grantEgg('uncommon')
      saveManager.touch(); saveManager.flush()
      this.toast(t('giftIn', { t: fmtTime(BALLOON_MS / 1000) }), 'gift')
      platform.track('balloon_claimed', { doubled: mult > 1 })
    }
    this.modal('balloon', t('balloonTitle'), [
      h('div', 'egg-big ready', icon('gift')),
      h('p', 'big-text', t('balloonText')),
      h('div', 'res-row', icon('drop'), dropsEl, rw.egg ? h('span', 'tag mut', icon('egg'), t('egg')) : null),
      ad,
      btn('primary', () => collect(), icon('gift'), h('span', '', t('collect'))),
    // after an ad the gift is never lost: closing the card collects it too
    ], true, () => { if (mult > 1) collect(true) })
  }
  private openWeather() {
    const cw = currentWeather()
    const fx = (w: Weather) => {
      const out: string[] = []
      if (w.el) out.push(t('fxEl', { el: t('el_' + w.el) }))
      if (w.growth > 1) out.push(t('fxGrowth', { n: Math.round((w.growth - 1) * 100) }))
      if (w.mut > 1) out.push(t('fxMut', { n: w.mut }) + (w.favour ? ' (' + t('mut_' + w.favour) + ')' : ''))
      if (w.drops > 1) out.push(t('fxDrops', { n: Math.round((w.drops - 1) * 100) }))
      if (w.rare > 1) out.push(t('fxRare'))
      if (w.id === 'breezy') out.push(t('fxDash'))
      const wc = weatherSpecies(w.id)
      if (wc && this.save.level >= WEATHER_CL_LEVEL) out.push(t('fxCloud', { n: this.save.album[wc.id] ? wc.name : '???' }))
      return out.length ? out : [t('fxNone')]
    }
    const row = (w: Weather, when: string, now_ = false) => h('div', 'w-row' + (now_ ? ' now' : '') + (w.special ? ' special' : ''),
      h('span', 'w-big', icon(WEATHER_ICON[w.id])),
      h('div', 'm-text', h('span', '', t('w_' + w.id)), h('span', 'muted', fx(w).join(' · '))),
      h('span', 'w-when', when))
    const timer = h('span', '')
    this.modal('weather', t('weatherTitle'), [
      h('p', 'muted center', t('weatherShared')),
      row(cw.w, '', true),
      h('div', 'w-ends', t('endsIn'), ' ', timer),
      h('h3', '', t('forecast')),
      ...forecast(4).map((f) => row(f.w, clock(f.startsIn))),
    ])
    this.modalTick = () => { timer.textContent = fmtTime(currentWeather().endsIn) }
  }
  private openAway(sec: number, arrived: number) {
    const s = this.save
    const ready = ownedIsles(s).reduce((a, x) => a + readyOn(s.isles[x.id]), 0)
    const items: HTMLElement[] = []
    const row = (ic: string, text: string) => items.push(h('div', 'away-row', icon(ic), h('span', '', text)))
    row('clock', t('awayFor', { t: fmtTime(Math.min(sec, 99 * 3600)) }))
    if (ready) row('drop', t('offline', { n: ready }))
    if (arrived || s.visitors.length) row('heart', t('awayVisitors', { n: s.visitors.length }))
    if (s.nest && s.nest.remaining <= 0) row('egg', t('nestReady'))
    if (balloonReady(s)) row('gift', t('giftReady'))
    const w = currentWeather().w
    row(WEATHER_ICON[w.id], t('weatherNow', { w: t('w_' + w.id) }))
    this.modal('away', t('welcomeBack'), [h('div', 'away', ...items), btn('primary', () => this.closeModal(), t('ok'))])
  }

  // ------------------------------------------------------------------ panels
  private openAlbum(scroll = -1) {
    const s = this.save
    let body: HTMLElement | null = null
    const known = [...COLLECTION, ...EVENT_SPECIES, ...ISLE_SPECIES, ...JOURNAL_SPECIES].filter((x) => s.album[x.id]).map((x) => x.id)
    const found = COLLECTION.filter((x) => s.album[x.id]).length
    const extras = Object.entries(s.inv).filter(([, n]) => n > KEEP)
    const extraValue = extras.reduce((a, [k, n]) => a + (n - KEEP) * releaseValue(k), 0)
    const release = extras.length ? btn('ghost', () => {
      for (const [k] of extras) s.inv[k] = KEEP
      s.drops += extraValue; audio.sfx('gift'); this.renderTray(); saveManager.touch(); saveManager.flush()
      this.closeModal(); this.toast(t('released', { n: extraValue }), 'heart')
      platform.track('released', { drops: extraValue })
    }, icon('heart'), h('span', '', t('releaseBtn', { k: KEEP })), icon('drop'), h('span', '', '+' + extraValue)) : null
    const cell = (sp: typeof SPECIES[number]) => {
      const seen = s.album[sp.id]
      if (!seen) return h('div', `cell unknown r-${sp.rarity}`, icon('cloud'), h('span', 'chip-name', '???'),
        h('span', 'rar', sp.weather ? t('w_' + sp.weather) : sp.guardian ? t('biome_' + sp.guardian) : sp.event ? t('ev_' + sp.event) : sp.isle ? t('rar_' + sp.rarity) : sp.journal ? t('journalVol', { n: sp.journal }) : sp.rarity === 'common' || sp.rarity === 'legendary' ? t('rar_' + sp.rarity) : sp.el.map((e) => t('el_' + e)).join(' + ')))
      const img = h('img'); img.src = portrait(seen.includes('') ? sp.id : `${sp.id}:${seen[0]}`); img.draggable = false
      return btn(`cell r-${sp.rarity}`, () => this.openLore(sp.id, known, body?.scrollTop ?? 0), img, h('span', 'chip-name', sp.name),
        h('span', 'rar', sp.event ? t('ev_' + sp.event) : sp.el[0] === sp.el[1] ? t('el_' + sp.el[0]) : sp.el.map((e) => t('el_' + e)).join(' + ')),
        h('div', 'pips', ...MUTATIONS.map((m) => { const p = h('i', 'pip m-' + m + (seen.includes(m) ? ' on' : '')); p.title = t('mut_' + m); return p })))
    }
    // collection milestones: every 15 forms (species x mutation) pay a reward
    const forms = formsCount(s), k = s.formsClaimed, next = (k + 1) * FORM_STEP, rw = formReward(k)
    const formsRow = h('div', 'chest-row forms' + (formsClaimable(s) ? ' ready' : ''), icon('book', 'chest-ic'),
      h('div', 'm-text', h('span', '', t('formsTitle', { a: forms, b: FORMS_TOTAL })),
        h('span', 'muted', next > FORMS_TOTAL ? t('formsAll') : t('formsNext', { n: next, d: rw.drops }) + (rw.egg ? ' + ' + t('rareEgg') : ''))),
      formsClaimable(s) ? btn('primary small', () => {
        s.formsClaimed++; s.drops += rw.drops; audio.sfx('gift')
        platform.track('forms_milestone', { n: s.formsClaimed })
        saveManager.touch(); saveManager.flush()
        this.closeModal()
        if (rw.egg) this.grantEgg('rare', () => this.openAlbum()); else { this.toast('+' + rw.drops, 'drop'); this.openAlbum() }
      }, icon('gift'), h('span', '', '+' + rw.drops)) : null)
    const card = this.modal('album', t('album'), [
      formsRow,
      known.length ? h('p', 'lore-hint', icon('book'), h('span', '', t('loreTap'))) : null,
      h('p', 'muted', t('discovered', { a: found, b: COLLECTION.length })),
      h('div', 'bar thin album-bar', (() => { const f = h('div', 'bar-fill prog'); f.style.transform = `scaleX(${found / COLLECTION.length})`; return f })()),
      h('div', 'album-grid', ...SPECIES.map(cell)),
      h('h3', '', t('albumWeather') + ` ${WEATHER_SPECIES.filter((x) => s.album[x.id]).length} / ${WEATHER_SPECIES.length}`),
      h('p', 'muted small', t('albumWeatherInfo', { n: WEATHER_CL_LEVEL })),
      h('div', 'album-grid', ...WEATHER_SPECIES.map(cell)),
      h('h3', '', t('albumGuardians') + ` ${GUARDIAN_SPECIES.filter((x) => s.album[x.id]).length} / ${GUARDIAN_SPECIES.length}`),
      h('p', 'muted small', t('albumGuardiansInfo', { n: GUARDIAN_LEVEL, c: GUARDIAN_COMBO })),
      h('div', 'album-grid', ...GUARDIAN_SPECIES.map(cell)),
      h('h3', '', t('albumEvents') + ` ${EVENT_SPECIES.filter((x) => s.album[x.id]).length} / ${EVENT_SPECIES.length}`),
      h('p', 'muted small', t('albumEventsInfo')),
      h('div', 'album-grid', ...EVENT_SPECIES.map(cell)),
      h('h3', '', t('albumIsles') + ` ${ISLE_SPECIES.filter((x) => s.album[x.id]).length} / ${ISLE_SPECIES.length}`),
      h('p', 'muted small', t('albumIslesInfo')),
      ...ISLES.filter((x) => isleSpecies(x.id).length).map((x) => h('div', 'album-isle',
        h('div', 'album-isle-name', icon('island'), h('span', '', t('isle_' + x.id))),
        h('div', 'album-grid', ...isleSpecies(x.id).map(cell)))),
      h('h3', '', t('albumJournal') + ` ${JOURNAL_SPECIES.filter((x) => s.album[x.id]).length} / ${JOURNAL_SPECIES.length}`),
      h('p', 'muted small', t('albumJournalInfo')),
      h('div', 'album-grid', ...JOURNAL_SPECIES.map(cell)),
      release,
      h('h3', '', t('trophies') + ` ${s.ach.length} / ${ACHIEVEMENTS.length}`),
      h('div', 'trophies', ...ACHIEVEMENTS.map((a) => h('div', 'trophy' + (s.ach.includes(a.id) ? ' on' : ''), icon('trophy'), h('div', 'm-text', h('span', '', t('ach_' + a.id)), h('span', 'muted', t('achd_' + a.id))), h('span', 'rw', icon('drop'), String(a.reward))))),
    ])
    body = card.querySelector('.card-body')
    if (scroll >= 0 && body) body.scrollTop = scroll
    else platform.interstitial('album_open')
    void loadLore()
  }

  /** The card of one Cloudling: its story, character, habits and where to find it. */
  private async openLore(id: string, list: string[], albumScroll: number, form?: string) {
    await loadLore()
    const s = this.save, sp = byId.get(id)!
    const seen = s.album[id] ?? []
    const mut = form ?? (seen.includes('') ? '' : seen[0] ?? '')
    const key = mut ? `${id}:${mut}` : id
    const lore = loreOf(id)
    // size and weight are fixed per species (giants are twice as big)
    let hsh = 0
    for (const c of id) hsh = (hsh * 31 + c.charCodeAt(0)) >>> 0
    const rk = RARITY_RANK[sp.rarity]
    const height = Math.round((22 + (hsh % 23) + rk * 9) * (mut === 'giant' ? 2 : 1))
    const weight = Math.round((height * (3 + ((hsh >> 5) % 5)) / 4) * (mut === 'giant' ? 3 : 1))
    const els = [...new Set(sp.el)]
    const ev = sp.event ? EVENTS.find((e) => e.id === sp.event) : undefined
    const home = sp.guardian ? t('biome_' + sp.guardian) : sp.weather ? t('loreHomeAll') : sp.isle ? t('isle_' + sp.isle) : sp.journal ? t('journal') : ev ? t('biome_' + ev.sky) : BIOMES.filter((b) => els.some((e) => b.elements.includes(e))).map((b) => t('biome_' + b.id)).join(', ') || '-'
    const how = sp.weather ? t('loreHowWeather', { w: t('w_' + sp.weather) }) : sp.guardian ? t('loreHowGuardian', { c: GUARDIAN_COMBO, b: t('biome_' + sp.guardian) })
      : sp.isle ? t('loreHowIsle', { i: t('isle_' + sp.isle) }) : sp.journal ? t('loreHowJournal', { n: sp.journal })
      : ev ? t('loreHowEvent', { e: t('ev_' + ev.id) })
      : sp.rarity === 'common' ? t('loreHowFly')
      : sp.rarity === 'legendary' ? t('loreHowLegend')
      : t('loreHowFuse', { a: t('el_' + sp.el[0]), b: t('el_' + sp.el[1]) })
    const owned = Object.entries(s.inv).filter(([k]) => splitKey(k).sp.id === id).reduce((a, [, n]) => a + n, 0)
      + Object.values(s.isles).flat().filter((p) => p.cloud && splitKey(p.cloud).sp.id === id).length
    const idx = list.indexOf(id)
    const go = (d: number) => { const n = list[(idx + d + list.length) % list.length]; this.openLore(n, list, albumScroll) }
    const img = h('img', 'lore-img'); img.src = portrait(key); img.draggable = false
    const hero = h('div', 'lore-hero', list.length > 1 ? btn('round small lore-nav', () => go(-1), icon('left')) : null, h('div', 'shine', img), list.length > 1 ? btn('round small lore-nav', () => go(1), icon('right')) : null)
    hero.style.background = `radial-gradient(circle at 50% 45%, #fff 0%, ${sp.color} 75%)`
    const forms = h('div', 'lore-forms', ...['', ...MUTATIONS].map((m) => {
      const has = seen.includes(m)
      const b = btn('form-btn' + (m === mut ? ' on' : '') + (has ? '' : ' unknown'), () => { if (has) this.openLore(id, list, albumScroll, m) },
        has ? (() => { const i = h('img'); i.src = portrait(m ? `${id}:${m}` : id); i.draggable = false; return i })() : icon('lock'),
        h('span', '', has ? (m ? t('mut_' + m) : t('formNormal')) : '???'))
      return b
    }))
    const fact = (ic: string, label: string, value: string) => h('div', 'lore-fact', icon(ic), h('div', 'm-text', h('span', 'muted small', label), h('span', '', value)))
    const section = (title: string, text: string | undefined) => text ? [h('h3', '', title), h('p', 'lore-text', text)] : []
    this.modal('lore', sp.name, [
      hero,
      h('div', 'tags', h('span', 'tag r-' + sp.rarity, t('rar_' + sp.rarity)), ...els.map((e) => { const x = h('span', 'tag el', t('el_' + e)); x.style.background = ELEMENT_COLOR[e]; return x }), mut ? h('span', 'tag mut', t('mut_' + mut)) : null),
      forms,
      ...section(t('loreStory'), lore?.story),
      lore ? h('div', 'lore-pair', h('div', 'lore-box', h('span', 'lore-label', icon('heart'), t('loreTrait')), h('span', '', lore.trait)), h('div', 'lore-box', h('span', 'lore-label', icon('star'), t('loreLikes')), h('span', '', lore.likes))) : null,
      lore ? h('div', 'lore-did', h('span', 'lore-label', icon('report'), t('loreFact')), h('span', '', lore.fact)) : null,
      h('div', 'lore-facts',
        fact('wing', t('loreHome'), home),
        fact('egg', t('loreHow'), how),
        fact('shop', t('lorePlant'), t('plant_' + plantFor(id).id)),
        fact('cloud', t('loreSize'), `${height} cm · ${weight} g`),
        fact('book', t('loreForms'), `${seen.length} / ${MUTATIONS.length + 1}`),
        fact('heart', t('loreOwned'), String(owned)),
      ),
      btn('primary', () => { this.closeModal(); this.openAlbum(albumScroll) }, icon('book'), h('span', '', t('loreBack'))),
    ], true, () => this.openAlbum(albumScroll))
    platform.track('lore_open', { id })
  }

  private openNest() {
    const s = this.save
    if (s.nest) {
      const n = s.nest
      const timeEl = h('div', 'big-num'), bar = h('div', 'bar-fill prog')
      const body = h('div', 'nest-busy')
      const hurryCostEl = h('span', '')
      const hurry = btn('ghost', () => {
        const c = hurryCost(n.remaining)
        if (s.drops < c) { audio.sfx('error'); return }
        s.drops -= c; n.remaining = 0; saveManager.touch(); render()
        platform.track('nest_hurry', { cost: c })
      }, icon('bolt'), h('span', '', t('hurry')), icon('drop'), hurryCostEl)
      const render = () => {
        const ready = n.remaining <= 0
        const left = 3 - s.daily.adNest
        body.replaceChildren(...([
          h('div', 'egg-big' + (ready ? ' ready' : ''), icon('egg')),
          h('p', 'big-text', t(ready ? 'nestReady' : 'nestBusy')),
          ready ? null : timeEl, ready ? null : h('div', 'bar', bar),
          ready ? btn('primary', () => this.hatch(), icon('star'), h('span', '', t('hatch')))
            : left > 0 ? this.adBtn(t('adNest', { n: left }), 'nest_boost', () => { n.remaining /= 2; s.daily.adNest++; saveManager.touch(); saveManager.flush(); render() }) : null,
          ready ? null : hurry,
        ] as (Node | null)[]).filter((x): x is Node => !!x))
      }
      render()
      let wasReady = n.remaining <= 0
      this.modal('nest', t('nest'), [body])
      this.modalTick = () => {
        timeEl.textContent = fmtTime(n.remaining)
        hurryCostEl.textContent = String(hurryCost(n.remaining))
        hurry.classList.toggle('poor', s.drops < hurryCost(n.remaining))
        bar.style.transform = `scaleX(${1 - Math.max(0, n.remaining) / n.total})`
        if (!wasReady && n.remaining <= 0) { wasReady = true; render() }
      }
      return
    }
    const inv = this.sortedInv()
    const total = inv.reduce((a, b) => a + b[1], 0)
    if (total < 2) return this.message(t('nest'), t('nestNeed'))
    const pick: string[] = []
    const slots = h('div', 'slots'), list = h('div', 'chips')
    const go = btn('primary', () => {
      if (pick.length < 2) return
      const res = fuse(pick[0], pick[1])
      removeCloudling(s, pick[0]); removeCloudling(s, pick[1])
      const seconds = s.fusions === 0 ? 600 : res.seconds
      let result = res.key
      if (s.charm && !result.includes(':')) { result = result + ':' + MUTATIONS[Math.floor(Math.random() * MUTATIONS.length)]; s.charm = false }
      s.nest = { a: pick[0], b: pick[1], result, remaining: seconds, total: seconds }
      s.fusions++
      missionProgress(s, 'fuse', 1)
      audio.sfx('fusion')
      this.island.sync(); this.renderTray()
      this.checkAch()
      saveManager.touch(); saveManager.flush()
      platform.track('fusion_started', { seconds })
      if (s.tut === 4) {
        s.tut = 5
        platform.track('tutorial_completed')
        const tm = bulletin(utcDay() + 1)
        this.message(t('tomorrow'), t('tomorrowMsg', { w: t('el_' + tm.weather) }), () => this.openNest())
      } else this.openNest()
    }, icon('egg'), h('span', '', t('nestStart')))
    const render = () => {
      slots.replaceChildren(...[0, 1].map((i) => pick[i] ? this.chip(pick[i], 0, () => { pick.splice(i, 1); render() }) : h('div', 'slot', icon('plus'))),)
      slots.insertBefore(h('span', 'plus-sign', icon('plus')), slots.children[1])
      list.replaceChildren(...inv.map(([k, n]) => {
        const left = n - pick.filter((p) => p === k).length
        const c = this.chip(k, left, () => { if (left > 0 && pick.length < 2) { pick.push(k); render() } })
        c.disabled = left <= 0
        return c
      }))
      go.disabled = pick.length < 2
    }
    render()
    this.modal('nest', t('nest'), [h('p', 'muted', t('nestPick')), slots, go, list])
  }
  private hatch() {
    const s = this.save
    if (!s.nest) return
    const key = s.nest.result
    s.nest = null
    const isNew = addCloudling(s, key)
    this.addXp(10)
    audio.sfx('hatch')
    this.island.sync(); this.renderTray()
    this.checkAch()
    saveManager.touch(); saveManager.flush()
    platform.track('hatch', { rarity: splitKey(key).sp.rarity, mutation: splitKey(key).mut || 'none' })
    this.closeModal()
    this.enqueue(() => this.reveal(key, isNew))
  }
  private reveal(key: string, isNew: boolean, then?: () => void) {
    const { sp, mut } = splitKey(key)
    const img = h('img', 'reveal-img'); img.src = portrait(key)
    this.modal('reveal', sp.name, [
      h('div', 'shine', img),
      h('div', 'tags', h('span', 'tag r-' + sp.rarity, t('rar_' + sp.rarity)), mut ? h('span', 'tag mut', t('mut_' + mut)) : null, isNew ? h('span', 'tag new', t('newSpecies')) : null),
      isNew && sp.rarity !== 'common' ? this.shareBtn('cloudling', { key, title: t('shareFound', { n: sp.name }), line: t('rar_' + sp.rarity) + (mut ? ' · ' + t('mut_' + mut) : ''), footer: 'Cloudlings: Sky Shepherd' }, sp.id) : null,
      btn('primary', () => { this.closeModal(); then?.() }, t('ok')),
    ], true, then)
  }

  /** Share / save a postcard (only from a tap of the player). */
  private shareBtn(id: string, card: Parameters<typeof shareCard>[1], name: string): HTMLButtonElement {
    const nav = navigator as Navigator & { canShare?: unknown }
    const canShare = platform.isShareSupported || (platform.externalLinksAllowed && !!nav.share && !!nav.canShare)
    const b = btn('ghost', async () => {
      b.disabled = true
      const ok = await shareCard(id, card, `cloudlings-${name}.png`)
      b.disabled = false
      platform.track('share', { what: id, ok })
      if (ok && !canShare) this.toast(t('pictureSaved'), 'check')
    }, icon('share'), h('span', '', t(canShare ? 'share' : 'savePicture')))
    return b
  }
  private rewardLabel(r: LoginReward): HTMLElement {
    return 'drops' in r ? h('span', 'rw', icon('drop'), String(r.drops)) : h('span', 'rw', icon('egg'), t('egg'))
  }
  private openLogin(p: ReturnType<typeof startDay>) {
    // queued twice (start + back from a flight): only the first one opens
    if (!p || this.pendingLogin !== p) return
    this.pendingLogin = null
    const s = this.save
    let mult = 1
    const ad = this.adBtn(t('adDoubleLogin'), 'double_login', () => { mult = 2; ad?.remove(); collect.classList.add('pulse') })
    const collect = btn('primary', () => {
      commitLogin(s, p.dayIndex)
      this.closeModal()
      if ('drops' in p.reward) { s.drops += p.reward.drops * mult; this.toast('+' + p.reward.drops * mult, 'drop') }
      else for (let i = 0; i < mult; i++) this.grantEgg(p.reward.egg)
      audio.sfx('gift')
      saveManager.touch(); saveManager.flush()
      platform.track('login_reward', { day: p.dayIndex, doubled: mult > 1 })
    }, icon('gift'), h('span', '', t('collect')))
    this.modal('login', t('login'), [
      h('p', 'muted center', t('streakInfo')),
      h('div', 'week', ...LOGIN_REWARDS.map((r, i) => h('div', 'day' + (i + 1 < p.dayIndex ? ' done' : i + 1 === p.dayIndex ? ' today' : ''), h('span', 'day-n', t('day', { n: i + 1 })), this.rewardLabel(r)))),
      ad,
      collect,
    ], false)
  }

  /** First steps: five goals over the first three days */
  private openStarter() {
    const s = this.save
    const list = h('div', 'missions')
    const render = () => {
      list.replaceChildren(...starterView(s).map((g) => {
        const fill = h('div', 'bar-fill prog'); fill.style.transform = `scaleX(${g.progress / g.n})`
        const rw = 'egg' in g.reward ? h('span', 'rw', icon('egg'), t('egg'), g.reward.drops ? ' +' + g.reward.drops : '') : h('span', 'rw', icon('drop'), String(g.reward.drops))
        return h('div', 'mission' + (g.claimed ? ' claimed' : g.open ? '' : ' locked'),
          h('div', 'm-text', h('span', '', t('st_' + g.id, { n: g.n })),
            g.open ? h('div', 'bar thin', fill) : null,
            h('span', 'muted', g.open ? `${g.progress} / ${g.n}` : t(g.inDays === 1 ? 'stTomorrow' : 'stInDays', { n: g.inDays }))),
          g.claimed ? icon('check', 'ok') : !g.open ? icon('lock') : g.done ? btn('primary small', () => {
            s.starter.done.push(g.i); s.drops += g.reward.drops; audio.sfx('gift')
            if (g.reward.drops) this.toast('+' + g.reward.drops, 'drop')
            platform.track('starter_goal', { goal: g.id, left: starterLeft(s) })
            saveManager.touch(); saveManager.flush()
            if ('egg' in g.reward) { this.closeModal(); this.grantEgg('rare') } else render()
          }, icon('gift'), h('span', '', t('collect'))) : rw)
      }))
    }
    render()
    this.modal('starter', t('starter'), [h('p', 'muted center', t('starterInfo')), list])
  }
  private openReport() {
    const s = this.save, b = bulletin()
    const missions = h('div', 'missions')
    const chest = h('div', '')
    const render = () => {
      missions.replaceChildren(...s.daily.missions.map((m) => {
        const done = m.progress >= m.target
        const fill = h('div', 'bar-fill prog'); fill.style.transform = `scaleX(${m.progress / m.target})`
        return h('div', 'mission' + (m.claimed ? ' claimed' : ''),
          h('div', 'm-text', h('span', '', t('m_' + m.type, { n: m.target, el: m.el ? t('el_' + m.el) : '' })), h('div', 'bar thin', fill), h('span', 'muted', `${Math.floor(m.progress)} / ${m.target}`)),
          m.claimed ? icon('check', 'ok') : done ? btn('primary small', () => {
            m.claimed = true; s.drops += m.reward; s.stats.missions++; audio.sfx('harvest'); saveManager.touch(); render()
            platform.track('mission_claimed', { type: m.type })
          }, icon('drop'), h('span', '', '+' + m.reward))
            : h('span', 'rw', icon('drop'), String(m.reward)))
      }))
      const all = s.daily.missions.filter((m) => m.claimed).length
      chest.replaceChildren(h('div', 'chest-row' + (chestReady(s) ? ' ready' : s.chest === utcDay() ? ' done' : ''),
        icon('chest', 'chest-ic'),
        h('div', 'm-text', h('span', '', t('chestTitle')), h('span', 'muted', s.chest === utcDay() ? t('chestDone') : t('chestSub', { a: all, b: s.daily.missions.length }))),
        chestReady(s) ? btn('primary small', () => {
          s.chest = utcDay(); s.drops += 100 + s.level * 20; audio.sfx('gift')
          this.closeModal(); this.grantEgg('uncommon'); saveManager.touch(); saveManager.flush()
          platform.track('chest_claimed')
        }, icon('gift'), h('span', '', t('open'))) : null))
    }
    render()
    this.modal('report', t('report'), [
      this.eventCard(),
      h('h3', '', t('missions')), missions, chest,
      h('h3', '', t('bulletinTitle')),
      h('div', 'chips', ...b.inSeason.map((sp) => this.chip(sp.id)), this.chip(b.rare.id, 0, undefined, 'rare-today')),
      h('h3', '', t('login')),
      h('p', 'muted', t('streak', { n: s.login.streak })),
      h('div', 'week small', ...LOGIN_REWARDS.map((r, i) => h('div', 'day' + (i < s.login.streak ? ' done' : ''), h('span', 'day-n', String(i + 1)), this.rewardLabel(r)))),
    ])
  }

  // ------------------------------------------------------------------ leaderboard (its own panel)
  private openRank() {
    const s = this.save
    const lbModes = (['classic'] as const).filter((m) => LB_OF[m])
    // personal bests of every mode, from every sky
    const best = (m: FlightMode) => Math.max(0, ...BIOMES.map((b) => s.bests[bestKeyOf(m, b.id)] || 0))
    const mine = h('div', 'records', ...lbModes.map((m) => {
      const v = best(m)
      return h('div', 'record', icon(MODES.find((x) => x.id === m)!.icon, 'rec-ic'), h('span', 'rec-mode', t('mode_' + m)),
        h('span', 'rec-val', v ? String(v) : '-'))
    }))
    const lb = h('div', 'lb-box')
    this.modal('rank', t('leaderboard'), [h('h3', '', t('myRecords')), mine, lb])
    const type = platform.leaderboardType
    if (type === 'native_popup') lb.append(h('h3', '', t('worldRank')), h('div', 'lb-tabs', ...lbModes.map((m) => btn('ghost small', () => platform.showLeaderboardPopup(LB_OF[m]), icon('trophy'), h('span', '', t('mode_' + m))))))
    else if (type === 'in_game') {
      const list = h('div', 'lb')
      const show = (m: typeof lbModes[number]) => {
        tabs.querySelectorAll('.mode-btn').forEach((x) => x.classList.toggle('on', (x as HTMLElement).dataset.m === m))
        list.replaceChildren(h('p', 'muted center', '…'))
        void platform.topScores(LB_OF[m]).then((rows) => {
          if (this.modalKind !== 'rank') return
          list.replaceChildren(...(rows.length ? rows.map((r) => h('div', 'lb-row' + (r.isPlayer ? ' me' : ''), h('span', 'lb-rank', String(r.rank)), h('span', 'lb-name', r.name || '-'), h('span', 'lb-score', String(r.score)))) : [h('p', 'muted center', t('lbEmpty'))]))
        })
      }
      const tabs = h('div', 'lb-tabs', ...lbModes.map((m) => { const x = btn('mode-btn small', () => show(m), h('span', '', t('mode_' + m))); x.dataset.m = m; return x }))
      lb.append(h('h3', '', t('worldRank')), ...(lbModes.length > 1 ? [tabs, list] : [list]))
      show(lbModes[0])
    } else lb.append(h('p', 'muted small center', t('rankLocal')))
  }

  // ------------------------------------------------------------------ Sky Journal
  private openJournal(scroll = -1) {
    const s = this.save, j = s.journal, day = utcDay()
    refreshJournal(s)
    let body: HTMLElement | null = null
    const again = () => { const y = body?.scrollTop ?? 0; this.closeModal(); this.openJournal(y) }
    const got = stamps(s)
    // stamps bar with the four milestones
    const fill = h('div', 'bar-fill prog'); fill.style.transform = `scaleX(${got / STAMPS_TOTAL})`
    const marks = h('div', 'j-marks', ...MILES.map((m, k) => {
      const x = h('span', 'j-mark' + (k < j.miles ? ' taken' : got >= m ? ' ready' : ''), icon(k === MILES.length - 1 ? 'star' : 'gift'))
      x.style.left = (m / STAMPS_TOTAL) * 100 + '%'
      return x
    }))
    const rw = j.miles < MILES.length ? mileReward(s, j.miles) : null
    const rwText = (r: MileReward) => 'egg' in r && 'drops' in r ? `+${r.drops} + ${t('rareEgg')}` : 'egg' in r ? t('rareEgg') : 'charm' in r ? t('jCharm') : t('jPrize', { n: splitKey(r.cloud).sp.name })
    const mileRow = rw ? h('div', 'chest-row' + (mileReady(s) ? ' ready' : ''), icon(j.miles === MILES.length - 1 ? 'star' : 'gift', 'chest-ic'),
      h('div', 'm-text', h('span', '', t('jMile', { n: MILES[j.miles] })), h('span', 'muted', rwText(rw))),
      mileReady(s) ? btn('primary small', () => this.takeMile(rw), icon('gift'), h('span', '', t('collect'))) : null)
      : h('div', 'chest-row done', icon('check', 'chest-ic'), h('div', 'm-text', h('span', '', t('jVolDone')), h('span', 'muted', t('jNextVol'))))
    const chapters: HTMLElement[] = []
    for (let ch = 0; ch < CHAPTER_COUNT; ch++) {
      const title = h('div', 'j-title', h('span', 'j-num', String(ch + 1)), h('span', '', t('jch_' + ch)))
      if (!isOpen(s, ch, day)) {
        const d = chapterOpenDay(s, ch) - day
        chapters.push(h('div', 'j-chapter locked', title, h('span', 'muted small', icon('lock'), d === 1 ? t('jOpensTomorrow') : t('jOpensIn', { d }))))
        continue
      }
      const tasks = chapterView(s, ch)
      const left = tasks.filter((x) => !x.claimed).length
      chapters.push(h('div', 'j-chapter' + (left ? '' : ' done'), title,
        ...tasks.map((x) => {
          const f = h('div', 'bar-fill prog'); f.style.transform = `scaleX(${x.progress / x.n})`
          return h('div', 'mission' + (x.claimed ? ' claimed' : ''),
            h('div', 'm-text', h('span', '', t('jt_' + x.c, { n: x.n })), h('div', 'bar thin', f), h('span', 'muted', `${Math.floor(x.progress)} / ${x.n}`)),
            x.claimed ? icon('stamp', 'ok') : x.done ? btn('primary small', () => {
              const d = claimTask(s, x.ch, x.i)
              if (!d) return
              audio.sfx('harvest'); this.toast(t('jStamp') + '  +' + d, 'stamp')
              platform.track('journal_task', { vol: j.vol, ch: x.ch, c: x.c })
              saveManager.touch(); again()
            }, icon('stamp'), h('span', '', '+' + x.reward)) : h('span', 'rw', icon('drop'), String(x.reward)))
        })))
    }
    const card = this.modal('journal', t('journalVol', { n: j.vol }), [
      h('p', 'muted', t('jInfo')),
      h('div', 'j-stamps', h('div', 'j-count', icon('stamp'), h('span', '', `${got} / ${STAMPS_TOTAL}`)), h('div', 'j-track', h('div', 'bar', fill), marks)),
      mileRow,
      ...chapters,
    ])
    body = card.querySelector('.card-body')
    if (scroll >= 0 && body) body.scrollTop = scroll
  }
  private takeMile(r: MileReward) {
    const s = this.save, j = s.journal
    if (!mileReady(s)) return
    j.miles++
    if (j.miles >= MILES.length) j.endDay = utcDay()
    platform.track('journal_milestone', { vol: j.vol, k: j.miles })
    audio.sfx('gift')
    this.closeModal()
    const back = () => this.openJournal()
    if ('drops' in r) { s.drops += r.drops; this.toast('+' + r.drops, 'drop') }
    if ('egg' in r) this.grantEgg('rare', back)
    else if ('charm' in r) { s.charm = true; this.toast(t('jCharmGot'), 'star'); back() }
    else { const isNew = addCloudling(s, r.cloud); this.renderTray(); this.enqueue(() => this.reveal(r.cloud, isNew, back)) }
    saveManager.touch(); saveManager.flush()
  }

  // ------------------------------------------------------------------ islands
  private updateIsleNav() {
    const s = this.save, own = ownedIsles(s)
    const show = s.tut >= 4
    this.elIsleNav.style.display = show ? '' : 'none'
    if (!show) return
    this.elIsleName.textContent = t('isle_' + s.isle)
    const multi = own.length > 1
    this.elIslePrev.style.visibility = this.elIsleNext.style.visibility = multi ? '' : 'hidden'
    // plants ready on the other islands, or an island that can be bought now
    const elsewhere = own.filter((x) => x.id !== s.isle).reduce((a, x) => a + readyOn(s.isles[x.id]), 0)
    const canBuy = ISLES.some((x) => !s.isles[x.id] && s.level >= x.level && s.drops >= x.cost)
    this.elIsleBadge.style.display = elsewhere || canBuy ? '' : 'none'
    this.elIsleBadge.textContent = elsewhere ? String(elsewhere) : '!'
  }
  private stepIsle(dir: number) {
    const own = ownedIsles(this.save)
    if (own.length < 2) return
    const i = own.findIndex((x) => x.id === this.save.isle)
    this.travelTo(own[(i + dir + own.length) % own.length].id)
  }
  private travelTo(id: string) {
    const s = this.save
    if (!s.isles[id] || s.isle === id) return
    this.hidePop()
    this.elFade.classList.remove('on'); void this.elFade.offsetWidth; this.elFade.classList.add('on')
    // swap the island under the cloud wipe
    setTimeout(() => {
      travel(s, id)
      this.island.showIsle()
      this.updateIsleNav()
      saveManager.touch()
    }, 220)
    audio.sfx('dash', 0.6)
    platform.track('isle_travel', { isle: id })
  }
  private openIsles() {
    const s = this.save
    const cards = ISLES.map((d) => {
      const owned = !!s.isles[d.id], here = s.isle === d.id, open = s.level >= d.level
      const plots = s.isles[d.id]
      const sub = d.boost.length ? t('isleBoost', { a: t('el_' + d.boost[0]), b: t('el_' + d.boost[1]), n: Math.round((ISLE_BOOST - 1) * 100) }) : t('isleHome')
      const action = here ? h('span', 'tag', icon('check'), t('isleHere'))
        : owned ? btn('primary small', () => { this.closeModal(); this.travelTo(d.id) }, icon('wing'), h('span', '', t('isleGo')))
        : !open ? h('span', 'tag', icon('lock'), t('locked', { n: d.level }))
        : (() => {
          const b = btn('primary small', () => {
            if (!buyIsle(s, d.id)) { audio.sfx('error'); return }
            audio.sfx('levelup')
            platform.track('isle_bought', { isle: d.id })
            saveManager.touch(); saveManager.flush()
            this.closeModal()
            this.travelTo(d.id)
            setTimeout(() => this.wow(t('isleBought', { n: t('isle_' + d.id) })), 300)
          }, icon('drop'), h('span', '', String(d.cost)))
          if (s.drops < d.cost) b.classList.add('poor')
          return b
        })()
      const el = h('div', 'isle-card' + (here ? ' here' : '') + (owned || open ? '' : ' locked'),
        h('div', 'm-text',
          h('span', 'isle-title', t('isle_' + d.id)),
          h('span', 'isle-desc', t('isled_' + d.id)),
          h('span', 'isle-sub', sub + (plots ? ' · ' + t('isleBeds', { n: plots.length, r: readyOn(plots) }) : '')),
          isleSpecies(d.id).length ? h('span', 'isle-sub', icon('cloud'), t('isleClouds', { a: isleSpecies(d.id).filter((x) => s.album[x.id]).length, b: isleSpecies(d.id).length })) : null),
        action)
      el.style.background = `linear-gradient(135deg, ${d.card[0]}, ${d.card[1]})`
      if (d.id === 'star') el.classList.add('dark')
      return el
    })
    this.modal('isles', t('isles'), [h('p', 'muted', t('isleInfo')), ...cards])
  }

  private openShop() {
    const s = this.save
    const body = h('div', 'shop')
    const row = (ic: HTMLElement, name: string, sub: string, cost: number | null, buy: () => void, locked = '') => {
      const b = locked ? h('span', 'tag', icon('lock'), locked) : cost === null ? h('span', 'tag', t('max')) : btn('primary small', () => {
        if (s.drops < cost) { audio.sfx('error'); return }
        s.drops -= cost; buy(); audio.sfx('place'); this.checkAch(); saveManager.touch(); saveManager.flush(); render()
      }, icon('drop'), h('span', '', String(cost)))
      if (!locked && cost !== null && s.drops < cost) (b as HTMLButtonElement).classList.add('poor')
      return h('div', 'shop-row' + (cost === null && !locked ? ' owned' : ''), ic, h('div', 'm-text', h('span', '', name), h('span', 'muted', sub)), b)
    }
    const up = (k: 'energy' | 'magnet' | 'dash', ic: string) =>
      row(icon(ic, 'shop-ic'), t('up_' + k), `${s.up[k]} / ${MAX_UPGRADE}`, s.up[k] >= MAX_UPGRADE ? null : upgradeCost(s.up[k]), () => { s.up[k]++; platform.track('upgrade_purchased', { id: k, level: s.up[k] }) },
        s.up[k] < MAX_UPGRADE && s.up[k] >= upgradeCap(s.level) ? t('locked', { n: s.up[k] + 1 }) : '')
    const offers = market(s)
    const render = () => body.replaceChildren(
      h('h3', '', t('marketTitle')),
      h('p', 'muted', t('marketInfo')),
      ...offers.map((o) => {
        const done = s.bought.includes(utcDay() + ':' + o.id)
        if (o.kind === 'charm') return row(icon('star', 'shop-ic'), t('charmName'), s.charm ? t('charmReady') : t('charmInfo'), done || s.charm ? null : o.price, () => {
          s.bought = s.bought.filter((b) => b.startsWith(utcDay() + ':')).concat(utcDay() + ':' + o.id)
          s.charm = true
          platform.track('market_bought', { kind: o.kind, price: o.price })
          this.wow(t('charmName') + '!'); render()
        })
        const sp = byId.get(o.key)!
        const img = h('img', 'shop-img'); img.src = portrait(o.key); img.draggable = false
        return row(img, sp.name + (o.kind === 'missing' ? ' · ' + t('newSpecies') : ''), t('rar_' + sp.rarity) + ' · ' + t('market_' + o.kind), done ? null : o.price, () => {
          s.bought = s.bought.filter((b) => b.startsWith(utcDay() + ':')).concat(utcDay() + ':' + o.id)
          const isNew = addCloudling(s, o.key); this.renderTray()
          platform.track('market_bought', { kind: o.kind, price: o.price })
          this.closeModal(); this.reveal(o.key, isNew, () => this.openShop())
        })
      }),
      h('h3', '', t('upgrades')),
      row(icon('shop', 'shop-ic'), t('shopPlot'), t('isle_' + s.isle) + ` · ${s.plots.length} / ${MAX_PLOTS}`, s.plots.length >= MAX_PLOTS ? null : plotCost(s.plots.length), () => { s.plots.push({ cloud: null, progress: 0 }); this.island.sync(); platform.track('upgrade_purchased', { id: 'plot', level: s.plots.length }) },
        s.plots.length < MAX_PLOTS && s.plots.length >= plotsForLevel(s.level) ? t('locked', { n: s.plots.length - 2 }) : ''),
      up('energy', 'wing'), up('magnet', 'cloud'), up('dash', 'bolt'),
      h('h3', '', t('decorations')),
      h('p', 'muted', t('decorInfo')),
      ...DECOR.map((d) => row(icon('home', 'shop-ic'), t('decor_' + d.id), s.decor.includes(d.id) ? t('owned') : t('decorBonus'),
        s.decor.includes(d.id) ? null : d.cost,
        () => { s.decor.push(d.id); this.island.sync(); this.wow(t('decor_' + d.id) + '!'); platform.track('decor_bought', { id: d.id }) },
        !s.decor.includes(d.id) && s.level < d.level ? t('locked', { n: d.level }) : '')),
    )
    render()
    this.modal('shop', t('shop'), [body, this.styleShop()])
  }
  /** Cosmetics paid with real money through the Bridge; shown only where the platform supports payments. */
  private styleShop(): HTMLElement | null {
    if (!platform.paymentsSupported) return null
    const s = this.save
    const box = h('div', 'shop')
    let prices: Record<string, string> = {}
    const use = (c: typeof COSMETICS[number] | null, kind: 'glider' | 'island') => {
      const id = c?.id ?? ''
      if (kind === 'glider') { s.skin = id; this.flight.setSkin(id) } else { s.theme = id; this.island.setTheme(id) }
      saveManager.touch(); saveManager.flush(); audio.sfx('place'); render()
    }
    const row = (c: typeof COSMETICS[number] | null, kind: 'glider' | 'island') => {
      const id = c?.id ?? '', inUse = (kind === 'glider' ? s.skin : s.theme) === id
      const owned = !c || s.owned.includes(c.id)
      const sw = h('span', 'swatch'); sw.style.background = c ? c.color : kind === 'glider' ? '#ff8a70' : '#8fd67a'
      const action = inUse ? h('span', 'tag', icon('check'), t('inUse'))
        : owned ? btn('ghost small', () => use(c, kind), t('use'))
        : btn('primary small', async () => {
          const b = action as HTMLButtonElement; b.disabled = true
          const ok = await platform.purchase(c!.id)
          b.disabled = false
          if (!ok) { this.toast(t('buyFailed'), 'lock'); return }
          if (!s.owned.includes(c!.id)) s.owned.push(c!.id)
          platform.track('cosmetic_bought', { id: c!.id })
          this.wow(t('cos_' + c!.id) + '!')
          use(c, kind)
        }, prices[c!.id] || '…')
      return h('div', 'shop-row' + (inUse ? ' owned' : ''), sw, h('div', 'm-text', h('span', '', c ? t('cos_' + c.id) : t(kind === 'glider' ? 'cos_glider_default' : 'cos_island_default')), h('span', 'muted', t(kind === 'glider' ? 'cosGlider' : 'cosIsland'))), action)
    }
    const render = () => box.replaceChildren(
      h('h3', '', t('styleTitle')),
      h('p', 'muted', t('styleInfo')),
      row(null, 'glider'), ...COSMETICS.filter((c) => c.kind === 'glider').map((c) => row(c, 'glider')),
      row(null, 'island'), ...COSMETICS.filter((c) => c.kind === 'island').map((c) => row(c, 'island')),
    )
    render()
    void platform.catalog().then((p) => { prices = p; render() })
    return box
  }

  private settingsRows(): HTMLElement[] {
    const s = this.save.settings
    const toggle = (ic: () => string, label: string, get: () => boolean, set: (v: boolean) => void) => {
      const b = btn('toggle', () => { set(!get()); saveManager.touch(); saveManager.flush(); b.classList.toggle('on', get()); b.replaceChildren(icon(ic()), h('span', '', label)) })
      b.classList.toggle('on', get()); b.append(icon(ic()), h('span', '', label))
      return b
    }
    return [
      h('div', 'toggles',
        toggle(() => (s.music ? 'music' : 'mute'), t('music'), () => s.music, (v) => { s.music = v; audio.set({ music: v }) }),
        toggle(() => (s.sfx ? 'sound' : 'mute'), t('sfx'), () => s.sfx, (v) => { s.sfx = v; audio.set({ sfx: v }) }),
        toggle(() => 'star', 'FPS', () => s.stats, (v) => { s.stats = v; this.elStats.style.display = v ? 'block' : 'none' }),
        toggle(() => 'bolt', t('saver'), () => s.saver, (v) => {
          s.saver = v
          // sharper or lighter right away; the number of clouds changes at the next start
          this.pixelRatio = Math.min(window.devicePixelRatio || 1, v ? 1 : this.lowQ ? 1.5 : 2); this.resize()
          this.toast(t('saverNote'), 'bolt')
        }),
        // Christmas look (only in season): off brings back the usual look of the game
        xmasSeason() ? toggle(() => 'gift', t('xmasLook'), () => s.xmas !== false, (v) => { s.xmas = v; this.applyTheme() }) : null,
      ),
    ]
  }
  /** turn the Christmas look on or off everywhere, right away */
  private applyTheme() {
    const on = xmasSeason() && this.save.settings.xmas !== false
    if (on === theme.xmas) return
    theme.xmas = on
    document.body.classList.toggle('xmas', on)
    this.island.refreshTheme(); this.flight.refreshTheme()
    this.renderTray()
    platform.track('xmas_look', { on })
  }
  private openSettings() {
    const s = this.save.settings
    this.modal('settings', t('settings'), [
      ...this.settingsRows(),
      h('div', 'lang-head', icon('globe')),
      h('div', 'langs', ...LANGS.map(([code, name]) => btn('lang' + (code === lang ? ' on' : ''), async () => {
        s.lang = code
        await setLang(code)
        saveManager.touch(); saveManager.flush()
        this.rebuildUi(); requestAnimationFrame(() => this.fitLabels())
      }, name))),
      h('p', 'muted small center version', 'Cloudlings ' + GAME_VERSION),
    ])
  }
}
