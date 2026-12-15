# Instrucciones para Claude

Este repo instala un tema y tres mods en Claude Code. Si te piden instalarlo o actualizarlo:

1. En Windows, ejecuta `instalar.ps1` desde esta carpeta:
   `powershell -NoProfile -ExecutionPolicy Bypass -File instalar.ps1`
2. En Mac o Linux, ejecuta los comandos de «A mano» de `README.md`. Si `claude` no está en el PATH, usa la ruta de `$CLAUDE_CODE_EXECPATH`.
3. Comprueba con `claude plugin list` que salen activos `theme-examples`, `tema-completo`, `tema-por-defecto` y `agentes`.
4. Di que abran una sesión nueva en la pestaña Code. Night Reef se pone solo en cada sesión que no tenga otro tema elegido.

Si el catálogo `mods-propios` da error de acceso, la cuenta de GitHub de este ordenador no puede leer el repo, que es privado. Dilo y no pidas claves ni tokens por el chat: se arregla invitando a esa cuenta al repo o iniciando sesión con `gh auth login` y `gh auth setup-git`.

Para cambiar un mod, edita su carpeta, sube la versión de su `plugin.json`, ejecuta `claude plugin validate` y `claude plugin test` sobre ella, haz push y vuelve a pasar el instalador.
