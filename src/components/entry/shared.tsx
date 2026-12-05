import { useId } from 'react'
import { ChevronRight } from 'lucide-react'
import { useI18n } from '../../i18n'

export type AstroId = 'sobre' | 'atuacao' | 'experiencia' | 'projetos' | 'competencias' | 'extensao' | 'contato'

export type Astro = {
  id: AstroId
  navKey: 'about' | 'roles' | 'experience' | 'projects' | 'skills' | 'extension' | 'contact'
  r: number // raio da órbita no viewBox 512
  size: number // diâmetro do corpo (px)
  hit: number // alvo clicável (px)
  start: number // ângulo inicial (graus)
  period: number // segundos
  fill: string
}

export const STAR: Astro = { id: 'sobre', navKey: 'about', r: 0, size: 64, hit: 72, start: 0, period: 0, fill: '#F5B700' }

export const PLANETS: Astro[] = [
  { id: 'atuacao', navKey: 'roles', r: 76, size: 32, hit: 48, start: -45, period: 56, fill: '#EFE6D5' },
  { id: 'experiencia', navKey: 'experience', r: 112, size: 32, hit: 48, start: 25, period: 72, fill: '#12A38C' },
  { id: 'projetos', navKey: 'projects', r: 152, size: 40, hit: 56, start: 150, period: 88, fill: '#F06A1D' },
  { id: 'competencias', navKey: 'skills', r: 186, size: 32, hit: 48, start: -60, period: 98, fill: '#6B4E9B' },
  { id: 'extensao', navKey: 'extension', r: 214, size: 32, hit: 48, start: -140, period: 108, fill: '#2B3A67' },
  { id: 'contato', navKey: 'contact', r: 240, size: 32, hit: 48, start: 85, period: 122, fill: '#3F548A' },
]

export const ALL_ASTROS: Astro[] = [STAR, ...PLANETS]

// Curvas de nível (viewBox 0 0 64 64), um motivo por astro
const CONTOURS: Record<AstroId, string[]> = {
  sobre: [
    'M32 14C40 13 49 19 50 29C51 39 44 49 33 50C22 51 14 43 14 33C14 22 23 15 32 14Z',
    'M32 21C38 20 43 25 43 31C43 38 38 43 32 43C25 43 21 38 21 32C21 26 26 21 32 21Z',
    'M32 27C35 26 38 29 38 32C38 35 35 38 32 38C29 38 26 35 26 32C26 29 29 26 32 27Z',
  ],
  atuacao: [
    'M-2 24C12 18 24 30 38 24C50 19 58 22 66 18',
    'M-2 44C14 38 26 50 40 44C52 39 58 42 66 38',
  ],
  experiencia: [
    'M-2 18C12 13 22 22 34 17C46 12 56 18 66 14',
    'M-2 32C12 27 22 36 34 31C46 26 56 32 66 28',
    'M-2 46C12 41 22 50 34 45C46 40 56 46 66 42',
  ],
  projetos: [
    'M-2 22C10 20 18 28 30 26C42 24 52 30 66 26',
    'M-2 42C12 38 22 46 34 44C46 42 54 48 66 44',
    'M12 54C20 46 30 50 38 44C46 38 54 40 60 34',
    'M32 22C38 22 42 27 41 32C40 38 34 41 29 39C24 37 23 30 26 26C27 24 29 22 32 22Z',
  ],
  competencias: [
    'M-2 20H18V34H40V16H66',
    'M-2 46H26V56H48V40H66',
    'M18 34V50',
  ],
  extensao: [
    'M6 30C8 20 18 16 24 22C29 27 26 36 18 38C10 40 5 36 6 30Z',
    'M40 40C42 32 50 28 56 33C61 38 58 46 51 48C44 50 39 46 40 40Z',
  ],
  contato: [
    'M-2 20C14 18 24 28 22 44C21 52 26 60 30 66',
    'M26 30C32 26 40 28 42 34C44 41 38 47 31 46C25 45 22 36 26 30Z',
  ],
}

export function TopoBody({ id, size, fill, className = '' }: { id: AstroId; size: number; fill: string; className?: string }) {
  const clip = useId()
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" className={`topo-body ${className}`}>
      <defs><clipPath id={clip}><circle cx="32" cy="32" r="31.5" /></clipPath></defs>
      <circle cx="32" cy="32" r="31.5" fill={fill} />
      <g clipPath={`url(#${clip})`} fill="none" stroke={id === 'extensao' || id === 'contato' || id === 'competencias' ? '#F6F5F0' : '#19233D'} strokeWidth="1.5" vectorEffect="non-scaling-stroke">
        {CONTOURS[id].map(d => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}
      </g>
      <circle className="planet-rim" cx="32" cy="32" r="31.5" fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function EntryHeading() {
  const { t } = useI18n()
  return (
    <div className="min-w-0">
      <h1 id="solar-heading" translate="no" className="font-display text-4xl font-bold leading-[1.08] tracking-[-0.02em] text-balance text-ink sm:text-5xl">{t.hero.name}</h1>
      <p translate="no" className="mt-2 text-xl font-semibold text-ink">{t.hero.positions}</p>
    </div>
  )
}

// Lista vertical (mobile da cena solar)
export function AstroList({ className = '', onPick }: { className?: string; onPick?: (id: AstroId) => void }) {
  const { t } = useI18n()
  const nav = t.nav as Record<string, string>
  const hints = t.solar.hints as Record<AstroId, string>
  return (
    <nav aria-label={t.solar.navLabel} className={className}>
      <ol className="relative space-y-2 before:absolute before:bottom-6 before:left-5 before:top-6 before:w-px before:bg-border-strong before:content-['']">
        {ALL_ASTROS.map(a => (
          <li key={a.id}>
            <a href={`#${a.id}`} onClick={onPick ? e => { e.preventDefault(); onPick(a.id) } : undefined} data-astro-link={a.id} className="astro-row group relative flex min-h-14 items-center gap-4 rounded-lg py-2 pr-2 text-ink">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-canvas">
                <TopoBody id={a.id} size={a === STAR ? 40 : 32} fill={a.fill} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="astro-title block font-display text-base font-semibold text-ink">{nav[a.navKey]}</span>
                <span className="block truncate text-sm text-ink-muted">{hints[a.id]}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
