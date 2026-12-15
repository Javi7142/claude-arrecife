# Mi Claude Code: arrecife nocturno

Mi tema y mis mods para la pestaña Code de la app de escritorio.

| Mod | Qué hace |
| --- | --- |
| `tema-completo` | El arrecife con tortugas, raya, peces, medusas y tiburón, los mensajes de cristal y los colores a juego. |
| `tema-por-defecto` | Pone ese tema la primera vez que abres cada proyecto. |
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

- `/agentes` abre el panel de agentes.
- `/custom-theme` cambia el tema de un proyecto, y `/custom-theme off` lo quita. Se respeta lo que elijas.
- Para actualizar, pide a Claude que vuelva a pasar `instalar.ps1`.

## Si algo falla

- **No encuentra el repo:** esa cuenta de GitHub no tiene acceso. Invítala en Settings, Collaborators, o entra con `gh auth login` y después `gh auth setup-git`.
- **No sale el tema:** abre una sesión nueva. Si el proyecto ya tenía otro tema, escribe `/custom-theme night-reef`.
- **Los animales no se mueven:** Windows tiene desactivados los efectos de animación (Configuración, Accesibilidad).

El fondo parte de la escena Night Reef de `theme-examples`, de Anthropic, con licencia Apache-2.0 (`tema-completo/LICENSE`).
