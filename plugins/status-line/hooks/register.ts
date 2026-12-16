import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

// Mid-turn git is re-read after a tool call at most this often
const THROTTLE_MS = 3000
const SEPARATOR = '\x1b[2m · \x1b[0m'
const COLORS = { green: '\x1b[32m', yellow: '\x1b[33m', red: '\x1b[31m' } as const
const RESET = '\x1b[0m'
const DIM = '\x1b[2m'
/** Fixed widths in characters: «medium» (the longest effort level), «38%», «12% (↻ 14:30)». */
const WIDTHS = { effort: 6, percent: 3, fiveHour: 13 }

type Color = keyof typeof COLORS

/** What a hook saw last that `$.session` does not answer: the effort of the main loop's last request. */
type Seen = { effort?: string | number }

// Change the tag when the value's form changes: it declines what an earlier version stored
const lineAtom = atom({ plugin: 'status-line', key: 'line' } as const, null, { shape: 'line-1' })

/** Shown in place of a value Claude Code hasn't reported yet, centred in the value's width. */
function toPlaceholder(width: number): string {
  const left = ' '.repeat(Math.floor((width - 1) / 2))

  return `${DIM}${(left + '—').padEnd(width)}${RESET}`
}

function paint(text: string, color: Color | null): string {
  return color ? `${COLORS[color]}${text}${RESET}` : text
}

/** A rate limit by its used percent: green below 70%, yellow below 90%, red from 90%. */
function getLimitColor(limit: SessionRateLimit): Color {
  if (limit.percentUsed < 70) return 'green'

  return limit.percentUsed < 90 ? 'yellow' : 'red'
}

function toPercent(value: number): string {
  return `${Math.round(value)}%`.padStart(WIDTHS.percent)
}

/** «claude-opus-5-5» → «Opus 5.5»; a name in any other form is shown as it is. */
function toModelName(model: string): string {
  const match = model.match(/^claude-([a-z]+)-(\d+)-(\d+)/)
  if (!match) return model

  const [, family = '', major, minor] = match

  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${major}.${minor}`
}

/** An ISO time → «14:30» in the machine's time zone. */
function toClockTime(isoTime: string): string | null {
  const date = new Date(isoTime)
  if (Number.isNaN(date.getTime())) return null

  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${hours}:${minutes}`
}

/** «12% (↻ 14:30)» in the limit's colour, padded to its width; a placeholder before the first reading. */
function describeLimit(limit: SessionRateLimit | undefined, width: number, hasReset: boolean): string {
  if (!limit) return toPlaceholder(width)

  const reset = hasReset && limit.resetsAt ? toClockTime(limit.resetsAt) : null
  const percent = toPercent(limit.percentUsed)
  const text = (reset ? `${percent} (↻ ${reset})` : percent).padEnd(width)

  return paint(text, getLimitColor(limit))
}

/** «main *3 ↑2»: the branch, files with uncommitted changes and unpushed commits; null outside a repository. */
async function describeGit($: EngineInterface): Promise<string | null> {
  const directory = await $.session.cwd()
  const argv = ['git', '-C', directory, '--no-optional-locks', 'status', '--porcelain=v1', '--branch']
  const result = await $.process.run(argv, { timeoutMs: 5000 }).catch(() => null)
  if (!result || result.exitCode !== 0) return null

  const [header = '', ...files] = result.stdout.split('\n').filter(Boolean)
  const branch =
    header
      .replace(/^## /, '')
      .replace(/^No commits yet on /, '')
      .split('...')[0]
      ?.split(' ')[0] ?? ''
  const ahead = header.match(/ahead (\d+)/)?.[1]
  const parts = [branch]

  if (files.length > 0) parts.push(`*${files.length}`)
  if (ahead) parts.push(`↑${ahead}`)

  return parts.join(' ')
}

/** Model and effort · 5h · 7d · git; effort, 5h and 7d always show, the rest is left out when missing. No context: the context-line mod has its own row. */
async function buildLine($: EngineInterface, seen: Seen): Promise<string> {
  const [model, usage, git] = await Promise.all([$.session.model(), $.session.usage(), describeGit($)])
  const fiveHour = usage.rateLimits.find(limit => limit.kind === 'five_hour')
  const sevenDay = usage.rateLimits.find(limit => limit.kind === 'seven_day')
  const segments = []

  const effort = seen.effort === undefined ? toPlaceholder(WIDTHS.effort) : String(seen.effort).padEnd(WIDTHS.effort)

  if (model) segments.push(`${toModelName(model)} ${effort}`)
  segments.push(`5h ${describeLimit(fiveHour, WIDTHS.fiveHour, true)}`)
  segments.push(`7d ${describeLimit(sevenDay, WIDTHS.percent, false)}`)
  if (git) segments.push(git)

  return segments.join(SEPARATOR)
}

async function refresh($: EngineInterface, seen: Seen) {
  const line = await buildLine($, seen)

  await update($, lineAtom, () => line)
}

export const register: Register = on => {
  const seen: Seen = {}
  let lastRefreshedAt = 0

  on('session.start', async ($, e, next) => {
    const started = await next(e)

    void refresh($, seen)

    return started
  })

  // /clear, /resume, /branch and /rewind swap the conversation without a session.start
  on('session.load', async ($, e, next) => {
    const loaded = await next(e)

    void refresh($, seen)

    return loaded
  })

  // A rate-limit window moved (the context too, which this line doesn't show)
  on('session.measure', async ($, e, next) => {
    const measured = await next(e)

    void refresh($, seen)

    return measured
  })

  // The effort of the main loop's request; a subagent's steps carry an agentId and are left out
  on('turn.step', async function* ($, e, next) {
    if (!e.agentId && e.effort !== seen.effort) {
      seen.effort = e.effort
      void refresh($, seen)
    }

    return yield* next(e)
  })

  // A prompt can follow a `!` command or work in another terminal: re-read git before the turn
  on('prompt.submit', async ($, e, next) => {
    const submitted = await next(e)

    void refresh($, seen)

    return submitted
  })

  on('turn.complete', async ($, e, next) => {
    const completed = await next(e)

    await refresh($, seen)

    return completed
  })

  // Mid-turn: a tool call can change files or commit; calls come in bursts, so at most once per THROTTLE_MS
  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    const now = await $.clock.now()

    if (now - lastRefreshedAt >= THROTTLE_MS) {
      lastRefreshedAt = now
      void refresh($, seen)
    }

    return result
  })

  // Managed settings draw their own command above this site: leave it to them
  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const line = await read($, lineAtom)
    if (!line || e.props.isManaged) return next(e)

    return next({ ...e, props: { ...e.props, text: line } })
  })
}
