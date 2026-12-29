# 架构说明

## 组合方式

`@agentops-dsh/dsh-bundle` 是面向 `web` profile 的树外 DSH 组合包。它的 `dsh.bundle.patch` 按以下顺序应用三层：

1. `cordis.patch.yml` 插入 AgentOps 服务，包括 `@agentops-dsh/dsh-bundle/bootstrap`。
2. `presets/agentops-tools.patch.yml` 提供共享的 AgentOps Agent preset 与模型可见工具。
3. `presets/agents.generated.patch.yml` 为每个打包的 Agent 定义提供一个隐藏 preset，其中 `manager` 是用户可见的默认入口。

组合包把所有组件包声明为依赖，pnpm 会把它们与根包一起安装。组件行只使用已发布的 `@deepseek-ai/*` DSH API，不携带 DSH 源码。

## Bootstrap 与就绪门禁

bootstrap 行先于依赖种子文件的能力运行：

- 把 `assets/` 中的打包资产复制到 `$DSH_HOME/agentops/`，不覆盖已有文件。
- 读取 `assets/knowledge-base/`，按正文哈希把语料同步进知识库 SQLite 数据库。
- 提供 `agentOpsBootstrap` Cordis 服务。需要读取种子知识、工作流、Agent、评估标准或技能的行通过 `inject: [agentOpsBootstrap]` 等待其完成。

如果 profile 覆盖了 `@agentops-dsh/dsh-knowledge` 行的 `dbPath`，应在 `agentops-bootstrap` 上配置相同的 `knowledgeDbPath`，或双方统一使用 `AGENTOPS_KNOWLEDGE_DB`。

## 包结构

- **定义与布局**：`dsh-contracts`、`dsh-workspace-layout`、`dsh-workflow-catalog`、`dsh-workflow-compiler`。
- **执行域**：`dsh-host`、`dsh-dag`、`dsh-task`、`dsh-evaluation`、`dsh-log-collection`、`dsh-deployment`。
- **知识与状态**：`dsh-knowledge`、`dsh-db`、`dsh-vault`、`dsh-capability`。
- **频道与安全**：`dsh-channel-gateway`、`dsh-security`。
- **Web 界面**：`dsh-ui-capability`、`dsh-client`。
- **可选浏览器支持**：`dsh-browser` 是独立组合包，挂载 DSH browser-use 与 Chrome DevTools MCP provider。

## 运行数据

运行数据位于 `$DSH_HOME/agentops/`：

- 种子文件：`agents/`、`workflows/`、`mappings/`、`domains/`、`actors/`、`evaluation/`、`skills/`、`knowledge-base/`。
- SQLite 状态：`knowledge.db`、`evaluation.db`、`runs.db`、`deployment.db`，以及各包存放在同目录下的状态。
- 归档：`outputs/`。

## 公开数据与私有数据

公开仓库只包含通用运维规范、脱敏示例和默认资产。生产部署档案、内网地址、真实审批案例和凭据不进入公开仓库。用户在本地 `$DSH_HOME/agentops/` 或单独的私有知识库仓库维护这些内容。

## 兼容与验证

工作区面向 DSH `0.4.0-rc.2`，`engines.dsh` 声明为 `>=0.4.0-rc.2 <0.5.0`。各包测试覆盖自身领域，客户端测试覆盖 Web 面板，根测试验证组合包清单、bootstrap 种子、知识同步和生成 Agent 人设一致性。

发布脚本 `scripts/publish-workspace.mjs` 按工作区依赖图计算顺序：先发布组件包，最后发布 `@agentops-dsh/dsh-bundle`。
