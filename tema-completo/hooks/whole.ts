import type { ThemeColors } from 'claude-code'

import type { Palette } from '../types'
import { makeColors } from './make-colors.js'
import { toHex, toHsl } from './palette'

/** Los colores de toda la app (barras, paneles, menús y texto) a juego con un fondo. */
export function wholeColors(palette: Palette): { theme: ThemeColors; problems: string[] } {
  const { h, s } = toHsl(palette.ground)
  const tone = (l: number, most = 0.5) => toHex({ h, s: Math.min(s, most), l })
  const isDark = palette.mode === 'dark'
  const anchors = isDark
    ? {
        'surface-0': tone(0.085),
        'surface-1': tone(0.11),
        'surface-2': tone(0.13),
        'surface-3': tone(0.15),
        'text-primary': tone(0.95, 0.4),
        'text-secondary': tone(0.83, 0.25),
        'text-muted': tone(0.7, 0.18),
      }
    : {
        'surface-0': tone(0.9),
        'surface-1': tone(0.93),
        'surface-2': tone(0.955),
        'surface-3': tone(0.955),
        'text-primary': tone(0.11, 0.3),
        'text-secondary': tone(0.24, 0.2),
        'text-muted': tone(0.33, 0.15),
      }

  return makeColors({
    label: palette.name,
    roles: { accent: palette.accents[0]! },
    [palette.mode]: { gray: { anchors } },
    only: palette.mode,
  })
}
