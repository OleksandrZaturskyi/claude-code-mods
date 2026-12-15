import { atom, read, update } from 'claude-code'
import type { ContextCategory, EngineInterface, Register, SessionContextUsage } from 'claude-code'

// Mid-turn the breakdown is re-estimated after a tool call at most this often
const THROTTLE_MS = 3000
// Short labels for the breakdown, in /context order
const CATEGORY_LABELS: Record<string, string> = {
  system_prompt: 'sys',
  system_tools: 'tools',
  mcp_tools: 'mcp',
  mcp_instructions: 'mcp-info',
  custom_agents: 'agents',
  memory_files: 'memory',
  skills: 'skills',
  messages: 'msgs',
  autocompact_buffer: 'buffer',
  compact_buffer: 'buffer',
  free_space: 'free',
}

// Change the tag when the value's form changes: it declines what an earlier version stored
const lineAtom = atom({ plugin: 'context-line', key: 'line' } as const, null, { shape: 'line-1' })

function formatTokens(tokens: number): string {
  return tokens >= 1000 ? `${Math.round(tokens / 1000)}k` : String(tokens)
}

function describeCategory(category: ContextCategory, maxTokens: number): string {
  const label = (category.id && CATEGORY_LABELS[category.id]) ?? category.name
  const percent = (category.tokens / maxTokens) * 100

  // A small category (a few agent descriptions) is real but rounds to 0%: say «<1%» instead
  return `${label} ${percent > 0 && percent < 0.5 ? '<1' : Math.round(percent)}%`
}

/**
 * «ctx 167k of 400k (model 1000k) · used 42%: sys 1% | … | msgs 30% · buffer 8% · free 50%».
 * Shares are of the compaction window, so used + buffer + free make 100% (each rounded on its own: ±1–2).
 * Deferred tool schemas are left out, as /context's grid leaves them.
 */
function describeContext(context: SessionContextUsage): string | null {
  const breakdown = context.breakdown
  if (!breakdown || breakdown.rawMaxTokens === 0) {
    return context.tokens === undefined
      ? null
      : `ctx ${formatTokens(context.tokens)} of ${formatTokens(context.window)}`
  }

  const max = breakdown.rawMaxTokens
  const shown = breakdown.categories.filter(category => !category.isDeferred && category.tokens > 0)
  // Largest first, re-sorted on every estimate
  const used = shown.filter(category => category.kind === 'used').toSorted((a, b) => b.tokens - a.tokens)
  const rest = shown.filter(category => category.kind !== 'used')
  const usedPercent = Math.round((breakdown.totalTokens / max) * 100)
  // «of», not «/»: a terminal takes «167k/400k» for a path and underlines it as a link
  // The model's own window beside a smaller compaction window; who set it (autocompactSource) is left out:
  // it can name an experiment even where the settings hold the same value
  const window = max < context.window ? ` (model ${formatTokens(context.window)})` : ''
  const head = `ctx ${formatTokens(breakdown.totalTokens)} of ${formatTokens(max)}${window}`
  const usedPart = `used ${usedPercent}%: ${used.map(category => describeCategory(category, max)).join(' | ')}`

  return [head, usedPart, ...rest.map(category => describeCategory(category, max))].join(' · ')
}

/** Estimated locally (`summary`): no request, so it can run after every turn and tool call. */
async function measure($: EngineInterface) {
  const { context } = await $.session.usage({ breakdown: 'summary' })

  await update($, lineAtom, () => describeContext(context))
}

export const register: Register = on => {
  let lastMeasuredAt = 0

  on('session.start', async ($, e, next) => {
    const started = await next(e)

    void measure($)

    return started
  })

  // /clear, /resume, /branch and /rewind swap the conversation without a session.start:
  // re-estimate for the new one, or the row stays empty until the first tool call
  on('session.load', async ($, e, next) => {
    const loaded = await next(e)

    void measure($)

    return loaded
  })

  on('turn.complete', async ($, e, next) => {
    const completed = await next(e)

    await measure($)

    return completed
  })

  // Mid-turn: each tool result grows the context; tool calls come in bursts, so at most once per THROTTLE_MS
  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    const now = await $.clock.now()

    if (now - lastMeasuredAt >= THROTTLE_MS) {
      lastMeasuredAt = now
      void measure($)
    }

    return result
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const line = await read($, lineAtom)
    if (!line || e.props.maxRows < 2) return next(e)

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {await next(e)}
        <Text dimColor>{line}</Text>
      </Box>
    )
  })
}
