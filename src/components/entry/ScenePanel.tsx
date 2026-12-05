import { useEffect, useRef, type ComponentType, type MouseEvent } from 'react'
import { ArrowLeft, ArrowRight, House } from 'lucide-react'
import { useI18n } from '../../i18n'
import { PanelCtx } from '../ui'
import { About, Contact, Experience, Extension, Projects, Roles, Skills } from '../Sections'
import { ALL_ASTROS, type AstroId } from './shared'

const BODY: Record<AstroId, ComponentType> = {
  sobre: About, atuacao: Roles, competencias: Skills, experiencia: Experience, projetos: Projects, extensao: Extension, contato: Contact,
}
const IDS = ALL_ASTROS.map(a => a.id)
export const isAstroId = (s: string): s is AstroId => (IDS as string[]).includes(s)

const FOCUSABLE = 'a[href],button:not([disabled]),summary,input,select,textarea,[tabindex]:not([tabindex="-1"])'

// Painel à direita (tela inteira no mobile): dialog com foco gerenciado, rolagem interna
export default function ScenePanel({ id, onGo, onClose }: { id: AstroId; onGo: (id: AstroId) => void; onClose: () => void }) {
  const { t } = useI18n()
  const nav = t.nav as Record<string, string>
  const ref = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const idx = IDS.indexOf(id)
  const prev = IDS[(idx + IDS.length - 1) % IDS.length], next = IDS[(idx + 1) % IDS.length]
  const Body = BODY[id]
  const title = nav[ALL_ASTROS[idx].navKey]
  const full = () => matchMedia('(max-width: 767px)').matches

  useEffect(() => { titleRef.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { bodyRef.current?.scrollTo(0, 0) }, [id])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
      if (e.key === 'Tab') { // foco preso no painel (modal em todas as telas)
        const els = [...ref.current!.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.offsetParent !== null)
        if (!els.length) return
        const a = document.activeElement
        if (e.shiftKey && (a === els[0] || a === titleRef.current)) { e.preventDefault(); els[els.length - 1].focus() }
        else if (!e.shiftKey && a === els[els.length - 1]) { e.preventDefault(); els[0].focus() }
      }
    }
    document.addEventListener('keydown', k)
    const lock = full()
    if (lock) document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); if (lock) document.body.style.overflow = '' }
  }, [onClose])

  // links internos para outro planeta (ex.: "Ver projetos") navegam no painel
  const onBodyClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest('a[href^="#"]')
    const h = a?.getAttribute('href')?.slice(1)
    if (h && isAstroId(h)) { e.preventDefault(); onGo(h) }
  }
  const btn = 'btn-cartoon inline-flex h-12 w-12 items-center justify-center md:h-10 md:w-10'
  const barColor = { sobre: '#F5B700', atuacao: '#F06A1D', experiencia: '#12A38C', projetos: '#F06A1D', competencias: '#6B4E9B', extensao: '#2B3A67', contato: '#2B3A67' }[id]

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="panel-title" className="scene-panel">
      <div className="flex items-start justify-between gap-4 border-b border-border bg-surface px-6 pb-6 pt-6 sm:px-8 sm:pt-8">
        <button type="button" onClick={onClose} aria-label={t.solar.close} className="btn-cartoon inline-flex h-12 w-12 shrink-0 items-center justify-center md:hidden">
          <ArrowLeft className="h-5 w-5" strokeWidth={2.25} aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <h2 id="panel-title" ref={titleRef} tabIndex={-1} style={{ outline: 'none' }} className="font-display text-2xl font-bold leading-[1.12] text-ink outline-none md:text-4xl md:tracking-[-0.02em]">{title}</h2>
          <span aria-hidden="true" className="mt-2 block h-1.5 w-12 rounded-full border border-ink" style={{ backgroundColor: barColor }} />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={onClose} aria-label={t.solar.home} className="btn-cartoon hidden min-h-12 items-center gap-2 px-4 text-sm font-semibold md:inline-flex md:min-h-10">
            <House className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden /><span className="hidden sm:inline">{t.solar.home}</span>
          </button>
          <button type="button" className={btn} aria-label={`${t.solar.prev}: ${nav[ALL_ASTROS[IDS.indexOf(prev)].navKey]}`} onClick={() => onGo(prev)}>
            <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden />
          </button>
          <button type="button" className={btn} aria-label={`${t.solar.next}: ${nav[ALL_ASTROS[IDS.indexOf(next)].navKey]}`} onClick={() => onGo(next)}>
            <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden />
          </button>
        </div>
      </div>
      <div ref={bodyRef} onClick={onBodyClick} className="panel-body min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <PanelCtx.Provider value={true}><Body /></PanelCtx.Provider>
      </div>
      <span role="status" className="sr-only">{title}</span>
    </div>
  )
}
