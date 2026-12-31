# AgentOps-DSH · Personal SupAgent

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/lockup-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="brand/lockup-light.png">
    <img src="brand/lockup-light.png" alt="AgentOps-DSH · Personal SupAgent" width="720">
  </picture>
</p>

[English](README.md) | 中文

**AgentOps-DSH / Personal SupAgent** 是基于 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（`dsh`）的开源多智能体办公调度与治理工作台（multi-agent office orchestration & governance）。一个 Manager 入口统一调度工作流编排、知识、问数、OA、运维、日志、任务、编码、内容与调研 Agent；支持企业微信、飞书 Bot；能力以插件装配，凭证加密存储，运行全程留痕。安装一个插件，即可获得一个完整、可扩展的办公平台：自由添加自己的 Agent，把已有 Skill 固化成可视化 DAG 工作流。

这是一个独立的社区项目，并非 DeepSeek AI 官方发布。它通过公开的 DSH 包进行集成，不修改 DSH 核心源码。

## 提供的能力

- **Manager 调度** — 用户只面对一个 Manager，由它发现并通过 DSH subagent 把工作派发给专业 preset Agent。
- **可执行 DAG 工作流** — 工作流目录、校验、编译、运行和重跑，支持计划任务与运行历史。
- **知识工作台** — 版本化 Markdown 语料、BM25 检索、Wiki 草稿、文档修订和记忆星云视图。
- **任务与评估域** — 持久化任务生命周期、评审门禁，以及带证据评分的评估标准。
- **能力中心与凭据库** — 连接器实例、Agent preset 绑定、本地加密保存的凭据和审计视图。
- **部署与日志采集** — artifact 清单、SSH 发布、镜像备份、健康检查、回滚日志和远端日志拉取。
- **频道网关** — 经签名的飞书与企业微信回调路由到 Agent Session，并支持持久化回复；公开路由前缀为 `/agentops/channels`。
- **Web 控制面板** — Agent 目录、工作流编辑器、Session 舰队与协作视图、计划任务、凭据库、安全、知识库、任务、评估、部署和能力面板。
- **可选浏览器组合包** — 可单独安装 `@agentops-dsh/dsh-browser`，挂载 DSH browser-use 与 Chrome DevTools MCP provider。

## 界面截图

| Agent 协作可视化 | 工作流管理 |
|---|---|
| ![Agent 协作可视化](docs/screenshots/01-agent-collaboration.png) | ![工作流管理](docs/screenshots/02-workflow-management.png) |
| **可视化工作流** | **知识记忆管理** |
| ![可视化工作流](docs/screenshots/03-workflow-editor.png) | ![知识记忆管理](docs/screenshots/04-knowledge-memory.png) |
| **能力与连接器** | **任务中心** |
| ![能力与连接器](docs/screenshots/05-capability-center.png) | ![任务中心](docs/screenshots/06-task-center.png) |
| **监控中心** | **生成式 UI 面板** |
| ![监控中心](docs/screenshots/07-monitor-center.png) | ![生成式 UI 面板](docs/screenshots/08-generative-ui.png) |
| **镜像容器部署托管** | |
| ![镜像容器部署托管](docs/screenshots/09-deployment-hosting.png) | |

## 环境要求

- DeepSeek Harness `0.4.0-rc.2`（`engines.dsh` 声明为 `>=0.4.0-rc.2 <0.5.0`；当前验证版本为 `0.4.0-rc.2`）。
- Node.js `^24.22.3` 或 `>=26.13.1`（与 DSH `0.4.0-rc.2` 的要求一致）。
- `pnpm` 已加入 `PATH`，供 DSH 插件管理命令使用。
- DSH 的 `web` profile（`@deepseek-ai/dsh-base` + `@deepseek-ai/dsh-web-app`），因为本组合包提供 Web 面板与 preset 行。

## 安装

把 GitHub Release 的预构建压缩包安装到 DSH 的 Web profile：

