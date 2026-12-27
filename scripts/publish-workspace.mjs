#!/usr/bin/env node
/**
 * Publish the AgentOps workspace packages in dependency order, then the root bundle.
 *
 * Pass --dry-run to validate packing and publish arguments without uploading.
 * Pass --otp <code> when the npm account requires a one-time password for
 * publishing. Live runs skip any package version already present in the
 * registry, so a run interrupted by an expired OTP resumes where it stopped.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dryRun = process.argv.includes('--dry-run')

const otpArg = process.argv.find(arg => arg === '--otp' || arg.startsWith('--otp='))
let otp
if (otpArg === '--otp') {
  otp = process.argv[process.argv.indexOf('--otp') + 1]
} else if (otpArg?.startsWith('--otp=')) {
  otp = otpArg.slice('--otp='.length)
}
if (otpArg !== undefined && !/^\d{6,8}$/.test(otp ?? '')) {
  console.error('--otp requires a numeric one-time password, for example: --otp 123456')
  process.exit(2)
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function alreadyPublished(manifest) {
  const spec = `${manifest.name}@${manifest.version}`
  const result = process.platform === 'win32'
    ? spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', `npm view ${spec} version`], { encoding: 'utf8' })
    : spawnSync('npm', ['view', spec, 'version'], { encoding: 'utf8' })
  return result.status === 0 && (result.stdout ?? '').trim() !== ''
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

let published = 0
let skipped = 0
for (const pkg of target) {
  const spec = `${pkg.manifest.name}@${pkg.manifest.version}`
  if (!dryRun && alreadyPublished(pkg.manifest)) {
    console.log(`\n= ${spec} is already published; skipping`)
    skipped += 1
    continue
  }
  const args = ['publish', '--access', 'public', '--no-git-checks']
  if (dryRun) args.push('--dry-run')
  if (otp !== undefined) args.push('--otp', otp)
  console.log(`\n> pnpm ${args.map(arg => arg === otp ? '<otp>' : arg).join(' ')}  (${pkg.dir})`)
  const command = process.platform === 'win32' ? (process.env.ComSpec ?? 'cmd.exe') : 'pnpm'
  const commandArgs = process.platform === 'win32' ? ['/d', '/s', '/c', `pnpm ${args.join(' ')}`] : args
  const result = spawnSync(command, commandArgs, {
    cwd: pkg.dir,
    stdio: 'inherit',
  })
  if (result.error !== undefined) throw result.error
  if (result.status !== 0) {
    console.error(`Publish failed for ${spec} (exit ${result.status})`)
    process.exit(result.status ?? 1)
  }
  published += 1
}

console.log(`\nPublished ${published} packages, skipped ${skipped} already published${dryRun ? ' (dry run)' : ''}.`)
