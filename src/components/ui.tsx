import { createContext, useContext, type ReactNode } from 'react'

// Dentro do painel da cena, o título e o id ficam no cabeçalho do painel (evita ids duplicados)
export const PanelCtx = createContext(false)

export const wrap = 'mx-auto max-w-5xl px-4 sm:px-6 lg:px-8'

export function Section({ id, title, className = 'py-16', children }: { id: string; title: string; className?: string; children: ReactNode }) {
  if (useContext(PanelCtx)) return <div className="px-4 pb-10 pt-2 sm:px-8">{children}</div>
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={`scroll-mt-24 border-t border-border ${className}`}>
      <div className={wrap}>
        <h2 id={`${id}-h`} className="font-display text-2xl font-semibold text-balance text-ink sm:text-4xl sm:font-bold sm:tracking-[-0.02em]">{title}</h2>
        {children}
      </div>
    </section>
  )
}

export function Stack({ items, className = '' }: { items: string[]; className?: string }) {
  return <p translate="no" className={`text-sm text-ink-muted ${className}`}>{items.join(' · ')}</p>
}
