# Changelog

## 0.5.2

Unify the AgentOps page headers with the shared page shell.

### Fixed

- Capability Center, the Capability Center audit page, Business Deployment, and Log Collection now use the shared `ao-page-header` header like the other AgentOps panels. Log Collection gains the shared page padding and header layout; the old per-page hero classes (`ao-capability-hero`, `ao-deploy-hero`) are folded into the common header.

### Compatibility

- DeepSeek Harness `0.4.0-rc.2` (`engines.dsh`: `>=0.4.0-rc.2 <0.5.0`).
- Node.js `^24.22.3 || >=26.13.1`.


## 0.5.1

Fix the Desktop post-install activation failure of the channel gateway.

### Fixed

- `@agentops-dsh/dsh-channel-gateway` no longer requires the host `workspaceRegistry` service to activate. On a Desktop profile where the service is unavailable during the activation check, the bundle no longer stays pending (`1 entry did not activate`) and the install succeeds. When the service is absent, new channel sessions use the configured `workspacePath` as their working directory.

### Compatibility

- DeepSeek Harness `0.4.0-rc.2` (`engines.dsh`: `>=0.4.0-rc.2 <0.5.0`).
- Node.js `^24.22.3 || >=26.13.1`.


## 0.5.0

Sync the session fleet and collaboration surfaces from the AgentOps-DSH development repository.

### Added

- Session fleet: host `session-fleet` service and `model-pricing` helper, plus browser fleet API, model, cards, and panel.
- Session collaboration: the Session-scoped Agent family view registered as a `conversation.view` entry, backed by the Session fleet cards.

### Changed

- Removed the old collaboration, run-history, and session-replay panels and their localization namespaces.
- Menu: removed the collaboration entry; evaluation joins Agent management; monitor is a top-level entry; `runLog` replaces the old runs icon.
- Refreshed run-log, page-shell, theme, and ui-capability styling; updated READMEs, tests, and the client package metadata (`@deepseek-ai/dsh-client-ui-conversation`).
- DSH 0.4 compatibility is retained: `ConnectionAuthentication`, body resolved-theme attribute, `/client` subpath imports, and the plugin's hierarchical sidebar.
- Sidebar: removed the nested-row arrow glyph, moved nested icons inward to keep alignment, and matched the dark-theme group hero to the warm gold palette.
- Package: the npm install entry is now the unscoped `agentops-dsh` package (`dsh plugin --profile web add agentops-dsh`); component packages keep the `@agentops-dsh/*` scope. The GitHub Release asset is `agentops-dsh-0.5.0.tgz`.
- Docs: refreshed the README and DETAIL screenshots from the current interface and reworked the product description.

### Compatibility

- DeepSeek Harness `0.4.0-rc.2` (`engines.dsh`: `>=0.4.0-rc.2 <0.5.0`).
- Node.js `^24.22.3 || >=26.13.1`.


## 0.4.0

DeepSeek Harness `0.4.0-rc.2` compatibility plus the Personal SupAgent product identity and a refreshed interface.

### Changed

- Every `@deepseek-ai/*` dependency and peer moved to `0.4.0-rc.2`; `engines.dsh` is `>=0.4.0-rc.2 <0.5.0`.
- Product identity is **AgentOps-DSH / Personal SupAgent** — an open-source multi-agent office orchestration and governance workspace for DeepSeek Harness. README, package description, plugin detail documents, and the community listings carry the new positioning.
- Group overview pages now open with a Personal SupAgent hero banner (eyebrow, tagline, capability chips) and richer destination cards with gradient icon tiles, hover lift, and an explicit open hint.
- Main page headers gain a brand gradient accent bar, a deeper title weight, and a lighter shadow; workflow cards gain a hover lift, gradient top accent, and a gradient icon tile.

### Compatibility

- Verified against DeepSeek Harness `0.4.0-rc.2`; `engines.dsh` declares `>=0.4.0-rc.2 <0.5.0`.
- Requires Node.js `^24.22.3 || >=26.13.1` and pnpm for DSH plugin installation.


## 0.3.2

Task Sessions inherit the default permission instead of forcing full access.

### Changed

- Launching a task no longer switches its newly created Session to `danger-full-access`. The Session keeps the deployment's default permission preset.
- `POST /api/agentops/task-execute` accepts an explicit `permission_preset`; the task panel adds an unchecked "完全访问（danger-full-access）" box that sends it only when the user ticks it.
- `permission_preset` must be a non-empty string, and applying it without mounted permission presets returns `permission_setup_failed`.


## 0.3.1

Fix DSH `0.4.0-rc.1` API routing.

### Fixed

