import { createContext, useContext } from 'react'
import en, { type Dict } from './en'
import fr from './fr'
import ar from './ar'
import { AGES, CITIES_AR, EXPERIENCE, ROLES, SECTOR_LABELS, SECTORS, SOURCES } from './data'

export type Lang = 'en' | 'fr' | 'ar'

/** Each language names itself, so a visitor who can't read the current one still finds theirs. */
export const LANGS: { code: Lang; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'ar', label: 'عربي' },
]
const NAMES: Record<Lang, string> = { en: 'English', fr: 'Français', ar: 'العربية' }
export const langName = (l: Lang) => NAMES[l]

const DICTS: Record<Lang, Dict> = { en, fr, ar }
const STORE = 'lang'
const isLang = (v: unknown): v is Lang => v === 'en' || v === 'fr' || v === 'ar'

/**
 * The language in use. Number formatting and data lookups read it directly, so they need no props;
 * App keeps it in state and re-renders the whole page when it changes.
 */
let current: Lang = 'en'
export const currentLang = () => current
export const t = () => DICTS[current]

/** From ?lang=, then the visitor's last choice, then their browser's languages; English otherwise. */
export function initialLang(): Lang {
  const fromUrl = new URLSearchParams(window.location.search).get('lang')
  if (isLang(fromUrl)) return fromUrl
  try {
    const saved = localStorage.getItem(STORE)
    if (isLang(saved)) return saved
  } catch {
    // Storage can be blocked; the browser's languages still work.
  }
  for (const l of navigator.languages ?? []) {
    const code = l.slice(0, 2)
    if (isLang(code)) return code
  }
  return 'en'
}

/** Switches the page: text direction, the lang attribute screen readers use, and the tab title. */
export function applyLang(lang: Lang, remember = false) {
  current = lang
  const html = document.documentElement
  html.lang = lang
  html.dir = lang === 'ar' ? 'rtl' : 'ltr'
  document.title = DICTS[lang].title
  if (remember) {
    // A ?lang= in the address would win over the choice on reload, so it follows the choice.
    const url = new URL(window.location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', lang)
      history.replaceState(history.state, '', url)
    }
    try {
      localStorage.setItem(STORE, lang)
    } catch {
      // Not remembered, but the switch still works for this visit.
    }
  }
}

export const LangContext = createContext<{ lang: Lang; t: Dict; setLang: (l: Lang) => void }>({
  lang: 'en',
  t: en,
  setLang: () => {},
})
export const useLang = () => useContext(LangContext)
export const dictFor = (l: Lang) => DICTS[l]

/** The edge charts grow from: left in English and French, right in Arabic. */
export const startEdge = () => (current === 'ar' ? 'right' : 'left')

const pick = (table: Record<string, { fr: string; ar: string }>, key: string, fallback: string) =>
  current === 'en' ? fallback : (table[key]?.[current] ?? fallback)

export const roleName = (role: string) => pick(ROLES, role, role)
export const sectorName = (key: string, fallback: string) => pick(SECTORS, key, fallback)
export const sectorLabel = (label: string) => SECTOR_LABELS[label]?.[current] ?? label
export const cityName = (slug: string, fallback: string) => (current === 'ar' ? (CITIES_AR[slug] ?? fallback) : fallback)
export const experienceLabel = (e: string) => pick(EXPERIENCE, e, e)
export const ageLabel = (a: string) => pick(AGES, a, a)
export function sourceText(s: { key: string; name: string; publisher: string; note: string | null }) {
  const tr = current === 'en' ? undefined : SOURCES[s.key]?.[current]
  return tr ?? { name: s.name, publisher: s.publisher, note: s.note ?? '' }
}
