# Changelog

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