- Capability, log-collection, and task no longer call `connection.rpc.intercept('/api', ...)`. DSH 0.4's API gateway owns the shared `/api` RPC channel and rejects a second interceptor, which left every DSH `/api/*` call returning 404. These surfaces now register only their exact browser bridge routes (`/api/agentops/capability-rpc`, `/api/agentops/log-collection-rpc`, `/api/agentops/task-rpc`), the path their panels already use.
- Direct `connection.rpc.call('/api', 'agentops/...')` calls to these three surfaces are no longer served; use the bridge routes instead.


## 0.3.0

Upgrade to DeepSeek Harness `0.4.0-rc.1`.

### Changed

- Every `@deepseek-ai/*` dependency and peer moved to `0.4.0-rc.1`, Cordis to `~4.3.0`, and Schemastery to `~3.21.0`.
- `engines.dsh` is `>=0.4.0-rc.1 <0.5.0`.
- Workflow agent nodes read the subagent's final assistant output: `structured_output` and `SubagentResult.structured` are gone in DSH 0.4, so node output is parsed from the final JSON reply and validated against the node's port schema.
- Channel gateway Sessions take their starting directory from `workspaceRegistry.environments.mainDirectory(workspace.defaultEnvironmentId)`; `Workspace.path` no longer exists.

### Compatibility

- Verified against DeepSeek Harness `0.4.0-rc.1`; `engines.dsh` declares `>=0.4.0-rc.1 <0.5.0`.
- Requires Node.js `^24.22.3 || >=26.13.1` and pnpm for DSH plugin installation.


## 0.2.0

First registry release of the standalone AgentOps community plugin for DeepSeek Harness.

### Added

- npm scope `@agentops-dsh` for every published package, with `@agentops-dsh/dsh-bundle` as the installable profile bundle.
- Self-contained bundle publication: the published bundle carries its component packages and runtime dependencies inside the package, so `dsh plugin --profile web add @agentops-dsh/dsh-bundle@0.2.0` installs without dependency build approval.
- Release tarball `v0.2.0` with the same self-contained layout for direct tarball installs.

### Changed

- The publishing script builds the self-contained bundle tarball and publishes that tarball as the root bundle, after the component packages.

### Compatibility

- Verified against DeepSeek Harness `0.3.0-rc.5`; `engines.dsh` declares `>=0.3.0-rc.5 <0.4.0`.
- Requires Node.js `^24.22.3 || >=26.13.1` and pnpm for DSH plugin installation.


## 0.1.0

Initial standalone AgentOps community plugin release for DeepSeek Harness.

### Added

- `@agentops-dsh/dsh-bundle` profile bundle with root, tool-preset, and generated-Agent patch layers.
- Bootstrap plugin that seeds packaged assets into `$DSH_HOME/agentops/`, synchronizes the knowledge corpus into SQLite, and gates dependent rows on a readiness service.
- Standalone packages for contracts, workspace layout, host, DAG workflows, knowledge, tasks, evaluation, capabilities, vault, deployment, log collection, channel gateway, database queries, security, workflow catalogue, workflow compilation, Web panels, and an optional browser bundle.
- English and Chinese package metadata, plugin detail documents, and community listing authorization.
- Hierarchical sidebar navigation: top-level groups open an overview card grid and inject their child pages while active.
- GitHub Release tarball builder (`pnpm run release:tarball`) that bundles internal workspace packages and runtime dependencies into `dist/agentops-dsh-bundle-0.1.0.tgz` for tarball installs.
- Panel-width workflow card grid: 4 columns only when the panel is wide enough, 3 columns at a 1440px window with the DSH sidebar, and non-overflowing card footer actions at every width.
- AgentOps surfaces follow the host resolved theme (`body[data-ds-dark-theme]`) under the `system` preference instead of assuming dark.
- README screenshots and `screenshots.json` for community storefronts.
- Tests for bootstrap seeding, knowledge synchronization, bundle manifests, generated Agent personas, client panels, and individual packages.

### Changed

- Updated every `@deepseek-ai/*` dependency and peer to `0.3.0-rc.5`, Cordis to `~4.2.1`, and Schemastery to `~3.20.1`.
- Adapted to DSH 0.3 tool executions (`toolStep`), session-projection prerequisites, `@deepseek-ai/dsh-tool-registry-native`, and the 0.3 client module loader: client imports use the `/client` subpaths of `dsh-client-ui-primitives` and `dsh-client-ui-slots`, externalized in the bundle, with source aliases for Vitest.

### Compatibility

- Verified against DeepSeek Harness `0.3.0-rc.5`; `engines.dsh` declares `>=0.3.0-rc.5 <0.4.0`.
- Requires Node.js `^24.22.3 || >=26.13.1` and pnpm for DSH plugin installation.

### Notes

- Production-specific deployment archives and approval case records are intentionally excluded from the public repository.
- Real production knowledge must be maintained locally under `$DSH_HOME/agentops/knowledge-base/` or in a private repository.
