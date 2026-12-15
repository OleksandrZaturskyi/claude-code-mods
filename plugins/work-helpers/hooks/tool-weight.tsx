import type { Register } from 'claude-code'

// A rough count: about four characters to a token
const CHARACTERS_PER_TOKEN = 4

function estimateTokens(output: unknown): number {
  const text = typeof output === 'string' ? output : (JSON.stringify(output) ?? '')

  return Math.round(text.length / CHARACTERS_PER_TOKEN)
}

// Results below userConfig `minToolTokens` (1000 by default) stay unmarked, so only the calls that weigh on the context stand out
export const registerToolWeight: Register = (on, options) => {
  const minTokens = typeof options.minToolTokens === 'number' ? options.minToolTokens : 1000

  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    if (e.props.isRunning || e.props.output === undefined) return next(e)

    const tokens = estimateTokens(e.props.output)
    if (tokens < minTokens) return next(e)

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {await next(e)}
        <Text dimColor> ~{Math.round(tokens / 1000)}k tok</Text>
      </Box>
    )
  })
}
