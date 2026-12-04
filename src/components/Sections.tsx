import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, Copy, Menu, X } from 'lucide-react'
import { useI18n, type Lang } from '../i18n'
import { PROJECT_ROLES, useRole } from '../role'
import { Section, Stack, wrap } from './ui'

const NAV = [
  ['about', 'sobre'], ['roles', 'atuacao'], ['experience', 'experiencia'],
  ['projects', 'projetos'], ['extension', 'extensao'], ['contact', 'contato'],
] as const

export function Header() {
  const { t, ui, lang, set } = useI18n()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  useEffect(() => {
    const els = NAV.map(([, id]) => document.getElementById(id)).filter((e): e is HTMLElement => !!e)
    const io = new IntersectionObserver(es => {
      for (const e of es) if (e.isIntersecting) setActive(e.target.id)
    }, { rootMargin: '-96px 0px -60% 0px' })
    els.forEach(e => io.observe(e))
    const onScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) setActive('contato')
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { io.disconnect(); window.removeEventListener('scroll', onScroll) }
  }, [])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  const nav = t.nav as Record<string, string>
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-canvas">
      <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
        <a href="#inicio" translate="no" className="inline-flex min-h-12 min-w-0 items-center truncate py-2 font-display text-base font-bold text-ink">{t.hero.name}</a>
        <nav aria-label={ui.nav} className="hidden items-center gap-6 md:flex">
          {NAV.map(([k, id]) => (
            <a key={k} href={`#${id}`} aria-current={active === id ? 'true' : undefined}
              className={`py-2 text-sm font-medium hover:text-ink ${active === id ? 'text-ink underline decoration-accent decoration-2 underline-offset-8' : 'text-ink-muted'}`}>{nav[k]}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <div role="group" aria-label={t.ui.langGroup} className="inline-flex items-center divide-x divide-border overflow-hidden rounded-lg border border-border bg-canvas">
            {(['pt', 'en'] as Lang[]).map(l => (
              <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => set(l)}
                className={`min-h-12 min-w-12 cursor-pointer px-2 text-sm font-medium md:min-h-8 md:min-w-10 ${lang === l ? 'bg-surface-subtle text-ink' : 'bg-transparent text-ink-muted hover:text-ink'}`}>{l.toUpperCase()}</button>
            ))}
          </div>
          <button type="button" aria-label={open ? ui.closeMenu : ui.menu} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(o => !o)}
            className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-lg text-ink hover:bg-surface-subtle md:hidden">
            {open ? <X className="h-4 w-4" strokeWidth={2} aria-hidden /> : <Menu className="h-4 w-4" strokeWidth={2} aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <div className="absolute inset-x-0 top-full md:hidden">
          <nav id="mobile-nav" aria-label={ui.nav} className="floating-panel mx-4 mt-2 flex flex-col gap-2 p-2">
            {NAV.map(([k, id]) => (
              <a key={k} href={`#${id}`} onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-lg px-4 text-base font-medium text-ink hover:bg-surface-subtle">{nav[k]}</a>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}

export function Hero() {
  const { t } = useI18n()
  const d = (ms: number) => ({ '--stagger-delay': `${ms}ms` }) as React.CSSProperties
  const link = 'editorial-link inline-flex min-h-12 items-center text-ink-muted sm:min-h-8'
  return (
    <section id="inicio" aria-label={t.hero.name} className="scroll-mt-24 py-16 md:py-28 lg:py-32">
      <div className={`${wrap} grid grid-cols-1 items-start gap-8 md:grid-cols-[1fr_auto] md:items-center md:gap-16`}>
        <div className="min-w-0">
          <div className="hero-stagger" style={d(0)}>
            <h1 translate="no" className="font-display text-4xl font-bold leading-[1.08] tracking-[-0.02em] text-balance text-ink sm:text-5xl">{t.hero.name}</h1>
            <p className="mt-4 max-w-[60ch] text-xl font-medium text-pretty text-ink">{t.hero.result}</p>
          </div>
          <div className="hero-stagger mt-8" style={d(120)}>
            <a href="#projetos" className="btn-base btn-primary">{t.hero.ctaPrimary.label}</a>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 text-sm font-medium">
              <a translate="no" className={link} href="https://github.com/rhonnyesoaress" target="_blank" rel="noopener noreferrer">GitHub</a>
              <a translate="no" className={link} href="https://linkedin.com/in/rhonnye-wendell" target="_blank" rel="noopener noreferrer">LinkedIn</a>
              <a className={link} href={`mailto:${t.contact.email}`}>{t.contact.email}</a>
            </div>
          </div>
        </div>
        <div className="hero-stagger order-first md:order-none" style={d(60)}>
          <div className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-surface-subtle outline outline-1 -outline-offset-1 outline-ink/10 sm:h-36 sm:w-36 md:h-40 md:w-40">
            <img src="/linkedin.jpg" alt={t.hero.name} width={160} height={160} loading="eager" className="h-full w-full object-cover object-top" />
          </div>
        </div>
      </div>
    </section>
  )
}

export function About() {
  const { t } = useI18n()
  return (
    <Section id="sobre" title={t.about.title} className="py-20 sm:py-24">
      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 space-y-4 lg:col-span-7">
          {t.about.paragraphs.map((p, i) => (
            <p key={i} className={`max-w-[60ch] text-base text-pretty ${i === 0 ? 'text-ink' : 'text-ink-muted'}`}>{p}</p>
          ))}
        </div>
        <div className="min-w-0 space-y-6 border-t border-border pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div>
            <h3 className="font-display text-xl font-semibold text-ink">{t.education.title}</h3>
            <dl className="mt-4 space-y-4">
              {t.education.items.map(e => (
                <div key={e.degree}>
                  <dt className="text-base font-medium text-ink">{e.degree}</dt>
                  <dd className="text-sm text-ink-muted"><span translate="no">{e.institution}</span> · <span className="whitespace-nowrap">{e.location}</span></dd>
                  <dd className="text-sm tabular-nums text-ink-muted">{e.period}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="border-t border-border pt-6">
            <h3 className="font-display text-xl font-semibold text-ink">{t.languages.title}</h3>
            <dl className="mt-4 divide-y divide-border">
              {t.languages.items.map(l => (
                <div key={l.name} className="flex items-baseline justify-between gap-4 py-2 text-base">
                  <dt className="text-ink">{l.name}</dt>
                  <dd className="text-ink-muted">{l.level}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </Section>
  )
}

export function Roles() {
  const { t } = useI18n()
  const { setRole } = useRole()
  return (
    <Section id="atuacao" title={t.roles.title}>
      <p className="mt-2 max-w-[60ch] text-base text-pretty text-ink-muted">{t.roles.subtitle}</p>
      <ul className="mt-8 divide-y divide-border border-y border-border">
        {t.roles.items.map(r => (
          <li key={r.id} className="grid grid-cols-1 items-baseline gap-2 py-4 sm:py-6 md:grid-cols-[208px_1fr_auto] md:gap-8">
            <h3 translate={r.id === 'ai-engineer' ? 'no' : undefined} className="font-display text-xl font-semibold text-ink">{r.title}</h3>
            <div className="min-w-0">
              <p className="max-w-[60ch] text-base text-pretty text-ink-muted">{r.summary}</p>
              <Stack items={r.stack} className="mt-2" />
            </div>
            <a href="#projetos" onClick={() => setRole(r.id)} aria-label={`${t.roles.link}: ${r.title}`} className="editorial-link inline-flex min-h-12 shrink-0 items-center text-sm font-medium md:min-h-8">{t.roles.link}</a>
          </li>
        ))}
      </ul>
    </Section>
  )
}

export function Experience() {
  const { t } = useI18n()
  const { projects } = t
  return (
    <Section id="experiencia" title={t.experience.title}>
      <div className="mt-8 divide-y divide-border border-t border-border">
        {t.experience.items.map(e => {
          const link = (e as { link?: { href: string } }).link
          return (
            <article key={e.role} className="grid grid-cols-1 items-start gap-2 py-6 sm:py-8 md:grid-cols-[192px_1fr] md:gap-8">
              <div className="min-w-0">
                <p className="text-sm tabular-nums text-ink-muted">{e.period.replace('Atual', t.experience.current).replace('Present', t.experience.current)}</p>
                <p translate="no" className="mt-2 text-sm text-ink-muted">{e.org} · {e.context}</p>
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-xl font-semibold text-balance text-ink">{e.role}</h3>
                <ul className="mt-4 max-w-[60ch] list-disc space-y-2 pl-6 text-base text-pretty text-ink-muted">
                  {e.bullets.map((b, i) => <li key={i}>{b}</li>)}
                </ul>
                {link && (
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className="editorial-link mt-4 inline-flex min-h-12 items-center gap-2 text-sm font-medium sm:min-h-8">
                    {projects.labels.map}<ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
                  </a>
                )}
                <Stack items={e.tags} className="mt-4" />
              </div>
            </article>
          )
        })}
      </div>
    </Section>
  )
}

type Item = (typeof import('../content/pt.json'))['projects']['items'][number] & { trace?: { label: string; text: string }[] }

export function Projects() {
  const { t } = useI18n()
  const { role, setRole } = useRole()
  const { labels } = t.projects
  const items = t.projects.items as Item[]
  const count = (r: string) => items.filter(i => !r || PROJECT_ROLES[i.id]?.includes(r)).length
  const shown = items.filter(i => !role || PROJECT_ROLES[i.id]?.includes(role))
  const anchors = shown.filter(i => i.trace)
  const others = shown.filter(i => !i.trace)
  const opts = [['', labels.all], ...t.roles.items.map(r => [r.id, (r as { short: string }).short])]
  return (
    <Section id="projetos" title={t.projects.title}>
      <div role="group" aria-label={labels.filterLabel} className="mb-8 mt-6 flex flex-wrap gap-2">
        {opts.map(([id, label]) => (
          <button key={id || 'all'} type="button" aria-pressed={role === id} onClick={() => setRole(id)}
            className={`min-h-12 cursor-pointer rounded-lg border px-4 text-sm font-medium transition-[background-color,color,border-color,transform] duration-[120ms] ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100 sm:min-h-8 ${role === id ? 'border-transparent bg-accent text-white' : 'border-border bg-canvas text-ink-muted hover:bg-surface-subtle hover:text-ink'}`}>
            <span translate={id === 'ai-engineer' ? 'no' : undefined}>{label}</span> <span className="tabular-nums">({count(id)})</span>
          </button>
        ))}
      </div>
      {anchors.length > 0 && (
        <div className="divide-y divide-border border-y border-border">
          {anchors.map((p, idx) => (
            <article key={p.id} className="min-w-0 py-6 sm:py-8">
              <div className="grid grid-cols-1 items-baseline gap-4 md:grid-cols-[1fr_auto] md:gap-8">
                <div className="min-w-0">
                  <h3 translate={p.id === 'bioinova' ? undefined : 'no'} className={`font-display font-semibold text-balance text-ink ${idx === 0 ? 'text-2xl' : 'text-xl'}`}>{p.title}</h3>
                  <p className="mt-2 text-sm text-ink-muted">{p.kicker}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-6 text-sm">
                  {p.repo && <a className="editorial-link inline-flex min-h-12 items-center font-medium sm:min-h-8" href={p.repo} target="_blank" rel="noopener noreferrer" aria-label={`${labels.repo}: ${p.title}`}>{labels.repo}</a>}
                  {p.demo && <a className="editorial-link inline-flex min-h-12 items-center gap-2 font-medium sm:min-h-8" href={p.demo} target="_blank" rel="noopener noreferrer" aria-label={`${labels.demo}: ${p.title}`}>{labels.demo}<ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden /></a>}
                  {!p.repo && !p.demo && <span className="text-ink-muted">{labels.internal}</span>}
                </div>
              </div>
              <p className="mt-2 max-w-[60ch] text-base text-pretty text-ink-muted">{p.description}</p>
              <details className="mt-4">
                <summary aria-label={`${labels.inspect}: ${p.title}`} className="trace-summary inline-flex min-h-12 cursor-pointer select-none items-center gap-2 text-sm font-medium text-accent hover:text-accent-hover sm:min-h-8">
                  {labels.inspect}<ChevronDown className="trace-chevron h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
                </summary>
                <div className="mt-4 space-y-6 border-t border-border pt-4">
                  <ol className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${p.trace!.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
                    {p.trace!.map(s => (
                      <li key={s.label} className="min-w-0 border-t-2 border-border-strong pt-2">
                        <p className="text-sm font-semibold text-ink">{s.label}</p>
                        <p className="mt-2 text-sm tabular-nums text-pretty text-ink-muted">{s.text}</p>
                      </li>
                    ))}
                  </ol>
                  <div>
                    <p className="text-sm font-semibold text-ink">{labels.stack}</p>
                    <Stack items={p.tags} className="mt-2" />
                  </div>
                </div>
              </details>
            </article>
          ))}
        </div>
      )}
      {others.length > 0 && (
        <>
          <h3 className="mb-4 mt-12 font-display text-xl font-semibold text-ink">{labels.others}</h3>
          <ul className="divide-y divide-border border-y border-border">
            {others.map(p => (
              <li key={p.id} className="grid grid-cols-1 items-baseline gap-2 py-4 md:grid-cols-[224px_1fr_auto] md:gap-6">
                <h4 className="text-base font-medium text-ink">{p.title}</h4>
                <p className="max-w-[60ch] text-base text-pretty text-ink-muted">{p.description}</p>
                <div className="flex flex-wrap items-center gap-6 text-sm">
                  {p.repo && <a className="editorial-link inline-flex min-h-12 items-center font-medium sm:min-h-8" href={p.repo} target="_blank" rel="noopener noreferrer" aria-label={`${labels.repo}: ${p.title}`}>{labels.repo}</a>}
                  {p.demo && <a className="editorial-link inline-flex min-h-12 items-center gap-2 font-medium sm:min-h-8" href={p.demo} target="_blank" rel="noopener noreferrer" aria-label={`${labels.demo}: ${p.title}`}>{labels.demo}<ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden /></a>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  )
}

export function Extension() {
  const { t } = useI18n()
  const [aws, ia] = t.extension.items
  const [iaName, ...iaRest] = ia.org.split(' – ')
  const iaOrg = iaRest.join(' – ')
  return (
    <Section id="extensao" title={t.extension.title} className="py-16 sm:py-20">
      <div className="mt-8 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="aspect-video w-full overflow-hidden rounded-2xl bg-surface-subtle outline outline-1 -outline-offset-1 outline-ink/10 lg:col-span-7">
          <img src="/ia-para-todos-1.jpg" alt={t.hero.photoAlt} width={800} height={450} loading="lazy" className="h-full w-full object-cover object-center" />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <h3 translate="no" className="font-display text-xl font-semibold text-ink">{iaName}</h3>
          <p className="mt-2 text-sm tabular-nums text-ink-muted"><span translate="no">{iaOrg}</span> · {ia.period} · {ia.role}</p>
          <p className="mt-4 max-w-[60ch] text-base text-pretty text-ink-muted">{ia.description}</p>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-1 items-baseline gap-2 border-t border-border pt-8 md:grid-cols-[240px_1fr] md:gap-8">
        <div className="min-w-0">
          <h3 translate="no" className="font-display text-xl font-semibold text-ink">{aws.org}</h3>
          <p className="mt-2 text-sm tabular-nums text-ink-muted">{aws.period}</p>
        </div>
        <p className="max-w-[60ch] text-base text-pretty text-ink-muted">{aws.description}</p>
      </div>
    </Section>
  )
}

export function Skills() {
  const { t } = useI18n()
  return (
    <Section id="skills" title={t.skills.title}>
      <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-8 border-t border-border pt-8 sm:grid-cols-2 lg:grid-cols-3">
        {t.skills.groups.map(g => (
          <div key={g.name} className="min-w-0">
            <h3 className="mb-4 border-b border-border pb-2 font-display text-xl font-semibold text-ink">{g.name}</h3>
            <ul className="space-y-2 text-base text-ink-muted">
              {g.items.map(i => <li key={i}>{i}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-8 border-t border-border pt-6 text-sm text-ink-muted">
        <span className="font-medium text-ink">{t.skills.learning.title}:</span> <span translate="no">{t.skills.learning.items.join(', ')}</span>
      </p>
    </Section>
  )
}

export function Contact() {
  const { t } = useI18n()
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const id = window.setTimeout(() => setDone(false), 2000)
    return () => clearTimeout(id)
  }, [done])
  const copy = async () => {
    try { await navigator.clipboard.writeText(t.contact.email); setDone(true) } catch { /* sem clipboard */ }
  }
  const row = 'flex min-h-12 items-center justify-between py-2 text-base font-medium text-ink hover:text-accent'
  return (
    <Section id="contato" title={t.contact.title} className="py-20 sm:py-24">
      <div className="mt-8 grid grid-cols-1 items-start gap-8 md:grid-cols-[1.25fr_0.75fr]">
        <div className="min-w-0">
          <p className="max-w-[60ch] text-base text-pretty text-ink-muted">{t.contact.text}</p>
          <p className="mt-6">
            <a href={`mailto:${t.contact.email}`} className="editorial-link inline-flex min-h-12 items-center break-all font-display text-2xl font-semibold">{t.contact.email}</a>
          </p>
          <button type="button" onClick={copy} className="btn-base btn-primary mt-6">
            {done ? <Check className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden /> : <Copy className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />}
            {done ? t.contact.copied : t.contact.copy}
          </button>
          <span aria-live="polite" className="sr-only">{done ? t.contact.copied : ''}</span>
        </div>
        <div className="min-w-0 border-t border-border pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
          <div className="divide-y divide-border">
            {t.contact.links.map(l => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={row}>
                <span translate="no">{l.label}</span>
                <span translate="no" className="text-sm text-ink-muted">{l.label === 'GitHub' ? '@rhonnyesoaress' : '/in/rhonnye-wendell'}</span>
              </a>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-muted">{t.contact.location}</p>
        </div>
      </div>
    </Section>
  )
}

export function Footer() {
  const { t } = useI18n()
  return (
    <footer className="border-t border-border bg-canvas py-8">
      <div className={`${wrap} flex flex-col items-center justify-between gap-4 text-sm text-ink-muted sm:flex-row`}>
        <p className="tabular-nums">{t.footer.rights}</p>
        <a href="#inicio" className="editorial-link inline-flex min-h-12 items-center font-medium sm:min-h-8">{t.footer.backToTop}</a>
      </div>
    </footer>
  )
}
