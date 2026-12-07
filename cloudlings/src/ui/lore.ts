// Cloudpedia stories: one file per language, loaded the first time a card is opened (English is the fallback).
import { lang } from './i18n'

export interface Lore { story: string; trait: string; likes: string; fact: string }
type Book = Record<string, Lore>
const loaders = import.meta.glob<{ default: Book }>('../../data/lore/*.json')
const read = async (code: string): Promise<Book> => {
  const f = loaders[`../../data/lore/${code}.json`]
  try { return f ? (await f()).default : {} } catch { return {} }
}
let en: Book | null = null
let book: Book = {}
let loaded = ''

export async function loadLore(): Promise<void> {
  if (loaded === lang && en) return
  en ||= await read('en')
  book = lang === 'en' ? en : await read(lang)
  loaded = lang
}
export const loreOf = (id: string): Lore | null => book[id] ?? en?.[id] ?? null
