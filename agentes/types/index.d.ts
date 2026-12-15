export type Status = 'pending' | 'running' | 'waiting' | 'idle' | 'completed' | 'failed' | 'killed'

export type Agent = {
  id: string
  order: number
  name: string
  task: string
  prompt: string
  type: string
  parentId: string | null
  model: string
  /** Nivel que llevó su última petición; 'none' si el modelo no usa; null si aún no se sabe. */
  effort: string | null
  status: Status
  startedAt: number
  endedAt: number | null
  tokens: number
  contextSize: number
  tools: number
  doing: string
  recent: { at: number; text: string }[]
  report: string
  /** Los agentes de un workflow no salen en la lista del motor. */
  isWorkflow: boolean
}

/** Lo que se recuerda de un agente que ya se quitó de la lista. */
export type Past = Pick<Agent, 'id' | 'order' | 'name' | 'type' | 'model' | 'effort' | 'status' | 'tokens'>

export type Party = { id: string | null; label: string }
export type Message = {
  id: string
  at: number
  kind: 'encargo' | 'mensaje' | 'informe' | 'fallido'
  from: Party
  to: Party
  text: string
}

export type Palette = { name: string; mode: 'light' | 'dark'; ground: string; accents: string[] }
export type View = { tab: 'equipo' | 'mensajes'; agent: string | null; message: string | null }
export type Main = { model: string; effort: string | null; isBusy: boolean; doing: string }

declare module 'claude-code' {
  interface PluginState {
    /** Del mod tema-completo, si está: la paleta del tema puesto. */
    'tema-completo': { palette: Palette | null }
    agentes: {
      agents: Shaped<Agent[]>
      past: Shaped<Past[]>
      feed: Shaped<Message[]>
      palette: Shaped<Palette>
      view: Shaped<View>
      main: Shaped<Main>
      now: number
      wasOpened: boolean
    }
  }
}
