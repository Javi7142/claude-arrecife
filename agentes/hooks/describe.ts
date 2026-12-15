import type { Agent, Status } from '../types'

export type Role =
  | 'main' | 'explorer' | 'planner' | 'builder' | 'tester' | 'reviewer'
  | 'integrator' | 'web' | 'guide' | 'fork' | 'other'

const ROLES: [RegExp, Role, string][] = [
  [/^fork$/i, 'fork', 'Copia'],
  [/explor|search|busca|scout|locat/i, 'explorer', 'Explorador'],
  [/plan|architect|arquitect|diseñ|design/i, 'planner', 'Planificador'],
  [/test|prueba|probador|qa|verif/i, 'tester', 'Probador'],
  [/review|revis|audit|critic|secur/i, 'reviewer', 'Revisor'],
  [/integra|merge|release|deploy/i, 'integrator', 'Integrador'],
  [/web|fetch|research|investig/i, 'web', 'Navegador web'],
  [/guide|guia|guía|docs?\b|document/i, 'guide', 'Guía'],
  [/general|claude|desarroll|develop|coder|build|implement|worker/i, 'builder', 'Constructor'],
]

export function roleOf(type: string): { role: Role; label: string } {
  const found = ROLES.find(([pattern]) => pattern.test(type))
  return found === undefined ? { role: 'other', label: type } : { role: found[1], label: found[2] }
}

export function modelName(id: string): string {
  const found = /claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?!\d)/.exec(id)
  if (found === null) return id === '' ? 'modelo sin dato' : id
  const [, family = '', major, minor] = found
  return `${family[0]!.toUpperCase()}${family.slice(1)} ${major}${minor === undefined ? '' : `.${minor}`}`
}

/** Insignias del pecho: de 1 (Haiku) a 4 (Fable). */
export function modelTier(id: string): number {
  return /fable/i.test(id) ? 4 : /opus/i.test(id) ? 3 : /sonnet/i.test(id) ? 2 : 1
}

const EFFORTS: Record<string, [string, number]> = {
  low: ['bajo', 1], medium: ['medio', 2], high: ['alto', 3], xhigh: ['muy alto', 4], max: ['máximo', 5],
}

export function effortOf(effort: string | null): { label: string; level: number } {
  if (effort === null) return { label: 'aún sin dato', level: 0 }
  if (effort === 'none') return { label: 'no usa', level: 0 }
  const known = EFFORTS[effort]
  if (known !== undefined) return { label: known[0], level: known[1] }
  return { label: effort, level: Math.max(1, Math.min(5, Math.ceil(Number(effort) / 20) || 1)) }
}

export const STATUS: Record<Status, { label: string; color: string }> = {
  pending: { label: 'preparándose', color: 'inactive' },
  running: { label: 'trabajando', color: 'success' },
  waiting: { label: 'esperando', color: 'warning' },
  idle: { label: 'en reposo', color: 'inactive' },
  completed: { label: 'terminado', color: 'suggestion' },
  failed: { label: 'ha fallado', color: 'error' },
  killed: { label: 'detenido', color: 'error' },
}

export const isOver = (status: Status) => status === 'completed' || status === 'failed' || status === 'killed'

export const isActive = (agent: Agent) =>
  agent.status === 'pending' || agent.status === 'running' || agent.status === 'waiting'

export const cut = (text: string, length: number) => {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > length ? `${line.slice(0, length - 1)}…` : line
}

export function elapsed(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s} s`
  if (s < 3600) return `${Math.floor(s / 60)} min ${s % 60} s`
  return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`
}

export const thousands = (n: number) => (n < 1000 ? `${n}` : n < 1e6 ? `${Math.round(n / 1000)}k` : `${(n / 1e6).toFixed(1)}M`)

/** Qué hace una llamada, en una línea. */
export function doing(call: Record<string, unknown>): string {
  const text = (key: string) => (typeof call[key] === 'string' ? (call[key] as string) : '')
  const file = (text('file_path') || text('notebook_path') || text('path')).split(/[\\/]/).pop() ?? ''
  const tool = text('tool')
  switch (tool) {
    case 'Read': return `Lee ${file}`
    case 'Write': return `Escribe ${file}`
    case 'Edit':
    case 'NotebookEdit': return `Edita ${file}`
    case 'Bash':
    case 'PowerShell': return `Ejecuta: ${cut(text('description') || text('command'), 90)}`
    case 'Grep': return `Busca «${cut(text('pattern'), 50)}»`
    case 'Glob': return `Busca archivos ${cut(text('pattern'), 50)}`
    case 'WebSearch': return `Busca en la web «${cut(text('query'), 60)}»`
    case 'WebFetch': return `Lee la web ${cut(text('url'), 70)}`
    case 'Agent':
    case 'Task': return `Lanza un agente: ${cut(text('description'), 70)}`
    case 'SendMessage': return `Escribe a ${cut(text('to'), 40)}`
    case 'Skill': return `Usa la skill ${text('skill')}`
    default: {
      const mcp = /^mcp__(.+?)__(.+)$/.exec(tool)
      return mcp === null ? `Usa ${tool}` : `Usa ${mcp[2]}`
    }
  }
}
