// The ONLY file that talks to the Playgama Bridge SDK.
// The SDK script is injected as the first script in <head> by the Vite plugin (window.bridge).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { GAME_VERSION } from '../core/version'
import bridgeConfig from '../../public/playgama-bridge-config.json'
const b = (): any => (window as any).bridge

// Advanced banners are drawn by the platform outside the game, where the config places them. The game works out
// the same rectangle (same choice of layout as the Bridge) so cards and bubbles can keep clear of it (rules 2.3.2, 1.6.4).
type Len = string | number | undefined
interface BannerBox { width?: Len; height?: Len; top?: Len; bottom?: Len; left?: Len; right?: Len }
const BANNERS = ((bridgeConfig as any).advertisement?.advancedBanners ?? {}) as Record<string, any>
const len = (v: Len, total: number): number | undefined => v === undefined ? undefined : typeof v === 'number' ? v : String(v).trim().endsWith('%') ? (parseFloat(String(v)) / 100) * total : parseFloat(String(v))
const cmp = (v: number, op: string, t: number) => (op === '>' ? v > t : op === '<' ? v < t : op === '>=' ? v >= t : op === '<=' ? v <= t : false)
/** the layout the Bridge picks for this screen: best score of device (4), orientation (2, never on a square window), sizes (1+) */
function bannerLayout(entry: Record<string, unknown>, device: string, W: number, H: number): BannerBox | null {
  const orient = H > W ? 'portrait' : 'landscape'
  let best = 'default', box: unknown = entry.default ?? null, score = -1
  for (const key of Object.keys(entry)) {
    if (key === 'action' || key === 'default') continue
    let sc = 0, ok = true
    for (const tok of key.split(':')) {
      if (['desktop', 'mobile', 'tablet', 'tv'].includes(tok)) { if (tok !== device) { ok = false; break } sc += 4; continue }
      if (tok === 'portrait' || tok === 'landscape') { if (tok !== orient || W === H) { ok = false; break } sc += 2; continue }
      const m = /^([wh])([><]=?)(\d+)$/.exec(tok), a = /^ar([><]=?)(\d+(?:\.\d+)?)$/.exec(tok)
      if (m) { const v = m[1] === 'w' ? W : H, t = +m[3]; if (!cmp(v, m[2], t)) { ok = false; break } sc += 1 + 0.9 / (1 + Math.abs(v - t)); continue }
      if (a) { const v = W / H, t = +a[2]; if (!cmp(v, a[1], t)) { ok = false; break } sc += 1 + 0.9 / (1 + Math.abs(v - t) * 1000); continue }
      ok = false; break
    }
    if (!ok) continue
    if (sc > score || (sc === score && key.split(':').length > best.split(':').length)) { score = sc; best = key; box = entry[key] }
  }
  return Array.isArray(box) && box.length ? (box[0] as BannerBox) : null
}
/** the placement whose banner is on screen now (ours, or the Bridge's own on level_paused) */
let bannerPlacement: string | null = null

type Listener<T> = (v: T) => void
const pauseListeners: Listener<boolean>[] = []
const audioListeners: Listener<boolean>[] = []
let ready = false
let gameReadySent = false
let rewardedCb: ((ok: boolean) => void) | null = null
let rewardedGranted = false

