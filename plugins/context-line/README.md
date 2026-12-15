# context-line

A dim row under the Claude Code status line that shows how full the context is and what fills it:

```
ctx 167k of 400k (model 1000k) · used 42%: msgs 30% | tools 3% | memory 3% | mcp 2% | skills 2% | sys 1% | agents <1% · buffer 8% · free 50%
```

- `ctx 167k of 400k`: tokens in use of the window the session compacts at; the model's own window in brackets when it is larger
- `used 42%: …`: the categories that take room, largest first, each as a share of that window
- `buffer`: the reserve kept free for compaction; `free`: room left before compaction starts
- A category under half a percent shows as `<1%`; deferred tool schemas are left out, as in `/context`

The figures are the local estimate `/context` makes (`$.session.usage({ breakdown: 'summary' })`): no request is sent, and they can differ from the status line's own count by a point or two. The row is refreshed at session start, after `/clear`, `/resume`, `/branch` or `/rewind`, after each turn and after tool calls (at most every 3 seconds).

It draws on the terminal only, and needs a status line with at least two rows to spare.

## Install

```
/plugin install context-line --marketplace OleksandrZaturskyi/claude-code-mods
```

## License

[MIT](LICENSE)
