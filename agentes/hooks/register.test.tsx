import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { paletteOf, toHsl } from './palette'
import { themePalette } from './theme'

const PANE = {
  plugin: 'agentes',
  component: 'Pane',
  requestId: 'agentes',
  props: {
    title: 'Centro de agentes',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

/** Hace de motor: un agente «a1» que se lanza, escribe y termina. */
function engine(on: On, heard: string[] = [], opened: string[] = []) {
  let count = 0
  const clock = mock.clock(on, { now: 1_000_000 })
  on('command.register', () => ({ value: { command: 'agentes' } }))
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('agent.list', () => ({ value: [] }))
  on('agent.spawn', (_, e) => {
    heard.push(e.prompt)
    count += 1
    return { model: 'claude-haiku-5-5', agentId: `a${count}` }
  })
  on('agent.report', (_, e) => ({ text: e.text }))
  on('session.send', () => ({ isDelivered: true as const }))
  on('tool.call', (_, e) => {
    heard.push(String((e as unknown as { command: string }).command))
    return { result: { ok: 1 } }
  })
  return clock
}

const SPAWN = {
  prompt: 'Revisa el archivo de login y dime qué falla',
  description: 'Revisar login',
  subagentType: 'Explore',
  tool_use_id: 't1',
  provider: { plugin: 'engine', tier: 'core' },
  parentModel: 'claude-opus-5-5',
  background: true,
  fork: false,
} as const

test('un agente sale con su modelo, tarea y mensajes en todas las superficies', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ran = await $.agent.spawn(SPAWN)
  expect(ran.agentId).toBe('a1')
  await $.session.send({ to: 'a1', text: 'Mira también el registro', origin: { kind: 'model' } })
  await $.agent.report({
    agentId: 'a1',
    subagentType: 'Explore',
    provider: { plugin: 'engine', tier: 'core' },
    status: 'completed',
    text: 'Falta validar el correo',
  })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /Haiku 5\.5 · esfuerzo aún sin dato · Explorador/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: surface === 'terminal' ? /1 trabajando/ : /^trabajando$/ })).toBeDefined()

    await ui.press({ key: 'tab-mensajes' })
    for (const said of [/Revisa el archivo de login/, /Mira también el registro/, /Falta validar el correo/]) {
      expect(await ui.find({ type: 'Text', text: said })).toBeDefined()
    }
    await ui.press({ key: 'tab-equipo' })
    await ui.press({ key: 'ver-a1' })
    expect(await ui.find({ type: 'Text', text: /Tarea asignada/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Resultado/ })).toBeDefined()
    await ui.press({ key: 'volver' })
    await ui.unmount()
  }
})

test('el repaso trae esfuerzo, tokens y estado del motor', async ($, on) => {
  on('agent.list', () => ({
    value: [
      {
        id: 'a1', description: 'Revisar login', type: 'Explore', status: 'waiting', kind: 'local_agent',
        taskStatus: 'running', label: '', startTime: 1_000_000, cwd: '/', model: 'claude-sonnet-5-5',
        contextWindowSize: 200_000, tokenCount: 50_000, tokenSamples: [],
        lastRequest: { at: 1_000_000, model: 'claude-sonnet-5-5', effort: 'high' },
      },
    ],
  }) as never)
  const clock = mock.clock(on, { now: 1_000_000 })
  on('command.register', () => ({ value: { command: 'agentes' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(4100)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Sonnet 5\.5 · esfuerzo alto · Explorador/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /50k tokens \(25 % del contexto\)/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /esperando/ })).toBeDefined()
  await ui.unmount()
})

test('no cambia lo que reciben los agentes', async ($, on) => {
  const heard: string[] = []
  engine(on, heard)
  await $.agent.spawn(SPAWN)
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(heard).toEqual([SPAWN.prompt, 'ls'])
})

test('el fondo de un tema desconocido da sus colores al panel', async ($, on) => {
  const clock = engine(on)
  on('ui.render', { component: 'Backdrop' }, ($, e) => {
    const { Box, Svg } = $.ui.resolve(e) as unknown as { Box: never; Svg: never }
    const draw = h as unknown as (...parts: unknown[]) => never
    return draw(Box, null, draw(Svg, { source: '<svg xmlns="http://www.w3.org/2000/svg"><rect fill="#3fbf6a"/></svg>', alt: '' }))
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ground = await $.ui.mount({
    plugin: 'agentes', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop',
    props: { scene: 'bosque', plugin: 'otro', glass: false, overrideColorScheme: 'dark' },
  } as never)
  await clock.advance(2100)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /Colores: / }))?.text).toMatch(/Colores: bosque/)
  await ui.unmount()
  await ground.unmount()
})

