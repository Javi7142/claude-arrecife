import type { ThemeStyle } from 'claude-code'

import type { Palette } from '../types'
import { mix } from './palette'

/** Mensajes de cristal: fondo translúcido, brillo en diagonal, borde claro y sombra suave. */
export function glassStyle(palette: Palette): ThemeStyle {
  const isDark = palette.mode === 'dark'
  const mine = mix(palette.ground, palette.accents[0]!, isDark ? 0.42 : 0.3)
  const see = (hex: string, alpha: string) => `#${hex.slice(1)}${alpha}` as const
  const sheen = (high: string, low: string) =>
    ({ gradient: { angle: 160, stops: [{ at: 0, color: `#ffffff${high}` }, { at: 0.45, color: `#ffffff${low}` }, { at: 1, color: `#ffffff${high}` }] } }) as const
  const box = {
    radius: 20,
    borderWidth: 1,
    borderColor: isDark ? '#ffffff30' : '#ffffffb0',
    shadow: { y: 4, blur: 18, color: isDark ? '#00000066' : '#00000026' },
    paddingX: 18,
    paddingY: 14,
  } as const

  return {
    UserMessage: { ...box, backgroundColor: see(mine, 'b8'), fill: sheen('24', '0a') },
    AssistantMessage: { ...box, backgroundColor: see(palette.ground, 'b0'), fill: isDark ? sheen('1c', '08') : sheen('66', '22') },
    ToolUse: { backgroundColor: see(palette.ground, '80'), borderColor: isDark ? '#ffffff1c' : '#ffffff90', borderWidth: 1, radius: 12, paddingX: 10, paddingY: 4 },
  }
}
