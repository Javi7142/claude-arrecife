import type { ThemeSetArgs } from 'claude-code'

import type { Palette } from '../types'
import { paletteOf } from './palette'
import { SCENES } from './scenes'

/** Los colores de un tema, de lo que su mod le pasa a `$.theme.set`. */
export function themePalette(theme: ThemeSetArgs): Palette {
  const ground = theme.backdrop as { scene?: string; color?: string; glass?: { tint?: string } | false } | undefined
  const scene = ground?.scene
  const baked = scene === undefined ? undefined : SCENES[scene === 'arrecife' ? 'night-reef' : scene]
  if (baked !== undefined) return baked
  const mode = theme.overrideColorScheme
  const inputs = theme.colors?.inputs
  const tint = ground?.glass ? ground.glass.tint : ground?.color
  const text = JSON.stringify([(mode === undefined ? undefined : inputs?.[mode]) ?? inputs ?? null, theme.backdrop ?? null, theme.style ?? null])

  return paletteOf(theme.colors?.label ?? scene ?? 'Tema propio', text, {
    ...(mode !== undefined && { mode }),
    ...(tint !== undefined && { ground: tint }),
  })
}
