# claude-code-mods

Three small mods for [Claude Code](https://code.claude.com): hooks modules that change its interface and behaviour. Each installs on its own.

| Mod                                  | What it does                                                                                                                              |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| [context-line](plugins/context-line) | A dim row under the status line: how full the context is and what fills it, re-estimated after every turn and tool call                   |
| [status-line](plugins/status-line)   | The status line: model and effort, 5h and 7d limits coloured by use, git branch with changed files and unpushed commits                   |
| [work-helpers](plugins/work-helpers) | Blocks pushing from the model's shell, adds today's date to prompts with relative time, chimes after long turns, marks heavy tool results |

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install context-line --marketplace OleksandrZaturskyi/claude-code-mods
/plugin install status-line --marketplace OleksandrZaturskyi/claude-code-mods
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
claude plugin install status-line@claude-code-mods
claude plugin install work-helpers@claude-code-mods
```

Set up once, and again after a Claude Code update:

```
npm install
npm run types      # lays Claude Code's mod API types beside each mod, for the editor and tsc
```

No npm package carries those types: Claude Code writes them itself, and `types` copies the newest copy it wrote on this machine for the installed version into each mod's `.claude-plugin/types/` (git-ignored). If it finds none, load the `plugin-authoring` skill in a session, or start one with `claude --plugin-dir plugins/<mod>`, then run it again.

Check before committing:

```
npm run check      # oxlint, Prettier check, tsc, then validate and test every mod
npm run format     # Prettier writes the fixes
```

`claude plugin validate plugins/<mod>` and `claude plugin test plugins/<mod>` check one mod.

## Release

Each mod has its own version and tags, in Claude Code's `<mod>--v<version>` form (`context-line--v0.1.1`):

1. Raise `version` in `plugins/<mod>/.claude-plugin/plugin.json` (the marketplace entry carries no version) and commit with the change
2. From `plugins/<mod>`, with a clean tree: `claude plugin tag` (it validates the mod and refuses a tag that exists; `--dry-run` shows the plan)
3. `git push origin main <mod>--v<version>`

Users get the update only when `version` changes: Claude Code keeps the cached copy until then. An older release installs with the marketplace pinned to its tag: `claude plugin marketplace add OleksandrZaturskyi/claude-code-mods#<mod>--v<version>` (it pins every mod to that commit).

To try an older release of one mod alone, check its tag out beside the clone and load it for one session, with the installed copy disabled meanwhile:

```
git worktree add ../cl-0.1.0 context-line--v0.1.0
claude plugin disable context-line
claude --plugin-dir ../cl-0.1.0/plugins/context-line
claude plugin enable context-line          # afterwards; git worktree remove ../cl-0.1.0
```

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
