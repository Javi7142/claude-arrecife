import type { Palette } from '../types'
import { tiles } from './criaturas'
import { mix } from './palette'

// Los dibujos sueltos del panel: la ballena del resumen, los de los botones y
// el arrecife borroso del fondo. Mismas letras que en criaturas.ts: h cuerpo,
// H claro, s oscuro, e ojo, p y d caparazón; b es agua.

const WHALE = `
.....b.b..............
....b.b.b.............
......b...............
....hhhhhhhh.......h.h
..hhhhhhhhhhhh.....hhh
.hhhhhhhhhhhhhhh...hh.
.hhehhhhhhhhhhhhhhhhh.
.hhhhhhhhhhhhhhhhhhh..
.HHHHHHHhhhhhhhhhh....
..HHHHHHHHHsshhh......
....HHHHHHss..........
...........s..........`

const ICONS = {
  // Pez payaso
  fish: `
...hhhh....
h.hHhhHhh..
hhhHhhHheh.
hhhHhhHhhhh
h.hHhhHhh..
...hhhh....`,
  // Tortuga, vista desde arriba
  turtle: `
....h....
hh.sss.hh
hhspdpshh
..sdpds..
..spdps..
hhsdpdshh
hh.sss.hh
....h....`,
  jelly: `
..hhhhh..
.hHHhhhh.
hhhhhhhhh
hhhhhhhhh
s.s.s.s.s
.s..s..s.
s..s..s..
.s..s..s.`,
  shell: `
...hhhhh...
.hhshshshh.
hshshshshsh
hshshshshsh
.hshshshsh.
..hshshsh..
...hshsh...
...HHHHH...`,
  star: `
....h....
....h....
...hHh...
hhhHHHhhh
.hhhHhhh.
..hhhhh..
..hh.hh..
.hh...hh.`,
  // Pez que nada hacia la izquierda
  back: `
....hhh...
.hhhhhh.hh
hehhhhhhh.
.hhhhhh.hh
....hhh...`,
} as const

export type Icon = keyof typeof ICONS

const sizeOf = (map: string) => {
  const lines = map.trim().split('\n')
  return { wide: Math.max(...lines.map(line => line.length)), high: lines.length }
}

const shades = (color: string) => ({
  h: color,
  H: mix(color, '#ffffff', 0.6),
  s: mix(color, '#0a1430', 0.35),
  e: '#071024',
  p: '#6a5cf0',
  d: '#4a3cc0',
})

