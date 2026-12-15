import type { Palette } from '../types'

// Saca una paleta de los colores que usa un tema, sea cual sea: cuenta sus
// tonos vivos, se queda con los más presentes y los iguala en luz para que los
// avatares se lean bien.

type Hsl = { h: number; s: number; l: number }

export function toHsl(hex: string): Hsl {
  const full = hex.length === 4 ? hex.slice(1).replace(/./g, c => c + c) : hex.slice(1, 7)
  const [r, g, b] = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255) as [number, number, number]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  const l = (max + min) / 2
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: h * 60, s: Math.min(1, s), l }
}

export function toHex({ h, s, l }: Hsl): string {
  const a = s * Math.min(l, 1 - l)
  const part = (n: number) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(v * 255).toString(16).padStart(2, '0')
  }
  return `#${part(0)}${part(8)}${part(4)}`
}

export function mix(a: string, b: string, t: number): string {
  const at = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  return `#${[0, 1, 2].map(i => Math.round(at(a, i) * (1 - t) + at(b, i) * t).toString(16).padStart(2, '0')).join('')}`
}

const gap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

export function paletteOf(
  name: string,
  text: string,
  hint: { mode?: 'light' | 'dark'; ground?: string } = {},
): Palette {
  const counts = new Map<string, number>()
  for (const hex of text.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])/g) ?? []) {
    counts.set(hex.toLowerCase(), (counts.get(hex.toLowerCase()) ?? 0) + 1)
  }
  const all = [...counts].map(([hex, n]) => ({ ...toHsl(hex), n }))
  const given = hint.ground !== undefined && /^#[0-9a-fA-F]{6}$/.test(hint.ground) ? hint.ground : undefined
  const meanLight = all.length === 0 ? 0.2 : all.reduce((sum, c) => sum + c.l, 0) / all.length
  const mode = hint.mode ?? ((given === undefined ? meanLight : toHsl(given).l) > 0.5 ? 'light' : 'dark')

  const vivid = all
    .filter(c => c.s >= 0.25 && c.l > 0.15 && c.l < 0.93)
    .map(c => ({ ...c, score: Math.sqrt(c.n) * c.s }))
    .sort((a, b) => b.score - a.score)
  const hues: { h: number; s: number }[] = []
  for (const c of vivid) {
    if (hues.length < 6 && hues.every(one => gap(one.h, c.h) >= 24)) hues.push(c)
  }
  const tinted = given === undefined ? undefined : toHsl(given)
  if (hues.length === 0) hues.push(tinted !== undefined && tinted.s > 0.1 ? tinted : { h: 15, s: 0.6 })
  // Un tema de pocos tonos se completa con vecinos de los suyos.
  const own = [...hues]
  for (const turn of [32, -32, 64, -64, 150, 180, 96, -96]) {
    const base = own[0]!
    const h = (base.h + turn + 360) % 360
    if (hues.length < 6 && hues.every(one => gap(one.h, h) >= 20)) hues.push({ h, s: base.s * 0.85 })
  }
  const accents = hues.map(c =>
    toHex({ h: c.h, s: Math.min(0.82, Math.max(0.48, c.s)), l: mode === 'dark' ? 0.66 : 0.47 }),
  )
  const base = toHsl(given ?? accents[0]!)
  const ground = toHex({ h: base.h, s: Math.min(0.5, base.s), l: mode === 'dark' ? 0.13 : 0.93 })

  return { name, mode, ground, accents }
}

export const DEFAULT: Palette = {
  name: 'Claude',
  mode: 'dark',
  ground: '#262320',
  accents: ['#d97757', '#7fb5d6', '#a3c585', '#c9a0dc', '#e3b65b', '#6fc2b4'],
}
