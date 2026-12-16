import { expect, test } from 'claude-code/testing'
import type { ContextCategory, SessionContextUsage } from 'claude-code'
import type { TestBody } from 'claude-code/testing'

type TestOn = Parameters<TestBody>[1]

const STATUS_LINE = {
  plugin: 'context-line',
  component: 'StatusLine',
  props: { text: 'Opus 5.5 · ctx 10%', isManaged: false, isWorking: false, maxRows: 5 },
  surface: 'terminal',
} as const

// The end of a main-loop turn: re-estimates the row and waits for it
const TURN_END = { turnId: 't', answer: '', durationMs: 1, isAborted: false, reason: 'done' }

function toCategory(
  id: NonNullable<ContextCategory['id']>,
  kind: ContextCategory['kind'],
  tokens: number,
): ContextCategory {
  return { id, name: id, tokens, kind, color: 'inactive', isDeferred: kind === 'deferred' }
}

// A 400k compaction window inside the model's 1000k: 125k used, and a deferred row the row must leave out
const CONTEXT_WITH_BREAKDOWN = {
  window: 1000000,
  tokens: 130000,
  breakdown: {
    totalTokens: 125000,
    rawMaxTokens: 400000,
    categories: [
      toCategory('system_prompt', 'used', 4000),
      toCategory('custom_agents', 'used', 1000),
      toCategory('messages', 'used', 120000),
      toCategory('mcp_tools_deferred', 'deferred', 50000),
      toCategory('autocompact_buffer', 'buffer', 32000),
      toCategory('free_space', 'free', 200000),
    ],
  },
} as unknown as SessionContextUsage

/** Stands for the engine: the estimate it answers and its own status line beneath the row. */
function answerEngine(on: TestOn, context: SessionContextUsage) {
  on('session.usage', () => ({ value: { startedAt: 0, context, rateLimits: [] } }) as never)
  on('turn.complete', () => ({ text: '' }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
}

/** Draws the status line and returns the row's text, or undefined when the row is not drawn. */
async function readRow($: Parameters<TestBody>[0], maxRows = 5) {
  const ui = await $.ui.mount({ ...STATUS_LINE, props: { ...STATUS_LINE.props, maxRows } } as never)
  const row = await ui.find({ type: 'Text', text: /^ctx / })

  await ui.unmount()

  return row?.text
}

test('before the first estimate the status line is left as the engine draws it', async $ => {
  expect(await readRow($)).toBeUndefined()
})

test('the row lists used categories largest first, then buffer and free, without deferred tools', async ($, on) => {
  answerEngine(on, CONTEXT_WITH_BREAKDOWN)

  await $.turn.complete(TURN_END as never)

  // agents is 0.25%: «<1%», not «0%»
  expect(await readRow($)).toBe(
    'ctx 125k of 400k (model 1000k) · used 31%: msgs 30% | sys 1% | agents <1% · buffer 8% · free 50%',
  )
})

test('without a breakdown the row falls back to the last response tokens over the window', async ($, on) => {
  answerEngine(on, { window: 400000, tokens: 154000, percent: 38 })

  await $.turn.complete(TURN_END as never)

  expect(await readRow($)).toBe('ctx 154k of 400k')
})

test('a status line of one row keeps only the engine line', async ($, on) => {
  answerEngine(on, CONTEXT_WITH_BREAKDOWN)

  await $.turn.complete(TURN_END as never)

  expect(await readRow($, 1)).toBeUndefined()
})

// Not covered: session.load (/clear, /resume, the 0.1.1 fix). The test kit can't answer it: a test hook beneath the
// plugins may return neither { id } (core's alone) nor { value }, so $.session.load always fails there
