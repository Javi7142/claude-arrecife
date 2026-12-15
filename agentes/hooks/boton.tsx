import type { ClientModule } from 'claude-code'

type Props = { working: number; accent: string; ground: string; ink: string }

/** El botón que va a la derecha del cuadro de escritura. Al pulsarlo avisa al mod, que abre o cierra el panel. */
const Boton: ClientModule<Props, { isOver: boolean }> = (props, surface) => {
  const { Box, Text } = surface.elements
  const isOver = surface.state?.isOver === true
  surface.onPointer(event => {
    if (event.type === 'enter') surface.setState({ isOver: true })
    if (event.type === 'leave') surface.setState({ isOver: false })
    if (event.type === 'down' && event.button === 'left') surface.post('panel')
  })

  return (
    <Box borderStyle="round" borderColor={isOver || props.working > 0 ? props.accent : `${props.accent}80`} backgroundColor={props.ground} paddingX={1}>
      <Text color={isOver ? props.accent : props.ink}>{props.working > 0 ? `● ${props.working} Agentes` : '○ Agentes'}</Text>
    </Box>
  )
}

export default Boton
