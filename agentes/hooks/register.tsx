import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Agent, Main, Message, Palette, Party, Status, View } from '../types'
import { avatarSvg, hash, mapSvg } from './avatar'
import type { Link, Look, Node } from './avatar'
import { STATUS, cut, doing, effortOf, elapsed, isActive, modelName, modelTier, roleOf, thousands } from './describe'
import { DEFAULT, mix, paletteOf } from './palette'
import { SCENES } from './scenes'
import { themePalette } from './theme'

// Este mod solo mira: cada hook pasa el evento tal cual con next(e) y apunta lo
// que ha visto. No añade texto a ningún agente ni llama al modelo: no gasta tokens.

const PANE = 'agentes'
const TITLE = 'Centro de agentes'
// Transparente: detrás del panel se ve el fondo del tema.
const OPEN = { id: PANE, title: TITLE, backgroundColor: 'transparent' } as const
const MAX_AGENTS = 60
const MAX_MESSAGES = 80
const MAX_TEXT = 3000

const agents = atom({ plugin: 'agentes', key: 'agents' } as const, [], { shape: 'agents-1' })
const feed = atom({ plugin: 'agentes', key: 'feed' } as const, [], { shape: 'feed-1' })
const palette = atom({ plugin: 'agentes', key: 'palette' } as const, DEFAULT, { shape: 'palette-1' })
const view = atom({ plugin: 'agentes', key: 'view' } as const, { tab: 'equipo', agent: null, message: null }, { shape: 'view-1' })
const main = atom({ plugin: 'agentes', key: 'main' } as const, { model: '', effort: null, isBusy: false, doing: '' }, { shape: 'main-1' })
const now = atom({ plugin: 'agentes', key: 'now' } as const, 0)
const wasOpened = atom({ plugin: 'agentes', key: 'wasOpened' } as const, false)

const shared = atom({ plugin: 'tema-completo', key: 'palette' } as const, null)

type Engine = EngineInterface

/** Un fallo al apuntar nunca debe tocar el trabajo de los agentes. */
async function quietly(work: () => Promise<unknown>): Promise<void> {
  try {
    await work()
  } catch {
    // Se pierde ese apunte; el siguiente repaso lo corrige.
  }
}

const patch = ($: Engine, id: string, change: (agent: Agent) => Agent) =>
  update($, agents, list => (list.some(one => one.id === id) ? list.map(one => (one.id === id ? change(one) : one)) : list))

