# claude-code-mods

Two small mods for [Claude Code](https://code.claude.com): hooks modules that change its interface and behaviour. Each installs on its own.

| Mod                                  | What it does                                                                                                                              |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| [context-line](plugins/context-line) | A dim row under the status line: how full the context is and what fills it, re-estimated after every turn and tool call                   |
| [work-helpers](plugins/work-helpers) | Blocks pushing from the model's shell, adds today's date to prompts with relative time, chimes after long turns, marks heavy tool results |

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install context-line --marketplace OleksandrZaturskyi/claude-code-mods
/plugin install work-helpers --marketplace OleksandrZaturskyi/claude-code-mods
```

Answer `y` to add the marketplace, then pick the user scope to have the mod in every session. From a shell:

```
claude plugin install context-line --marketplace OleksandrZaturskyi/claude-code-mods
```

In the desktop app: + next to the prompt box, Plugins, Add marketplace with `OleksandrZaturskyi/claude-code-mods`, then Add plugin.

Update: `claude plugin update <mod>`, then `/reload-plugins` in a running session.

## Develop

Clone the repository and add the folder itself as a marketplace: Claude Code then reads each mod straight from its folder, so an edit reaches a session with `/reload-plugins`, no reinstall.

```
claude plugin marketplace add /path/to/claude-code-mods
claude plugin install context-line@claude-code-mods
claude plugin install work-helpers@claude-code-mods
```

Check before committing (`npm install` once):

```
npm run check      # oxlint, Prettier check, then validate and test both mods
npm run format     # Prettier writes the fixes
```

`claude plugin validate plugins/<mod>` and `claude plugin test plugins/<mod>` check one mod.

## Layout

```
.claude-plugin/marketplace.json   lists the mods
plugins/<mod>/
  .claude-plugin/plugin.json      name, version, description
  hooks/hooks.json                the one hooks module of the mod
  hooks/*.ts(x)                   code and tests
```

## License

[MIT](LICENSE)
