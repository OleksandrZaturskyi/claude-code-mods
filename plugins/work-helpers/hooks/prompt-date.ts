import type { Register } from 'claude-code'

// Relative time in Russian, Ukrainian and English: a prompt with one of these gets today's date beside it
const RELATIVE_TIME =
  /(сегодня|завтра|послезавтра|вчера|позавчера|сейчас|через\s+\S+|назад|на\s+(этой|следующей|прошлой)\s+неделе|в\s+(понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье)|в\s+конце\s+(недели|месяца)|сьогодні|завтра|вчора|наступного|минулого|today|tomorrow|yesterday|tonight|next\s+(week|month|monday|tuesday|wednesday|thursday|friday)|last\s+week|ago\b|in\s+\d+\s+(days?|hours?|weeks?))/i

function describeNow(now: number): string {
  const date = new Date(now)
  const day = date
    .toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    .replaceAll('/', '.')
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' })

  return `Current local time when this message was sent: ${day} ${time} (${weekday}). Resolve relative dates against it.`
}

export const registerPromptDate: Register = on => {
  on('prompt.submit', async ($, e, next) => {
    if (e.isMeta || !RELATIVE_TIME.test(e.text)) return next(e)

    const now = await $.clock.now()

    return next({ ...e, context: [...(e.context ?? []), describeNow(now)] })
  }).catch(($, e, next) => next(e)) // a failed date lookup must never block the prompt
}
