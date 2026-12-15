import type { Register } from 'claude-code'

// A turn of the main thread longer than this ends with a chime
const LONG_TURN_MS = 2 * 60 * 1000

export const registerDoneSound: Register = on => {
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
    if (duration >= LONG_TURN_MS && e.reason === 'answer') void $.audio.play({ asset: 'sounds/done.wav' }).catch(() => {})

    return completed
  })
}
