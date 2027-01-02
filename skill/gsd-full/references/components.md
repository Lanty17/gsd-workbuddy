# WorkBuddy 全组件适配矩阵（gsd-full 落地版）

- 依据：`.planning/phases/04-tier-design/04-RESEARCH.md` §2（适配结论）与 §3（对三档规格的约束）；本文件只做落地化表述，**不新增、不修改任何一行结论**。
- 三档缩写：`min` = `gsd-min`，`standard` = `gsd-standard`，`full` = `gsd-full`。
- 结论六种子形态：`用`（核心依赖）/ `用（可降级）` / `用（按需）` / `用（ship）` / `降级`（辅助、不进核心门禁）/ `不用`。
- 读法：**结论**是总判断；**落入档位**是这条结论在各档的落点（`—` = 该档不涉及）；**方式与说明**是实际做法与边界。

## 1. 适配矩阵（16 类组件）

| 组件 | 结论 | 落入档位（min / standard / full） | 方式与说明 |
|---|---|---|---|
| Skill 机制 | 用 | min ✅ 单文件 / standard ✅ 全套 / full ✅ 全套 | 三个独立 skill 目录，`SKILL.md` frontmatter 用 `description` 区分档位与触发词（min / standard / full 互斥可辨）；三档共用 `.planning/` 约定，产物跨档兼容 |
| Agent 子代理 | 用 | min — 不强制（仅一句可选提示） / standard ✅ 场景表（Researcher / Planner / Executor / Verifier） / full ✅ 全员（新增 PlanChecker / Auditor；wave 并行；后台 + `TaskOutput`） | 一律 `Agent` + `subagent_type: "general-purpose"`，角色靠 `references/subagents.md` 的自包含 prompt 约束；子代理不写 `.planning/`，主会话落盘 |
| AskUserQuestion | 用 | min ✅ 逐条确认（简化：一次 1 条） / standard ✅ 初始化 ≤3 问 + discuss 1–3 决策 + UAT 逐条（1 问 = 1 条，一次 ≤2） / full ✅ 同 standard，且覆盖感知（只问 `human` 项 / 非 pass 项） | 多条分轮问；`header` ≤12 字；选项「通过 / 不通过」；补充走 Other 自由输入；禁止合并成「是否验收通过」；提问与汇报文案用内置 caveman 规范（`references/caveman.md`） |
| 文件与搜索 | 用 | min ✅ / standard ✅ / full ✅ | `Read` `Write` `Edit` `Glob` `Grep`，全部读写 `.planning/` 与项目文件；`.planning/` 是唯一权威状态 |
| Bash / Node 脚本 | 用（可降级） | min ❌ 不用（无脚本） / standard ✅ `init-check` / `state-check` / `next` / full ✅ 上述 + `config-check` / `coverage` / `verify-collect` / `audit` / `health` / `milestone-close` | 零依赖 `scripts/gsd.mjs`（仅内置模块，Node 18+）；**无 Node 时降级为按 `references/state-and-files.md` 字段清单人工核对**，流程不卡死 |
| WebFetch / WebSearch | 用（按需） | min — / standard 可选（plan 的轻量调研） / full ✅ RESEARCH 阶段必用（除非 `config.research: "off"`） | Researcher 子代理查证并带来源；查不到写「未知」，不编造 |
| GitHub 连接器 / gh | 用（ship） | min ❌ 不涉及 / standard 可选（Ship 指引：git / `gh` 命令示例，不自动执行） / full ✅ Ship 增强（检测 `git status`、给分支名与 PR 模板，可用 GitHub 连接器建 PR） | 属可选 `ship` 步骤；**不自动 commit / push**；`gh` 与连接器各走各的凭据，互不替代；动作须用户确认后执行 |
| automation_update | 不用（仅记录） | min — / standard — / full 可选建议（定时跑 `health` / `audit`） | 核心循环不依赖它；**只写建议，不自动创建**（定时任务属外部动作，需用户明示） |
| Memory / 项目日志 | 降级（辅助） | min — / standard 收尾建议：向 `.workbuddy/memory/YYYY-MM-DD.md` 追加一条进展 / full 同左，并写入收尾清单 | `.planning/` 是唯一权威状态；Memory / 日日志只做背景，不作证据、不进门禁 |
| present_files / show_widget | 降级（可选） | min — / standard 可选：用 `show_widget` 展示路线图 / 验收表 / full 可选：`health` / 覆盖矩阵 / 验收摘要可视化 | 仅展示层，不产出状态、不强制；默认文本汇报 |
| Task 管理工具 | 降级（内部可选） | min — / standard — / full ✅ 多任务执行时用 `TaskCreate` / `TaskUpdate` / `TaskList` 跟踪 | 仅执行期辅助，会话结束即清；**不进 `.planning/` 产物**，状态仍落 STATE / SUMMARY |
| 项目级 skill / 插件打包 | 不用 | min — / standard — / full — | 本里程碑只做用户级目录安装（`~/.workbuddy/skills/gsd-*`）；项目级 `.workbuddy/skills/` 与插件打包留待以后，不写进 skill 行为 |
| hooks / statusline / 上下文监控 | 不用（不可用） | min — / standard — / full — | 平台对 skill 作者不开放；替代方式见 §3 |
| 自定义 agent 定义 / 多命令命名空间 | 不用（不可用） | min — / standard — / full — | 无自定义 agent 类型文件、无 `/gsd-*` 多命令；替代 = 角色 prompt 模板（`references/subagents.md`）+ 单 skill 内路由表（`SKILL.md`）+ `scripts/gsd.mjs` 子命令 |
| Agent Team / SendMessage | 不用 | min — / standard — / full — | 单主会话 + 一次性子代理已足够；不引入多代理协作协议，避免协调复杂度 |
| 其他连接器 / 多模态 | 不用 | min — / standard — / full — | 腾讯文档 / 表格 / 微信支付 / 生图 / 视频等与工作流核心无关，不纳入 skill 行为（可选扩展由用户另行驱动） |

