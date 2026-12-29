# Architecture

## Composition

`@agentops-dsh/dsh-bundle` is an out-of-tree DSH bundle for the `web` profile. Its `dsh.bundle.patch` list applies three layers in order:

1. `cordis.patch.yml` inserts the AgentOps services, including `@agentops-dsh/dsh-bundle/bootstrap`.
2. `presets/agentops-tools.patch.yml` contributes the shared AgentOps Agent preset and model-visible tools.
3. `presets/agents.generated.patch.yml` contributes one hidden Agent preset per packaged Agent definition, with `manager` as the user-facing default.

The bundle declares all component packages as dependencies, so pnpm installs them alongside the root package. Component rows use published `@deepseek-ai/*` APIs from DSH; no DSH source is vendored.

## Bootstrap and readiness

The bootstrap row runs before capabilities that consume seeded files:

- It copies packaged assets from `assets/` into `$DSH_HOME/agentops/` without overwriting existing files.
- It loads `assets/knowledge-base/` and synchronizes the corpus into the knowledge SQLite database using content hashes.
- It provides the `agentOpsBootstrap` Cordis service. Rows that read seeded knowledge, workflows, Agents, evaluation standards, or skills declare `inject: [agentOpsBootstrap]`.

If a profile overrides `@agentops-dsh/dsh-knowledge` row `dbPath`, the same `knowledgeDbPath` should be configured on `agentops-bootstrap`, or both should use `AGENTOPS_KNOWLEDGE_DB`.

## Package map

- **Definition and layout**: `dsh-contracts`, `dsh-workspace-layout`, `dsh-workflow-catalog`, `dsh-workflow-compiler`.
- **Execution**: `dsh-host`, `dsh-dag`, `dsh-task`, `dsh-evaluation`, `dsh-log-collection`, `dsh-deployment`.
- **Knowledge and state**: `dsh-knowledge`, `dsh-db`, `dsh-vault`, `dsh-capability`.
- **Channels and security**: `dsh-channel-gateway`, `dsh-security`.
- **Web surfaces**: `dsh-ui-capability`, `dsh-client`.
- **Optional browser support**: `dsh-browser` is a separate bundle package that mounts DSH browser-use and the Chrome DevTools MCP provider.

## Runtime data

Runtime data is rooted at `$DSH_HOME/agentops/`:

- Seeded files: `agents/`, `workflows/`, `mappings/`, `domains/`, `actors/`, `evaluation/`, `skills/`, `knowledge-base/`.
- SQLite state: `knowledge.db`, `evaluation.db`, `runs.db`, `deployment.db`, and package-specific state stored alongside these databases.
- Archives: `outputs/`.

## Public and private data

The public repository contains generic operational guides, sanitized example data, and default assets. Production deployment archives, internal addresses, real approval cases, and credentials are intentionally excluded. Users maintain such material locally under `$DSH_HOME/agentops/` or in a separate private knowledge-base repository.

## Compatibility and verification

The workspace targets DSH `0.4.0-rc.2` and declares `engines.dsh` as `>=0.4.0-rc.2 <0.5.0`. Package tests exercise each domain, client tests exercise the Web panels, and root tests verify bundle manifests, bootstrap seeding, knowledge synchronization, and generated Agent persona consistency.

Publishing order is computed from the workspace dependency graph by `scripts/publish-workspace.mjs`: component packages are published first, then `@agentops-dsh/dsh-bundle`.
