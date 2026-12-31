/**
 * Release contract for the community bundle: every patch layer is packaged,
 * every AgentOps row resolves to a declared workspace package export, and the
 * generated preset layer covers every packaged Agent definition.
 */

import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'

import { DEFAULT_SCHEMA, Type, load } from 'js-yaml'

interface Row {
  readonly id: string
  readonly name: string
  readonly config?: unknown
  readonly disabled?: unknown
}
interface Layer {
  readonly insert?: readonly Row[]
}
interface PackageManifest {
  readonly name: string
  readonly private?: boolean
  readonly icon?: string
  readonly files?: readonly string[]
  readonly exports?: Record<string, unknown>
  readonly dependencies?: Record<string, unknown>
  readonly dsh?: Record<string, unknown>
}

const root = resolve(import.meta.dirname, '..')
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as PackageManifest & {
  readonly dsh: { readonly bundle: { readonly patch: readonly string[] } }
}
const dshExpression = new Type('tag:yaml.org,2002:js', {
  kind: 'scalar',
  construct: (value: string): string => value,
})
const schema = DEFAULT_SCHEMA.extend([dshExpression])

function loadRows(relative: string): Row[] {
  const raw = load(readFileSync(join(root, relative), 'utf8'), { schema }) as Layer[]
  return raw.flatMap(entry => entry.insert ?? [])
}

function flattenRows(rows: readonly Row[]): Row[] {
  return rows.flatMap((row) => {
    const plugins = (row.config as { readonly plugins?: unknown } | undefined)?.plugins
    const nested = Array.isArray(plugins) ? plugins as Row[] : []
    return [row, ...flattenRows(nested)]
  })
}

