# WorkBuddy 全组件适配矩阵

gsd 三档（`gsd-min` / `gsd-standard` / `gsd-full`）如何在 WorkBuddy 现有组件面上落地：逐类给出结论——**用** / **降级** / **不用**——并标明该结论落入哪些档位（min / standard / full）。结论是总判断；「三档」列是结论在各档的落点（`—` 表示该档不涉及）；「方式与说明」是实际做法与边界。全部结论只基于 WorkBuddy 实际提供的工具面与已实测能力，未实测的能力不作为依赖。

| 组件 | 结论 | 三档（min / standard / full） | 方式与说明 |
|---|---|---|---|
| Skill 机制 | 用 | min ✅ 单文件 / standard ✅ 全套 / full ✅ 全套 | 三个独立 skill 目录，`SKILL.md` 的 `description` 区分档位与触发词（min / standard / full 互斥可辨）；三档共用同一套状态目录约定，产物跨档兼容 |
| Agent 子代理 | 用 | min — 不强制（仅一句可选提示） / standard ✅ 场景表（Researcher / Planner / Executor / Verifier） / full ✅ 全员（新增 PlanChecker / Auditor；wave 并行；后台 + `TaskOutput`） | 一律 `Agent` + `subagent_type: "general-purpose"`，角色靠自包含 prompt 模板约束；子代理不写状态文件，由主会话落盘 |
| AskUserQuestion | 用 | min ✅ 逐条确认（简化：一次 1 条） / standard ✅ 初始化 ≤3 问 + discuss 1–3 决策 + UAT 逐条（1 问 = 1 条，一次 ≤2） / full ✅ 同 standard，且覆盖感知（只问 `human` 项 / 非 pass 项） | 多条分轮问；`header` ≤12 字；选项「通过 / 不通过」；补充走 Other 自由输入；禁止合并成「是否验收通过」；提问与汇报文案用内置 caveman 规范（standard/full `references/caveman.md`、min 内嵌） |
| 文件与搜索工具 | 用 | min ✅ / standard ✅ / full ✅ | `Read` `Write` `Edit` `Glob` `Grep`；状态文件是唯一权威状态，产物与项目代码全部经这些工具读写 |
| Bash / Node 脚本 | 用（可降级） | min ❌ 不用（无脚本） / standard ✅ `init-check` / `state-check` / `next` / full ✅ 上述 + `config-check` / `coverage` / `verify-collect` / `verify-fingerprint` / `audit` / `health` / `milestone-close` | 零依赖 `scripts/gsd.mjs`（仅内置模块，Node 18+）；`milestone-close` 支持 `--archive` / `--dry-run` / `--version <X.Y|X.Y.Z>`（版本化归档）/ `--allow-open-items`（有未决项时放行，默认拦截）；**无 Node 时降级为按字段清单人工核对**，流程不卡死 |
| WebFetch / WebSearch | 用（按需） | min — / standard 可选（plan 的轻量调研） / full ✅ 调研阶段必用（除非 `config.research: "off"`） | 由 Researcher 子代理查证并带来源；查不到写「未知」，不编造 |
| automation_update | 不用（仅记录） | min — / standard — / full 可选建议（定时跑 `health` / `audit`） | 核心循环不依赖它；**只写建议，不自动创建**（定时任务属外部动作，需用户明示） |
| Memory / 项目日志 | 降级（辅助） | min — / standard 收尾可选建议：向 `.workbuddy/memory/YYYY-MM-DD.md` 追加一条进展 / full 同左 | 状态文件是唯一权威状态；Memory / 日日志只做背景，不作证据、不进门禁 |
| present_files / show_widget | 降级（可选） | min — / standard 可选：用 `show_widget` 展示路线图 / 验收表 / full 可选：`health` / 覆盖矩阵 / 验收摘要可视化 | 仅展示层，不产出状态、不强制；默认文本汇报，是否展示由主会话自行决定 |
| GitHub 连接器 / gh | 用（ship） | min ❌ 不涉及 / standard 可选（Ship 指引：git / `gh` 命令示例，不自动执行） / full ✅ Ship 增强（检测 `git status`、给分支名与 PR 模板，可用 GitHub 连接器建 PR） | 属可选 `ship` 步骤；**不自动 commit / push**；`gh` 与连接器各走各的凭据，互不替代；动作须用户确认后执行 |
| Task 管理工具 | 降级（内部可选） | min — / standard — / full ✅ 多任务执行时用 `TaskCreate` / `TaskUpdate` / `TaskList` 跟踪 | 仅执行期辅助，会话结束即清；**不进入状态产物**，状态仍落 STATE / SUMMARY |
| 项目级 skill / 插件打包 | 不用 | min — / standard — / full — | 当前只做用户级目录安装（`~/.workbuddy/skills/gsd-*`）；项目级目录与插件打包留待以后，不写进 skill 行为 |
| hooks / statusline / 上下文监控 | 不用（不可用） | min — / standard — / full — | 平台对 skill 作者不开放；替代方式见下文 |
| 自定义 agent 定义 / 多命令命名空间 | 不用（不可用） | min — / standard — / full — | 无自定义 agent 类型文件、无多命令命名空间；替代 = 角色 prompt 模板 + 单 skill 内路由表 + `gsd.mjs` 子命令 |
| Agent Team / SendMessage | 不用 | min — / standard — / full — | 单主会话 + 一次性子代理已足够；不引入多代理协作协议，避免协调复杂度 |
| 其他连接器与多模态 | 不用 | min — / standard — / full — | 腾讯文档 / 表格 / 微信支付 / 生图 / 视频等与工作流核心无关，不纳入 skill 行为（可选扩展由用户另行驱动） |

