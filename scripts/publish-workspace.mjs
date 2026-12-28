import { spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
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

function run(command, args, cwd, tolerantAlreadyPublished = false) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (result.error !== undefined) throw result.error
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  process.stdout.write(output)
  if (result.status === 0) return 'published'
  if (tolerantAlreadyPublished && /E409|409 Conflict|Cannot publish over|already exists|previously published|previously staged/i.test(output)) {
    return 'already-published'
  }
  console.error(`Command failed with exit code ${result.status}: ${command} ${args.join(' ')}`)
  process.exit(result.status ?? 1)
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

const components = order
console.log(`Publish order (${dryRun ? 'dry run' : 'live'}):`)
for (const [index, pkg] of components.entries()) {
  console.log(`  ${index + 1}. ${pkg.manifest.name}@${pkg.manifest.version}`)
}
console.log(`  ${components.length + 1}. ${rootManifest.name}@${rootManifest.version} (self-contained bundle)`)

let published = 0
let skipped = 0
for (const pkg of components) {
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
  const outcome = run(command, commandArgs, pkg.dir, true)
  if (outcome === 'published') published += 1
  else {
    console.log(`
= ${spec} is already published; skipping`)
    skipped += 1
  }
}

const bundleSpec = `${rootManifest.name}@${rootManifest.version}`
if (!dryRun && alreadyPublished(rootManifest)) {
  console.log(`\n= ${bundleSpec} is already published; skipping`)
  skipped += 1
} else if (dryRun) {
  console.log('\n= dry run: would build the self-contained bundle tarball and publish it as ' + bundleSpec)
} else {
  const outDir = join(root, 'output', 'publish-bundle')
  mkdirSync(outDir, { recursive: true })
  for (const stale of readdirSync(outDir).filter(file => file.endsWith('.tgz'))) rmSync(join(outDir, stale))
  console.log(`\n> node scripts/build-release-tarball.mjs --out ${outDir}`)
  run(process.execPath, [join(root, 'scripts', 'build-release-tarball.mjs'), '--out', outDir], root)
  const tarball = readdirSync(outDir).find(file => file.endsWith('.tgz') && file.includes(rootManifest.version))
  if (!tarball) throw new Error(`The release builder produced no tarball for ${rootManifest.version}`)
  const args = ['publish', join(outDir, tarball), '--access', 'public']
  if (otp !== undefined) args.push('--otp', otp)
  console.log(`\n> npm ${args.map(arg => arg === otp ? '<otp>' : arg).join(' ')}`)
  const outcome = run(process.platform === 'win32' ? (process.env.ComSpec ?? 'cmd.exe') : 'npm',
    process.platform === 'win32' ? ['/d', '/s', '/c', `npm ${args.join(' ')}`] : args, root, true)
  if (outcome === 'published') published += 1
  else {
    console.log(`
= ${bundleSpec} is already published; skipping`)
    skipped += 1
  }
}

console.log(`\nPublished ${published} packages, skipped ${skipped} already published${dryRun ? ' (dry run)' : ''}.`)
