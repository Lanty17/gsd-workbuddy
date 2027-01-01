# Phase 04 上下文

## 目标
在落地三档 skill 之前，把两件事确定下来：① WorkBuddy 全组件的能力事实与适配矩阵（每个组件「用 / 降级 / 不用」并指明落在哪几档）；② `gsd-min` / `gsd-standard` / `gsd-full` 三档的完整规格（文件清单、流程步骤、门禁、脚本命令、模板与引用、`config.json` 键、旧 `gsd` 迁移与档位兼容路径）。

## 决策
- 三档交付形态：**三个独立 skill** `gsd-min` / `gsd-standard` / `gsd-full`，各自目录自包含、可同时安装到 `~/.workbuddy/skills/`，按名称与 description 区分触发（用户确认）。理由：可同时存在、粒度清晰、单个 skill 体积可控。
- 三档边界（极简 / 标准 / 全量，用户确认）：
  - `gsd-min`：单文件 `SKILL.md`，四步循环（初始化 → discuss → plan → execute → verify），内嵌最小产物约定；无 `references/`、无 `templates/`、无脚本；不强制子代理。
  - `gsd-standard`：现行 `gsd` 0.2.0 迁移更名——`references/` ×4、`templates/` ×10、`scripts/gsd.mjs` 三命令（`init-check` / `state-check` / `next`）；子代理默认开（场景表 + 例外留痕）；UAT 逐条（1 问 = 1 条，一次 ≤2）。
  - `gsd-full`：standard 全部能力 + 可移植的进阶能力：Plan 阶段强制 RESEARCH 与 PlanChecker 复核（`XX-VALIDATION.md`）、Execute wave 并行、Verify 覆盖感知（`auto` / `human` 标注，只问 `human`）、`config.json`（缺省即默认）、里程碑收尾（`milestone-close` + `MILESTONES.md` + 归档）、`audit` / `health` / `verify-collect` / `config-check` 脚本命令、组件矩阵 `references/components.md`。
- 全组件适配范围：WorkBuddy 全部可用组件（Skill、Agent 并行/后台/resume、AskUserQuestion、文件与搜索工具、Bash/脚本、WebFetch/WebSearch、automation、Memory/项目日志、present_files/show_widget、GitHub 连接器、Task 管理、插件/项目级 skill 目录、不开放的 hooks / statusline / 自定义 agent 定义），逐项写「用 / 降级 / 不用」并指明落入哪几档。
- 三档共用 `.planning/` 约定（根四件套、`phases/XX-<slug>/` 命名、STATE 必填字段）：保证 min 起步的项目可直接切到 standard / full，无需迁移产物。理由：用户可从轻量起步再升级。
- 旧 `gsd` 处理：源码 `skill/gsd/` → `skill/gsd-standard/`，安装目录 `~/.workbuddy/skills/gsd/` 由 `gsd-standard/` 取代（旧目录内容与 `gsd-standard` 相同，删除并在文档写明迁移）；`.planning/` 历史阶段产物中的旧路径保持原样作为历史记录。
- 版本：三档统一 `1.0.0`（脚本/文档/CHANGELOG 同步）。理由：三档并存 + 全组件适配是一次完整能力发布。

## 约束
- 脚本仍为零依赖 Node（仅内置模块），Node 18+ 可跑；无脚本时流程可降级人工检查（min 档天然无脚本）。
- 不依赖宿主 hooks / statusline / 自定义 agent 定义文件 / 多 runtime 安装器（不可用的组件在矩阵中明确写「不用 / 降级」及替代方式）。
- 子代理用 `Agent` 工具 `general-purpose` + 自包含 prompt；子代理不写 `.planning/`，由主会话落盘。
- 中文产物与文档；文件名/字段沿用 GSD 约定；不修改 既有旧轻量 skill 目录。
- 私有路径不入库（仓库中不出现本机用户名与桌面的绝对路径）。

## 非目标
- 不移植 66 个原版命令与 6 个命名空间路由（仍保持单 skill 内路由）。
- 不做插件打包（`.codebuddy-plugin/plugin.json`）与多 runtime 转换。
- 不做宿主 hooks / statusline / 上下文余量监控 / 自定义 agent 定义文件。
- 不自动 `git commit` / `git push`（由用户确认后执行）；不自动创建 automation 定时任务（只在组件矩阵中给可选建议）。
- 不重写 Phase 01–03 历史产物，不删除 `examples/sample/`（只按需补充三档说明）。
