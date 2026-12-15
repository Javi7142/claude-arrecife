import { atom, read } from 'claude-code'
import type { Register } from 'claude-code'

/** Los nombres salen con /custom-theme list. */
const TEMA = 'night-reef'

// Una clave por proyecto: varias sesiones que arrancan a la vez no se pisan.
const SEEN = 'visto:'

/** Lo publica tema-completo: si hay paleta, el proyecto ya tiene tema. */
const standing = atom({ plugin: 'tema-completo', key: 'palette' } as const, null)

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    try {
      const key = `${SEEN}${await $.session.root()}`
      if ((await $.store.get(key)) !== undefined) return started
      if ((await read($, standing)) === null) await $.command.run({ command: 'custom-theme', args: TEMA })
      // Se apunta al final: si algo falla, se intenta en la próxima sesión.
      await $.store.set(key, true)
    } catch (error) {
      $.ui.log(`no se pudo poner ${TEMA}: ${String(error)}`, { to: 'debug' })
    }
    return started
  })
}