```sh
dsh plugin --profile web add https://github.com/LetheChen/AgentOps-DSH-plugins/releases/download/v0.4.0/agentops-dsh-bundle-0.4.0.tgz
```

注册表版本发布后，也可以从 npm 安装同一个组合包：

```sh
dsh plugin --profile web add @agentops-dsh/dsh-bundle@0.4.0
```

npm 上的组合包把组件包与运行时依赖一起打进发布产物，安装时无需批准依赖构建脚本。

需要原生浏览器操作时，再安装可选的浏览器层：

```sh
dsh plugin --profile web add @agentops-dsh/dsh-browser
```

检查组合后的 profile 并启动：

```sh
dsh --profile web --dump-config
dsh --profile web
```

从 DSH 源码仓库运行时，把上述命令中的 `dsh` 换成 `pnpm dsh`。

### 从本地工作副本安装

先将工作区构建好，再链接到 profile：

```sh
pnpm install
pnpm run build
dsh plugin --profile web add /absolute/path/to/AgentOps-DSH-plugins
```

本地工作副本通过 pnpm link 保留自己的工作区依赖。通过 npm 安装时，则使用组合包声明的 `@agentops-dsh/dsh-*` 依赖。

## 首次运行与数据位置

组合包的第一行是 `@agentops-dsh/dsh-bundle/bootstrap`。每次加载时它会：

1. 把打包的默认 Agent、工作流、映射、知识域、角色、评估标准、技能和知识库文件复制到 `$DSH_HOME/agentops/`，不覆盖已有文件。
2. 按正文哈希把 `$DSH_HOME/agentops/knowledge-base/` 同步到知识库 SQLite 数据库，只有内容变化时才追加版本。
3. 提供 `agentOpsBootstrap` 就绪服务，让依赖种子文件和已初始化知识库的行等待完成后再启动。

`$DSH_HOME/agentops/` 下的默认运行目录：

| 路径 | 用途 |
|---|---|
| `agents/`、`workflows/`、`domains/`、`actors/`、`mappings/` | Agent 定义、DAG 工作流、知识域、可视化角色以及工具/知识库映射 |
| `skills/` | 打包的 Agent 技能与禁用技能状态 |
| `evaluation/` | 评估标准与绑定 |
| `knowledge-base/` | 可评审的 Markdown 语料与 `space.yaml` 清单 |
| `knowledge.db` | 知识文档、版本、切片、Wiki 草稿与引用索引 |
| `evaluation.db`、`runs.db` | 评估记录与工作流运行历史 |
| `deployment.db` | 部署日志与发布状态 |
| `outputs/` | 归档输出根目录 |

知识库数据库路径按以下顺序解析：`@agentops-dsh/dsh-knowledge` 行的 `dbPath`、环境变量 `AGENTOPS_KNOWLEDGE_DB`、最后是 `$DSH_HOME/agentops/knowledge.db`。如果覆盖了该行的 `dbPath`，请同时给 `agentops-bootstrap` 设置相同的 `knowledgeDbPath`，或统一使用环境变量。

要关闭某一项能力，在 profile 的 `cordis.patch.yml` 中覆盖或停用对应行即可。本仓库根目录的 `cordis.patch.yml` 说明了每一行。

## 包含的包