const open = (w: number, h: number, css = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${css === '' ? '' : `<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none}}</style>`}`

/** Un animalito para un botón o un contador, centrado en un cuadrado. */
export function iconSvg(name: Icon, color: string): string {
  const { wide, high } = sizeOf(ICONS[name])
  const tile = 44 / Math.max(wide, high)
  return `${open(48, 48)}<g transform="translate(${(24 - (wide * tile) / 2).toFixed(1)} ${(24 - (high * tile) / 2).toFixed(1)})">${tiles(ICONS[name], tile, shades(color))}</g></svg>`
}

/** La ballena del resumen: flota despacio y suelta agua. */
export function whaleSvg(color: string): string {
  const css =
    '.f{animation:f 5s ease-in-out infinite alternate}.w{animation:w 3s ease-in-out infinite}' +
    '@keyframes f{to{transform:translateY(5px)}}@keyframes w{0%,55%,100%{opacity:0}70%,90%{opacity:1}}'
  return `${open(132, 78, css)}<g class="f"><g class="w">${tiles(WHALE, 6, { b: '#b8f4f6' })}</g>${tiles(WHALE, 6, shades(color))}</g></svg>`
}

// Tortuga de lado
const TURTLE = `
....hh.....
.hssssss...
hsspsspss.h
sspsspsspHH
hssssssss.e
.h.....h...`
const RAY = `
......h......
.....hhh.....
...hhhHhhh...
.hhhhHHHhhhh.
hhhhhHHHhhhhh
hhh.hhHhh.hhh
h....hhh....h
......s......
.....s.......`
const CORAL = `
.c...c....c..
.cc.cc.c.cc..
..ccc..ccc.c.
c..cc.ccc.cc.
cc.ccccc.cc..
.ccccccccc...`
const WEED = Array.from({ length: 22 }, (_, i) => ['.h', 'hh', 'h.', 'hh'][i % 4]).join('\n')

/** El azul del agua: lo pinta el panel y también los dibujos, para que no se noten los bordes. */
export const waterOf = (palette: Palette) => mix(palette.ground, '#2a6fa8', 0.16)

const BLUR = '<defs><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter><linearGradient id="l" x2="0" y2="1"><stop stop-color="#8fd8f0" stop-opacity="0.26"/><stop offset="1" stop-color="#8fd8f0" stop-opacity="0"/></linearGradient></defs>'
const put = (map: string, x: number, y: number, size: number, colors: Record<string, string>, turn = 0) =>
  `<g transform="translate(${x.toFixed(0)} ${y}) rotate(${turn})">${tiles(map, size, colors)}</g>`
const scene = (W: number, H: number, fit: string, ground: string, body: string) =>
  `${open(W, H).replace('<svg ', `<svg preserveAspectRatio="${fit}" `)}${BLUR}${ground}<g filter="url(#b)" opacity="0.42">${body}</g></svg>`

export const WATER_HEIGHT = 1640
export const FLOOR_HEIGHT = 330

/**
 * El arrecife que se intuye detrás de las tarjetas: quieto, borroso y tenue,
 * para que no canse la lectura. Va quieto a propósito: difuminar algo en
 * movimiento gasta mucho. Arriba van los animales; el suelo va aparte, pegado
 * al fondo del panel mida lo que mida.
 */
export function waterBehind(W: number, palette: Palette): string {
  const swim = (y: number) =>
    put(RAY, W * 0.52, y + 30, 13, { h: '#3f6fd0', H: '#86a8f0', s: '#3f6fd0' }, 14) +
    put(TURTLE, W * 0.04, y + 260, 14, { h: '#4fd0b8', H: '#8ff0dc', s: '#1f9a8c', p: '#6a5cf0', e: '#071024' }, -10) +
    put(ICONS.fish, W * 0.66, y + 470, 8, { h: '#f0805a', H: '#ffd9c4', e: '#071024' }) +
    put(ICONS.fish, W * 0.46, y + 535, 6, { h: '#f0c05a', H: '#fff0c8', e: '#071024' }) +
    put(ICONS.jelly, W * 0.12, y + 560, 9, { h: '#b58cf0', H: '#e2d0ff', s: '#8a68c8' }, 8)
  const beam = (x: number, wide: number) => `<path d="M${W * x} -20h${W * wide}l${-W * 0.35} 780h${-W * wide * 1.8}z" fill="url(#l)"/>`
  return scene(W, WATER_HEIGHT, 'xMidYMin slice', `<rect width="${W}" height="${WATER_HEIGHT}" fill="${waterOf(palette)}"/>`, `${beam(0.35, 0.16)}${beam(0.8, 0.12)}${swim(0)}${swim(1100)}`)
}

export function floorBehind(W: number): string {
  const H = FLOOR_HEIGHT
  return scene(W, H, 'xMidYMax slice', '',
    put(WEED, W * 0.04, H - 280, 14, { h: '#1f8a80' }) +
    put(WEED, W * 0.88, H - 230, 14, { h: '#17706a' }) +
    put(CORAL, W * 0.2, H - 108, 17, { c: '#7a4fd0' }) +
    put(CORAL, W * 0.56, H - 86, 14, { c: '#d0704a' }) +
    `<rect y="${H - 14}" width="${W}" height="30" fill="#2a6f8a"/>`)
}
