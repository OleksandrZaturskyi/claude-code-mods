# work-helpers

Four small helpers for Claude Code in one mod.

## What it does

**No push** (`hooks/no-push.ts`). A Bash call that runs git's `push` subcommand is refused, global options before it included (`-C <dir>`, `--no-pager`); `log --grep push` is not a push. The model is told that only the user pushes. If the guard itself fails, the call is refused as well. It matches the whole command line, so a heredoc whose text holds the words is refused too: write such files with the file tool.

**Date for relative time** (`hooks/prompt-date.ts`). A prompt that says «завтра», «в четверг», "next week", "in 3 days" and the like gets a line beside it, for the model only: the current local date, time and weekday. The words are Russian, Ukrainian and English; anything the list misses goes through unchanged. A failure never blocks the prompt.

**Chime after long turns** (`hooks/done-sound.ts`). When a turn of the main thread answered after 2 minutes or more, `sounds/done.wav` plays (a short two-note chime made for this mod). Subagents and interrupted turns stay silent. Sound plays on macOS only (`afplay`).

**Tool result weight** (`hooks/tool-weight.tsx`). Under a finished tool call whose result is 1k tokens or more, a dim `~12k tok`. The count is characters divided by four, an estimate.

## Settings in code

| Constant | File | Default |
| --- | --- | --- |
| `LONG_TURN_MS` | `done-sound.ts` | 2 minutes |
| `MIN_TOKENS` | `tool-weight.tsx` | 1000 |
| `RELATIVE_TIME` | `prompt-date.ts` | the list of words |

## Install

```
/plugin install work-helpers --marketplace OleksandrZaturskyi/claude-code-mods
```

## License

[MIT](LICENSE)