| 包 | 职责 |
|---|---|
| `@agentops-dsh/dsh-bundle` | 组合包根：补丁层、打包资产、bootstrap 与本地化元数据 |
| `@agentops-dsh/dsh-contracts` | 共享的 Agent 与工作流定义解析、校验和序列化 |
| `@agentops-dsh/dsh-workspace-layout` | 规范工作区路径与越界检查 |
| `@agentops-dsh/dsh-host` | Agent 目录、Session 舰队、模型价格、计划任务、归档、surface 和工具目录 |
| `@agentops-dsh/dsh-dag` | 工作流目录、校验、编译、运行和运行历史 |
| `@agentops-dsh/dsh-knowledge` | 知识空间、BM25 检索、Wiki 草稿、修订和模型工具 |
| `@agentops-dsh/dsh-task` | 任务生命周期、评审门禁、事件历史和任务工具 |
| `@agentops-dsh/dsh-evaluation` | 评估标准、评分绑定、评估记录和知识修订草稿 |
| `@agentops-dsh/dsh-capability` | 能力定义、连接器实例、凭据封装和运行时解析 |
| `@agentops-dsh/dsh-vault` | 本地连接凭据库与加密密钥 |
| `@agentops-dsh/dsh-deployment` | artifact 构建、SSH 发布/回滚、健康检查和部署日志 |
| `@agentops-dsh/dsh-log-collection` | SSH 日志采集任务与安全租户存储 |
| `@agentops-dsh/dsh-channel-gateway` | 飞书与企业微信回调入口以及持久化 Agent 回复 |
| `@agentops-dsh/dsh-db` | 基于白名单的只读数据库查询工具 |
| `@agentops-dsh/dsh-security` | 用户、角色、会话、用量、审计和只读路由 |
| `@agentops-dsh/dsh-workflow-catalog` | 使用 compare-and-swap 保存的工作流目录 |
| `@agentops-dsh/dsh-workflow-compiler` | 将工作流定义编译为 DSH 执行脚本 |
| `@agentops-dsh/dsh-ui-capability` | 能力、部署和日志采集 Web 面板 |
| `@agentops-dsh/dsh-client` | AgentOps 主 Web 客户端与侧边栏面板 |
| `@agentops-dsh/dsh-browser` | 可选的浏览器使用组合包，主组合包不依赖它 |

## 安全与隐私

AgentOps 是实验性软件，尚未经过安全审计。它可以执行命令与 SSH 操作、访问数据库和文件、加载第三方插件，并连接用户配置的外部服务。请只在信任插件源码、具备适当备份和最小权限账号的环境中安装和运行。

- 在能力中心或凭据库中录入的凭据保存在本机 `$DSH_HOME/agentops/` 下，请保护并备份该目录。
- `/agentops/channels` 下的频道网关路由使用各自配置的签名认证平台回调，但仍应只通过 HTTPS 与可信反向代理暴露。
- 生产部署记录、私有凭据和内网地址不得提交到这个公开仓库。
- 在授权前审查每一个工作流、工具审批、部署实例和外部连接。

完整说明与漏洞报告方式见 [SECURITY.md](SECURITY.md)。

## 开发

```sh
pnpm install
pnpm run typecheck
pnpm run test
pnpm run build
```

`pnpm run typecheck` 会构建工作区包并检查组合包 bootstrap；`pnpm run test` 会运行各包 Node 测试、根组合包/bootstrap 测试以及 Vitest 客户端测试。

在不向 registry 发布的前提下检查发布顺序和包内容：

```sh
node scripts/publish-workspace.mjs --dry-run
```

在已通过 `npm login` 登录且有权发布 `@agentops-dsh` scope 的账号后，先发布组件包，再发布根组合包：

```sh
node scripts/publish-workspace.mjs
```

发布脚本会按依赖拓扑排序，发布所有 `@agentops-dsh/dsh-*` 组件，然后构建自包含的组合包 tarball，并以该 tarball 发布 `@agentops-dsh/dsh-bundle`，使注册表版本安装时无需批准依赖构建脚本。

如果 npm 账号发布时需要一次性密码，可用 `--otp <code>` 传入。脚本会跳过 registry 中已存在的版本，因此因验证码过期而中断的运行会从下一个包继续：

```sh
node scripts/publish-workspace.mjs --otp 123456
```

构建 GitHub Release 使用的自包含压缩包：

```sh
pnpm run release:tarball
```

## 社区收录授权

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

This repository authorizes [DSH Plugin](https://dsh-plugin.org/) to list and display this plugin.

## 许可证

MIT。见 [LICENSE](LICENSE)、[NOTICE](NOTICE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
