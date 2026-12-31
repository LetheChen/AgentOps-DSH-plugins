## AgentOps-DSH / Personal SupAgent

**AgentOps-DSH / Personal SupAgent** 是基于 DeepSeek Harness（`dsh`）的开源多智能体办公调度与治理工作台（multi-agent office orchestration & governance）。一个 Manager 入口统一调度工作流编排、知识、问数、OA、运维、日志、任务、编码、内容与调研 Agent；支持企业微信、飞书 Bot；能力以插件装配，凭证加密存储，运行全程留痕。安装一个插件，即可获得一个完整、可扩展的办公平台：自由添加自己的 Agent，把已有 Skill 固化成可视化 DAG 工作流。

## 包含的能力

- **知识库** — 版本化 Markdown 空间、BM25 检索、Wiki 草稿与发布、文档修订和记忆星云视图。
- **DAG 工作流** — 工作流目录、校验、编译、执行、重跑、运行历史和计划任务。
- **任务与评估** — 持久化任务状态、评审门禁、事件历史、评估标准和带证据的评分。
- **能力与凭据** — 连接器实例、Agent preset 绑定、本地加密凭据和审计视图。
- **部署控制** — 本地 artifact 构建、SSH 发布、镜像备份、健康检查、回滚日志和远端日志采集。
- **频道网关** — 经签名的飞书与企业微信回调路由到 Agent Session，并支持持久化回复。
- **Web 面板** — 分层侧边栏导航与分组概览页，以及 Agent、工作流、Session 舰队与协作视图、计划任务、凭据库、安全、知识库、任务、评估、部署和能力面板。

## 首次加载

组合包会在能力插件之前挂载 bootstrap 行。它把打包的默认文件复制到 `$DSH_HOME/agentops/`，不覆盖本地文件；随后把 `$DSH_HOME/agentops/knowledge-base/` 同步进 `$DSH_HOME/agentops/knowledge.db`。已有知识文档和本地修改会保留，内容变化时追加新版本。

默认运行数据位于 `$DSH_HOME/agentops/` 下：

- `agents/`、`workflows/`、`domains/`、`actors/`、`mappings/`、`skills/`、`evaluation/` 保存种子资产。
- `knowledge-base/` 是可编辑的 Markdown 语料。
- `knowledge.db`、`evaluation.db`、`runs.db`、`deployment.db` 保存持久状态。
- `outputs/` 是归档根目录。

## 安装

使用 GitHub Release 的预构建压缩包安装到 DSH Web profile：

```sh
dsh plugin --profile web add https://github.com/LetheChen/AgentOps-DSH-plugins/releases/download/v0.4.0/agentops-dsh-bundle-0.4.0.tgz
```

也可以用 `dsh plugin --profile web add @agentops-dsh/dsh-bundle@0.4.0` 从 npm 安装；发布产物已包含组件包与运行时依赖，安装时无需批准依赖构建脚本。

可选的浏览器层单独安装：

```sh
dsh plugin --profile web add @agentops-dsh/dsh-browser
```

本组合包面向 DeepSeek Harness `0.4.0-rc.2`，`engines.dsh` 声明为 `>=0.4.0-rc.2 <0.5.0`。安装需要 Node.js `^24.22.3 || >=26.13.1` 以及 pnpm。

## 配置与安全

- 在 profile 的 `cordis.patch.yml` 中停用或覆盖单个行。
- 知识库数据库路径按 `@agentops-dsh/dsh-knowledge` 行的 `dbPath`、`AGENTOPS_KNOWLEDGE_DB`、`$DSH_HOME/agentops/knowledge.db` 顺序解析；如果覆盖 `dbPath`，请给 `agentops-bootstrap` 设置相同的 `knowledgeDbPath`。
- 频道网关路由位于 `/agentops/channels`，依赖平台签名校验。只应通过 HTTPS 与可信反向代理暴露。
- 本插件可以执行命令和 SSH 操作、访问数据库与文件，并调用配置的外部服务。它属于实验性软件，尚未经过安全审计；授权前请审查工具、审批、工作流和部署实例。

详见仓库 [README](https://github.com/LetheChen/AgentOps-DSH-plugins/blob/main/README.zh.md) 与 [SECURITY.md](https://github.com/LetheChen/AgentOps-DSH-plugins/blob/main/SECURITY.md)。
