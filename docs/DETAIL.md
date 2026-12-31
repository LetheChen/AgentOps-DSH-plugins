## AgentOps-DSH / Personal SupAgent

**AgentOps-DSH / Personal SupAgent** is an open-source multi-agent office orchestration and governance workspace built on DeepSeek Harness (`dsh`). A single Manager entry dispatches work across workflow-orchestration, knowledge, data Q&A, OA, operations, log, task, coding, content, and research Agents. It supports WeCom and Feishu bots, assembles capabilities as plugins, encrypts credentials at rest, and records every run end to end. Install one plugin for a complete, extensible office platform: add your own Agents and turn existing Skills into visual DAG workflows.

## Included capabilities

- **Knowledge base** — versioned Markdown spaces, BM25 search, Wiki drafts and publishing, document revisions, and a memory-nebula view.
- **DAG workflows** — workflow catalogue, validation, compilation, execution, reruns, run history, and scheduled runs.
- **Tasks and evaluation** — durable task state, review gates, event history, evaluation standards, and evidence-backed scoring.
- **Capabilities and credentials** — connector instances, Agent-preset bindings, encrypted local credentials, and audit views.
- **Deployment control** — local artifact builds, SSH-backed releases, image backups, health checks, rollback journals, and remote log collection.
- **Channel gateway** — signed Feishu and WeCom callbacks routed into Agent Sessions with durable replies.
- **Web panels** — grouped hierarchical sidebar with an overview page per group, plus panels for Agents, workflows, Session fleet and Session collaboration views, schedules, vault, security, knowledge, tasks, evaluation, deployment, and capabilities.

## First load

The bundle mounts a bootstrap row before capability plugins. It copies packaged defaults into `$DSH_HOME/agentops/` without overwriting local files, then synchronizes `$DSH_HOME/agentops/knowledge-base/` into `$DSH_HOME/agentops/knowledge.db`. Existing knowledge documents and local edits are preserved; changed documents receive a new version.

Default runtime data stays under `$DSH_HOME/agentops/`:

- `agents/`, `workflows/`, `domains/`, `actors/`, `mappings/`, `skills/`, and `evaluation/` hold seeded assets.
- `knowledge-base/` is the editable Markdown corpus.
- `knowledge.db`, `evaluation.db`, `runs.db`, and `deployment.db` hold durable state.
- `outputs/` is the archive root.

## Installation

Use the DSH Web profile with the prebuilt GitHub Release tarball:

```sh
dsh plugin --profile web add https://github.com/LetheChen/AgentOps-DSH-plugins/releases/download/v0.4.0/agentops-dsh-bundle-0.4.0.tgz
```

Install from npm with `dsh plugin --profile web add @agentops-dsh/dsh-bundle@0.4.0`; the published bundle carries its component packages and runtime dependencies, so the install needs no dependency build approval.

The optional browser layer is separate:

```sh
dsh plugin --profile web add @agentops-dsh/dsh-browser
```

The bundle targets DeepSeek Harness `0.4.0-rc.2` and declares `engines.dsh` as `>=0.4.0-rc.2 <0.5.0`. Node.js `^24.22.3 || >=26.13.1` and pnpm are required for installation.

## Configuration and safety

- Disable or override individual rows in the profile's `cordis.patch.yml`.
- The knowledge database path follows the `@agentops-dsh/dsh-knowledge` row's `dbPath`, then `AGENTOPS_KNOWLEDGE_DB`, then `$DSH_HOME/agentops/knowledge.db`. If overriding `dbPath`, set the same `knowledgeDbPath` on `agentops-bootstrap`.
- Channel gateway routes live under `/agentops/channels` and rely on platform signature verification. Expose them only through HTTPS and a trusted reverse proxy.
- The plugin can run commands and SSH operations, access databases and files, and call configured external services. It is experimental and not security-audited. Review tools, approvals, workflows, and deployment instances before granting access.

See the repository [README](https://github.com/LetheChen/AgentOps-DSH-plugins#readme) and [SECURITY.md](https://github.com/LetheChen/AgentOps-DSH-plugins/blob/main/SECURITY.md) for details.
