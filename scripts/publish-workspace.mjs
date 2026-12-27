#!/usr/bin/env node
/**
 * Publish the AgentOps workspace packages in dependency order, then the root bundle.
 * Pass --dry-run to validate packing and publish arguments without uploading.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dryRun = process.argv.includes('--dry-run')

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

const rootManifest = readJson(join(root, 'package.json'))
const packages = readdirSync(join(root, 'packages'), { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => join(root, 'packages', entry.name))
  .flatMap(dir => {
    try {
      const manifest = readJson(join(dir, 'package.json'))
      if (manifest.private === true) throw new Error(`Refusing to publish private package ${manifest.name}`)
      return [{ dir, manifest }]
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('Refusing to publish private package')) throw error
      return []
    }
  })
  .sort((left, right) => left.manifest.name.localeCompare(right.manifest.name))

const byName = new Map(packages.map(pkg => [pkg.manifest.name, pkg]))
const visited = new Set()
const visiting = new Set()
const order = []

function visit(pkg) {
  const name = pkg.manifest.name
  if (visited.has(name)) return
  if (visiting.has(name)) throw new Error(`Workspace dependency cycle at ${name}`)
  visiting.add(name)
  const dependencies = new Set()
  for (const group of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    const deps = pkg.manifest[group]
    if (deps === undefined || deps === null || typeof deps !== 'object') continue
    for (const dependency of Object.keys(deps)) {
      if (byName.has(dependency)) dependencies.add(dependency)
    }
  }
  for (const dependency of [...dependencies].sort()) visit(byName.get(dependency))
  visiting.delete(name)
  visited.add(name)
  order.push(pkg)
}

for (const pkg of packages) visit(pkg)

const target = [...order, { dir: root, manifest: rootManifest }]
console.log(`Publish order (${dryRun ? 'dry run' : 'live'}):`)
for (const [index, pkg] of target.entries()) {
  console.log(`  ${index + 1}. ${pkg.manifest.name}@${pkg.manifest.version}`)
}

for (const pkg of target) {
  const args = ['publish', '--access', 'public', '--no-git-checks']
  if (dryRun) args.push('--dry-run')
  console.log(`\n> pnpm ${args.join(' ')}  (${pkg.dir})`)
  const command = process.platform === 'win32' ? (process.env.ComSpec ?? 'cmd.exe') : 'pnpm'
  const commandArgs = process.platform === 'win32' ? ['/d', '/s', '/c', 'pnpm', ...args] : args
  const result = spawnSync(command, commandArgs, {
    cwd: pkg.dir,
    stdio: 'inherit',
  })
  if (result.error !== undefined) throw result.error
  if (result.status !== 0) {
    console.error(`Publish failed for ${pkg.manifest.name}@${pkg.manifest.version} (exit ${result.status})`)
    process.exit(result.status ?? 1)
  }
}

console.log(`\nPublished ${target.length} packages${dryRun ? ' (dry run)' : ''}.`)