**统计（16 类、无重叠）**：用类 **7**（用 4：Skill 机制 / Agent 子代理 / AskUserQuestion / 文件与搜索；用（可降级）1：Bash / Node 脚本；用（按需）1：WebFetch / WebSearch；用（ship）1：GitHub 连接器 / gh）、降级 **3**（Memory / 项目日志、present_files / show_widget、Task 管理工具）、不用 **6**（平台不可用 2：hooks / statusline / 上下文监控、自定义 agent 定义 / 多命令命名空间；刻意不用 / 仅记录 4：automation_update、项目级 skill / 插件打包、Agent Team / SendMessage、其他连接器与多模态），**合计 16**。

## 2. 本 skill 内组件使用位置索引

| 组件 | 用在哪里 | 落地位置 |
|---|---|---|
| AskUserQuestion | `init`（≤3 问确定目标 / 范围 / 约束）、`discuss`（1–3 个决策）、`verify` 的 UAT（1 问 = 1 条验收项，一次 ≤2） | `SKILL.md` 路由表、`references/loop.md` |
| Agent 子代理 | 6 个角色：Researcher / Planner / PlanChecker / Executor / Verifier / Auditor；wave 并行、`run_in_background` + `TaskOutput` | `references/subagents.md`（角色 prompt 模板 + 场景表） |
| Bash / Node 命令 | 9 个命令：`init-check` `state-check` `next` `config-check` `coverage` `verify-collect` `audit` `health` `milestone-close`；`git status` / `git diff`（ship 只读检查） | `scripts/gsd.mjs`；命令表见 `references/state-and-files.md` |
| 文件与搜索 | 读写 `.planning/`（根四件套、阶段产物、`config.json`、`MILESTONES.md`、`archive/`）与项目代码；`Glob` / `Grep` 校验产物是否存在 | 各步骤产物表见 `references/loop.md`、`references/state-and-files.md` |
| WebFetch / WebSearch | plan 前的 Researcher 查证（写 `XX-RESEARCH.md`，事实带来源） | `references/subagents.md` Researcher 模板；`references/loop.md` plan 节 |
| GitHub 连接器 / gh | 可选 `ship` 步骤：分支名、commit message 建议、PR 标题 / 正文、`gh pr create` 示例或连接器建 PR（用户确认后） | `references/loop.md` ship 节；`SKILL.md` 纪律 |
| Memory / 项目日志 | 里程碑 / 阶段收尾的**可选建议**：向 `.workbuddy/memory/YYYY-MM-DD.md` 追加一条进展 | `references/loop.md` 收尾节（可选建议，不强制） |
| show_widget / present_files | 可选的路线图、覆盖矩阵、验收汇总展示（默认文本汇报；是否展示由主会话自行决定） | 无固定落地位置（展示层，不写进流程门禁） |
| automation_update | **仅记录建议**：在里程碑收尾提示用户可自行设定时任务（如定时 `health`）；流程不强制、不自动创建 | 无固定落地位置（只在回复里口头建议，不写进流程门禁） |
| Task 管理工具 | 仅在多任务 / 多 wave 执行期做内部进度跟踪，不落产物 | `references/subagents.md` 并行与 wave 规则 |
| hooks / statusline / 上下文监控 | 不用（平台不开放） | 替代方式见 §3 |
| 自定义 agent 定义 / 多命令命名空间 | 不用（平台无此机制） | 替代：`references/subagents.md` 角色模板 + `SKILL.md` 路由表 + `gsd.mjs` 子命令 |
| Agent Team / SendMessage | 不用 | 单主会话调度 + 一次性子代理（`references/subagents.md`） |
| 项目级 skill / 插件打包、其他连接器 / 多模态 | 不用 | 不写进 skill 行为；由用户另行驱动 |

