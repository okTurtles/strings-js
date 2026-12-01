import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
// Inside the repo, so that the apps resolve `astro` and `typescript` from the repo's `node_modules`.
export const workDir = join(repoRoot, 'test/e2e/work')
export const tarballEnv = 'STRINGS_E2E_TARBALL'
export const extractorEnv = 'STRINGS_E2E_EXTRACTOR'
const require = createRequire(import.meta.url)
export const tscBin = require.resolve('typescript/bin/tsc')
// Through `package.json`: the `exports` of `astro` do not list `bin/astro.mjs`.
export const astroBin = join(dirname(require.resolve('astro/package.json')), 'bin/astro.mjs')

// `setup.ts` sets these variables before the test files start.
function fromSetup (name: string): string {
  const value = process.env[name]
  if (value === undefined) throw new Error(`${name} is not set. Run the e2e tests with \`npm run test:e2e\`.`)
  return value
}

/**
 * Copies `test/fixtures/<name>` into the work directory and installs the packed package into the copy, as
 * `npm install` would. Returns the path of the copy.
 */
export function prepareApp (name: string): string {
  const app = join(workDir, name)
  cpSync(join(repoRoot, 'test/fixtures', name), app, { recursive: true })
  const packageDir = join(app, 'node_modules/@okturtles/strings')
  mkdirSync(packageDir, { recursive: true })
  execFileSync('tar', ['-xzf', fromSetup(tarballEnv), '-C', packageDir, '--strip-components=1'])
  return app
}

/**
 * Runs the pinned extractor as `strings src/` in `app`. It writes `strings/english.*` and, for each translated
 * `strings/<lang>.strings`, rewrites that file and writes `strings/<lang>.json`.
 */
export function extractStrings (app: string): void {
  const { error, status, stderr } = spawnSync(fromSetup(extractorEnv), ['src/'], { cwd: app, encoding: 'utf8' })
  if (error !== undefined) throw error
  assert.equal(status, 0, stderr)
  // The exit code is 0 even when a file does not parse; the error is only in stderr.
  assert.doesNotMatch(stderr, /❌/, stderr)
}

/** Runs `command` in `cwd`, with `env` added to the environment, and returns its stdout. Throws if it fails. */
export function run (command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = {}): string {
  return execFileSync(command, args, { cwd, encoding: 'utf8', env: { ...process.env, ...env } })
}

export function readText (...path: string[]): string {
  return readFileSync(join(...path), 'utf8')
}

export function readJson (...path: string[]): unknown {
  return JSON.parse(readText(...path))
}
