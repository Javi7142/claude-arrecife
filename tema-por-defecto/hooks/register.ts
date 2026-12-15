import { atom, read } from 'claude-code'
import type { Register } from 'claude-code'

/** Los nombres salen con /custom-theme list. */
const TEMA = 'night-reef'

/** Lo publica tema-completo: si hay paleta, la sesión ya tiene un tema puesto. */
const standing = atom({ plugin: 'tema-completo', key: 'palette' } as const, null)

export const register: Register = on => {
  // Cada vez que se abre una sesión, nueva o antigua, y no tiene tema.
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    try {
      if ((await read($, standing)) === null) await $.command.run({ command: 'custom-theme', args: TEMA })
    } catch (error) {
      $.ui.log(`no se pudo poner ${TEMA}: ${String(error)}`, { to: 'debug' })
    }
    return started
  })
}
