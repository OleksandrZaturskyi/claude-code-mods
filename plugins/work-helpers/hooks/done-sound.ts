import type { Register } from 'claude-code'

const MINUTE_MS = 60 * 1000

// A turn of the main thread longer than userConfig `longTurnMinutes` (2 by default) ends with a chime
export const registerDoneSound: Register = (on, options) => {
  const longTurnMs = (typeof options.longTurnMinutes === 'number' ? options.longTurnMinutes : 2) * MINUTE_MS
  let startedAt: number | null = null

  on('turn.start', async ($, e, next) => {
    if (!e.agentId) startedAt = await $.clock.now()

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const completed = await next(e)
    if (e.agentId || startedAt === null) return completed

    const duration = (await $.clock.now()) - startedAt

    startedAt = null
    if (duration >= longTurnMs && e.reason === 'answer') void $.audio.play({ asset: 'sounds/done.wav' }).catch(() => {})

    return completed
  })
}
