import type { Role } from './describe'
import { mix } from './palette'

// Con Night Reef, cada oficio es una criatura de teselas, como las del fondo.
// h cuerpo, H claro, s oscuro, p y d caparazón, e ojo.
const CREATURES: Record<Role, string> = {
  // Tortuga: la conversación principal
  main: `
......H......
.....HHH.....
.hh..hHh..hh.
hhh.sssss.hhh
hh.sspdpss.hh
..sspdpdpss..
..ssdpHpdss..
..sspdpdpss..
...sspdpss...
.hh.sssss.hh.
.h....s....h.`,
  // Pez
  explorer: `
....ss...
s..hHhh..
sshhHhhe.
sshhHhhhh
s..hHhh..
....s....`,
  // Raya
  planner: `
......h......
.....hhh.....
...hhhHhhh...
.hhhhHHHhhhh.
hhhhhHHHhhhhh
hhh.hhHhh.hhh
h....hhh....h
......h......
......s......
.....s.......
.....s.......`,
  // Cangrejo
  builder: `
hh.........hh
h.h.......h.h
hhh.e...e.hhh
.hh.h...h.hh.
..hhhhhhhhh..
.hhHhhhhhHhh.
h.hhhhhhhhh.h
.h.sssssss.h.
h..h.....h..h`,
  // Pulpo
  tester: `
...hhhhh...
..hhhhhhh..
..hHhhhHh..
..hehhheh..
..hhhhhhh..
...hhhhh...
.hhhhhhhhh.
hh.h.h.h.hh
h..h.h.h..h
h.hh.h.hh.h
..h..h..h..`,
  // Tiburón
  reviewer: `
.......h........
......hh........
h....hhh........
hh.hhhhhhhhhh...
.hhhhhhhhhhehhh.
.hhhhhhhhhhhhhhh
hh.HHHHHHHHsss..
h....hh.HHH.....
.....h..........`,
  // Caballito de mar
  integrator: `
..hhh...
.hhehhh.
.hhhhhhh
..hhh...
.Hhhh...
HHhhsh..
.Hhhsh..
..hhsh..
..hhh...
...hh...
.h..hh..
.h..hh..
..hhh...`,
  // Medusa
  web: `
...hhhhh...
..hHHhhhh..
.hhHhhhhhh.
hhhhhhhhhhh
ss.ss.ss.ss
.H..s.s..H.
.H..s.s..H.
..H.s..s..H
..H..s.s..H
.....s..s..`,
  // Estrella
  guide: `
.....h.....
.....h.....
....hhh....
hhhhhHhhhhh
.hhhHHHhhh.
..hhhHhhh..
...hhhhh...
..hhhhhhh..
..hhh.hhh..
.hh.....hh.`,
  // Dos peces gemelos
  fork: `
s..hh.....
sshhehh...
s..hh.....
....s..HH.
....ssHHeH
....s..HH.`,
  // Pez globo
  other: `
..h..h..h..
...hhhhh...
h.hhhhhhh.h
s.hhHhhhehh
sshhHhhhhhh
s.hhhhhhhhh
h.HHHHHHH.h
...HHHHH...
..h..h..h..`,
}

/** Teselas por tiras: una línea discontinua por cada fila seguida del mismo color. */
export function tiles(map: string, size: number, colors: Record<string, string>): string {
  const byColor = new Map<string, string>()
  map.trim().split('\n').forEach((line, y) => {
    for (let x = 0; x < line.length; ) {
      const kind = line[x]!
      let run = 1
      while (line[x + run] === kind) run += 1
      const color = colors[kind]
      if (color !== undefined)
        byColor.set(color, `${byColor.get(color) ?? ''}M${(x * size).toFixed(1)} ${((y + 0.5) * size).toFixed(1)}h${(run * size - 0.8).toFixed(1)}`)
      x += run
    }
  })
  const tile = (size - 0.8).toFixed(2)
  return [...byColor].map(([color, d]) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${tile}" stroke-dasharray="${tile} 0.8"/>`).join('')
}

/** La criatura de un oficio, centrada en un avatar de 96 por 96. */
export function creature(role: Role, accent: string, isEnded: boolean): string {
  const map = CREATURES[role]
  const lines = map.trim().split('\n')
  const wide = Math.max(...lines.map(line => line.length))
  const size = Math.min(62 / wide, 58 / lines.length)
  // La tortuga lleva los colores de la del fondo.
  const own = role === 'main' ? '#35b5a8' : accent
  const tint = isEnded ? mix(own, '#24335c', 0.45) : own
  return `<g transform="translate(${(48 - (wide * size) / 2).toFixed(1)} ${(47 - (lines.length * size) / 2).toFixed(1)})">${tiles(map, size, {
    h: tint,
    H: mix(tint, '#ffffff', 0.5),
    s: mix(tint, '#0a1430', 0.35),
    p: '#5a4de0',
    d: '#3a3099',
    e: '#071024',
  })}</g>`
}

const KELP = ['.h', 'h.', '.h', 'hh', '.h', 'hh', '.h', 'hh', '.h']

/** El fondo del mapa: algas en las esquinas, coral y unas burbujas. */
export function seabed(width: number, height: number): string {
  const weed = (x: number, rows: number, color: string, seconds: number) => {
    const map = Array.from({ length: rows }, (_, i) => KELP[i % KELP.length]).join('\n')
    return `<g transform="translate(${x} ${height - rows * 8 - 2})"><g class="sway" style="animation-duration:${seconds}s">${tiles(map, 8, { h: color })}</g></g>`
  }
  const coral = tiles('..c....\n.ccc.c.\nccccccc', 8, { c: '#1c4468' })
  const bubble = (x: number, y: number, r: number) =>
    `<rect x="${x}" y="${y}" width="${r}" height="${r}" fill="#9fe8f0" fill-opacity="0.14" stroke="#b8f4f6" stroke-opacity="0.5"/>`
  return (
    `<g transform="translate(34 ${height - 26})">${coral}</g><g transform="translate(${width - 92} ${height - 26})">${coral}</g>` +
    weed(14, 9, '#17605f', 7) + weed(88, 5, '#0f4148', 9) + weed(width - 32, 11, '#17605f', 8) + weed(width - 112, 6, '#0f4148', 6) +
    `<g class="rise">${bubble(62, height - 60, 6)}${bubble(70, height - 82, 4)}${bubble(width - 58, height - 74, 7)}${bubble(width - 66, height - 100, 4)}</g>`
  )
}

export const REEF_CSS =
  '.sway{transform-box:fill-box;transform-origin:50% 100%;animation:sw 7s ease-in-out infinite alternate}' +
  '.rise{animation:ri 6s ease-in-out infinite alternate}' +
  '@keyframes sw{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}' +
  '@keyframes ri{to{transform:translateY(-14px)}}'
