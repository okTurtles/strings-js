import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const site = join(root, 'test/fixtures/astro-site')
const astroBin = join(dirname(createRequire(import.meta.url).resolve('astro/package.json')), 'bin/astro.mjs')

function cleanFixture (): void {
  for (const dir of ['node_modules', 'dist', '.astro']) rmSync(join(site, dir), { recursive: true, force: true })
}

// Installs the packed tarball into the site, as `npm install` would. Astro then treats the package like any
// installed dependency, which is how it decides whether Vite bundles it (one shared core) or leaves it to Node.
function installPackedPackage (): void {
  const packDir = mkdtempSync(join(tmpdir(), 'strings-pack-'))
  try {
    execFileSync('npm', ['pack', '--silent', '--pack-destination', packDir], { cwd: root })
    const [tarball] = readdirSync(packDir)
    const target = join(site, 'node_modules/@okturtles/strings')
    mkdirSync(target, { recursive: true })
    execFileSync('tar', ['-xzf', join(packDir, tarball), '-C', target, '--strip-components=1'])
  } finally {
    rmSync(packDir, { recursive: true, force: true })
  }
}

// Returns the HTML of the element with the given `id` (elements in the fixture are not nested in themselves).
function element (path: string, id: string): string | undefined {
  const html = readFileSync(join(site, 'dist', path, 'index.html'), 'utf8')
  return html.match(new RegExp(`<(\\w+)[^>]* id="${id}"[^>]*>.*?</\\1>`))?.[0]
}

describe('Astro entry (fixture site build)', () => {
  before(() => {
    cleanFixture()
    installPackedPackage()
    execFileSync(process.execPath, [astroBin, 'build'], {
      cwd: site,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' }
    })
  })

  after(cleanFixture)

  it('translates the slot text into the language that the middleware loaded and stored in `Astro.locals`', () => {
    assert.equal(element('fr', 'tag-class-attrs'), '<h1 class="title" id="tag-class-attrs">Bonjour le monde\u00a0!</h1>')
    assert.equal(element('en', 'tag-class-attrs'), '<h1 class="title" id="tag-class-attrs">Hello world!</h1>')
  })

  it('prints a bare `class` when no class is given, and supports `class:list`', () => {
    assert.equal(element('fr', 'no-class'), '<span class id="no-class">Faire un don</span>')
    assert.equal(element('fr', 'class-list'), '<span class="a b" id="class-list">Faire un don</span>')
  })

  it('translates the `text` prop, trims the slot text, and fills `args` in `is:raw` text', () => {
    assert.equal(element('fr', 'text-prop'), '<span class id="text-prop">Faire un don</span>')
    assert.equal(element('fr', 'indented'), '<span class id="indented">Faire un don</span>')
    assert.equal(element('fr', 'args'), '<p class id="args">Lisez <a href="/faq">la FAQ</a>.</p>')
    assert.equal(element('en', 'args'), '<p class id="args">Read <a href="/faq">the FAQ</a>.</p>')
  })

  it('takes the language from the `locale` prop, then `Astro.locals.locale`, then `Astro.currentLocale`', () => {
    assert.equal(element('en', 'locale-prop'), '<span class id="locale-prop">Faire un don</span>')
    // `/es/` is not an Astro i18n locale, so `Astro.currentLocale` is `en` there.
    assert.equal(element('es', 'no-class'), '<span class id="no-class">Donar ahora</span>')
    assert.equal(element('fr/current-locale', 'current-locale'), '<span class id="current-locale">Faire un don</span>')
  })

  it('re-exports the core, which shares its tables with the middleware', () => {
    assert.equal(element('fr', 'frontmatter-L'), '<p id="frontmatter-L">Faire un don</p>')
  })
})