**统计（16 类、无重叠）**：用类 **7**（用 4：Skill 机制 / Agent 子代理 / AskUserQuestion / 文件与搜索工具；用（可降级）1：Bash / Node 脚本；用（按需）1：WebFetch / WebSearch；用（ship）1：GitHub 连接器 / gh）、降级 **3**（Memory / 项目日志、present_files / show_widget、Task 管理工具）、不用 **6**（平台不可用 2：hooks / statusline / 上下文监控、自定义 agent 定义 / 多命令命名空间；刻意不用 / 仅记录 4：automation_update、项目级 skill / 插件打包、Agent Team / SendMessage、其他连接器与多模态），**合计 16**。

## 平台不可用组件的替代方式

`hooks` / `statusline` / 上下文余量监控、自定义 agent 类型文件、多命令命名空间这三类能力对 skill 作者不开放，gsd 用五条工程手段替代，而不是假设平台提供它们：

1. **薄编排**：`SKILL.md` 只做路由（步骤 → 必读 → 命令 → 门禁），长手册放 `references/`（min 档全部内嵌在单个 `SKILL.md`）；不写跨步骤常驻逻辑，因此不需要 hooks 来「记住状态」。
2. **干净上下文子代理**：full 档每个角色（Researcher / Planner / PlanChecker / Executor / Verifier / Auditor）都派新的 `general-purpose` 子代理，上下文天然隔离，等价于「按角色定制 agent 类型」；角色差异写在 prompt 模板里，而不是注册新类型。standard 档按场景表派 Researcher / Planner / Executor / Verifier。
3. **产物落盘**：所有状态与结论写进项目状态目录（STATE / CONTEXT / PLAN / SUMMARY / VERIFICATION / VALIDATION / UAT / MILESTONES）；上下文被压缩或会话被换掉也不丢事实，「上下文余量」靠阶段产物交接而不是监控。
4. **门禁替代监控**：不能监控上下文，就用可校验的门禁兜底——计划自检、PlanChecker 复核（`XX-VALIDATION.md`）、`verify-collect` 覆盖感知 UAT、`audit` 一致性审计、`milestone-close` 闭环校验；每一步都有 `gsd.mjs` 的退出码或文档自检把守。
5. **命令命名空间替代**：没有 `/gsd-*` 多命令，就统一走 `node scripts/gsd.mjs <command>` 子命令 + `SKILL.md` 路由表，行为与退出码一致（min 档无脚本，按 `SKILL.md` 内嵌字段清单人工核对）。

综上，三档的全部能力都可在「Skill + `general-purpose` 子代理 + 文件工具 + 可选的零依赖 Node 脚本」这一最小平台面上实现，不依赖 hooks、自定义 agent 类型、多代理协作协议或任何外部连接器作为必要条件。

---

各档实际用法见 `docs/USAGE.md`；full 档内部视图见 `skill/gsd-full/references/components.md`。