const packages = new Map<string, { readonly dir: string; readonly manifest: PackageManifest }>()
for (const entry of readdirSync(join(root, 'packages'), { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const dir = join(root, 'packages', entry.name)
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as PackageManifest
  packages.set(pkg.name, { dir, manifest: pkg })
}

function includedInFiles(relative: string): boolean {
  const normalized = relative.replace(/^\.\//, '')
  return (manifest.files ?? []).some(entry => normalized === entry || normalized.startsWith(`${entry.replace(/\/$/, '')}/`))
}

function exported(pkg: PackageManifest, subpath: string): boolean {
  return pkg.exports?.[subpath] !== undefined
}

test('bundle manifest: patch layers are packaged and the bootstrap row is present', () => {
  assert.equal(manifest.private, false)
  assert.ok(manifest.dsh.bundle.patch.length >= 3)
  for (const layer of manifest.dsh.bundle.patch) {
    assert.ok(existsSync(join(root, layer)), `missing patch layer: ${layer}`)
    assert.ok(includedInFiles(layer), `files does not include ${layer}`)
  }
  const bootstrap = loadRows(manifest.dsh.bundle.patch[0]!).find(row => row.name === 'agentops-dsh/bootstrap')
  assert.ok(bootstrap, 'root patch must mount the bootstrap plugin')
  assert.ok(exported(manifest, './bootstrap'), 'root package must export ./bootstrap')
})

test('bundle manifest: every AgentOps row resolves to a dependency and an exported entry', () => {
  const dependencyNames = new Set(Object.keys(manifest.dependencies ?? {}))
  const rows = manifest.dsh.bundle.patch.flatMap(layer => flattenRows(loadRows(layer)))
  assert.ok(rows.length >= 20)
  for (const row of rows) {
    if (row.name.startsWith('@deepseek-ai/')) continue
    if (row.name === 'agentops-dsh' || row.name.startsWith('agentops-dsh/')) {
      const subpath = row.name === 'agentops-dsh' ? '.' : `./${row.name.slice('agentops-dsh/'.length)}`
      assert.ok(exported(manifest, subpath), `root export missing for ${row.name}`)
      continue
    }
    assert.ok(row.name.startsWith('@agentops-dsh/'), `unexpected row package: ${row.name}`)
    const parts = row.name.split('/')
    const packageName = `${parts[0]}/${parts[1]}`
    const subpath = parts.length === 2 ? '.' : `./${parts.slice(2).join('/')}`
    assert.ok(dependencyNames.has(packageName), `${row.id} uses undeclared dependency ${packageName}`)
    const pkg = packages.get(packageName)
    assert.ok(pkg, `${row.id} points to missing package ${packageName}`)
    assert.ok(exported(pkg.manifest, subpath), `${row.id} uses missing export ${row.name}`)
  }
})

test('bundle manifest: generated presets cover every packaged Agent asset', () => {
  const relative = './presets/agents.generated.patch.yml'
  assert.ok(manifest.dsh.bundle.patch.includes(relative))
  const ids = loadRows(relative).map(row => (row.config as { readonly id?: string } | undefined)?.id)
  const expected = readdirSync(join(root, 'assets', 'agents'))
    .filter(name => name.endsWith('.yaml'))
    .map(name => name.slice(0, -'.yaml'.length))
    .sort()
  assert.deepEqual([...ids].sort(), expected)
})

test('bundle manifest: row ids are unique in every patch layer and preset', () => {
  for (const layer of manifest.dsh.bundle.patch) {
    const rows = loadRows(layer)
    const ids = rows.map(row => row.id)
    assert.equal(new Set(ids).size, ids.length, `duplicate id in ${layer}`)
    for (const row of rows) {
      const plugins = (row.config as { readonly plugins?: unknown } | undefined)?.plugins
      if (!Array.isArray(plugins)) continue
      const nestedIds = (plugins as Row[]).map(plugin => plugin.id)
      assert.equal(new Set(nestedIds).size, nestedIds.length, `duplicate nested id in ${row.id}`)
    }
  }
})

test('bundle manifest: every internal dependency is publishable', () => {
  for (const name of Object.keys(manifest.dependencies ?? {})) {
    const pkg = packages.get(name)
    assert.ok(pkg, `missing internal dependency ${name}`)
    assert.equal(pkg.manifest.private, false, `${name} must be publishable`)
    assert.ok(existsSync(join(pkg.dir, 'package.json')))
  }
})
test('bundle manifest: community metadata and detail documents are packaged', () => {
  const required = [
    'README.md',
    'README.zh.md',
    'SECURITY.md',
    'icon.svg',
    'icon.png',
    'locale/en.json',
    'locale/zh.json',
    'docs/DETAIL.md',
    'docs/DETAIL.zh.md',
  ]
  for (const file of required) {
    assert.ok(existsSync(join(root, file)), `missing ${file}`)
    assert.ok(includedInFiles(file), `package.json files does not include ${file}`)
  }
  const en = JSON.parse(readFileSync(join(root, 'locale/en.json'), 'utf8')) as {
    meta?: { title?: unknown; description?: unknown; detail?: unknown }
  }
  const zh = JSON.parse(readFileSync(join(root, 'locale/zh.json'), 'utf8')) as {
    meta?: { title?: unknown; description?: unknown; detail?: unknown }
  }
  for (const locale of [en, zh]) {
    assert.equal(typeof locale.meta?.title, 'string')
    assert.equal(typeof locale.meta?.description, 'string')
    assert.equal(typeof locale.meta?.detail, 'string')
    assert.ok(existsSync(join(root, locale.meta!.detail as string)))
    assert.ok(includedInFiles(locale.meta!.detail as string))
  }
  assert.equal(manifest.icon, './icon.svg')
  for (const file of ['icon.svg', 'icon.png']) {
    assert.ok(statSync(join(root, file)).size <= 256 * 1024, `${file} exceeds 256 KiB`)
  }
  const readme = readFileSync(join(root, 'README.md'), 'utf8')
  assert.ok(readme.includes('本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。'))
})

test('bundle assets: knowledge spaces are unique and the corpus is internally consistent', () => {
  const corpusRoot = join(root, 'assets', 'knowledge-base')
  const directories = readdirSync(corpusRoot, { withFileTypes: true }).filter(entry => entry.isDirectory())
  const ids: string[] = []
  for (const directory of directories) {
    const manifestFile = join(corpusRoot, directory.name, 'space.yaml')
    assert.ok(existsSync(manifestFile), `missing ${manifestFile}`)
    const space = load(readFileSync(manifestFile, 'utf8'), { schema }) as { id?: unknown }
    assert.equal(typeof space.id, 'string', `${manifestFile} must declare an id`)
    ids.push(space.id as string)
  }
  assert.equal(ids.length, 10)
  assert.equal(new Set(ids).size, ids.length, `duplicate knowledge space ids: ${ids.join(', ')}`)
})

test('bundle manifest: generated preset persona text matches packaged Agent definitions', () => {
  const generated = new Map<string, string>()
  for (const row of loadRows('./presets/agents.generated.patch.yml')) {
    const config = row.config as { id?: string; plugins?: readonly Row[] } | undefined
    assert.equal(typeof config?.id, 'string')
    const persona = config.plugins?.find(plugin => plugin.id === 'persona')
    assert.ok(persona, `missing persona row for ${config.id}`)
    const text = (persona.config as { text?: unknown } | undefined)?.text
    assert.equal(typeof text, 'string')
    generated.set(config.id as string, text as string)
  }
  const agentsDir = join(root, 'assets', 'agents')
  for (const file of readdirSync(agentsDir).filter(name => name.endsWith('.yaml'))) {
    const agent = load(readFileSync(join(agentsDir, file), 'utf8'), { schema }) as {
      agent_id?: unknown
      system_prompt?: unknown
    }
    assert.equal(typeof agent.agent_id, 'string')
    assert.equal(typeof agent.system_prompt, 'string')
    assert.equal(generated.get(agent.agent_id as string), agent.system_prompt, `${file} system_prompt drifted from agents.generated.patch.yml`)
  }
})
