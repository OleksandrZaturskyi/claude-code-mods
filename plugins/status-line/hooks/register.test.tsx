import { expect, test } from 'claude-code/testing'
import type { SessionUsage } from 'claude-code'
import type { TestBody } from 'claude-code/testing'

type TestOn = Parameters<TestBody>[1]

const STATUS_LINE = {
  plugin: 'status-line',
  component: 'StatusLine',
  props: { text: null, isManaged: false, isWorking: false, maxRows: 5, columns: 160 },
  surface: 'terminal',
} as const

// The end of a main-loop turn: refreshes the line and waits for it
const TURN_END = { turnId: 't', answer: '', durationMs: 1, isAborted: false, reason: 'done' }

// Strips SGR colours, so a test reads the words; matching the escape character is the point here
// oxlint-disable-next-line no-control-regex
const toPlain = (text: string) => text.replace(/\x1b\[[0-9;]*m/g, '')

/**
 * Stands for the engine: the session's figures and git's answer. Its drawing keeps the text it gets in `drawn`
 * and shows it without colours: a tree's text may hold no escape sequence, only the engine's own line may.
 */
function answerEngine(on: TestOn, usage: Omit<SessionUsage, 'startedAt'>, gitOutput: string | null) {
  const drawn = { text: '' }

  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('session.usage', () => ({ value: { startedAt: 0, ...usage } }))
  on('process.run', () => ({
    value: {
      exitCode: gitOutput === null ? 128 : 0,
      stdout: gitOutput ?? '',
      stderr: '',
      isStdoutTruncated: false,
      isStderrTruncated: false,
    },
  }))
  on('turn.complete', () => ({ text: '' }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    drawn.text = (e.props as { text: string | null }).text ?? 'engine'

    return <Text>{toPlain(drawn.text)}</Text>
  })

  return drawn
}

test('the line shows model, both limits and git, and leaves the context out', async ($, on) => {
  const drawn = answerEngine(
    on,
    {
      context: { window: 400000, tokens: 154000, percent: 38 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 92, resetsAt: '2026-12-16T14:30:00' },
        { kind: 'seven_day', percentUsed: 12 },
      ],
    },
    '## main...origin/main [ahead 2]\n M a.ts\n?? b.ts\n',
  )

  await $.turn.complete(TURN_END as never)

  const ui = await $.ui.mount(STATUS_LINE as never)

  expect((await ui.find({ type: 'Text' }))?.text).toBe('Opus 5.5   —    · 5h 92% (↻ 14:30) · 7d 12% · main *2 ↑2')
  // 92% of the 5h window is past 90%: red
  expect(drawn.text).toContain('\x1b[31m92%')
  await ui.unmount()
})

test('before the first response effort, 5h and 7d show a centred placeholder and git is left out off a repository', async ($, on) => {
  answerEngine(on, { context: { window: 400000 }, rateLimits: [] }, null)

  await $.turn.complete(TURN_END as never)

  const ui = await $.ui.mount(STATUS_LINE as never)

  expect((await ui.find({ type: 'Text' }))?.text).toBe('Opus 5.5   —    · 5h       —       · 7d  — ')
  await ui.unmount()
})

test('with managed settings the engine keeps its own line', async ($, on) => {
  answerEngine(on, { context: { window: 400000 }, rateLimits: [] }, null)

  await $.turn.complete(TURN_END as never)

  const ui = await $.ui.mount({ ...STATUS_LINE, props: { ...STATUS_LINE.props, isManaged: true } } as never)

  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})
