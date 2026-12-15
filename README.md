# Mi Claude Code: arrecife nocturno

Mi tema y mis mods para la pestaña Code de la app de escritorio.

| Mod | Qué hace |
| --- | --- |
| `tema-completo` | El arrecife con tortugas, raya, peces, medusas y tiburón, los mensajes de cristal y los colores a juego. |
| `tema-por-defecto` | Pone ese tema en todas las sesiones que no tengan otro elegido. |
| `agentes` | Panel con los agentes que hay trabajando, su modelo, esfuerzo, tarea y mensajes. Con este tema son criaturas del arrecife. |

También instala `theme-examples`, de Anthropic, que es la base del tema.

## Instalarlo en otro ordenador

Necesitas la app de Claude, Git, y que tu cuenta de GitHub en ese ordenador pueda leer este repo, que es privado.

Abre una sesión en la pestaña Code y escribe:

> Clona https://github.com/Javi7142/claude-arrecife y sigue su CLAUDE.md para instalármelo todo.

Cuando termine, abre una sesión nueva. El arrecife sale solo.

### A mano

```
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin marketplace add Javi7142/claude-arrecife
claude plugin install theme-examples@claude-plugins-official --scope user
claude plugin install tema-completo@mods-propios --scope user
claude plugin install tema-por-defecto@mods-propios --scope user
claude plugin install agentes@mods-propios --scope user
```

## Usarlo

- El cangrejo **Agentes**, a la derecha del cuadro de escritura, abre y cierra el panel de agentes. `/agentes` también lo abre.
- `/custom-theme` cambia el tema de un proyecto, y se respeta. `/custom-theme off` lo quita hasta la próxima sesión.
- Para actualizar, pide a Claude que vuelva a pasar `instalar.ps1`.

## Si algo falla

- **No encuentra el repo:** esa cuenta de GitHub no tiene acceso. Invítala en Settings, Collaborators, o entra con `gh auth login` y después `gh auth setup-git`.
- **No sale el tema:** cierra la app del todo y vuelve a abrirla; las sesiones que ya estaban abiertas no cargan mods nuevos. La pantalla «Nueva sesión» solo enseña los colores: el fondo aparece al empezar la sesión.
- **Los animales no se mueven:** Windows tiene desactivados los efectos de animación (Configuración, Accesibilidad).

El fondo parte de la escena Night Reef de `theme-examples`, de Anthropic, con licencia Apache-2.0 (`tema-completo/LICENSE`).
