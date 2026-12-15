# claude-code-mods

Claude Code mods (hooks modules) published as one marketplace. Install, development setup, checks, layout and the release steps are in `README.md`: read it first, don't repeat it here.

## Before changing a mod

- Load the `plugin-authoring` skill: it holds the mod API rules
- The API is in `plugins/<mod>/.claude-plugin/types/claude-code/index.d.ts` (laid by `npm run types`, git-ignored). Look an event or call up there before using it, don't write it from memory: e.g. `session.start` doesn't fire on `/clear`, `session.load` does
- One hooks module per mod (`hooks/hooks.json` names it); a mod imports nothing from another mod

## After a change

- `npm run check` must pass (oxlint, Prettier, tsc, validate and test both mods); `npm run format` fixes formatting
- A new behaviour gets a test in `hooks/register.test.ts(x)` where the test API can drive it; say so when it can't
- Update the mod's README and the table in `README.md` when what the mod does changes
- The user's installed copy reads this folder: tell them to run `/reload-plugins`, and say what to look at to see the change

## Versions and git

- A change that reaches users raises `version` in the mod's `plugin.json` (semver; the marketplace entry carries no version): without it nobody gets the update
- Tags only in the form `<mod>--v<version>`, made by `claude plugin tag` from the mod's folder
- Commit or tag only when the user asks. Never push: the user pushes, so end with the push command for them
- Documentation and code comments in English
