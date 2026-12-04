import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import pt from './content/pt.json'
import en from './content/en.json'

export type Content = typeof pt
export type Lang = 'pt' | 'en'
const dict: Record<Lang, Content> = { pt, en: en as Content }
const KEY = 'lang'

const norm = (v: string | null | undefined): Lang | null => {
  const p = v?.toLowerCase().split('-')[0]
  return p === 'pt' || p === 'en' ? p : null
}

// Prioridade: ?lang= > localStorage > navigator.languages > pt
function initial(): Lang {
  try {
    const q = norm(new URLSearchParams(location.search).get('lang'))
    if (q) return q
  } catch { /* ignore */ }
  try {
    const s = norm(localStorage.getItem(KEY))
    if (s) return s
  } catch { /* ignore */ }
  for (const l of navigator.languages ?? [navigator.language]) {
    const n = norm(l)
    if (n) return n
  }
  return 'pt'
}

// Rótulos de interface que não vêm dos JSON de conteúdo
export const UI = {
  pt: { skip: 'Pular para o conteúdo', nav: 'Principal', menu: 'Abrir menu', closeMenu: 'Fechar menu' },
  en: { skip: 'Skip to content', nav: 'Main', menu: 'Open menu', closeMenu: 'Close menu' },
} as const

const Ctx = createContext<{ lang: Lang; t: Content; ui: (typeof UI)[Lang]; toggle: () => void; set: (l: Lang) => void } | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initial)
  const t = dict[lang]
  useEffect(() => {
    try { localStorage.setItem(KEY, lang) } catch { /* ignore */ }
    document.documentElement.lang = t.meta.lang
    try {
      const u = new URL(location.href)
      if (u.searchParams.get('lang') !== lang) { u.searchParams.set('lang', lang); history.replaceState(null, '', u) }
    } catch { /* ignore */ }
    document.title = t.meta.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description)
  }, [lang, t])
  const value = useMemo(() => ({ lang, t, ui: UI[lang], toggle: () => setLang(l => (l === 'pt' ? 'en' : 'pt')),
    set: (l: Lang) => setLang(l) }), [lang, t])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useI18n outside provider')
  return c
}
