import { useContext } from 'react'
import { ArrowUpRight, ChevronDown, Database, Mail } from 'lucide-react'
import { siGithub, siInstagram } from 'simple-icons'
import { useI18n, type Lang } from '../i18n'
import { PROJECT_ROLES, useRole } from '../role'
import { PanelCtx, Section, Stack } from './ui'
import { techOf } from './techIcons'

// Seletor de idioma (fica no rodapé da cena; o site não tem barra de topo)
export function LangSwitch() {
  const { t, lang, set } = useI18n()
  return (
    <div role="group" aria-label={t.ui.langGroup} className="inline-flex items-center divide-x divide-border overflow-hidden rounded-lg border border-ink/20 bg-canvas">
      {(['pt', 'en'] as Lang[]).map(l => (
        <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => set(l)}
          className={`min-h-12 min-w-12 cursor-pointer px-2 text-sm font-medium md:min-h-10 md:min-w-10 ${lang === l ? 'bg-surface-subtle text-ink' : 'bg-transparent text-ink-muted hover:text-ink'}`}>{l.toUpperCase()}</button>
      ))}
    </div>
  )
}

export function About() {
  const { t } = useI18n()
  const inPanel = useContext(PanelCtx)
  return (
    <Section id="sobre" title={t.about.title} className="py-20 sm:py-24">
      {inPanel && (
        <div className="mt-2 flex items-center gap-4">
          <img src="/linkedin.jpg" alt={t.hero.name} width={160} height={160} loading="eager" className="h-32 w-32 shrink-0 rounded-2xl object-cover object-top outline outline-1 -outline-offset-1 outline-ink/10 sm:h-44 sm:w-44" />
          <p className="min-w-0 max-w-[60ch] text-base font-medium text-pretty text-ink">{t.about.intro} {t.hero.result}</p>
        </div>
      )}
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
                <div key={e.degree} className="flex items-center gap-4">
                  <img src={e.institution.includes('IFPB') ? '/logos/ifpb.svg' : '/logos/ufpb.svg'} alt="" width={48} height={56} loading="lazy" decoding="async" className="h-14 w-12 shrink-0 object-contain" />
                  <div className="min-w-0">
                    <dt className="text-base font-medium text-ink">{e.degree}</dt>
                    <dd className="text-sm text-ink-muted"><span translate="no">{e.institution}</span> · <span className="whitespace-nowrap">{e.location}</span></dd>
                    <dd className="text-sm tabular-nums text-ink-muted">{e.period}</dd>
                  </div>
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
          const logo = (e as { logo?: { src: string; w: number; h: number } }).logo
          return (
            <article key={e.role} className="grid grid-cols-1 items-start gap-2 py-6 sm:py-8 md:grid-cols-[192px_1fr] md:gap-8">
              <div className="min-w-0">
                {logo && (
                  <div className="mb-4 inline-flex h-28 items-center justify-center rounded-2xl bg-white px-4 py-3 outline outline-1 -outline-offset-1 outline-ink/10">
                    <img src={logo.src} alt={`Logo ${e.org}`} width={logo.w} height={logo.h} loading="lazy" decoding="async" className="h-full w-auto max-w-[14rem] object-contain" />
                  </div>
                )}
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

type Item = (typeof import('../content/pt.json'))['projects']['items'][number] & { trace?: { label: string; text: string }[]; logo?: { src: string; w: number; h: number } }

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
            className={`min-h-12 cursor-pointer rounded-lg border px-4 text-sm font-medium transition-[background-color,color,border-color,transform] duration-[120ms] ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100 sm:min-h-8 ${role === id ? 'border-transparent bg-night text-white' : 'border-border-strong bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink'}`}>
            <span translate={id === 'ai-engineer' ? 'no' : undefined}>{label}</span> <span className="tabular-nums">({count(id)})</span>
          </button>
        ))}
      </div>
      {anchors.length > 0 && (
        <div className="divide-y divide-border border-y border-border">
          {anchors.map((p, idx) => (
            <article key={p.id} className="min-w-0 py-6 sm:py-8">
              <div className="project-head grid grid-cols-1 items-baseline gap-4 md:grid-cols-[1fr_auto] md:gap-8">
                <div className="min-w-0">
                  {p.logo && (
                    <div className="mb-4 inline-flex h-32 items-center justify-center overflow-hidden rounded-2xl bg-black outline outline-1 -outline-offset-1 outline-ink/10">
                      <img src={p.logo.src} alt={`Logo ${p.title}`} width={p.logo.w} height={p.logo.h} loading="lazy" decoding="async" className="h-full w-auto object-contain" />
                    </div>
                  )}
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
  const awsPhoto = (aws as { photo?: { src: string; w: number; h: number; alt: string } }).photo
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
      <div className="mt-8 grid grid-cols-1 items-center gap-8 border-t border-border pt-8 lg:grid-cols-12">
        {awsPhoto && (
          <div className="aspect-video w-full max-w-[596px] overflow-hidden rounded-2xl bg-surface-subtle outline outline-1 -outline-offset-1 outline-ink/10 lg:col-span-7">
            <img src={awsPhoto.src} alt={awsPhoto.alt} width={awsPhoto.w} height={awsPhoto.h} loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
          </div>
        )}
        <div className="min-w-0 lg:col-span-5">
          <h3 translate="no" className="font-display text-xl font-semibold text-ink">{aws.org}</h3>
          <p className="mt-2 text-sm tabular-nums text-ink-muted">{aws.period}</p>
          <p className="mt-4 max-w-[60ch] text-base text-pretty text-ink-muted">{aws.description}</p>
        </div>
      </div>
    </Section>
  )
}

function TechTile({ name }: { name: string }) {
  const tech = techOf(name)
  if (tech.kind === 'concept') return null
  // logo direto na caixa, fundo transparente, numa área fixa de 32px para todas alinharem
  return (
    <li className="flex min-h-14 min-w-0 items-center gap-3 rounded-xl border border-border bg-white px-3 py-2">
      <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center">
        {tech.kind === 'logo' && <svg viewBox="-0.5 -0.5 25 25" className="block h-7 w-7 overflow-visible" focusable="false"><path d={tech.icon.path} fill={`#${tech.icon.hex}`} {...(tech.light ? { stroke: '#19233D', strokeWidth: 0.9, strokeLinejoin: 'round' as const, paintOrder: 'stroke' } : {})} /></svg>}
        {tech.kind === 'img' && <img src={tech.src} alt="" width={28} height={28} loading="lazy" decoding="async" className="block h-8 w-8 object-contain" />}
        {tech.kind === 'sql' && <Database className="block h-7 w-7 text-[#336791]" strokeWidth={2} />}
      </span>
      <span translate="no" className="min-w-0 text-sm font-medium leading-tight text-ink">{name}</span>
    </li>
  )
}

export function Skills() {
  const { t } = useI18n()
  const groups = [...t.skills.groups, { name: t.skills.learning.title, items: t.skills.learning.items }]
  return (
    <Section id="competencias" title={t.skills.title}>
      <div className="mt-8 space-y-10 border-t border-border pt-8">
        {groups.map(g => {
          const concepts = g.items.filter(i => techOf(i).kind === 'concept')
          return (
            <div key={g.name} className="min-w-0">
              <h3 className="mb-4 font-display text-xl font-semibold text-ink">{g.name}</h3>
              <ul className="tech-grid grid gap-3">
                {g.items.map(i => <TechTile key={i} name={i} />)}
              </ul>
              {concepts.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {concepts.map(i => <li key={i} className="rounded-full border border-border px-3 py-1 text-sm text-ink-muted">{i}</li>)}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </Section>
  )
}

// ícones das redes (Simple Icons CC0; LinkedIn da Devicon MIT), na cor do texto
const LINKEDIN_PATH = 'M116 3H12a8.91 8.91 0 00-9 8.8v104.42a8.91 8.91 0 009 8.78h104a8.93 8.93 0 009-8.81V11.77A8.93 8.93 0 00116 3zM39.17 107H21.06V48.73h18.11zm-9-66.21a10.5 10.5 0 1110.49-10.5 10.5 10.5 0 01-10.54 10.48zM107 107H88.89V78.65c0-6.75-.12-15.44-9.41-15.44s-10.87 7.36-10.87 15V107H50.53V48.73h17.36v8h.24c2.42-4.58 8.32-9.41 17.13-9.41C103.6 47.28 107 59.35 107 75z'
function SocialIcon({ label }: { label: string }) {
  const cls = 'h-[18px] w-[18px] shrink-0'
  if (label === 'LinkedIn') return <svg viewBox="0 0 128 128" className={cls} aria-hidden="true" focusable="false"><path d={LINKEDIN_PATH} fill="currentColor" /></svg>
  const icon = label === 'GitHub' ? siGithub : label === 'Instagram' ? siInstagram : null
  if (icon) return <svg viewBox="0 0 24 24" className={cls} aria-hidden="true" focusable="false"><path d={icon.path} fill="currentColor" /></svg>
  return <Mail className={cls} strokeWidth={2} aria-hidden />
}

export function Contact() {
  const { t } = useI18n()
  const row = 'flex min-h-12 items-center justify-between py-2 text-base font-medium text-ink hover:text-accent'
  return (
    <Section id="contato" title={t.contact.title} className="py-20 sm:py-24">
      <div className="mt-8 grid grid-cols-1 items-start gap-8 md:grid-cols-[1.25fr_0.75fr]">
        <div className="min-w-0">
          <p className="max-w-[60ch] text-base text-pretty text-ink-muted">{t.contact.text}</p>
        </div>
        <div className="min-w-0 border-t border-border pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
          <div className="divide-y divide-border">
            <a href={`mailto:${t.contact.email}`} className={row}>
              <span className="inline-flex items-center gap-2.5"><SocialIcon label="E-mail" />E-mail</span>
              <span translate="no" className="min-w-0 break-all text-right text-sm text-ink-muted">{t.contact.email}</span>
            </a>
            {t.contact.links.map(l => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.ariaLabel} className={row}>
                <span translate="no" className="inline-flex items-center gap-2.5"><SocialIcon label={l.label} />{l.label}</span>
                <span translate="no" className="text-sm text-ink-muted">{l.handle}</span>
              </a>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-muted">{t.contact.location}</p>
        </div>
      </div>
    </Section>
  )
}
