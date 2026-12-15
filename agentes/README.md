# Centro de agentes

Mod de Claude Code que muestra en un panel qué agentes hay levantados y qué hacen. Cada uno tiene su avatar, con los colores del tema activo.

- El cangrejo **Agentes**, a la derecha del cuadro de escritura, abre y cierra el panel. Se anima cuando hay agentes trabajando o pasas el ratón. Si la ventana es estrecha y no cabe, no sale.
- `/agentes` también lo abre. Y se abre solo cada vez que se ponen agentes a trabajar. Si lo cierras mientras siguen, no vuelve a abrirse hasta la siguiente tanda.
- **Equipo**: mapa de quién lanzó a quién y una tarjeta por agente (estado, modelo, esfuerzo, tarea, acción actual, tokens y tiempo).
- Los agentes que acaban se quitan solos a los 10 segundos (al minuto si han fallado), salvo que estés mirando su detalle. Sus informes se quedan en **Mensajes**.
- **Mensajes**: encargos, mensajes e informes que se envían.
- **Detalle**: encargo completo, últimas acciones, resultado y mensajes de un agente.

## Leer un avatar

- El anillo es el esfuerzo: de 1 tramo (bajo) a 5 (máximo).
- Los puntos del pecho son el modelo: 1 Haiku, 2 Sonnet, 3 Opus, 4 Fable.
- El objeto es el oficio: lupa, casco, matraz, gafas, libro...

Con el tema Night Reef, cada oficio es una criatura: la conversación principal es la tortuga; el explorador, un pez; el planificador, la raya; el constructor, un cangrejo; el probador, un pulpo; el revisor, el tiburón; el integrador, un caballito de mar; el navegador web, una medusa, y la guía, una estrella. El modelo va en burbujas, debajo. Con los demás temas son robots. Detrás del panel se intuye el arrecife, borroso y quieto.

El mod solo observa: no añade texto a los agentes ni llama al modelo. Guarda los datos en la sesión, no en disco.

## Cambiarlo

`hooks/avatar.ts` dibuja los avatares y el mapa, `hooks/criaturas.ts` las criaturas del arrecife, `hooks/mar.ts` la ballena, los iconos y el fondo del panel, `hooks/describe.ts` tiene los oficios y los textos, `hooks/palette.ts` los colores y `hooks/register.tsx` el panel.
