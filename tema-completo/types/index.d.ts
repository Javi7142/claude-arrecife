export type Palette = { name: string; mode: 'light' | 'dark'; ground: string; accents: string[] }

declare module 'claude-code' {
  interface PluginState {
    /** La paleta del tema puesto, para que otros mods se vistan igual. */
    'tema-completo': { palette: Palette | null }
  }
}
