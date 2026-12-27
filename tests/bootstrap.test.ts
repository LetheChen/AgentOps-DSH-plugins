import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { SqliteKnowledgeRepository } from '@agentops-dsh/dsh-knowledge'

import { seedAgentOps, syncKnowledgeCorpus } from '../src/bootstrap.ts'

test('bootstrap seeds packaged AgentOps assets once and preserves local edits', () => {
  const dshHome = mkdtempSync(join(tmpdir(), 'agentops-bootstrap-'))
  try {
    const first = seedAgentOps({ dshHome })
    assert.ok(first.copied.includes('agents/manager.yaml'))
    assert.ok(first.copied.includes('workflows/log-patrol.yaml'))
    assert.ok(first.copied.includes('evaluation/standards/log-patrol.yaml'))
    assert.ok(first.copied.includes('skills/system-ops-guide/SKILL.md'))
    assert.ok(first.copied.includes('knowledge-base/GUIDE.md'))
    assert.ok(first.copied.includes('knowledge-base/运维管理/space.yaml'))
    const manager = join(dshHome, 'agentops', 'agents', 'manager.yaml')
    const original = readFileSync(manager, 'utf8')
    writeFileSync(manager, 'local edit', 'utf8')

    const second = seedAgentOps({ dshHome })
    assert.equal(second.copied.length, 0)
    assert.ok(second.skipped.includes('agents/manager.yaml'))
    assert.equal(readFileSync(manager, 'utf8'), 'local edit')

    const forced = seedAgentOps({ dshHome, force: true })
    assert.ok(forced.copied.includes('agents/manager.yaml'))
    assert.equal(readFileSync(manager, 'utf8'), original)
  } finally {
    rmSync(dshHome, { recursive: true, force: true })
  }
})

test('bootstrap synchronizes the packaged knowledge corpus into SQLite without duplicates', () => {
  const dshHome = mkdtempSync(join(tmpdir(), 'agentops-knowledge-sync-'))
  const knowledgeDbPath = join(dshHome, 'agentops', 'knowledge.db')
  try {
    seedAgentOps({ dshHome })
    const first = syncKnowledgeCorpus({ dshHome, knowledgeDbPath })
    assert.equal(first.problems.length, 0)
    assert.equal(first.spacesCreated.length, 10)
    assert.ok(first.documentsCreated.length >= 30)

    const second = syncKnowledgeCorpus({ dshHome, knowledgeDbPath })
    assert.equal(second.problems.length, 0)
    assert.equal(second.spacesCreated.length, 0)
    assert.equal(second.documentsCreated.length, 0)
    assert.equal(second.documentsUpdated.length, 0)
    assert.equal(second.documentsUnchanged.length, first.documentsCreated.length)

    const edited = join(dshHome, 'agentops', 'knowledge-base', '财务制度', '差旅报销管理办法.md')
    writeFileSync(edited, `${readFileSync(edited, 'utf8')}\n\n本地同步验证标记\n`, 'utf8')
    const third = syncKnowledgeCorpus({ dshHome, knowledgeDbPath })
    assert.equal(third.spacesCreated.length, 0)
    assert.equal(third.documentsCreated.length, 0)
    assert.equal(third.documentsUpdated.length, 1)
    const fourth = syncKnowledgeCorpus({ dshHome, knowledgeDbPath })
    assert.equal(fourth.documentsUpdated.length, 0)
    assert.equal(fourth.documentsUnchanged.length, first.documentsCreated.length)

    const repository = new SqliteKnowledgeRepository(knowledgeDbPath)
    try {
      assert.equal(repository.listDocuments().length, first.documentsCreated.length)
      assert.equal(repository.load().listSpaces().length, 10)
    } finally {
      repository.close()
    }
  } finally {
    rmSync(dshHome, { recursive: true, force: true })
  }
})
