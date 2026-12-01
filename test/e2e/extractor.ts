import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const extractorVersion = '2.3.2'

interface ReleaseAsset {
  name: string
  sha256: string
  // The binary inside a `.tar.gz` asset. Assets without it are the binary itself.
  archivedBinary?: string
}

// Release assets of https://github.com/okTurtles/strings/releases/tag/v2.3.2, by `${platform}-${arch}`.
const assets: Record<string, ReleaseAsset> = {
  'linux-x64': {
    name: 'strings.linux-x86_64.tar.gz',
    sha256: '3431f3530959551e474c7334683fe4cf81ef970ad00281c180e4783596169c35',
    archivedBinary: 'strings.linux'
  },
  'linux-arm64': {
    name: 'strings.linux-aarch64.tar.gz',
    sha256: '841e96fa8dd61782dc6b5b0b7e2712ca156eda2ae4594ca2a1d176b1375c1c8e',
    archivedBinary: 'strings.linux'
  },
  'darwin-arm64': {
    name: 'strings.mac',
    sha256: '57c67816c29e66980b64fe64157c3c50edc32a14922a35343389ba9e980eb762'
  }
}

// `npm ci` empties `node_modules`, so a new install downloads the binary again.
const cacheDir = fileURLToPath(new URL(`../../node_modules/.cache/strings-extractor/${extractorVersion}/`, import.meta.url))

/** Returns the path of the pinned `strings` extractor binary. Downloads and verifies it if it is not cached. */
export async function fetchExtractor (): Promise<string> {
  const platform = `${process.platform}-${process.arch}`
  const asset = assets[platform]
  if (asset === undefined) {
    const supported = Object.keys(assets).join(', ')
    throw new Error(`strings v${extractorVersion} has no release binary for ${platform}. Supported: ${supported}`)
  }
  const binary = join(cacheDir, 'strings')
  if (existsSync(binary)) return binary

  const url = `https://github.com/okTurtles/strings/releases/download/v${extractorVersion}/${asset.name}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Download of ${url} failed: HTTP ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  if (sha256 !== asset.sha256) throw new Error(`sha256 of ${url} is ${sha256}, expected ${asset.sha256}`)

  // Prepare the binary in a staging directory, then move it into place, so the cache never holds a partial file.
  mkdirSync(cacheDir, { recursive: true })
  const staging = mkdtempSync(join(cacheDir, 'download-'))
  try {
    let downloaded = join(staging, asset.name)
    writeFileSync(downloaded, bytes)
    if (asset.archivedBinary !== undefined) {
      execFileSync('tar', ['-xzf', downloaded, '-C', staging, asset.archivedBinary])
      downloaded = join(staging, asset.archivedBinary)
    }
    chmodSync(downloaded, 0o755)
    renameSync(downloaded, binary)
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
  return binary
}