const clip = (text: string) => (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}\n… (recortado)` : text)

const MAIN: Party = { id: null, label: 'Claude' }

async function partyOf($: Engine, who: string | null | undefined): Promise<Party> {
  if (who === null || who === undefined || /^(main|team-lead|coordinator|parent)$/i.test(who)) return MAIN
  const found = (await read($, agents)).find(one => one.id === who || one.name === who)
  return found === undefined ? { id: `fuera:${who}`, label: cut(who, 30) } : { id: found.id, label: found.name }
}

async function post($: Engine, kind: Message['kind'], from: Party, to: Party, text: string): Promise<void> {
  if (text.trim() === '') return
  const at = await $.clock.now()
  await update($, feed, list =>
    [...list, { id: `${at}-${hash(text + from.label + to.label)}-${list.length}`, at, kind, from, to, text: clip(text) }].slice(-MAX_MESSAGES),
  )
}

function keep(list: Agent[]): Agent[] {
  if (list.length <= MAX_AGENTS) return list
  const extra = list.length - MAX_AGENTS
  const gone = new Set(list.filter(one => !isActive(one)).slice(0, extra).map(one => one.id))
  return list.filter(one => !gone.has(one.id))
}

/** Pone al día estado, modelo, esfuerzo y tokens con lo que dice el motor. */
async function reconcile($: Engine): Promise<void> {
  const at = await $.clock.now()
  const live = await $.agent.list()
  await update($, agents, list => {
    let isChanged = false
    const known = new Set(list.map(one => one.id))
    const merged = list.map(one => {
      const info = live.find(other => other.id === one.id)
      if (info === undefined) {
        // El motor lo soltó: si aún figuraba activo es que terminó.
        if (!isActive(one) || one.isWorkflow || at - one.startedAt < 15_000) return one
        isChanged = true
        return { ...one, status: 'completed' as const, endedAt: one.endedAt ?? at, doing: '' }
      }
      const status: Status = info.status
      const isOver = status === 'completed' || status === 'failed' || status === 'killed'
      const sent = info.lastRequest
      const effort = sent === undefined ? (info.effort ?? one.effort) : (sent.effort ?? 'none')
      const next: Agent = {
        ...one,
        status,
        name: info.name ?? one.name,
        parentId: info.parentId ?? one.parentId,
        model: info.model ?? one.model,
        effort: effort === null ? null : String(effort),
        tokens: info.tokenCount || one.tokens,
        contextSize: info.contextWindowSize ?? one.contextSize,
        endedAt: isOver ? (one.endedAt ?? at) : null,
        doing: isOver ? '' : one.doing,
      }
      if (JSON.stringify(next) === JSON.stringify(one)) return one
      isChanged = true
      return next
    })
    const fresh = live
      .filter(info => !known.has(info.id))
      .map((info, i): Agent => ({
        id: info.id,
        order: (list[list.length - 1]?.order ?? -1) + 1 + i,
        name: info.name ?? cut(info.description, 28),
        task: info.description,
        prompt: '',
        type: info.type,
        parentId: info.parentId ?? null,
        model: info.model ?? '',
        effort: info.lastRequest?.effort === undefined ? (info.effort === undefined ? null : String(info.effort)) : String(info.lastRequest.effort),
        status: info.status,
        startedAt: info.startTime,
        endedAt: info.status === 'completed' || info.status === 'failed' || info.status === 'killed' ? at : null,
        tokens: info.tokenCount,
        contextSize: info.contextWindowSize ?? 0,
        tools: 0,
        doing: '',
        recent: [],
        report: '',
        isWorkflow: false,
      }))
    return isChanged || fresh.length > 0 ? keep([...merged, ...fresh]) : list
  })
}

async function learnTheme($: Engine, next: Palette): Promise<void> {
  if (JSON.stringify(await read($, palette)) !== JSON.stringify(next)) await update($, palette, () => next)
}

const lookOf = (agent: Agent, colors: Palette): Look => ({
  seed: hash(agent.id),
  // El primer color es el de la conversación principal.
  accent: colors.accents[1 + (agent.order % (colors.accents.length - 1))] ?? colors.accents[0]!,
  role: roleOf(agent.type).role,
  tier: modelTier(agent.model),
  effort: effortOf(agent.effort).level,
  status: agent.status,
})

const mainLook = (one: Main, colors: Palette): Look => ({
  seed: 0,
  accent: colors.accents[0]!,
  role: 'main',
  tier: modelTier(one.model),
  effort: effortOf(one.effort).level,
  status: one.isBusy ? 'running' : 'idle',
})

const KINDS: Record<Message['kind'], { label: string; color: string }> = {
  encargo: { label: 'Encargo', color: 'suggestion' },
  mensaje: { label: 'Mensaje', color: 'claude' },
  informe: { label: 'Informe', color: 'success' },
  fallido: { label: 'No entregado', color: 'error' },
}

export const register: Register = on => {
  // Repasos que quedan tras acabar un agente: su estado final tarda un momento.
  let settle = 2
  const learnt = new Map<string, Palette>()
  // Dibujar no puede guardar estado: el fondo deja aquí su paleta y el repaso la aplica.
  let drawn: Palette | null = null
  // Lo que publica tema-completo, si está: vale aunque este mod cargue con el tema ya puesto.
  let lastShared = ''

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await quietly(async () => {
      await $.command.register({ name: 'agentes', description: 'Abre el centro de agentes: quién trabaja, en qué y qué se dicen' })
    })
    await quietly(async () => {
      const model = await $.session.model()
      await update($, main, one => ({ ...one, model }))
    })
    $.clock.every(2000, () =>
      quietly(async () => {
        if (drawn !== null) {
          const found = drawn
          drawn = null
          await learnTheme($, found)
        }
        const published = await read($, shared)
        if (published !== null && JSON.stringify(published) !== lastShared) {
          lastShared = JSON.stringify(published)
          await learnTheme($, published)
        }
        const isBusy = (await read($, agents)).some(isActive)
        if (!isBusy && settle <= 0) return
        settle = isBusy ? 2 : settle - 1
        await reconcile($)
        const at = await $.clock.now()
        await update($, now, () => at)
      }),
    )
    return started
  })

  on('session.end', { reason: 'clear' }, async ($, e, next) => {
    await quietly(async () => {
      await update($, agents, () => [])
      await update($, feed, () => [])
      await update($, view, (): View => ({ tab: 'equipo', agent: null, message: null }))
    })
    return next(e)
  })

  on('command.run', { command: 'agentes' }, async $ => {
    settle = 2
    await $.ui.open(OPEN)
    return { text: 'Centro de agentes abierto.' }
  })

  // ---- Lo que hacen los agentes ----

  on('agent.spawn', async ($, e, next) => {
    const ran = await next(e)
    const id = ran.agentId
    if (ran.deny !== undefined || id === undefined) return ran
    await quietly(async () => {
      const at = await $.clock.now()
      const parentId = e.parentAgentId ?? null
      const isBack = e.resume !== undefined
      const task = e.description || cut(e.prompt, 80)
      await update($, agents, list => {
        const old = list.find(one => one.id === id)
        if (old !== undefined && isBack) {
          return list.map(one => (one.id === id ? { ...one, status: 'running' as const, endedAt: null } : one))
        }
        const agent: Agent = {
          id,
          order: old?.order ?? (list[list.length - 1]?.order ?? -1) + 1,
          name: e.name ?? cut(task, 28),
          task,
          prompt: clip(e.prompt),
          type: e.subagentType,
          parentId,
          model: ran.model ?? '',
          effort: old?.effort ?? null,
          status: 'running',
          startedAt: at,
          endedAt: null,
          tokens: old?.tokens ?? 0,
          contextSize: old?.contextSize ?? 0,
          tools: old?.tools ?? 0,
          doing: old?.doing ?? '',
          recent: old?.recent ?? [],
          report: '',
          isWorkflow: e.workflow !== undefined,
        }
        return keep(old === undefined ? [...list, agent] : list.map(one => (one.id === id ? agent : one)))
      })
      await update($, now, () => at)
      if (!isBack) await post($, 'encargo', await partyOf($, parentId), await partyOf($, id), e.prompt)
      if (!(await read($, wasOpened))) {
        await update($, wasOpened, () => true)
        await $.ui.open(OPEN)
      }
    })
    return ran
  })

  on('tool.call', async ($, e, next) => {
    await quietly(async () => {
      const text = doing(e as unknown as Record<string, unknown>)
      const id = e.agentId
      if (id === undefined) {
        await update($, main, one => ({ ...one, isBusy: true, doing: text }))
        return
      }
      const at = await $.clock.now()
      await patch($, id, one => ({ ...one, tools: one.tools + 1, doing: text, recent: [...one.recent, { at, text }].slice(-15) }))
    })
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    await quietly(async () => {
      const effort = e.effort === undefined ? 'none' : String(e.effort)
      if (e.agentId === undefined) {
        await update($, main, one => ({ ...one, model: e.model, effort, isBusy: true }))
      } else {
        await patch($, e.agentId, one => (one.effort === effort && one.model === e.model ? one : { ...one, effort, model: e.model }))
      }
    })
    return yield* next(e)
  })

  on('turn.complete', async ($, e, next) => {
    await quietly(async () => {
      const id = e.agentId
      if (id === undefined) {
        await update($, main, one => ({ ...one, isBusy: false, doing: '' }))
        return
      }
      const at = await $.clock.now()
      const status: Status = e.reason === 'aborted' ? 'killed' : e.reason === 'answer' ? 'completed' : 'failed'
      await patch($, id, one => ({ ...one, status, endedAt: at, doing: '', report: clip(e.answer) || one.report }))
      settle = 3
    })
    return next(e)
  })

  // ---- Lo que se dicen ----

  on('agent.report', async ($, e, next) => {
    await quietly(async () => {
      await patch($, e.agentId, one => ({ ...one, report: clip(e.text) || one.report }))
      await post($, 'informe', await partyOf($, e.agentId), await partyOf($, e.parentAgentId), e.text)
    })
    return next(e)
  })

  on('session.send', async ($, e, next) => {
    const sent = await next(e)
    await quietly(async () => {
      const [from, to] = [await partyOf($, e.agentId), await partyOf($, e.to)]
      await (sent.isDelivered
        ? post($, 'mensaje', from, to, e.text)
        : post($, 'fallido', from, to, `${e.text}\n\nMotivo: ${sent.reason}`))
    })
    return sent
  })

  // Solo lo que llega de otra sesión: lo de dentro ya lo apuntó session.send.
  on('session.receive', async ($, e, next) => {
    await quietly(async () => {
      if (e.origin.kind !== 'peer-send-message') return
      const said = (await read($, feed)).slice(-20)
      if (said.some(one => one.text !== '' && e.text.includes(one.text.slice(0, 200)))) return
      await post($, 'mensaje', { id: 'fuera:sesion', label: 'Otra sesión' }, await partyOf($, e.agentId), e.text)
    })
    return next(e)
  })

  // ---- El tema activo ----

  on('theme.set', async ($, e, next) => {
    drawn = null
    const set = await next(e)
    await quietly(() => learnTheme($, themePalette(e)))
    return set
  })

  on('theme.clear', async ($, e, next) => {
    drawn = null
    const cleared = await next(e)
    await quietly(() => learnTheme($, DEFAULT))
    return cleared
  })

  // El dibujo del fondo dice los colores de un tema que no conocemos.
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const tree = await next(e)
    await quietly(async () => {
      const { scene, plugin, glass, overrideColorScheme: mode } = e.props
      const key = `${plugin}/${scene}/${mode ?? ''}`
      let found = learnt.get(key)
      if (found === undefined) {
        found =
          SCENES[scene === 'arrecife' ? 'night-reef' : scene] ??
          paletteOf(scene, JSON.stringify(tree), {
            ...(mode !== undefined && { mode }),
            ...(glass !== false && glass.tint !== undefined && { ground: glass.tint }),
          })
        learnt.set(key, found)
      }
      drawn = found
    })
    return tree
  })

  // ---- Lo que se ve ----

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const active = (await read($, agents)).filter(isActive)
    if (e.props.hasSurvey || active.length === 0) return next(e)
    const colors = await read($, palette)
    const table = $.ui.resolve(e)
    const { Box, Button, Text } = table
    const Svg = 'Svg' in table ? table.Svg : undefined

    return (
      <Box flexDirection="row" alignItems="center" gap={1}>
        {Svg !== undefined &&
          active.slice(0, 6).map(one => <Svg source={avatarSvg(lookOf(one, colors), colors)} alt={one.name} width={26} height={26} />)}
        <Text weight="medium">
          {active.length === 1 ? '1 agente trabajando' : `${active.length} agentes trabajando`}
        </Text>
        <Button key="ver-equipo" label="Ver equipo" onPress={() => $.ui.open(OPEN)} />
      </Box>
    )
  })

  // Siempre a mano, a la derecha del cuadro de escritura, si la ventana deja sitio.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.maxColumns < 12) return next(e)
    const { Client } = $.ui.resolve(e)
    const colors = await read($, palette)
    const working = (await read($, agents)).filter(isActive).length
    const isDark = colors.mode === 'dark'
    const isReef = colors.name === 'Night Reef'
    const crab = isReef ? '#f0805a' : colors.accents[0]!
    return (
      <Client
        key="boton"
        module="./boton.tsx"
        props={{
          working,
          crab,
          light: mix(crab, isDark ? '#ffffff' : '#000000', 0.45),
          shade: mix(crab, '#0a1430', 0.35),
          eye: isDark ? '#ffffff' : '#1d1f24',
          weed: isReef ? '#1f8a80' : (colors.accents[1] ?? crab),
          bubble: isReef ? '#9fe8f0' : mix(crab, colors.ground, 0.5),
          ground: colors.ground,
          ink: isDark ? '#e9eefb' : '#1d1f24',
        }}
      />
    )
  })

  on('ui.message', async ($, e, next) => {
    if (e.element === 'boton' && e.data === 'panel') {
      const isOpen = (await $.ui.panes()).some(pane => pane.id === PANE)
      await (isOpen ? $.ui.close({ id: PANE }) : $.ui.open(OPEN))
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const table = $.ui.resolve(e)
    const { Box, Button, Text } = table
    const Svg = 'Svg' in table ? table.Svg : undefined
    const list = await read($, agents)
    const messages = await read($, feed)
    const colors = await read($, palette)
    const shown = await read($, view)
    const boss = await read($, main)
    const at = Math.max(await read($, now), ...list.map(one => one.startedAt))
    const active = list.filter(isActive)

    const glass = `${colors.ground}b8`
    const mapWidth = Math.round(Math.max(280, Math.min(560, e.props.bodyColumns * 7.2)))
    const face = (look: Look, alt: string, size: number) =>
      Svg === undefined ? null : <Svg source={avatarSvg(look, colors)} alt={alt} width={size} height={size} />
    const go = (change: Partial<View>) => () => update($, view, one => ({ ...one, ...change }))
    const time = (ms: number) => new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

    const working = list.filter(one => one.status === 'running' || one.status === 'pending').length
    const waiting = list.filter(one => one.status === 'waiting' || one.status === 'idle').length
    const summary = [
      `${working} trabajando`,
      `${waiting} en espera`,
      `${list.length - working - waiting} terminados`,
      `${thousands(list.reduce((sum, one) => sum + one.tokens, 0))} tokens`,
    ].join(' · ')

    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column">
          <Text weight="semibold">Agentes</Text>
          <Text>{summary}</Text>
          {active.slice(0, 3).map(one => (
            <Text dimColor wrap="truncate-end">{`${one.name}: ${one.doing || one.task}`}</Text>
          ))}
        </Box>
      )
    }

    const lineOf = (message: Message) => {
      const kind = KINDS[message.kind]
      const isOpen = shown.message === message.id
      const sender = list.find(one => one.id === message.from.id)
      const look = message.from.id === null ? mainLook(boss, colors) : sender === undefined ? undefined : lookOf(sender, colors)
      const isLong = cut(message.text, 180) !== message.text.trim()

      return (
        <Box flexDirection="row" gap={1} alignItems="flex-start" backgroundColor={glass} borderStyle="round" borderColor={`${look?.accent ?? colors.accents[0]}80`} paddingX={1}>
          {look !== undefined && face({ ...look, status: 'running' }, message.from.label, 34)}
          <Box flexDirection="column" flexGrow={1} flexShrink={1}>
            <Text wrap="truncate-end">
              <Text weight="semibold">{message.from.label}</Text>
              <Text dimColor>{' → '}</Text>
              <Text weight="semibold">{message.to.label}</Text>
            </Text>
            <Text size="caption">
              <Text color={kind.color}>{kind.label}</Text>
              <Text dimColor>{` · ${time(message.at)}`}</Text>
            </Text>
            <Text>{isOpen ? message.text : cut(message.text, 180)}</Text>
            {isLong && (
              <Button
                key={`msg-${message.id}`}
                label={isOpen ? 'Ver menos' : 'Ver completo'}
                dimColor
                onPress={go({ message: isOpen ? null : message.id })}
              />
            )}
          </Box>
        </Box>
      )
    }

    const facts = (one: Agent) => {
      const share = one.contextSize > 0 ? ` (${Math.round((one.tokens / one.contextSize) * 100)} % del contexto)` : ''
      return `${thousands(one.tokens)} tokens${share} · ${one.tools} acciones · ${elapsed((one.endedAt ?? at) - one.startedAt)}`
    }

    // ---- Ficha de un agente ----
    const picked = shown.agent === null ? undefined : list.find(one => one.id === shown.agent)
    if (picked !== undefined) {
      const look = lookOf(picked, colors)
      const parent = list.find(one => one.id === picked.parentId)
      const children = list.filter(one => one.parentId === picked.id)
      const talk = messages.filter(one => one.from.id === picked.id || one.to.id === picked.id)
      const rows: [string, string][] = [
        ['Modelo', modelName(picked.model)],
        ['Esfuerzo', effortOf(picked.effort).label],
        ['Tipo', `${roleOf(picked.type).label} (${picked.type})`],
        ['Lo lanzó', parent?.name ?? 'Claude'],
        ['Ha lanzado', children.length === 0 ? 'a nadie' : children.map(one => one.name).join(', ')],
        ['Consumo', facts(picked)],
      ]

      return (
        <Box flexDirection="column" gap={1}>
          <Box flexDirection="row" gap={1}>
            <Button key="volver" label="← Volver" onPress={go({ agent: null })} />
            <Button key="conversacion" label="Abrir su conversación" onPress={async () => {
              const moved = await $.ui.view({ agentId: picked.id })
              if (moved.deny !== undefined) $.ui.toast('La app ya no guarda la conversación de este agente.')
            }} />
          </Box>
          <Box flexDirection="row" gap={2} alignItems="center" backgroundColor={glass} borderStyle="round" borderColor={look.accent} paddingX={1}>
            {face(look, picked.name, 110)}
            <Box flexDirection="column" flexShrink={1}>
              <Text size="title" weight="bold">{picked.name}</Text>
              <Text color={STATUS[picked.status].color} weight="medium">{STATUS[picked.status].label}</Text>
              {isActive(picked) && <Text>{picked.doing || 'Pensando'}</Text>}
            </Box>
          </Box>
          <Box flexDirection="column" backgroundColor={glass} borderStyle="round" borderColor={`${look.accent}80`} paddingX={1}>
            {rows.map(([label, value]) => (
              <Text><Text dimColor>{`${label}: `}</Text>{value}</Text>
            ))}
          </Box>
          <Box flexDirection="column" backgroundColor={glass} borderStyle="round" borderColor={`${look.accent}80`} paddingX={1}>
            <Text size="heading" weight="semibold">Tarea asignada</Text>
            <Text>{picked.prompt || picked.task}</Text>
          </Box>
          {picked.recent.length > 0 && (
            <Box flexDirection="column" backgroundColor={glass} borderStyle="round" borderColor={`${look.accent}80`} paddingX={1}>
              <Text size="heading" weight="semibold">Últimas acciones</Text>
              {[...picked.recent].reverse().map(one => (
                <Text wrap="truncate-end"><Text dimColor>{`${time(one.at)}  `}</Text>{one.text}</Text>
              ))}
            </Box>
          )}
          {picked.report !== '' && (
            <Box flexDirection="column" backgroundColor={glass} borderStyle="round" borderColor={`${look.accent}80`} paddingX={1}>
              <Text size="heading" weight="semibold">Resultado</Text>
              <Text>{picked.report}</Text>
            </Box>
          )}
          {talk.length > 0 && (
            <Box flexDirection="column" gap={1}>
              <Text size="heading" weight="semibold">Sus mensajes</Text>
              {[...talk].reverse().map(lineOf)}
            </Box>
          )}
        </Box>
      )
    }

    const header = (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column" backgroundColor={glass} borderStyle="round" borderColor={`${colors.accents[0]}80`} paddingX={1}>
          <Text weight="medium">{summary}</Text>
          <Text dimColor size="caption">{`Claude: ${modelName(boss.model)}, esfuerzo ${effortOf(boss.effort).label} · Colores: ${colors.name}`}</Text>
        </Box>
        <Box flexDirection="row" gap={1}>
          <Button key="tab-equipo" label="Equipo" variant={shown.tab === 'equipo' ? 'primary' : 'secondary'} onPress={go({ tab: 'equipo' })} />
          <Button key="tab-mensajes" label={`Mensajes (${messages.length})`} variant={shown.tab === 'mensajes' ? 'primary' : 'secondary'} onPress={go({ tab: 'mensajes' })} />
          {list.length > active.length && (
            <Button key="limpiar" label="Quitar terminados" dimColor onPress={() => update($, agents, all => all.filter(one => isActive(one) || one.status === 'idle'))} />
          )}
        </Box>
      </Box>
    )

    if (shown.tab === 'mensajes') {
      return (
        <Box flexDirection="column" gap={1}>
          {header}
          {messages.length === 0 && <Text dimColor>Aquí verás cada encargo, mensaje e informe que se envíen los agentes.</Text>}
          {[...messages].reverse().map(lineOf)}
        </Box>
      )
    }

    // ---- El equipo ----
    const sorted = [...active].reverse().concat(list.filter(one => !isActive(one)).reverse())
    const onMap = sorted.slice(0, 14)
    const seen = new Set(onMap.map(one => one.id))
    const nodes: Node[] = [
      { id: 'main', parent: null, label: 'Claude', look: mainLook(boss, colors) },
      ...onMap
        .sort((a, b) => a.order - b.order)
        .map(one => ({
          id: one.id,
          parent: one.parentId !== null && seen.has(one.parentId) ? one.parentId : 'main',
          label: cut(one.name, 15),
          look: lookOf(one, colors),
        })),
    ]
    const pairs = new Map<string, Link>()
    for (const message of messages) {
      if (message.kind !== 'mensaje') continue
      const [from, to] = [message.from.id ?? 'main', message.to.id ?? 'main']
      const key = [from, to].sort().join('|')
      const old = pairs.get(key)
      pairs.set(key, { from, to, count: (old?.count ?? 0) + 1 })
    }

    return (
      <Box flexDirection="column" gap={1}>
        {header}
        {Svg !== undefined && (
          <Svg source={mapSvg(nodes, [...pairs.values()], colors, mapWidth)} alt={`Mapa del equipo: Claude y ${onMap.length} agentes`} />
        )}
        {list.length === 0 && <Text>Todavía no hay agentes. Aparecerán aquí en cuanto Claude lance el primero.</Text>}
        {sorted.map(one => (
          <Box key={`card-${one.id}`} flexDirection="row" gap={1} alignItems="flex-start" backgroundColor={glass} borderStyle="round" borderColor={lookOf(one, colors).accent} paddingX={1}>
            {face(lookOf(one, colors), `${one.name}, ${STATUS[one.status].label}`, 60)}
            <Box flexDirection="column" flexGrow={1} flexShrink={1}>
              <Text wrap="truncate-end">
                <Text weight="semibold">{one.name}</Text>
                <Text color={STATUS[one.status].color}>{`  ${STATUS[one.status].label}`}</Text>
              </Text>
              <Text>{`${modelName(one.model)} · esfuerzo ${effortOf(one.effort).label} · ${roleOf(one.type).label}`}</Text>
              {one.task !== one.name && <Text wrap="truncate-end">{`Tarea: ${one.task}`}</Text>}
              {isActive(one) && <Text wrap="truncate-end" color={STATUS.running.color}>{one.doing || 'Pensando'}</Text>}
              <Text dimColor size="caption" tabular>{facts(one)}</Text>
              <Box flexDirection="row">
                <Button key={`ver-${one.id}`} label="Detalle" onPress={go({ agent: one.id })} />
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
    )
  })
}
