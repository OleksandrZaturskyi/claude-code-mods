import { expect, test } from 'claude-code/testing'

test('git push is refused, even with global options before it', async ($) => {
  const pushed = await $.tool.call({ tool: 'Bash', command: 'git -C /tmp push origin main' } as never)

  expect((pushed as { deny?: string }).deny).toContain('git push is blocked')
})
