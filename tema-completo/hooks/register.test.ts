import { expect, test } from 'claude-code/testing'

import { complete } from './register'
import { SCENES } from './scenes'
import { wholeColors } from './whole'

test('ningún tema tiene colores que la app rechace', () => {
  const rejected = Object.values(SCENES).flatMap(palette =>
    wholeColors(palette).problems.filter(line => /won't paint/.test(line)).map(line => `${palette.name}: ${line}`),
  )
  expect(rejected).toEqual([])
})

test('completa el fondo con colores y aclara el cristal', () => {
  const whole = complete({ backdrop: { scene: 'night-reef', glass: { blur: 14, tint: '#0a1430', opacity: 0.4 } } })
  expect(whole?.backdrop).toEqual({ scene: 'night-reef', glass: { blur: 2, tint: '#0a1430', opacity: 0.4 } })
  expect(whole?.colors?.label).toBe('Night Reef')
  expect(whole?.overrideColorScheme).toBe('dark')
})

test('no toca los temas que ya traen sus colores ni los fondos desconocidos', () => {
  expect(complete({ backdrop: { scene: 'otro' } })).toBe(undefined)
  expect(complete({ backdrop: { scene: 'night-reef' }, colors: { v: 1, label: 'x', inputs: {} } })).toBe(undefined)
})

test('el arrecife se dibuja y cabe en lo que admite la app', async $ => {
  const ui = await $.ui.mount({
    plugin: 'tema-completo', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop',
    props: { scene: 'arrecife', plugin: 'tema-completo', glass: false },
  })
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.unmount()
})
