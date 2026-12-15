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

const put = (map: string, x: number, y: number, size: number, colors: Record<string, string>, turn = 0) =>
  `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${turn})">${tiles(map, size, colors)}</g>`

/**
 * Un trozo de mar sin color propio, que se desvanece por los cuatro lados: la
 * app deja un margen alrededor del panel donde no se puede dibujar, y así no se
 * ve dónde empieza. top y bottom son lo que tarda en desvanecerse, en px.
 */
function sea(W: number, H: number, top: number, bottom: number, light: string, body: string): string {
  const at = (px: number) => (px / H).toFixed(3)
  const fade = (id: string, axis: string, from: string, to: string) =>
    `<linearGradient id="${id}" ${axis}><stop stop-color="#000"/><stop offset="${from}" stop-color="#fff"/><stop offset="${to}" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>` +
    `<mask id="m${id}"><rect width="${W}" height="${H}" fill="url(#${id})"/></mask>`
  const side = 56 / W
  return (
    `${open(W, H)}<defs><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>` +
    '<linearGradient id="l" x2="0" y2="1"><stop stop-color="#8fd8f0" stop-opacity="0.26"/><stop offset="1" stop-color="#8fd8f0" stop-opacity="0"/></linearGradient>' +
    `<radialGradient id="g"><stop stop-color="#2f7fb8" stop-opacity="0.3"/><stop offset="0.55" stop-color="#2a6fa8" stop-opacity="0.16"/><stop offset="1" stop-color="#2a6fa8" stop-opacity="0"/></radialGradient>` +
    `${fade('x', '', side.toFixed(3), (1 - side).toFixed(3))}${fade('y', 'x2="0" y2="1"', at(top), at(H - bottom))}</defs>` +
    `<g mask="url(#mx)"><g mask="url(#my)">${light}<g filter="url(#b)" opacity="0.48">${body}</g></g></g></svg>`
  )
}

/** Lo que se ve del panel, sin bajar: la luz y los animales. Quieto: difuminar algo en movimiento gasta mucho. */
export function waterBehind(W: number, H: number): string {
  const beam = (x: number, wide: number) => `<path d="M${W * x} -20h${W * wide}l${-W * 0.35} ${H * 0.8}h${-W * wide * 1.8}z" fill="url(#l)"/>`
  // Cada animal, a su altura; en un panel bajo se quedan fuera los que no caben.
  const swimmers: [number, (y: number) => string][] = [
    [30, y => put(RAY, W * 0.52, y, 13, { h: '#3f6fd0', H: '#86a8f0', s: '#3f6fd0' }, 14)],
    [265, y => put(TURTLE, W * 0.1, y, 14, { h: '#4fd0b8', H: '#8ff0dc', s: '#1f9a8c', p: '#6a5cf0', e: '#071024' }, -10)],
    [470, y => put(ICONS.fish, W * 0.64, y, 8, { h: '#f0805a', H: '#ffd9c4', e: '#071024' })],
    [535, y => put(ICONS.fish, W * 0.46, y, 6, { h: '#f0c05a', H: '#fff0c8', e: '#071024' })],
    [565, y => put(ICONS.jelly, W * 0.16, y, 9, { h: '#b58cf0', H: '#e2d0ff', s: '#8a68c8' }, 8)],
  ]
  return sea(W, H, 70, 110, `<ellipse cx="${W * 0.5}" cy="${H * 0.42}" rx="${W * 0.62}" ry="${H * 0.5}" fill="url(#g)"/>`,
    beam(0.35, 0.16) + beam(0.8, 0.12) + swimmers.filter(([y]) => y < H - 260).map(([y, draw]) => draw(y)).join(''))
}

/** El suelo, aparte para que quede siempre al final del panel. */
export function floorBehind(W: number): string {
  const H = 330
  return sea(W, H, 70, 80, `<ellipse cx="${W * 0.5}" cy="${H * 0.72}" rx="${W * 0.6}" ry="${H * 0.42}" fill="url(#g)"/>`,
    put(WEED, W * 0.1, H - 290, 13, { h: '#1f8a80' }) +
    put(WEED, W * 0.84, H - 240, 13, { h: '#17706a' }) +
    put(CORAL, W * 0.5 - 170, H - 96, 15, { c: '#7a4fd0' }) +
    put(CORAL, W * 0.5 + 10, H - 80, 13, { c: '#d0704a' }))
}
