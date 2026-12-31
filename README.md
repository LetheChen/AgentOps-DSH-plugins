# AgentOps-DSH · Personal SupAgent

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/lockup-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="brand/lockup-light.png">
    <img src="brand/lockup-light.png" alt="AgentOps-DSH · Personal SupAgent" width="720">
  </picture>
</p>

English | [中文](README.zh.md)

**AgentOps-DSH / Personal SupAgent** is an open-source multi-agent office orchestration and governance workspace built on [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`). A single Manager entry dispatches work across workflow-orchestration, knowledge, data Q&A, OA, operations, log, task, coding, content, and research Agents. It supports WeCom and Feishu bots, assembles capabilities as plugins, encrypts credentials at rest, and records every run end to end. Install one plugin for a complete, extensible office platform: add your own Agents and turn existing Skills into visual DAG workflows.

This is an independent community project, not an official DeepSeek AI release. It integrates with published DSH packages without modifying DSH core source.

## What it adds

- **Manager-led dispatch** — one user-facing Manager discovers and delegates work to specialized preset Agents through DSH subagents.
- **Executable DAG workflows** — catalog, validate, compile, run, and rerun agent-only workflows, with schedules and run history.
- **Knowledge workspaces** — versioned Markdown corpus, BM25 search, Wiki drafts, document revisions, and a memory-nebula visualization.
- **Task and evaluation domains** — a durable task lifecycle, review gates, and evaluation standards with evidence-backed scores.
- **Capability center and vault** — connector instances, Agent-preset bindings, encrypted secrets stored locally, and audit views.
- **Deployment and log collection** — artifact manifests, SSH-backed releases, image backups, health checks, rollback journals, and remote log pulls.
- **Channel gateway** — signed Feishu and WeCom callbacks routed to Agent Sessions with durable replies. The public route prefix is `/agentops/channels`.
- **Web control panels** — Agent catalogue, workflow editor, Session fleet and Session collaboration views, schedules, vault, security, knowledge, task, evaluation, deployment, and capability panels.
- **Optional browser bundle** — separately installable `@agentops-dsh/dsh-browser` mounts DSH browser-use with the Chrome DevTools MCP provider.

## Screenshots

| Agent collaboration | Workflow management |
|---|---|
| ![Agent collaboration](docs/screenshots/01-agent-collaboration.png) | ![Workflow management](docs/screenshots/02-workflow-management.png) |
| **Visual workflow editor** | **Knowledge and memory** |
| ![Visual workflow editor](docs/screenshots/03-workflow-editor.png) | ![Knowledge and memory](docs/screenshots/04-knowledge-memory.png) |
| **Capability and connectors** | **Task center** |
| ![Capability and connectors](docs/screenshots/05-capability-center.png) | ![Task center](docs/screenshots/06-task-center.png) |
| **Monitoring center** | **Generative UI panel** |
| ![Monitoring center](docs/screenshots/07-monitor-center.png) | ![Generative UI panel](docs/screenshots/08-generative-ui.png) |
| **Image and container deployment hosting** | |
| ![Image and container deployment hosting](docs/screenshots/09-deployment-hosting.png) | |

## Requirements

- DeepSeek Harness `0.4.0-rc.2` (`engines.dsh` declares `>=0.4.0-rc.2 <0.5.0`; the package is verified against `0.4.0-rc.2`).
- Node.js `^24.22.3` or `>=26.13.1` (the range DSH `0.4.0-rc.2` supports).
- `pnpm` available on `PATH` for DSH plugin operations.
- The DSH `web` profile (`@deepseek-ai/dsh-base` + `@deepseek-ai/dsh-web-app`), because this bundle contributes Web panels and preset rows.

## Installation

Install the prebuilt release tarball into the DSH Web profile:

```sh
dsh plugin --profile web add https://github.com/LetheChen/AgentOps-DSH-plugins/releases/download/v0.4.0/agentops-dsh-bundle-0.4.0.tgz
```

The same bundle installs from npm:

```sh
dsh plugin --profile web add @agentops-dsh/dsh-bundle@0.4.0
```

The npm bundle carries its component packages and runtime dependencies inside the published package, so the install needs no dependency build approval.

Install the optional browser layer when native browser use is needed:

```sh
dsh plugin --profile web add @agentops-dsh/dsh-browser
```

Verify the composed profile and start it:

```sh
dsh --profile web --dump-config
dsh --profile web
```

When running DSH from a source checkout, replace `dsh` with `pnpm dsh` in those commands.

### From a local checkout

Build the workspace before linking it into a profile:

```sh
pnpm install
pnpm run build
dsh plugin --profile web add /absolute/path/to/AgentOps-DSH-plugins
```

The local checkout keeps its own workspace dependencies through pnpm linking. Published registry installs use the `@agentops-dsh/dsh-*` dependencies declared by the bundle.

## First run and data

The bundle's first row is `@agentops-dsh/dsh-bundle/bootstrap`. On each load it:

1. Copies packaged default agents, workflows, mappings, domains, actors, evaluation standards, skills, and knowledge-base files into `$DSH_HOME/agentops/` without overwriting existing files.
2. Synchronizes `$DSH_HOME/agentops/knowledge-base/` into the knowledge SQLite database using content hashes, adding versions only for changed documents.
3. Publishes the `agentOpsBootstrap` readiness service so dependent rows wait for seeded files and the initialized knowledge database.

Default runtime locations under `$DSH_HOME/agentops/` are:

| Path | Purpose |
|---|---|
| `agents/`, `workflows/`, `domains/`, `actors/`, `mappings/` | Agent definitions, DAG workflows, domains, visual actors, and tool/KB mappings |
| `skills/` | Packaged Agent skills and disabled-skill state |
| `evaluation/` | Evaluation standards and bindings |
| `knowledge-base/` | Reviewable Markdown spaces and `space.yaml` manifests |
| `knowledge.db` | Knowledge documents, versions, chunks, Wiki drafts, and reference index |
| `evaluation.db`, `runs.db` | Evaluation records and workflow run history |
| `deployment.db` | Deployment journal and release state |
| `outputs/` | Archive output root |

The knowledge database path resolves in this order: the `dbPath` on the `@agentops-dsh/dsh-knowledge` row, `AGENTOPS_KNOWLEDGE_DB`, then `$DSH_HOME/agentops/knowledge.db`. If you override the row's `dbPath`, set the same `knowledgeDbPath` on `agentops-bootstrap`, or use the environment variable.

To disable an individual capability, override or disable its row in the profile's `cordis.patch.yml`. The root patch file in this repository documents every row.

## Included packages

| Package | Role |
|---|---|
| `@agentops-dsh/dsh-bundle` | Bundle root: patch layers, packaged assets, bootstrap, and locale metadata |
| `@agentops-dsh/dsh-contracts` | Shared Agent and workflow definition parsing, validation, and serialization |
| `@agentops-dsh/dsh-workspace-layout` | Canonical workspace paths and containment checks |
| `@agentops-dsh/dsh-host` | Agent catalogue, schedules, archive, surfaces, replay, and tool catalogue |
| `@agentops-dsh/dsh-dag` | Workflow cataloguing, validation, compilation, execution, and run history |
| `@agentops-dsh/dsh-knowledge` | Knowledge spaces, BM25 retrieval, Wiki drafts, revisions, and model tools |
| `@agentops-dsh/dsh-task` | Task lifecycle, review gates, event history, and task tools |
| `@agentops-dsh/dsh-evaluation` | Standards, rubric bindings, evaluation records, and knowledge revision drafts |
| `@agentops-dsh/dsh-capability` | Capability definitions, connector instances, credential sealing, and runtime resolution |
| `@agentops-dsh/dsh-vault` | Local connection vault with encrypted secrets |
| `@agentops-dsh/dsh-deployment` | Artifact builds, SSH-backed release/rollback, health checks, and deployment journal |
| `@agentops-dsh/dsh-log-collection` | SSH-backed log collection tasks and safe tenant storage |
| `@agentops-dsh/dsh-channel-gateway` | Feishu and WeCom callback ingress plus durable Agent replies |
| `@agentops-dsh/dsh-db` | Allowlisted read-only database query tools |
| `@agentops-dsh/dsh-security` | Users, roles, sessions, usage, audit, and read-only routes |
| `@agentops-dsh/dsh-workflow-catalog` | Workflow definition catalogue with compare-and-swap saves |
| `@agentops-dsh/dsh-workflow-compiler` | Compiles workflow definitions for DSH execution |
| `@agentops-dsh/dsh-ui-capability` | Capability, deployment, and log-collection Web panels |
| `@agentops-dsh/dsh-client` | Main AgentOps Web client bundle and sidebar panels |
| `@agentops-dsh/dsh-browser` | Optional browser-use bundle; not required by the main bundle |

## Security and privacy

AgentOps is experimental software and has not undergone a security audit. It can run commands and SSH operations, access databases and files, load third-party plugins, and reach configured external services. Install and run it only where you trust the plugin source and have appropriate backups and least-privilege accounts.

- Credentials entered into the capability center or vault are stored locally under `$DSH_HOME/agentops/`; protect and back up that directory.
- Channel gateway routes under `/agentops/channels` authenticate platform callbacks with their configured signatures, but should still be exposed only through HTTPS and a trusted reverse proxy.
- Production deployment records, private credentials, and internal addresses must not be committed to this public repository.
- Review every workflow, tool approval, deployment instance, and external connection before granting it access.

See [SECURITY.md](SECURITY.md) for the full notice and vulnerability reporting instructions.

## Development

```sh
pnpm install
pnpm run typecheck
pnpm run test
pnpm run build
```

`pnpm run typecheck` builds the workspace packages and typechecks the bundle bootstrap. `pnpm run test` runs the package Node tests, root bundle/bootstrap tests, and the Vitest client tests.

To verify publishing order and package contents without changing the registry:

```sh
node scripts/publish-workspace.mjs --dry-run
```

After authenticating with npm (`npm login`) in an account that can publish under the `@agentops-dsh` scope, publish the component packages first and the root bundle last:

```sh
node scripts/publish-workspace.mjs
```

The publishing script sorts packages topologically and publishes every `@agentops-dsh/dsh-*` component. It then builds the self-contained bundle tarball and publishes that tarball as `@agentops-dsh/dsh-bundle`, so the registry release installs without dependency build approval.

If the npm account requires a one-time password for publishing, pass it with `--otp <code>`. The script skips package versions that already exist in the registry, so a run interrupted by an expired code resumes from the next package:

```sh
node scripts/publish-workspace.mjs --otp 123456
```

Build the self-contained GitHub Release tarball with:

```sh
pnpm run release:tarball
```

## Community listing authorization

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

This repository authorizes [DSH Plugin](https://dsh-plugin.org/) to list and display this plugin.

## License

MIT. See [LICENSE](LICENSE), [NOTICE](NOTICE), and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
