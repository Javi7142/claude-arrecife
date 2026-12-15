import type { Palette, Status } from '../types'
import type { Role } from './describe'
import { REEF_CSS, creature, seabed } from './criaturas'
import { mix } from './palette'

export type Look = {
  seed: number
  accent: string
  role: Role
  tier: number
  effort: number
  status: Status
}

export const hash = (text: string) => {
  let n = 7
  for (let i = 0; i < text.length; i += 1) n = (n * 31 + text.charCodeAt(i)) >>> 0
  return n
}

/** El arrecife de tema-completo trae sus propios dibujos. */
const isReef = (palette: Palette) => palette.name === 'Night Reef'

const CSS =
  '.a *{transform-box:fill-box}' +
  '.run .eye{animation:bl 4s infinite;transform-origin:center}' +
  '.run .bob{animation:bo 1.6s ease-in-out infinite}' +
  '.run .tip{animation:gl 1.2s ease-in-out infinite}' +
  '.run .on{animation:gl 2s ease-in-out infinite}' +
  '.flow{stroke-dasharray:3 9;animation:fl 1.1s linear infinite}.up{animation-direction:reverse}' +
  '@keyframes bl{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}' +
  '@keyframes bo{50%{transform:translateY(-2px)}}' +
  '@keyframes gl{50%{opacity:.45}}' +
  '@keyframes fl{to{stroke-dashoffset:-12}}' +
  REEF_CSS +
  '@media (prefers-reduced-motion:reduce){*{animation:none}}'

const at = (angle: number, r: number) => {
  const a = ((angle - 90) * Math.PI) / 180
  return `${(48 + r * Math.cos(a)).toFixed(1)} ${(48 + r * Math.sin(a)).toFixed(1)}`
}

function ring(look: Look): string {
  let out = ''
  for (let i = 0; i < 5; i += 1) {
    const from = -144 + i * 60
    const isOn = i < look.effort
    out += `<path ${isOn ? 'class="on" ' : ''}d="M${at(from, 44)}A44 44 0 0 1 ${at(from + 48, 44)}" fill="none" stroke="${look.accent}" stroke-width="5" stroke-linecap="round"${isOn ? '' : ' stroke-opacity="0.2"'}/>`
  }
  return out
}

function eyes(look: Look, light: string): string {
  const stroke = `fill="none" stroke="${light}" stroke-width="3" stroke-linecap="round"`
  if (look.status === 'failed' || look.status === 'killed')
    return `<path d="M36 42l6 6m0-6l-6 6M54 42l6 6m0-6l-6 6" ${stroke}/>`
  if (look.status === 'completed') return `<path d="M35 47q4-6 8 0M53 47q4-6 8 0" ${stroke}/>`
  if (look.status !== 'running') return `<path d="M35 46h8M53 46h8" ${stroke}/>`
  const kind = look.seed % 3
  if (kind === 0) return `<circle class="eye" cx="39" cy="45" r="4.2" fill="${light}"/><circle class="eye" cx="57" cy="45" r="4.2" fill="${light}"/>`
  if (kind === 1) return `<rect class="eye" x="36" y="40" width="6" height="10" rx="3" fill="${light}"/><rect class="eye" x="54" y="40" width="6" height="10" rx="3" fill="${light}"/>`
  return `<rect class="eye" x="34" y="42" width="10" height="6" rx="2" fill="${light}"/><rect class="eye" x="52" y="42" width="10" height="6" rx="2" fill="${light}"/>`
}

function antenna(look: Look): string {
  const line = `stroke="${look.accent}" stroke-width="3" stroke-linecap="round"`
  const tip = (x: number, y: number) => `<circle class="tip" cx="${x}" cy="${y}" r="3.4" fill="${look.accent}"/>`
  const kind = (look.seed >>> 3) % 3
  if (kind === 0) return `<path d="M48 31V21" ${line}/>${tip(48, 18)}`
  if (kind === 1) return `<path d="M40 31l-5-9M56 31l5-9" ${line}/>${tip(34, 20)}${tip(62, 20)}`
  return `<rect x="21" y="39" width="6" height="13" rx="3" fill="${look.accent}"/><rect x="69" y="39" width="6" height="13" rx="3" fill="${look.accent}"/>`
}

