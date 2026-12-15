// Lays Claude Code's mod API types beside each mod, for the editor: .claude-plugin/types/ (git-ignored).
// Claude Code writes the declarations itself (no npm package carries them); this copies the newest file it wrote
// on this machine, for the installed Claude Code version, and adds the tsconfig.json each mod's own one extends.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PLUGINS = join(ROOT, 'plugins')
// The options Claude Code's own header recommends for a hooks module
const TSCONFIG = {
  compilerOptions: {
    target: 'es2023',
    lib: ['es2023'],
    types: [],
    module: 'esnext',
    moduleResolution: 'bundler',
    strict: true,
    noUncheckedIndexedAccess: true,
    noEmit: true,
    skipLibCheck: true,
    jsx: 'react',
    jsxFactory: 'h',
    jsxFragmentFactory: 'Fragment',
  },
  include: ['.', '../../hooks', '../../types'],
}

/** «2.1.347 (Claude Code)» → «2.1.347». */
function getClaudeVersion() {
  return execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim().split(' ')[0]
}

/** Folders Claude Code writes its bundled skills to: /tmp/claude-<uid>/bundled-skills, and the OS temp dir's. */
function listSkillRoots() {
  const roots = []
  const bases = [...new Set(['/tmp', '/private/tmp', tmpdir()])]

  for (const base of bases) {
    let names = []

    try {
      names = readdirSync(base)
    } catch {
      continue
    }

    for (const name of names) {
      if (name.startsWith('claude-')) roots.push(join(base, name, 'bundled-skills'))
    }
  }

  return roots
}

/** The newest claude-code.d.ts written for this version, or null. */
function findDeclarations(version) {
  const found = []

  for (const root of listSkillRoots()) {
    const versionDir = join(root, version)
    let hashes = []

    try {
      hashes = readdirSync(versionDir)
    } catch {
      continue
    }

    for (const hash of hashes) {
      const file = join(versionDir, hash, 'plugin-authoring', 'types', 'claude-code.d.ts')

      try {
        found.push({ file, time: statSync(file).mtimeMs })
      } catch {
        // no plugin-authoring skill under this hash
      }
    }
  }

  return found.toSorted((a, b) => b.time - a.time)[0]?.file ?? null
}

const version = getClaudeVersion()
const declarations = findDeclarations(version)

if (!declarations) {
  process.stderr.write(
    `No mod types written by Claude Code ${version} on this machine yet. Load the plugin-authoring skill in a session ` +
      `(or start one with: claude --plugin-dir plugins/<mod>), then run this again.\n`,
  )
  process.exit(1)
}

for (const plugin of readdirSync(PLUGINS)) {
  const typesDir = join(PLUGINS, plugin, '.claude-plugin', 'types')

  mkdirSync(join(typesDir, 'claude-code'), { recursive: true })
  copyFileSync(declarations, join(typesDir, 'claude-code', 'index.d.ts'))
  writeFileSync(join(typesDir, 'tsconfig.json'), `${JSON.stringify(TSCONFIG, null, 2)}\n`)
  process.stdout.write(`${plugin}: types of Claude Code ${version}\n`)
}
