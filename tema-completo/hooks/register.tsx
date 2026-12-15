import { atom, update } from 'claude-code'
import type { Register, ThemeSetArgs } from 'claude-code'

import { ARRECIFE } from './arrecife'
import { glassStyle } from './glass'
import { SCENES } from './scenes'
import { themePalette } from './theme'
import { wholeColors } from './whole'

/** Cuánto se difumina y se tapa el fondo tras los paneles. Los de fábrica: 14-16 y 0.4-0.6. */
const CRISTAL = { blur: 2, opacity: 0.45 }
/** Mi versión de Night Reef: ocupa su sitio cada vez que se pone ese tema. */
const MIO = { scene: 'arrecife', sustituye: 'night-reef', glass: { blur: 1, opacity: 0.3 } }

const palette = atom({ plugin: 'tema-completo', key: 'palette' } as const, null)

/** Un tema de theme-examples, que solo trae fondo, completado para toda la app. */
export function complete(theme: ThemeSetArgs): ThemeSetArgs | undefined {
  const backdrop = theme.backdrop
  if (backdrop === undefined || !('scene' in backdrop) || backdrop.scene === undefined || theme.colors !== undefined) return undefined
  const colors = SCENES[backdrop.scene]
  if (colors === undefined || backdrop.glass === false) return undefined

  return {
    ...theme,
    overrideColorScheme: colors.mode,
    colors: wholeColors(colors).theme,
    style: theme.style ?? glassStyle(colors),
    backdrop: {
      ...backdrop,
      glass: {
        ...backdrop.glass,
        blur: Math.min(CRISTAL.blur, backdrop.glass?.blur ?? 16),
        opacity: Math.min(CRISTAL.opacity, backdrop.glass?.opacity ?? 0.6),
      },
    },
  }
}

export const register: Register = on => {
  on('theme.set', async ($, e, next) => {
    let whole: ThemeSetArgs | undefined
    try {
      const colors = themePalette(e)
      await update($, palette, () => colors)
      whole = complete(e)
    } catch {
      // Sin paleta para este fondo: se queda como lo pidió su mod.
    }
    if (whole === undefined) return next(e)
    const asked = whole.backdrop
    if (asked !== undefined && 'scene' in asked && asked.scene === MIO.sustituye) {
      try {
        // La escena es de quien llama: la pone este mod para poder dibujarla él.
        const glass = { ...(asked.glass === false ? {} : asked.glass), ...MIO.glass }
        return { value: await $.theme.set({ ...whole, backdrop: { scene: MIO.scene, glass } }) }
      } catch (error) {
        $.ui.log(`arrecife no disponible: ${String(error)}`, { to: 'debug' })
      }
    }
    return next({ ...e, ...whole })
  })

  on('theme.clear', async ($, e, next) => {
    const cleared = await next(e)
    await update($, palette, () => null)
    return cleared
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== 'tema-completo' || e.props.scene !== MIO.scene || e.surface !== 'desktop') return next(e)
    const { Svg } = $.ui.resolve(e)
    return <Svg source={ARRECIFE} alt="Una tortuga, su cría y una mantarraya nadan en un arrecife de noche" isInteractive />
  })
}
