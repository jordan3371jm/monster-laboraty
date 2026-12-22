// Tiny DOM helper + the game's own icon set (hand-drawn SVG paths, no emoji).
type Child = Node | string | null | undefined | false
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  for (const k of kids) if (k) e.append(k)
  return e
}
export function btn(cls: string, onClick: () => void, ...kids: Child[]): HTMLButtonElement {
  const b = h('button', 'btn ' + cls, ...kids)
  b.type = 'button'
  b.addEventListener('click', (e) => { e.stopPropagation(); onClick() })
  return b
}

const P: Record<string, string> = {
  share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/>',
  drop: '<path d="M12 3c3.5 4.4 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2.5-6.6 6-11z" fill="currentColor" stroke="none"/><path d="M9.3 14.500a2.8 2.8 0 0 0 2.2 2.7" stroke="#fff" fill="none"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.6-7.950A5.5 5.5 0 0 1 17 9.500a4.3 4.3 0 0 1 .3 8.500z" fill="currentColor" stroke="none"/>',
  wing: '<path d="M3 13c5-.5 9-3 12-8 0 4 2 5 6 5-3 1-4 3-4 6-3-2-8-2-14-3z" fill="currentColor" stroke="none"/><path d="M8 16.500l-3 4" />',
  book: '<path d="M4 5.500C6.5 4.5 9.5 4.7 12 6.500c2.5-1.8 5.5-2 8-1v12.500c-2.5-1-5.5-.8-8 1-2.5-1.8-5.5-2-8-1z"/><path d="M12 6.500V19"/>',
  egg: '<path d="M12 3.500c3.3 0 6 5.2 6 9.500a6 6 0 0 1-12 0c0-4.3 2.7-9.5 6-9.500z"/><path d="M8.5 12l2 1.8 1.5-1.8 1.5 1.8 2-1.8"/>',
  report: '<circle cx="8" cy="8" r="3"/><path d="M8 2.500v1M2.5 8h1M4.1 4.100l.7.7M11.9 4.100l-.7.7"/><path d="M9 19.500a3.5 3.5 0 0 1 .2-7 4.5 4.5 0 0 1 8.6 1.3 3 3 0 0 1-.3 5.700z" fill="currentColor" stroke="none"/>',
  shop: '<path d="M12 20v-9"/><path d="M12 13c-4 0-6-2-6-6 4 0 6 2 6 6z" fill="currentColor"/><path d="M12 11c0-3.3 1.7-5 5.5-5 0 3.3-1.7 5-5.5 5z" fill="currentColor"/><path d="M7 20h10"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.5 12H21M5.6 5.600l1.8 1.800M16.6 16.600l1.8 1.800M5.6 18.400l1.8-1.800M16.6 7.400l1.8-1.8"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor" stroke="none"/>',
  play: '<path d="M8 5.500v13l11-6.500z" fill="currentColor" stroke-linejoin="round"/>',
  sound: '<path d="M4 10v4h3l4 3.500v-11L7 10z" fill="currentColor"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.500a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M4 10v4h3l4 3.500v-11L7 10z" fill="currentColor"/><path d="M15.5 9.500l5 5M20.5 9.500l-5 5"/>',
  music: '<path d="M9 17.500V6l10-2v11.5"/><circle cx="6.8" cy="17.5" r="2.2" fill="currentColor"/><circle cx="16.8" cy="15.5" r="2.2" fill="currentColor"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.500l5-2.500v8l-5-2.500z" fill="currentColor"/><path d="M8 9.800v4.400l3.6-2.200z" fill="currentColor" stroke="none"/>',
  lock: '<rect x="6" y="11" width="12" height="9" rx="2.5" fill="currentColor"/><path d="M8.5 11V8.500a3.5 3.5 0 0 1 7 0V11"/>',
  check: '<path d="M5 12.500l4.5 4.500L19 7.5"/>',
  star: '<path d="M12 3.500l2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="currentColor" stroke-linejoin="round"/>',
  bolt: '<path d="M13.5 3L6 13.500h5L10 21l8-11h-5.300z" fill="currentColor" stroke-linejoin="round"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c-5 5-5 12 0 17M12 3.500c5 5 5 12 0 17"/>',
  home: '<path d="M4 12l8-7 8 7"/><path d="M6.5 10.500V19h11v-8.5"/>',
  gift: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M3 7.500h18v2.500H3zM12 7.500V20M12 7.500C9 7.5 7.5 3.5 10 3.500c1.5 0 2 2 2 4zM12 7.500c3 0 4.5-4 2-4-1.5 0-2 2-2 4z"/>',
  flag: '<path d="M6 21V4"/><path d="M6 5c4-2 6 2 11 0v8c-5 2-7-2-11 0z" fill="currentColor"/>',
  hand: '<path d="M9 12V5.500a1.5 1.5 0 0 1 3 0V11l5.2 1.200a2 2 0 0 1 1.5 2.300l-.8 4a3 3 0 0 1-3 2.500h-3.400a3 3 0 0 1-2.4-1.200L5.5 15a1.4 1.4 0 0 1 2.1-1.800z" fill="#fff"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  sun: '<circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  rain: '<path d="M7 14a4 4 0 0 1-.6-7.9A5.5 5.5 0 0 1 17 5.6a4.2 4.2 0 0 1 .3 8.4z" fill="currentColor" stroke="none"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5L12 6l2.5-1.5M9.5 19.5L12 18l2.5 1.5"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',
  aurora: '<path d="M3 17c3-8 6-8 9-3s6 5 9-4"/><path d="M3 12c3-6 6-6 9-2s6 3 9-4" opacity=".6"/><circle cx="18" cy="5" r="1" fill="currentColor"/>',
  rainbow: '<path d="M3 18a9 9 0 0 1 18 0"/><path d="M6.5 18a5.5 5.5 0 0 1 11 0" opacity=".7"/><path d="M10 18a2 2 0 0 1 4 0" opacity=".5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor" stroke-linejoin="round"/>',
  trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9.5 17h5"/>',
  medal: '<path d="M8 3l2.5 6M16 3l-2.5 6"/><circle cx="12" cy="14.5" r="5.5" fill="currentColor"/><path d="M12 12v5" stroke="#fff"/>',
  chest: '<rect x="3.5" y="9" width="17" height="10" rx="2" fill="currentColor"/><path d="M3.5 9a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4"/><rect x="10.5" y="11" width="3" height="4" rx="1" fill="#fff" stroke="none"/>',
  flame: '<path d="M12.6 2.4c.7 3.2 3.6 5 4.9 8 1 2.3.9 4.8-.3 6.7a6.3 6.3 0 0 1-11.2-.6c-1-2.4-.5-5 1.1-7.1.3 1.5 1.1 2.6 2.2 3.1-.5-3.6.9-7.2 3.3-10.1z" fill="currentColor" stroke-width="1.6"/><path d="M12.3 11.8c1.4 1.4 2.7 2.8 2.7 4.5a2.7 2.7 0 0 1-5.4.1c0-1.5 1.1-2.9 2.7-4.6z" fill="#fff" stroke="none" opacity=".7"/>',
  journal: '<path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6z"/><path d="M6 3.5v17M9.5 8h5.5M9.5 11h4"/><path d="M15 14.5l1.2 2.3 2.3.3-1.7 1.6.4 2.3"/>',
  stamp: '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.3 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/>',
  left: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  island: '<path d="M3 11.5h18l-3 3.5-3.5 1-2.5 4-2.5-4L6 15z" fill="currentColor" stroke-linejoin="round"/><path d="M9 11V7.5M9 7.5c-1.8-1.6-3.6-1.2-4.5 0M9 7.5c1.6-1.8 3.6-1.6 4.6-.3M9 7.5c-.5-1.8.3-3.2 1.8-3.8"/><circle cx="16.5" cy="9" r="1.6" fill="currentColor"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
}
export function icon(name: string, cls = ''): HTMLSpanElement {
  const s = h('span', 'ic ' + cls)
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[name] || ''}</svg>`
  return s
}
