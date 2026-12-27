# Security

## Status

AgentOps DSH plugins are experimental software and have not undergone a security audit. Treat the bundle as developer-preview software, not as a production-ready or zero-trust platform.

The plugin runs inside a DeepSeek Harness host with the permissions granted to that host. It can load code, call tools, execute shell or SSH operations, access files and databases, and connect to external services configured by the user. Incorrect model output, defects, misconfiguration, or untrusted input can modify or delete data, expose credentials, or cause other unintended effects.

## Data and credentials

- Default assets are stored under `$DSH_HOME/agentops/` (normally `~/.dsh/agentops/`).
- Knowledge documents and versions are stored in `$DSH_HOME/agentops/knowledge.db`.
- Evaluation, workflow run, and deployment records are stored in the SQLite databases under the same directory.
- Credentials entered through the capability center or vault are stored in local state under `$DSH_HOME/agentops/`. Protect this directory, restrict its filesystem permissions, and keep it out of source control and backups that are not appropriately protected.
- Do not place production deployment archives, private credentials, internal addresses, or customer data in this public repository. Use a private local directory under `$DSH_HOME/agentops/` or a separate private knowledge-base repository.

## Network exposure

The channel gateway exposes routes under `/agentops/channels` for Feishu and WeCom callbacks. Platform signature verification is required by those handlers, but deployments should still use HTTPS, a trusted reverse proxy, rate limiting, and network controls. Do not expose the DSH Web host directly to untrusted networks.

## Safe operation

- Install the plugin only from sources you trust and review the code before enabling deployment, SSH, database, or channel features.
- Run with least-privilege accounts and keep backups of data the host can modify.
- Review tool permissions, approval prompts, workflow definitions, and deployment instances before allowing side effects.
- Do not use AgentOps as the only control protecting sensitive systems or credentials.

## Reporting a vulnerability

Report suspected vulnerabilities privately through GitHub Security Advisories:

<https://github.com/LetheChen/AgentOps-DSH-plugins/security/advisories/new>

Include the affected version, reproduction steps, expected impact, and any relevant configuration. Do not open a public issue for a security vulnerability.

## No warranty

This software is provided under the MIT License without warranty. To the maximum extent permitted by law, the authors and copyright holders are not liable for damage, data loss, disclosure, or other harm arising from use of the project.