// Lo que lleva cada oficio: el sombrero o las gafas sobre la cabeza, la
// herramienta en la mano derecha.
function gear(look: Look, dark: string, light: string): string {
  const gold = '#e8b84a'
  const line = `fill="none" stroke="${light}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`
  const held = (body: string) => `<circle cx="71" cy="69" r="12" fill="${dark}" stroke="${look.accent}" stroke-width="2"/>${body}`
  switch (look.role) {
    case 'main': return `<path d="M34 30l-2-14 9 7 7-10 7 10 9-7-2 14z" fill="${gold}" stroke="${dark}" stroke-width="1.5" stroke-linejoin="round"/>`
    case 'builder': return `<path d="M29 33q1-15 19-15t19 15z" fill="${gold}"/><path d="M25 33h46" stroke="${gold}" stroke-width="4" stroke-linecap="round"/><path d="M48 18v9" stroke="${dark}" stroke-opacity="0.35" stroke-width="3"/>`
    case 'explorer': return held(`<circle cx="69" cy="67" r="4.5" ${line}/><path d="M73 71l4 4" ${line}/>`)
    case 'planner': return held(`<path d="M65 63h12M65 69h12M65 75h7" ${line}/>`)
    case 'tester': return held(`<path d="M69 62v5l-5 9h14l-5-9v-5M67 62h8" ${line}/>`)
    case 'reviewer': return `<g fill="none" stroke="${gold}" stroke-width="2.5"><circle cx="39" cy="45" r="8"/><circle cx="57" cy="45" r="8"/><path d="M47 45h2"/></g>`
    case 'integrator': return held(`<path d="M66 62v14M66 70q9 0 9-7" ${line}/>`)
    case 'web': return held(`<circle cx="71" cy="69" r="7" ${line}/><path d="M64 69h14M71 62q-5 7 0 14q5-7 0-14" fill="none" stroke="${light}" stroke-width="1.8"/>`)
    case 'guide': return held(`<path d="M71 65v11M71 65q-4-3-8-1v10q4-2 8 2q4-4 8-2V64q-4-2-8 1" ${line.replace('"3"', '"2"')}/>`)
    case 'fork': return held(`<path d="M71 76v-6l-5-6M71 70l5-6" ${line}/>`)
    default: return held(`<path d="M73 61l-6 9h7l-5 8" ${line}/>`)
  }
}

function badge(look: Look, dark: string): string {
  const mark = `fill="none" stroke="${dark}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"`
  if (look.status === 'completed') return `<circle cx="78" cy="18" r="11" fill="#6cc47f"/><path d="M73 18l4 4 7-8" ${mark}/>`
  if (look.status === 'failed' || look.status === 'killed') return `<circle cx="78" cy="18" r="11" fill="#e5675c"/><path d="M74 14l8 8m0-8l-8 8" ${mark}/>`
  if (look.status === 'waiting') return `<circle cx="78" cy="18" r="11" fill="#e8b84a"/><path d="M78 12v6l4 3" ${mark}/>`
  return ''
}

function body(look: Look, palette: Palette): string {
  const isDark = palette.mode === 'dark'
  const disc = mix(palette.ground, look.accent, isDark ? 0.2 : 0.22)
  if (isReef(palette)) {
    const isEnded = look.status === 'completed' || look.status === 'failed' || look.status === 'killed'
    // El modelo, en burbujas bajo la criatura.
    const bubbles = Array.from({ length: look.tier }, (_, i) => `<rect x="${45.5 - (look.tier - 1) * 4 + i * 8}" y="78" width="5" height="5" fill="#b8fff0"/>`).join('')
    return (
      `<g class="a${look.status === 'running' ? ' run' : ''}"><circle cx="48" cy="48" r="38" fill="${disc}"/>${ring(look)}` +
      `<g class="bob">${creature(look.role, look.accent, isEnded)}</g>${bubbles}${badge(look, '#0a1430')}</g>`
    )
  }
  const isWorn = look.role === 'main' || look.role === 'builder' || look.role === 'reviewer'
  const dark = mix('#0d0f14', look.accent, 0.12)
  const light = mix('#ffffff', look.accent, 0.12)
  const round = [10, 16, 6][(look.seed >>> 5) % 3]
  const chest = Array.from({ length: look.tier }, (_, i) => {
    const x = 48 - (look.tier - 1) * 3.5 + i * 7
    return `<circle cx="${x}" cy="74" r="2.4" fill="${light}"/>`
  }).join('')
  const twin = look.role === 'fork' ? `<rect x="21" y="26" width="42" height="33" rx="${round}" fill="${look.accent}" fill-opacity="0.35"/>` : ''

  return (
    `<g class="a${look.status === 'running' ? ' run' : ''}">` +
    `<circle cx="48" cy="48" r="38" fill="${disc}"/>${ring(look)}` +
    `<path d="M28 78q1-15 20-15t20 15q-9 8-20 8t-20-8z" fill="${mix(look.accent, dark, 0.35)}"/>${chest}` +
    `<g class="bob">${twin}${antenna(look)}` +
    `<rect x="27" y="30" width="42" height="33" rx="${round}" fill="${look.accent}"/>` +
    `<rect x="31.5" y="35.5" width="33" height="21" rx="${Math.max(5, (round ?? 8) - 4)}" fill="${dark}"/>` +
    `${eyes(look, light)}${isWorn ? gear(look, dark, light) : ''}</g>${isWorn ? '' : gear(look, dark, light)}${badge(look, dark)}</g>`
  )
}

