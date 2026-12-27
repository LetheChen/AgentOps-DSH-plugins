/**
 * AgentOps bundle bootstrap: seed default agent, workflow, domain, actor,
 * evaluation, skill, and knowledge assets into the DSH home before dependent
 * capabilities load. Existing user files are never overwritten. The packaged
 * knowledge corpus is synchronized into the knowledge SQLite database on every
 * load so edits under `$DSH_HOME/agentops/knowledge-base` become searchable
 * without a separate repository script.
 *
 * @module @agentops-dsh/dsh-bundle/bootstrap
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import type { Context } from '@deepseek-ai/cordis'
import {
  KnowledgeService,
  SqliteKnowledgeRepository,
  loadCorpus,
  syncCorpus,
} from '@agentops-dsh/dsh-knowledge'
import type { CorpusSyncReport } from '@agentops-dsh/dsh-knowledge'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'

declare module '@deepseek-ai/cordis' {
  interface Context {
    agentOpsBootstrap: { readonly ready: true }
  }
}

export const name = 'agentops-bootstrap'

export interface SeedOptions {
  /** Explicit DSH home used by tests or embedding applications. */
  readonly dshHome?: string
  /** Explicit assets directory used by tests. */
  readonly assetRoot?: string
  /** Replace existing files instead of preserving local edits. */
  readonly force?: boolean
}

export interface SeedResult {
  /** Files copied into `$DSH_HOME/agentops`. */
  readonly copied: readonly string[]
  /** Existing files left untouched. */
  readonly skipped: readonly string[]
}

export interface KnowledgeSyncOptions {
  /** Explicit DSH home used by tests or embedding applications. */
  readonly dshHome?: string
  /** Explicit assets directory used by tests. */
  readonly assetRoot?: string
  /** Explicit knowledge database path; overrides environment and DSH home. */
  readonly knowledgeDbPath?: string
}

export interface BootstrapConfig {
  /** Knowledge database path shared with `@agentops-dsh/dsh-knowledge`. */
  readonly knowledgeDbPath?: string
}

const ASSET_DIRS = ['agents', 'workflows', 'mappings', 'domains'] as const
const ASSET_TREES = ['actors'] as const
const ASSET_RECURSIVE_DIRS = ['evaluation', 'knowledge-base', 'skills'] as const

function defaultAssetRoot(): string {
  const candidates = [
    resolve(import.meta.dirname, '..', '..', 'assets'),
    resolve(import.meta.dirname, '..', 'assets'),
  ]
  const found = candidates.find(candidate => existsSync(join(candidate, 'agents')))
  if (found === undefined) throw new Error(`AgentOps bundle assets not found: ${candidates.join(', ')}`)
  return found
}

function listFilesRecursive(root: string): string[] {
  if (!existsSync(root)) throw new Error(`Missing AgentOps asset directory: ${root}`)
  const files: string[] = []
  const visit = (relativeDir: string): void => {
    const entries = readdirSync(join(root, relativeDir), { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name))
    for (const entry of entries) {
      const relative = join(relativeDir, entry.name)
      if (entry.isDirectory()) visit(relative)
      else if (entry.isFile()) files.push(relative)
    }
  }
  visit('')
  return files
}

/**
 * Seed the packaged AgentOps assets into `$DSH_HOME/agentops`.
 * @param options - Optional home, asset root, and replacement override.
 * @returns Paths copied and existing paths skipped.
 */
