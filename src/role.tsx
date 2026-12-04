import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

const IDS = ['fullstack', 'support', 'data-engineering', 'data-science', 'ai-engineer']

function read(): string {
  try {
    const r = new URLSearchParams(location.search).get('role')
    return r && IDS.includes(r) ? r : ''
  } catch { return '' }
}

const Ctx = createContext<{ role: string; setRole: (r: string) => void } | null>(null)

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, set] = useState(read)
  const setRole = useCallback((r: string) => {
    set(r)
    try {
      const u = new URL(location.href)
      if (r) u.searchParams.set('role', r); else u.searchParams.delete('role')
      history.replaceState(null, '', u)
    } catch { /* ignore */ }
  }, [])
  return <Ctx.Provider value={{ role, setRole }}>{children}</Ctx.Provider>
}

export function useRole() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useRole outside provider')
  return c
}

// Quais frentes cada projeto atende (estrutural, a partir dos tags/descrições dos JSON)
export const PROJECT_ROLES: Record<string, string[]> = {
  'neo-lis': ['fullstack', 'support'],
  'saude-em-dia': ['fullstack', 'support'],
  bioinova: ['data-engineering', 'data-science'],
  'ai-engieneer': ['ai-engineer'],
  antifraude: ['fullstack'],
  klaiver: ['fullstack'],
  'machine-learning': ['data-science'],
  deeplearning: ['data-science', 'ai-engineer'],
}