const open = (w: number, h: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>${CSS}</style>`

export function avatarSvg(look: Look, palette: Palette): string {
  return `${open(96, 96)}${body(look, palette)}</svg>`
}

export type Node = { id: string; parent: string | null; label: string; look: Look }
export type Link = { from: string; to: string; count: number }

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * El mapa: quién lanzó a quién (líneas) y quién habla con quién (arcos con el
 * número de mensajes). El primer nodo es la conversación principal.
 */
export function mapSvg(nodes: Node[], links: Link[], palette: Palette, W = 480): string {
  const perRow = Math.max(3, Math.floor(W / 92))
  const ROW = 112
  const isDark = palette.mode === 'dark'
  const ink = isDark ? '#f2f2f4' : '#1d1f24'
  const byId = new Map(nodes.map(node => [node.id, node]))
  const depth = (node: Node, left = 8): number => {
    const parent = node.parent === null ? undefined : byId.get(node.parent)
    return parent === undefined || left === 0 ? 0 : 1 + depth(parent, left - 1)
  }
  const rows: Node[][] = []
  const deepest = Math.max(0, ...nodes.map(node => depth(node)))
  const rank = new Map<string, number>()
  for (let d = 0; d <= deepest; d += 1) {
    const level = nodes
      .filter(node => depth(node) === d)
      .sort((a, b) => (rank.get(a.parent ?? '') ?? 0) - (rank.get(b.parent ?? '') ?? 0))
    level.forEach((node, i) => rank.set(node.id, i))
    for (let i = 0; i < level.length; i += perRow) rows.push(level.slice(i, i + perRow))
  }
  const place = new Map<string, { x: number; y: number }>()
  rows.forEach((row, r) =>
    row.forEach((node, i) => place.set(node.id, { x: (W / (row.length + 1)) * (i + 1), y: 46 + r * ROW })),
  )
  const H = rows.length * ROW + (isReef(palette) ? 48 : 6)
  let wires = ''
  let talk = ''
  for (const node of nodes) {
    const to = place.get(node.id)
    const from = node.parent === null ? undefined : place.get(node.parent)
    if (to === undefined || from === undefined) continue
    const d = `M${from.x.toFixed(0)} ${from.y + 52}C${from.x.toFixed(0)} ${from.y + 72} ${to.x.toFixed(0)} ${to.y - 54} ${to.x.toFixed(0)} ${to.y - 32}`
    wires += `<path d="${d}" fill="none" stroke="${node.look.accent}" stroke-opacity="0.35" stroke-width="2"/>`
    if (node.look.status === 'running')
      wires += `<path class="flow" d="${d}" fill="none" stroke="${node.look.accent}" stroke-width="3.5" stroke-linecap="round"/>`
  }
  for (const link of links) {
    const a = place.get(link.from)
    const b = place.get(link.to)
    const color = byId.get(link.from)?.look.accent
    if (a === undefined || b === undefined || color === undefined) continue
    const isLevel = Math.abs(a.y - b.y) < 2
    const bend = isLevel ? { x: (a.x + b.x) / 2, y: a.y - 62 } : { x: (a.x + b.x) / 2 + (a.x + b.x < W ? -90 : 90), y: (a.y + b.y) / 2 }
    const mid = { x: (a.x + 2 * bend.x + b.x) / 4, y: (a.y + 2 * bend.y + b.y) / 4 }
    talk +=
      `<path d="M${a.x.toFixed(0)} ${a.y}Q${bend.x.toFixed(0)} ${bend.y.toFixed(0)} ${b.x.toFixed(0)} ${b.y}" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>` +
      `<g transform="translate(${mid.x.toFixed(0)} ${mid.y.toFixed(0)})"><rect x="-13" y="-9" width="26" height="18" rx="9" fill="${color}"/><text y="4" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#101216">${link.count}</text></g>`
  }
  const people = nodes
    .map(node => {
      const p = place.get(node.id)!
      return (
        `<g transform="translate(${(p.x - 32).toFixed(1)} ${p.y - 32}) scale(0.667)">${body(node.look, palette)}</g>` +
        `<text x="${p.x.toFixed(0)}" y="${p.y + 46}" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="600" fill="${ink}" stroke="${palette.ground}" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${escape(node.label)}</text>`
      )
    })
    .join('')

  return (
    `${open(W, H)}<rect width="${W}" height="${H}" rx="14" fill="${palette.ground}" fill-opacity="${isReef(palette) ? 0.42 : 0.62}"/>` +
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="13.5" fill="none" stroke="${isReef(palette) ? '#7fc8e0' : palette.accents[0]}" stroke-opacity="${isReef(palette) ? 0.25 : 0.5}"/>${isReef(palette) ? seabed(W, H) : ''}` +
    `${wires}${talk}${people}</svg>`
  )
}