export function seedAgentOps(options: SeedOptions = {}): SeedResult {
  const dshHome = options.dshHome?.trim() || resolveDshHome()
  const assetRoot = options.assetRoot?.trim() || defaultAssetRoot()
  const targetRoot = join(dshHome, 'agentops')
  const force = options.force ?? false
  const copied: string[] = []
  const skipped: string[] = []

  const seedFile = (source: string, target: string, display: string): void => {
    if (existsSync(target) && !force) {
      skipped.push(display)
      return
    }
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(source, target)
    copied.push(display)
  }

  for (const relativeDir of ASSET_DIRS) {
    const sourceDir = join(assetRoot, relativeDir)
    if (!existsSync(sourceDir)) throw new Error(`Missing AgentOps asset directory: ${sourceDir}`)
    const files = readdirSync(sourceDir, { withFileTypes: true })
      .filter(entry => entry.isFile() && entry.name.endsWith('.yaml'))
      .map(entry => entry.name)
      .sort()
    if (files.length === 0) throw new Error(`AgentOps asset directory is empty: ${sourceDir}`)
    for (const file of files) {
      seedFile(join(sourceDir, file), join(targetRoot, relativeDir, file), `${relativeDir}/${file}`)
    }
  }

  for (const relativeDir of ASSET_TREES) {
    const sourceDir = join(assetRoot, relativeDir)
    for (const relative of listFilesRecursive(sourceDir)) {
      seedFile(join(sourceDir, relative), join(targetRoot, relativeDir, relative), `${relativeDir}/${relative.replaceAll('\\', '/')}`)
    }
  }

  for (const relativeDir of ASSET_RECURSIVE_DIRS) {
    const sourceDir = join(assetRoot, relativeDir)
    for (const relative of listFilesRecursive(sourceDir)) {
      seedFile(join(sourceDir, relative), join(targetRoot, relativeDir, relative), `${relativeDir}/${relative.replaceAll('\\', '/')}`)
    }
  }

  return { copied, skipped }
}

function knowledgeDbPathOf(options: KnowledgeSyncOptions, dshHome: string): string {
  const explicit = options.knowledgeDbPath?.trim()
  if (explicit !== undefined && explicit.length > 0) return explicit
  const fromEnv = process.env.AGENTOPS_KNOWLEDGE_DB?.trim()
  if (fromEnv !== undefined && fromEnv.length > 0) return fromEnv
  return join(dshHome, 'agentops', 'knowledge.db')
}

/**
 * Synchronize the packaged or seeded knowledge corpus into the knowledge SQLite database.
 * @param options - Optional home, asset root, and database path.
 * @returns The corpus synchronization report.
 * @throws when the corpus directory has no usable knowledge spaces.
 */
export function syncKnowledgeCorpus(options: KnowledgeSyncOptions = {}): CorpusSyncReport {
  const dshHome = options.dshHome?.trim() || resolveDshHome()
  const explicitAssetRoot = options.assetRoot?.trim()
  const runtimeCorpusRoot = join(dshHome, 'agentops', 'knowledge-base')
  const corpusRoot = explicitAssetRoot !== undefined && explicitAssetRoot.length > 0
    ? join(explicitAssetRoot, 'knowledge-base')
    : existsSync(runtimeCorpusRoot)
      ? runtimeCorpusRoot
      : join(defaultAssetRoot(), 'knowledge-base')
  const corpus = loadCorpus(corpusRoot)
  if (corpus.spaces.length === 0) {
    throw new Error(`AgentOps knowledge corpus has no usable spaces: ${corpusRoot}`)
  }
  const dbPath = knowledgeDbPathOf(options, dshHome)
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true })
  const repository = new SqliteKnowledgeRepository(dbPath)
  try {
    return syncCorpus(KnowledgeService.open(repository), corpus, new Date().toISOString())
  } finally {
    repository.close()
  }
}

/** Seed assets and synchronize the knowledge corpus when this bundle loads. */
export function apply(ctx: Context, config: BootstrapConfig = {}): void {
  if (typeof config !== 'object' || config === null) {
    throw new TypeError('agentops-bootstrap config must be an object')
  }
  const knowledgeDbPath = config.knowledgeDbPath
  if (knowledgeDbPath !== undefined && typeof knowledgeDbPath !== 'string') {
    throw new TypeError('agentops-bootstrap knowledgeDbPath must be a string')
  }
  const dshHome = resolveDshHome()
  seedAgentOps({ dshHome })
  const report = syncKnowledgeCorpus({
    dshHome,
    ...(knowledgeDbPath === undefined ? {} : { knowledgeDbPath }),
  })
  for (const problem of report.problems) {
    ctx.logger.warn(`agentops-bootstrap: knowledge corpus problem in ${problem.path}: ${problem.reason}`)
  }
  ctx.provide('agentOpsBootstrap', { ready: true })
}