export const platform = {
  async init(): Promise<void> {
    try {
      // the version goes with every analytics event and error report, so a fix can be checked version by version
      try { b().gameVersion = GAME_VERSION } catch { /* older SDK */ }
      await b().initialize()
      ready = true
    } catch (e) {
      console.warn('[bridge] init failed, running without platform', e)
      return
    }
    const B = b()
    B.platform.on(B.EVENT_NAME.PAUSE_STATE_CHANGED, (p: boolean) => pauseListeners.forEach((l) => l(p)))
    B.platform.on(B.EVENT_NAME.AUDIO_STATE_CHANGED, (a: boolean) => audioListeners.forEach((l) => l(a)))
    B.advertisement.on(B.EVENT_NAME.REWARDED_STATE_CHANGED, (state: string) => {
      if (state === 'rewarded') rewardedGranted = true
      if (state === 'closed' || state === 'failed') {
        const cb = rewardedCb
        rewardedCb = null
        // reward only if the 'rewarded' state was reached (rule 2.2.5)
        cb?.(rewardedGranted && state === 'closed')
        rewardedGranted = false
      }
    })
  },
  /** ISO 639-1 language chosen on the host platform. Read once at startup. */
  get language(): string {
    return ready ? String(b().platform.language || 'en') : 'en'
  },
  get isAudioEnabled(): boolean {
    return ready ? b().platform.isAudioEnabled !== false : true
  },
  get isAdOpen(): boolean {
    if (!ready) return false
    const a = b().advertisement
    return a.interstitialState === 'opened' || a.rewardedState === 'opened'
  },
  /** 'mobile' | 'tablet' | 'desktop' | 'tv' */
  get deviceType(): string {
    return ready ? String(b().device.type) : 'desktop'
  },
  get isTouchDevice(): boolean {
    const t = this.deviceType
    if (t === 'mobile' || t === 'tablet') return true
    // some tablets (iPad) are reported as 'desktop': a finger as the main pointer means a touch screen
    try { return matchMedia('(pointer: coarse)').matches } catch { return false }
  },
  get isRewardedSupported(): boolean {
    return ready && !!b().advertisement.isRewardedSupported
  },
  onPause(l: Listener<boolean>) {
    pauseListeners.push(l)
  },
  onAudio(l: Listener<boolean>) {
    audioListeners.push(l)
  },
  /** Loading progress (0-100) for the platform's loading screen; it hides once 100 is reached and the game is ready. */
  loadingProgress(percent: number) {
    if (!ready) return
    try { b().setGameLoadingProgress?.(Math.max(0, Math.min(100, Math.round(percent)))) } catch { /* optional */ }
  },
  /** Call once, when the first playable frame is on screen. */
  gameReady() {
    if (!ready || gameReadySent) return
    gameReadySent = true
    b().platform.sendMessage('game_ready')
  },
  message(name: 'level_started' | 'level_completed' | 'level_failed' | 'level_paused' | 'level_resumed', world?: string) {
    if (!ready) return
    // the config shows or hides banners on some messages by itself
    const act = BANNERS[name]?.action
    if (act === 'show' && this.bannersSupported) bannerPlacement = name
    else if (act === 'hide') bannerPlacement = null
    try {
      b().platform.sendMessage(name, world ? { world, level: '1' } : undefined)
    } catch { /* optional */ }
  },
  /** Natural pause: Bridge decides if and when an ad is really shown. */
  interstitial(placement: string) {
    if (!ready) return
    try {
      b().advertisement.showInterstitial(placement)
    } catch { /* game continues (rule 2.1.7) */ }
  },
  /** Resolves true only when the ad was watched to the end. */
  rewarded(placement: string): Promise<boolean> {
    if (!this.isRewardedSupported) return Promise.resolve(false)
    return new Promise((resolve) => {
      if (rewardedCb) return resolve(false)
      rewardedGranted = false
      rewardedCb = resolve
      try {
        b().advertisement.showRewarded(placement)
      } catch {
        rewardedCb = null
        resolve(false)
      }
    })
  },
  /** Product events for Playgama analytics (stable snake_case names, values in data). */
  track(name: string, data?: Record<string, string | number | boolean>) {
    if (!ready) return
    try { b().analytics?.send(name, data) } catch { /* optional */ }
  },
  achievement(id: string) {
    if (!ready) return
    try { void b().achievements?.unlock(id)?.catch?.(() => {}) } catch { /* optional */ }
  },
  /** 'not_available' | 'in_game' | 'native' | 'native_popup' */
  get leaderboardType(): string {
    try { return ready ? String(b().leaderboards?.type || 'not_available') : 'not_available' } catch { return 'not_available' }
  },
  /** leaderboard id; for now the game uses only best_flight (Classic)  */
  submitScore(score: number, id = 'best_flight') {
    if (this.leaderboardType === 'not_available') return
    try { void b().leaderboards.setScore(id, Math.round(score))?.catch?.(() => {}) } catch { /* optional */ }
  },
  async topScores(id = 'best_flight'): Promise<{ name: string; score: number; rank: number; isPlayer?: boolean }[]> {
    if (this.leaderboardType !== 'in_game') return []
    try { return (await b().leaderboards.getEntries(id)).slice(0, 10) } catch { return [] }
  },
  showLeaderboardPopup(id = 'best_flight') {
    try { void b().leaderboards.showNativePopup(id)?.catch?.(() => {}) } catch { /* optional */ }
  },
  /** links / share sheets to other sites only where the platform allows them (rule 1.2.6) */
  get externalLinksAllowed(): boolean {
    try { return ready ? !!b().platform.isExternalLinksAllowed : false } catch { return false }
  },
  get isShareSupported(): boolean {
    try { return ready && !!b().social?.isShareSupported } catch { return false }
  },
  /** id of a social.shares entry in playgama-bridge-config.json */
  async share(id: string): Promise<boolean> {
    try { await b().social.share(id); return true } catch { return false }
  },
  // ---------------------------------------------------------------- advanced banners (config: advertisement.advancedBanners)
  /** banners on the island, on the results and on the second-chance card, never while flying.
   *  body.ads-on + data-ads (the placement) let the CSS keep toasts and cards clear of the banner. */
  showBanners(placement = 'island') {
    try {
      if (this.bannersSupported) { bannerPlacement = placement; document.body.classList.add('ads-on'); document.body.dataset.ads = placement; b().advertisement.showAdvancedBanners(placement) }
    } catch { /* optional */ }
  },
  hideBanners() {
    bannerPlacement = null
    document.body.classList.remove('ads-on'); delete document.body.dataset.ads
    try { if (this.bannersSupported) b().advertisement.hideAdvancedBanners() } catch { /* optional */ }
  },
  get bannersSupported(): boolean {
    try { return ready && !!b().advertisement?.isAdvancedBannersSupported } catch { return false }
  },
  /** the placement on screen now, or null */
  get bannerPlacement(): string | null { return bannerPlacement },
  /** where the banner on screen is drawn, in CSS pixels of the game (null when there is none) */
  bannerRect(): { x: number; y: number; w: number; h: number } | null {
    if (!bannerPlacement || !this.bannersSupported) return null
    const entry = BANNERS[bannerPlacement]
    if (!entry || typeof entry !== 'object' || entry.action === 'hide') return null
    const W = window.innerWidth, H = window.innerHeight
    const box = bannerLayout(entry, this.deviceType, W, H)
    if (!box) return null
    const w = len(box.width, W) ?? 0, h = len(box.height, H) ?? 0
    const x = box.left !== undefined ? len(box.left, W)! : W - (len(box.right, W) ?? 0) - w
    const y = box.top !== undefined ? len(box.top, H)! : H - (len(box.bottom, H) ?? 0) - h
    return w > 0 && h > 0 ? { x, y, w, h } : null
  },
  // ---------------------------------------------------------------- payments (cosmetics only, all permanent)
  get paymentsSupported(): boolean {
    try { return ready && !!b().payments?.isSupported } catch { return false }
  },
  /** id -> price text in the platform's currency (rule 2.4.2) */
  async catalog(): Promise<Record<string, string>> {
    try { const items = await b().payments.getCatalog(); return Object.fromEntries(items.map((i: any) => [String(i.id), String(i.price ?? i.priceValue ?? '')])) } catch { return {} }
  },
  /** true only after a successful purchase (rule 2.4.3) */
  async purchase(id: string): Promise<boolean> {
    try { const p = await b().payments.purchase(id); return !!p } catch { return false }
  },
  /** permanent purchases owned by the player, checked at every launch (rules 2.4.5, 2.4.6) */
  async ownedProducts(): Promise<string[]> {
    if (!this.paymentsSupported) return []
    try { return (await b().payments.getPurchases()).map((p: any) => String(p.id ?? p.productId ?? p.productID)) } catch { return [] }
  },
  async storageGet(keys: string[]): Promise<unknown[]> {
    if (!ready) return keys.map(() => null)
    try {
      const d = await b().storage.get(keys)
      return Array.isArray(d) ? d : [d]
    } catch {
      return keys.map(() => null)
    }
  },
  async storageSet(keys: string[], values: unknown[]): Promise<void> {
    if (!ready) return
    try {
      await b().storage.set(keys, values)
    } catch (e) {
      console.warn('[bridge] save failed', e)
    }
  },
}
