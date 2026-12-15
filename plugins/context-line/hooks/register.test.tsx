import { expect, test } from 'claude-code/testing'

test('before the first estimate the status line is left as the engine draws it', async ($) => {
  const ui = await $.ui.mount({
    plugin: 'context-line',
    component: 'StatusLine',
    props: { text: 'Opus 5.5 · ctx 10%', isManaged: false, isWorking: false, maxRows: 5 },
    surface: 'terminal',
  } as never)

  expect(await ui.find({ type: 'Text', text: /· sys / })).toBeFalsy()
  await ui.unmount()
})
