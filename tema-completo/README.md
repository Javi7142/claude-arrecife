# Tema completo

Completa los 38 temas de `theme-examples` (Anthropic), que tiene que estar instalado. Les añade colores para toda la sesión y mensajes de cristal, y aclara el cristal sobre el fondo. El tema se elige como siempre, con `/custom-theme`.

Night Reef usa un fondo propio. La tortuga, su cría y la raya dan vueltas por el centro entre algas, coral y burbujas, y en un ciclo de 4 minutos van pasando cuatro bancos de peces, dos medusas y un tiburón.

## Cambiarlo

- `hooks/register.tsx`: `CRISTAL` y `MIO.glass`, el difuminado y la opacidad sobre el fondo.
- `hooks/glass.ts`: los mensajes. `hooks/whole.ts`: los colores.
- `hooks/arrecife.ts`: el fondo. Parte de una escena de `theme-examples`, con licencia Apache-2.0.
