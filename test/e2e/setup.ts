import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fetchExtractor } from './extractor.ts'
import { extractorEnv, repoRoot, tarballEnv, workDir } from './helpers.ts'

// Runs once before all e2e test files (`node --test --test-global-setup`). The test files run in parallel
// processes, so the work that they share happens here: `npm pack` runs `prepack`, which deletes and rebuilds
// `dist/`, and the extractor is downloaded once. The paths reach the test processes as environment variables.
export async function globalSetup (): Promise<void> {
  rmSync(workDir, { recursive: true, force: true })
  mkdirSync(workDir, { recursive: true })
  execFileSync('npm', ['pack', '--silent', '--pack-destination', workDir], { cwd: repoRoot })
  const tarball = readdirSync(workDir).find(file => file.endsWith('.tgz'))
  if (tarball === undefined) throw new Error(`npm pack wrote no tarball to ${workDir}`)
  process.env[tarballEnv] = join(workDir, tarball)
  process.env[extractorEnv] = await fetchExtractor()
}

export function globalTeardown (): void {
  rmSync(workDir, { recursive: true, force: true })
}
