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

const BLOCK = 820
export const BEHIND_HEIGHT = BLOCK * 2

/**
 * El arrecife que se intuye detrás de las tarjetas: quieto, borroso y tenue,
 * para que no canse la lectura. Se desvanece en los bordes y deja el color del
 * panel. Va quieto a propósito: difuminar algo en movimiento gasta mucho.
 */
export function reefBehind(W: number, palette: Palette): string {
  const H = BEHIND_HEIGHT
  const put = (map: string, x: number, y: number, size: number, colors: Record<string, string>, turn = 0) =>
    `<g transform="translate(${x.toFixed(0)} ${y}) rotate(${turn})">${tiles(map, size, colors)}</g>`
  const block = (y: number) =>
    put(RAY, W * 0.5, y + 40, 13, { h: '#3f6fd0', H: '#86a8f0', s: '#3f6fd0' }, 14) +
    put(TURTLE, W * 0.02, y + 250, 15, { h: '#4fd0b8', H: '#8ff0dc', s: '#1f9a8c', p: '#6a5cf0', e: '#071024' }, -10) +
    put(ICONS.fish, W * 0.66, y + 440, 8, { h: '#f0805a', H: '#ffd9c4', e: '#071024' }) +
    put(ICONS.fish, W * 0.5, y + 505, 6, { h: '#f0c05a', H: '#fff0c8', e: '#071024' }) +
    put(WEED, W * 0.04, y + BLOCK - 350, 16, { h: '#1f8a80' }) +
    put(WEED, W * 0.86, y + BLOCK - 290, 16, { h: '#17706a' }) +
    put(CORAL, W * 0.2, y + BLOCK - 110, 17, { c: '#7a4fd0' }) +
    put(CORAL, W * 0.58, y + BLOCK - 84, 14, { c: '#d0704a' })
  const beam = (x: number, wide: number) => `<path d="M${W * x} 0h${W * wide}l${-W * 0.35} 700h${-W * wide * 1.8}z" fill="#8fd8f0" fill-opacity="0.16"/>`

  return (
    `${open(W, H).replace('<svg ', '<svg preserveAspectRatio="xMidYMin slice" ')}<defs><filter id="b" x="-10%" y="-5%" width="120%" height="110%"><feGaussianBlur stdDeviation="5"/></filter>` +
    '<linearGradient id="x"><stop offset="0" stop-color="#000"/><stop offset="0.07" stop-color="#fff"/><stop offset="0.93" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>' +
    `<linearGradient id="a" x2="0" y2="1"><stop offset="0" stop-color="${mix(palette.ground, '#2a6fa8', 0.5)}"/><stop offset="0.5" stop-color="${mix(palette.ground, '#1f5a80', 0.35)}"/><stop offset="1" stop-color="${mix(palette.ground, '#2a6fa8', 0.4)}"/></linearGradient>` +
    `<mask id="m"><rect width="${W}" height="${H}" fill="url(#x)"/></mask></defs>` +
    `<g mask="url(#m)" opacity="0.5"><rect width="${W}" height="${H}" fill="url(#a)"/><g filter="url(#b)">${beam(0.35, 0.16)}${beam(0.8, 0.12)}${block(0)}${block(BLOCK)}</g></g></svg>`
  )
}
