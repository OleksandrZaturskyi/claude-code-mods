# status-line

The Claude Code status line, drawn by a mod instead of a `statusLine` command:

```
Opus 5.5 high · 5h 12% (↻ 14:30) · 7d  4% · main *3 ↑2
```

- `Opus 5.5 high`: the main loop's model and the effort of its last request; until the first request a placeholder stands in for the effort
- `5h 12% (↻ 14:30)`, `7d 4%`: the rate-limit windows, green below 70%, yellow below 90%, red from 90%; `↻` is when the 5h window resets
- `main *3 ↑2`: the git branch, files with uncommitted changes and unpushed commits; left out outside a repository

The effort, `5h` and `7d` always show and have a fixed width, so the segments after them don't shift: until Claude Code reports a value (before the first response of a session, or off a subscription for the limits) a dim `—` stands centred in its place.

The line is rebuilt at session start, after `/clear`, `/resume`, `/branch` or `/rewind`, when a limit moves, when the effort changes, when a prompt is sent, after each turn and after tool calls (at most every 3 seconds). It replaces the output of a `statusLine` command from your settings, so remove that setting to keep the command from running for nothing. Where managed settings name a status line command, the mod leaves that line as it is.

For the git segment the mod runs `git -C <session folder> --no-optional-locks status --porcelain=v1 --branch` (read-only, with a 5-second timeout) and reads its output. It runs nothing else, sends no requests and stores nothing.

The context is left out: the `context-line` mod shows it in its own row.

It draws on the terminal only.

## Install

```
/plugin install status-line --marketplace OleksandrZaturskyi/claude-code-mods
```

## License

[MIT](LICENSE)