## 3. 平台不可用组件的替代方式

`hooks` / `statusline` / 上下文余量监控、自定义 agent 类型文件、`/gsd-*` 多命令命名空间这三类能力对 skill 作者不开放，`gsd-full` 用五条工程手段替代，而不是假设平台提供它们：

1. **薄编排**：`SKILL.md` 只做路由（步骤 → 必读 → 命令 → 门禁），长手册放 `references/`；不写跨步骤常驻逻辑，因此不需要 hooks 来「记住状态」。
2. **干净上下文子代理**：每个角色（Researcher / Planner / PlanChecker / Executor / Verifier / Auditor）都派新的 `general-purpose` 子代理，上下文天然隔离，等价于「按角色定制 agent 类型」；角色差异写在 prompt 模板里，而不是注册新类型。
3. **产物落盘**：所有状态与结论写进 `.planning/`（STATE / CONTEXT / PLAN / SUMMARY / VERIFICATION / VALIDATION / UAT / MILESTONES），上下文被压缩或会话被换掉也不丢事实；「上下文余量」靠阶段产物交接而不是监控。
4. **门禁替代监控**：不能监控上下文，就用可校验的门禁兜底——10 条计划自检、PlanChecker 复核（`XX-VALIDATION.md`）、`verify-collect` 覆盖感知 UAT、`audit` 一致性审计、`milestone-close` 闭环校验；每一步都有 `gsd.mjs` 的退出码或文档自检把守。
5. **命令命名空间替代**：没有 `/gsd-*` 多命令，就统一走 `node <skill目录>/scripts/gsd.mjs <command>` 9 个子命令 + `SKILL.md` 路由表，行为与退出码一致。

综上：`gsd-full` 的全部增强都可在「Skill + `general-purpose` 子代理 + 文件工具 + 零依赖 Node 脚本」这一最小平台面上实现，不依赖 hooks、自定义 agent 类型、多代理协作协议或任何外部连接器作为必要条件。
