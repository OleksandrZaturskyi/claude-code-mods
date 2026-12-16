import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

type TestOn = Parameters<TestBody>[1]

/** Stands for the engine running the command, so a call no hook denies resolves without one. */
function answerBash(on: TestOn) {
  on('tool.call', () => ({ result: { stdout: 'ran' } }) as never)
}

async function runBash($: Parameters<TestBody>[0], command: string) {
  const result = await $.tool.call({ tool: 'Bash', command } as never)

  return (result as { deny?: string }).deny
}

test('git push is refused, even with global options before it', async ($, on) => {
  answerBash(on)

  expect(await runBash($, 'git push')).toContain('git push is blocked')
  expect(await runBash($, 'git -C /tmp push origin main')).toContain('git push is blocked')
  expect(await runBash($, 'git -c user.name=x --no-pager push --force')).toContain('git push is blocked')
  expect(await runBash($, 'npm test && git push')).toContain('git push is blocked')
})

test('commands that only mention push run', async ($, on) => {
  answerBash(on)

  expect(await runBash($, 'git log --grep push')).toBeUndefined()
  expect(await runBash($, 'git stash push -m wip')).toBeUndefined()
  expect(await runBash($, 'git commit -m "push guard"')).toBeUndefined()
  expect(await runBash($, 'git pushd')).toBeUndefined()
})

test('with noPush switched off, the call runs', { options: { noPush: false } }, async ($, on) => {
  answerBash(on)

  expect(await runBash($, 'git -C /tmp push origin main')).toBeUndefined()
})
