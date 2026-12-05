import { lazy, Suspense, useCallback, useEffect, useState, type CSSProperties } from 'react'
import { ArrowLeft, Pause, Play } from 'lucide-react'
import { useI18n } from '../../i18n'
import ScenePanel, { isAstroId } from './ScenePanel'
import { LangSwitch } from '../Sections'
import { AstroList, EntryHeading, PLANETS, STAR, TopoBody, type AstroId } from './shared'

const SolarEntry3D = lazy(() => import('./SolarEntry3D'))

function canUse3D() {
  try {
    if (!matchMedia('(min-width: 768px)').matches) return false
    const c = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (c.connection?.saveData) return false
    const cv = document.createElement('canvas')
    const gl = cv.getContext('webgl2') || cv.getContext('webgl')
    ;(gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch { return false }
}

function use3D() {
  const [on, setOn] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (failed) { setOn(false); return }
    const m = matchMedia('(min-width: 768px)')
    let id = 0
    const start = () => {
      window.clearTimeout(id)
      if (!m.matches) { setOn(false); return }
      id = window.setTimeout(() => setOn(canUse3D()), 0) // primeira pintura não depende do 3D
    }
    start()
    m.addEventListener('change', start)
    return () => { window.clearTimeout(id); m.removeEventListener('change', start) }
  }, [failed])
  return { on, fail: () => setFailed(true) }
}

function useReducedMotion() {
  const [r, setR] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const f = () => setR(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return r
}

export default function SolarEntry() {
  const { t } = useI18n()
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const [active, setActive] = useState<AstroId | null>(null)
  const [open, setOpen] = useState<AstroId | null>(null)
  const nav = t.nav as Record<string, string>
  const stopped = paused || reduced
  const { on: want3d, fail } = use3D()

  const setHash = (h: string) => {
    try { const u = new URL(location.href); u.hash = h; history.replaceState(history.state, '', u); window.dispatchEvent(new Event('hashchange')) } catch { /* ignore */ }
  }
  const openAstro = useCallback((id: AstroId) => { setOpen(id); setHash(id) }, [])
  const close = useCallback(() => {
    setOpen(prev => {
      if (prev) requestAnimationFrame(() => [...document.querySelectorAll<HTMLElement>(`[data-astro-link="${prev}"]`)].find(el => el.offsetParent !== null)?.focus({ preventScroll: true }))
      return null
    })
    setHash('')
  }, [])

  // link direto: #secao abre o painel
  useEffect(() => {
    const h = location.hash.slice(1)
    if (isAstroId(h)) {
      setOpen(h)
      const id = window.setTimeout(() => window.scrollTo(0, 0), 60)
      return () => window.clearTimeout(id)
    }
  }, [])
  useEffect(() => { // navbar, voltar/avançar e hash manual abrem/fecham o painel
    const f = () => { const h = location.hash.slice(1); setOpen(isAstroId(h) ? h : null) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  const bind = (id: AstroId) => ({
    onMouseEnter: () => setActive(id), onMouseLeave: () => setActive(null),
    onFocus: () => setActive(id), onBlur: () => setActive(null),
    onClick: (e: React.MouseEvent) => { e.preventDefault(); openAstro(id) },
  })

  return (
    <section id="inicio" tabIndex={-1} aria-labelledby="solar-heading" data-open={open ?? undefined}
      className="scene relative min-h-svh bg-canvas outline-none md:h-[max(34rem,100svh)] md:overflow-hidden md:bg-space">
      <div className="s3-wrap hidden md:block">
        {want3d && (
          <Suspense fallback={null}>
            <SolarEntry3D stopped={stopped} reduced={reduced} open={open} onOpen={openAstro} onReady={() => {}} onFail={fail} />
          </Suspense>
        )}
        <nav aria-label={t.solar.navLabel} hidden={want3d} className="s3-fallback items-center justify-center md:flex">
          <div className="solar-stage" data-paused={stopped} data-interacting={active !== null}>
            <svg viewBox="0 0 512 512" aria-hidden="true" focusable="false" className="pointer-events-none h-full w-full overflow-visible">
              {PLANETS.map(p => (
                <circle key={p.id} className="orbit-ring" cx="256" cy="256" r={p.r} fill="none" data-active={active === p.id} />
              ))}
            </svg>

            <a href="#sobre" data-astro-link="sobre" className="planet-link" data-active={active === 'sobre'} style={{ '--hit': `${STAR.hit}px`, zIndex: 15 } as CSSProperties}
              {...bind('sobre')}>
              <TopoBody id="sobre" size={STAR.size} fill={STAR.fill} />
              <span className="planet-label font-display font-semibold">{nav.about}</span>
            </a>

            {PLANETS.map(p => (
              <div key={p.id} className="orbit-arm" data-active={active === p.id}
                style={{ '--start': `${p.start}deg`, '--dur': `${p.period}s`, '--radius': p.r } as CSSProperties}>
                <div className="orbit-offset">
                  <div className="planet-upright">
                    <a href={`#${p.id}`} data-astro-link={p.id} className="planet-link" data-active={active === p.id} style={{ '--hit': `${p.hit}px` } as CSSProperties} {...bind(p.id)}>
                      <TopoBody id={p.id} size={p.size} fill={p.fill} />
                      <span className="planet-label font-medium">{nav[p.navKey]}</span>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </nav>
      </div>

      <div className="scene-ui mx-auto flex w-full max-w-[88rem] flex-col justify-between px-4 py-6 sm:px-6 md:pointer-events-none md:absolute md:inset-0 md:px-10 md:py-8">
        <div data-dot-mask className="scene-head md:max-w-[34rem]"><EntryHeading /></div>
        <AstroList className="my-8 md:hidden" onPick={openAstro} />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-border pt-4 md:pointer-events-none md:border-ink/20">
          <div data-dot-mask className="hidden flex-wrap items-center gap-4 md:flex md:pointer-events-auto">
            <button type="button" aria-pressed={stopped} disabled={reduced} onClick={() => setPaused(p => !p)}
              className="btn-cartoon inline-flex min-h-10 items-center gap-2 px-4 text-sm font-semibold disabled:cursor-default disabled:opacity-100">
              {stopped ? <Play className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden /> : <Pause className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />}
              {reduced ? t.solar.reducedMotion : paused ? t.solar.resume : t.solar.pause}
            </button>
            <p className="scene-hint hidden max-w-[52ch] text-sm font-medium text-ink xl:block">{t.solar.instruction}</p>
          </div>
          <div data-dot-mask className="flex items-center gap-4 md:pointer-events-auto">
            <LangSwitch />
            <p className="text-sm tabular-nums text-ink">{t.footer.rights}</p>
          </div>
        </div>
      </div>

      {open && (
        <button type="button" onClick={close} aria-label={t.solar.close} title={t.solar.close}
          className="btn-cartoon absolute left-6 top-6 z-30 hidden h-12 w-12 items-center justify-center md:inline-flex">
          <ArrowLeft className="h-5 w-5" strokeWidth={2.25} aria-hidden />
        </button>
      )}
      {open && <ScenePanel id={open} onGo={openAstro} onClose={close} />}
    </section>
  )
}
