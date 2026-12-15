import type { ClientModule } from 'claude-code'

type Props = { working: number; crab: string; light: string; shade: string; eye: string; weed: string; bubble: string; ground: string; ink: string }

// Una tesela cuadrada, en celdas de letra: unas 4 por 4 px.
const WIDE = 0.55
const TALL = 0.21
const COLUMNS = 11
const ROWS = 4
const SAND = 13

// h cuerpo, H claro, s oscuro, e ojo.
const CLAWS_DOWN = ['.............', 'hh.........hh', 'h.h.......h.h', 'hhh.e...e.hhh', '.hh.h...h.hh.']
const CLAWS_UP = ['hh.........hh', 'h.h.......h.h', 'hhh.......hhh', '.hh.e...e.hh.', '..h.h...h.h..']
const SHELL = ['..hhhhhhhhh..', '.hhHhhhhhHhh.']
const LEGS = [
  ['h.hhhsssshh.h', '.h.sssssss.h.', 'h..h.....h..h'],
  ['.hhhhsssshhh.', 'h..sssssss..h', '.h..h...h..h.'],
]
const WEED = ['.w', 'w.', '.w', 'ww', '.w', 'w.', '.w']
// Adónde anda el cangrejo, en teselas.
const WALK = [0, 1, 2, 2, 1, 0, -1, -2, -2, -1]

type Tile = { x: number; y: number; run: number; kind: string }

/** Las teselas de un dibujo, juntando las seguidas del mismo color. */
function tiles(map: readonly string[], left: number, top: number): Tile[] {
  return map.flatMap((line, row) =>
    [...line.matchAll(/([a-zA-Z])\1*/g)].map(found => ({ x: left + found.index, y: top + row, run: found[0].length, kind: found[1]! })),
  )
}

/** La escena en un instante. Con agentes trabajando, o el ratón encima, el cangrejo se anima. */
function scene(tick: number, isLively: boolean): Tile[] {
  const step = isLively ? tick : Math.floor(tick / 8)
  const isUp = isLively ? tick % 4 < 2 : tick % 30 > 26
  const isBlinking = tick % 14 === 13
  const crab = [...(isUp ? CLAWS_UP : CLAWS_DOWN), ...SHELL, ...LEGS[step % 2]!]
  const rise = (from: number, speed: number) => SAND - 2 - (Math.floor((tick + from) / speed) % (SAND - 1))
  return [
    ...tiles(tick % 12 < 6 ? WEED : WEED.map(line => [...line].reverse().join('')), 0, SAND - 7),
    ...tiles(WEED.slice(3), 18, SAND - 4),
    { x: 2, y: rise(0, 2), run: 1, kind: 'b' },
    { x: 18, y: rise(7, 3), run: 1, kind: 'b' },
    ...tiles(isBlinking ? crab.map(line => line.replaceAll('e', 'h')) : crab, 3 + WALK[step % WALK.length]!, SAND - 10),
  ]
}

/** El botón que va a la derecha del cuadro de escritura. Al pulsarlo avisa al mod, que abre o cierra el panel. */
const Boton: ClientModule<Props, { tick: number; isOver: boolean }> = (props, surface) => {
  const { Box, Text } = surface.elements
  const state = surface.state ?? { tick: 0, isOver: false }
  const change = (next: Partial<typeof state>) => surface.setState({ ...(surface.state ?? state), ...next })
  if (surface.state === undefined) {
    surface.setState(state)
    surface.every(300, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) change({ tick: (surface.state?.tick ?? 0) + 1 })
    })
  }
  surface.onPointer(event => {
    if (event.type === 'enter') change({ isOver: true })
    if (event.type === 'leave') change({ isOver: false })
    if (event.type === 'down' && event.button === 'left') surface.post('panel')
  })

  const isLively = state.isOver || props.working > 0
  const colors: Record<string, string> = { h: props.crab, H: props.light, s: props.shade, e: props.eye, w: props.weed, b: props.bubble }
  const label = props.working > 0 ? `Agentes ${props.working}` : 'Agentes'

  return (
    <Box width={COLUMNS} height={ROWS}>
      {scene(state.tick, isLively).map(tile => (
        <Box position="absolute" left={tile.x * WIDE} top={tile.y * TALL} width={tile.run * WIDE} height={TALL} backgroundColor={colors[tile.kind]!} />
      ))}
      <Box position="absolute" left={WIDE} top={SAND * TALL} width={COLUMNS - 2 * WIDE} height={TALL} backgroundColor={isLively ? props.crab : props.weed} />
      <Box position="absolute" left={0} top={(SAND + 1) * TALL} width={COLUMNS} height={ROWS - (SAND + 1) * TALL} backgroundColor={props.ground} justifyContent="center">
        <Text weight="semibold" color={isLively ? props.light : props.ink}>{label}</Text>
      </Box>
    </Box>
  )
}

export default Boton
