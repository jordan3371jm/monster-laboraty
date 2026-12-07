import en from '../../data/i18n/en.json'

type Dict = Record<string, string>
// English ships in the main bundle (default + fallback); other languages load on demand.
const loaders = import.meta.glob<{ default: Dict }>('../../data/i18n/*.json')
export const LANGS: [string, string][] = [
  ['en', 'English'], ['it', 'Italiano'], ['es', 'Español'], ['pt', 'Português'],
  ['fr', 'Français'], ['de', 'Deutsch'], ['tr', 'Türkçe'], ['ru', 'Русский'],
]
let dict: Dict = en
export let lang = 'en'

export async function setLang(code: string): Promise<void> {
  code = (code || 'en').toLowerCase().slice(0, 2)
  if (!LANGS.some((l) => l[0] === code)) code = 'en'
  lang = code
  document.documentElement.lang = code
  if (code === 'en') { dict = en; return }
  try {
    dict = { ...en, ...(await loaders[`../../data/i18n/${code}.json`]()).default }
  } catch { dict = en; lang = 'en' }
}

export function t(key: string, vars?: Record<string, string | number>): string {
  let s = dict[key] ?? (en as Dict)[key] ?? key
  if (vars) for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]))
  return s
}
