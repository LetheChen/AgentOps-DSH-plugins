#!/usr/bin/env node
/**
 * Build the self-contained `@agentops-dsh/dsh-bundle` release tarball.
 *
 * The workspace packages are published to npm individually when `publish-workspace.mjs`
 * runs. This builder produces the GitHub Release asset used when installing the
 * bundle directly from a tarball URL: it packs every internal workspace package,
 * stages the root bundle with its runtime dependencies, and bundles them inside
 * the resulting `.tgz` so no build scripts or registry lookups run on install.
 *
 * Usage: node scripts/build-release-tarball.mjs [--out <dir>]
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join, relative, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const outArgIndex = process.argv.indexOf('--out')
const distDir = outArgIndex === -1 ? join(root, 'dist') : resolve(process.argv[outArgIndex + 1] ?? '')
const buildDir = join(root, 'output', `release-build-${Date.now()}`)
const stage = join(buildDir, 'stage')
const packs = join(buildDir, 'packs')
const releaseDir = join(buildDir, 'release')
mkdirSync(join(stage, 'node_modules', '@agentops-dsh'), { recursive: true })
mkdirSync(packs, { recursive: true })
mkdirSync(releaseDir, { recursive: true })
mkdirSync(distDir, { recursive: true })

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed in ${cwd}:\n${result.stderr || result.stdout}`)
  }
  return result.stdout
}

function runWindows(commandLine, cwd) {
  return run(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', commandLine], cwd)
}

function runPnpm(args, cwd) {
  if (process.platform === 'win32') {
    return runWindows(`pnpm ${args.join(' ')}`, cwd)
  }
  return run('pnpm', args, cwd)
}

function runNpm(args, cwd) {
  if (process.platform === 'win32') {
    return runWindows(`npm ${args.join(' ')}`, cwd)
  }
  return run('npm', args, cwd)
}

const rootManifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const packageByName = new Map()
for (const entry of readdirSync(join(root, 'packages'), { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const dir = join(root, 'packages', entry.name)
  const manifestPath = join(dir, 'package.json')
  if (!existsSync(manifestPath)) continue
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  packageByName.set(manifest.name, { dir, manifest })
}

for (const dir of ['assets', 'presets', 'locale', 'docs', 'lib', 'src']) {
  if (!existsSync(join(root, dir))) throw new Error(`Missing build input ${dir}/; run \`pnpm run build\` first`)
}

const internalNames = Object.keys(rootManifest.dependencies)
const externalDeps = new Map()
for (const name of internalNames) {
  const pkg = packageByName.get(name)
  if (!pkg) throw new Error(`Missing workspace package ${name}`)
  if (!existsSync(join(pkg.dir, 'lib'))) throw new Error(`Missing build output ${name}; run \`pnpm run build\` first`)
  for (const [dep, range] of Object.entries(pkg.manifest.dependencies ?? {})) {
    if (dep.startsWith('@agentops-dsh/')) continue
    if (dep.startsWith('@types/')) continue
    if (!externalDeps.has(dep)) externalDeps.set(dep, range)
  }
}

const tarballs = new Map()
for (const name of internalNames) {
  const pkg = packageByName.get(name)
  const before = new Set(readdirSync(packs))
  runPnpm(['pack', '--pack-destination', packs], pkg.dir)
  const created = readdirSync(packs).find(file => !before.has(file) && file.endsWith('.tgz'))
  if (!created) throw new Error(`No tarball created for ${name}`)
  tarballs.set(name, join(packs, created))
}

const installManifest = structuredClone(rootManifest)
delete installManifest.devDependencies
delete installManifest.bundleDependencies
delete installManifest.bundledDependencies
installManifest.dependencies = {}
for (const name of internalNames) {
  installManifest.dependencies[name] = `file:${relative(stage, tarballs.get(name)).replaceAll('\\', '/')}`
}
for (const [name, range] of [...externalDeps.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  installManifest.dependencies[name] = range
}
writeFileSync(join(stage, 'package.json'), `${JSON.stringify(installManifest, null, 2)}\n`)

runNpm(['install', '--omit=dev', '--ignore-scripts', '--legacy-peer-deps', '--package-lock=false', '--no-audit', '--no-fund'], stage)

for (const dir of ['assets', 'presets', 'locale', 'docs', 'lib', 'src']) {
  cpSync(join(root, dir), join(stage, dir), { recursive: true })
}
for (const file of [
  'README.md', 'README.zh.md', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md',
  'SECURITY.md', 'CHANGELOG.md', 'cordis.patch.yml', 'icon.svg', 'icon.png', 'screenshots.json',
]) {
  cpSync(join(root, file), join(stage, file))
}

const releaseManifest = structuredClone(rootManifest)
delete releaseManifest.devDependencies
delete releaseManifest.bundleDependencies
delete releaseManifest.bundledDependencies
releaseManifest.dependencies = {}
for (const name of internalNames) {
  releaseManifest.dependencies[name] = packageByName.get(name).manifest.version
}
for (const [name, range] of [...externalDeps.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  releaseManifest.dependencies[name] = range
}
releaseManifest.bundledDependencies = [...internalNames, ...externalDeps.keys()].sort()
writeFileSync(join(stage, 'package.json'), `${JSON.stringify(releaseManifest, null, 2)}\n`)

const packOutput = runNpm(['pack', '--pack-destination', releaseDir, '--json'], stage)
const info = JSON.parse(packOutput)[0]
const builtTarball = join(releaseDir, info.filename)
const releaseTarball = join(distDir, info.filename)
cpSync(builtTarball, releaseTarball)
rmSync(buildDir, { recursive: true, force: true })

console.log(JSON.stringify({
  tarball: releaseTarball,
  sizeKB: Math.round(info.size / 1024),
  files: info.entryCount,
  internalPackages: internalNames.length,
  externalDependencies: [...externalDeps.keys()].sort(),
}, null, 2))