test('los colores salen de lo que el tema declara', () => {
  expect(themePalette({ backdrop: { scene: 'night-reef' } }).name).toBe('Night Reef')
  const mine = themePalette({ colors: { v: 1, label: 'Verde', inputs: { dark: { a: '#12301c', b: '#3fbf6a' } } } })
  expect(mine.name).toBe('Verde')
  expect(Math.abs(toHsl(mine.accents[0]!).h - 140) < 10).toBe(true)
})

test('la paleta respeta el tono y el modo del tema', () => {
  const green = paletteOf('verde', '#3fbf6a #3fbf6a #12301c', { mode: 'dark' })
  expect(green.accents.length).toBe(6)
  expect(Math.abs(toHsl(green.accents[0]!).h - 140) < 8).toBe(true)
  expect(paletteOf('gris', '#eeeeee #ffffff').mode).toBe('light')
})

test('el botón abre el panel, y lo cierra si ya está abierto', async ($, on) => {
  const calls: string[] = []
  let isOpen = false
  on('ui.panes', () => ({ value: isOpen ? [{ id: 'agentes', title: 'Centro de agentes' }] : [] }) as never)
  on('ui.open', () => { calls.push('abre'); isOpen = true; return { value: { isPlaced: true } } as never })
  on('ui.close', () => { calls.push('cierra'); isOpen = false; return { value: undefined } as never })
  const ui = await $.ui.mount({
    plugin: 'agentes', component: 'BesidePrompt', requestId: 'beside', surface: 'desktop',
    props: { maxColumns: 40, floatRows: 10, floatColumns: 100, isWorking: false, view: { agentId: undefined } },
  } as never)
  const pointer = (event: object) => (ui as unknown as { pointer: (e: object) => Promise<void> }).pointer(event)
  await pointer({ type: 'down', x: 2, y: 1, button: 'left' })
  await pointer({ type: 'up', x: 2, y: 1, button: 'left' })
  await pointer({ type: 'down', x: 2, y: 1, button: 'left' })
  expect(calls).toEqual(['abre', 'cierra'])
  await ui.unmount()
})

test('un agente terminado se quita solo, y su informe se queda en Mensajes', async ($, on) => {
  const clock = engine(on)
  on('turn.complete', () => undefined as never)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn(SPAWN)
  await $.agent.report({
    agentId: 'a1', subagentType: 'Explore', provider: { plugin: 'engine', tier: 'core' }, status: 'completed', text: 'Falta validar el correo',
  })
  // El motor ya no lo tiene: a los 15 s se da por terminado, y 10 s después se va.
  await clock.advance(17_000)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ key: 'ver-a1' })).toBeDefined()
  await clock.advance(13_000)
  expect(await ui.find({ key: 'ver-a1' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /Todo tranquilo/ })).toBeDefined()
  await ui.press({ key: 'tab-mensajes' })
  expect(await ui.find({ type: 'Text', text: /Falta validar el correo/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^Revisar login$/ })).toBeDefined()
  await ui.unmount()
})

test('no se quita mientras miras su detalle', async ($, on) => {
  const clock = engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn(SPAWN)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'ver-a1' })
  await clock.advance(60_000)
  expect(await ui.find({ type: 'Text', text: /Tarea asignada/ })).toBeDefined()
  await ui.press({ key: 'volver' })
  await clock.advance(4_000)
  expect(await ui.find({ key: 'ver-a1' })).toBeUndefined()
  await ui.unmount()
})

test('la banda abre el panel en todas las superficies', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn(SPAWN)
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({
      plugin: 'agentes', component: 'AbovePrompt', requestId: 'band', surface,
      props: { hasSurvey: false, isCollapsed: false, isWorking: true, maxRows: 10, bodyColumns: 80, scroll: { offset: 0, bodyRows: 10 }, view: {} },
    } as never)
    expect(await ui.find({ type: 'Text', text: /1 agente trabajando/ })).toBeDefined()
    await ui.press({ key: 'ver-equipo' } as never)
    await ui.unmount()
  }
})

test('el contenido del panel queda colocado, por delante del fondo', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const tree = (await ui.drawn()) as unknown as { children: { props: Record<string, unknown>; children: { props: Record<string, unknown> }[] }[] }
  const content = tree.children.at(-1)!
  expect(content.props['position']).toBe('relative')
  expect(content.children[0]!.props['position']).toBe('absolute')
  await ui.unmount()
})

test('el panel se abre solo en cada tanda de agentes, y no insiste dentro de la misma', async ($, on) => {
  const opened: string[] = []
  const clock = engine(on, [], opened)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn(SPAWN)
  expect(opened).toEqual(['agentes'])
  await $.agent.spawn({ ...SPAWN, tool_use_id: 't2' })
  expect(opened).toEqual(['agentes'])
  // Acaban los dos y empieza otra tanda.
  await clock.advance(40_000)
  await $.agent.spawn({ ...SPAWN, tool_use_id: 't3' })
  expect(opened).toEqual(['agentes', 'agentes'])
})
