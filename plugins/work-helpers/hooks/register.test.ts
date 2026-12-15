import { expect, test } from 'claude-code/testing'

test('git push is refused, even with global options before it', async ($) => {
  const pushed = await $.tool.call({ tool: 'Bash', command: 'git -C /tmp push origin main' } as never)

  expect((pushed as { deny?: string }).deny).toContain('git push is blocked')
})

test('with noPush switched off, the call runs', { options: { noPush: false } }, async ($, on) => {
  on('tool.call', () => ({ result: { stdout: 'pushed' } }) as never)

  const ran = await $.tool.call({ tool: 'Bash', command: 'git -C /tmp push origin main' } as never)

  expect((ran as { deny?: string }).deny).toBeUndefined()
})
