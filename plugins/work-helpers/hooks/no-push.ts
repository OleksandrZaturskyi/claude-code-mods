import type { Register } from 'claude-code'

// `push` as git's subcommand, after any global options (`-C <dir>`, `-c key=value`, `--no-pager`);
// `git log --grep push` is not a push
const GIT_PUSH = /\bgit(\s+(-[Cc]\s+\S+|--?[\w-]+(=\S+)?))*\s+push\b/

// Only the person pushes: a Bash call that would push is refused; if the guard itself fails, the call is refused too
export const registerNoPush: Register = on => {
  on('tool.call', { tool: 'Bash' }, ($, e, next) =>
    GIT_PUSH.test(e.command)
      ? { deny: 'git push is blocked: only the user pushes. Tell them the branch is ready to push.' }
      : next(e),
  ).catch(($, e, next) =>
    next.called ? next(e) : { deny: `${$.plugin.name}: the push guard failed, so the call is refused.` },
  )
}
