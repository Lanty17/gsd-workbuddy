# Phase 04 调研：WorkBuddy 全组件能力与适配矩阵

- 调研时间：2027-01-01
- 目的：为三档 skill（min / standard / full）确定「哪些 WorkBuddy 组件用、怎么用、降级怎么写、哪些不用」。
- 事实来源限定为三类：① 本会话实际工具面（系统提供的工具清单与说明）；② 本机已装 skill 文件与 `skill_management` 的实际结果；③ 本仓库 Phase 01 调研（`01-RESEARCH.md`）。未实测的能力一律标「未实测/未知」，不写成结论。

## 1. 组件能力事实

| # | 组件 / 能力 | 实际可用能力（来源） | 限制（来源） |
|---|---|---|---|
| 1 | **Skill 机制** | 用户级 `~/.workbuddy/skills/<name>/SKILL.md`；`skill_management` 列出已安装技能；`Skill` 工具按名加载（实测 `gsd` 成功）；子代理技能列表可见（实测）；frontmatter 常见键：`name` `description` `description_zh` `description_en` `version` `display_name` `display_name_en` `visibility`（本机 4 个 skill 实测） | 主会话启动时注入的清单是会话快照，新装技能需新会话刷新或显式 `Skill`/`/name`（Phase 03 实测）；多 skill 按 `description` 路由，描述必须互相可区分 |
| 2 | **Agent 子代理** | `Agent` 工具：`subagent_type`（`general-purpose` 等）、独立上下文、同一消息多个调用=并行、`run_in_background: true` + `TaskOutput` 取结果、`resume` 续跑（工具说明实测） | 无「用户自定义 agent 类型文件」机制（Phase 01 调研）；`general-purpose` 拥有全部工具，只能靠 prompt 约束范围（工具说明） |
| 3 | **AskUserQuestion** | 1～4 个问题/次；每题 2～4 选项；`multiSelect`；自动带 Other 自由输入；`header` ≤12 字符（工具参数说明） | 选项文字不适合放长证据；一次问太多条会稀释单条判断（实测教训）→ 本 skill 约定一次 ≤2 条 |
| 4 | **文件与搜索工具** | `Read` `Write` `Edit` `Glob` `Grep`（系统工具面） | 无 |
| 5 | **终端与脚本** | `Bash`（Git Bash）/ `PowerShell`；本机 Node v22.23.4、Python 3.13、git 2.55（Phase 01 实测）；零依赖 `gsd.mjs` 已实测通过（Phase 02/03） | 用户环境不保证有 Node（→ 无脚本降级）；Windows 终端中文输出偶发编码问题（Phase 02 实测） |
| 6 | **Web 访问** | `WebFetch`、`WebSearch`（工具面，Phase 01 实际使用 WebFetch 抓取 GitHub 文档） | 依赖网络；本机代理偶发不稳（2027-01-01 推送实测） |
| 7 | **automation_update** | 一次性 / 周期（rrule）自动化任务（工具面） | 与本 skill 核心循环无关；自动建任务属外部动作，需用户明示 |
| 8 | **Memory / 项目日志** | `MemoryRecall` / `MemoryUpdate`（云长期记忆）；工作区 ` .workbuddy/memory/YYYY-MM-DD.md` 日日志、`MEMORY.md` 项目指令；`.planning/` 文件为权威状态（系统说明） | Memory 属平台侧背景，不能替代 `.planning/` 事实来源 |
| 9 | **可视化 / 交付展示** | `show_widget`（inline SVG/HTML 图表、流程、图表）、`present_files`（交付文件预览）（工具面） | 仅展示层，不产出状态 |
| 10 | **GitHub 连接器 / gh CLI** | GitHub MCP 工具集（issue / PR / 仓库 / 搜索等，系统状态：connected）；本机 `gh` CLI 已登录、可 `gh repo create` / `gh api`（账号名不入库） | 需已授权；MCP 工具走连接器，CLI 走本机凭据，二者不互通 |
| 11 | **Task 管理工具** | `TaskCreate` / `TaskGet` / `TaskUpdate` / `TaskList`（工具面） | 现会被会话结束清理，不是持久状态；`SYSTEM` 说明其仅适合 ≥3 步任务 |
| 12 | **分发形态** | 用户级 / 项目级（`{workspace}/.workbuddy/skills/`，Phase 01 调研）skill；插件（`.codebuddy-plugin/plugin.json`）可打包 skill+连接器+CLI；`search_and_install_skills` | 本里程碑不做插件打包；项目级目录在三个已装 skill 中未见实际用例（未实测） |
| 13 | **宿主 hooks / statusline / 上下文余量监控** | ❌ 对 skill 作者不开放（Phase 01 调研） | 不可用 → 用「子代理干净上下文 + 产物落盘 + 门禁检查」替代 |
| 14 | **自定义 agent 定义文件 / 多命令命名空间** | ❌ 无自定义 agent 类型文件、无 `/gsd-*` 多命令命名空间（Phase 01 调研） | 不可用 → 角色 prompt 模板 + 单 skill 内路由表 |
| 15 | **Agent Team / 跨会话消息** | `TeamCreate` / `SendMessage` 等存在于工具面 | 本 skill 不需要多 agent 协作协议；`SendMessage` 属于多代理/多端会话协作面（未实测）→ 不用 |
| 16 | **其他连接器与多模态生成** | 腾讯文档 / 表格 / 微信支付 / 生图 / 视频等工具存在（工具面 + 系统提示） | 与核心循环无关 → 不用（可选扩展由用户另行驱动） |

## 2. 适配结论矩阵（用 / 降级 / 不用）

| 组件 | 结论 | min | standard | full | 适配方式 / 降级说明 |
|---|---|---|---|---|---|
| Skill 机制 | **用** | ✅ 单文件 | ✅ 全套 | ✅ 全套 | 三个独立 skill 目录；description 明确区分档位与触发词；`.planning/` 产物跨档兼容 |
| Agent 子代理 | **用** | — 不强制（可选，一句话提示） | ✅ 场景表（Planner / Executor / Verifier / Researcher） | ✅ 全员（新增 PlanChecker / Auditor；wave 并行；后台 + TaskOutput） | 角色靠 `references/subagents.md` 自包含 prompt；子代理不写 `.planning/`，主会话落盘 |
| AskUserQuestion | **用** | ✅ 逐条确认（简化：一次 1 条即可） | ✅ 初始化 ≤3 问 + discuss 1–3 决策 + UAT 逐条（1 问=1 条，≤2/次） | 同 standard，且覆盖感知（只问 `human` 项/失败项） | 多轮分次问；`header` ≤12 字；补充走 Other |
| 文件与搜索 | **用** | ✅ | ✅ | ✅ | 全部读写 `.planning/` 与项目文件 |
| Bash / Node 脚本 | **用（可降级）** | ❌ 不用（无脚本） | ✅ `init-check` / `state-check` / `next` | ✅ 上述 + `config-check` / `coverage` / `verify-collect` / `audit` / `health` / `milestone-close` | 零依赖 Node（内置模块），Node 18+；无 Node → 按文档人工核对，不阻塞流程 |
| WebFetch / WebSearch | **用（按需）** | — | 可选（plan 的轻量调研） | ✅ RESEARCH 阶段必用（除非 `config.research: "off"`） | Researcher 子代理查证带来源；查不到写「未知」 |
| automation_update | **不用（仅记录）** | — | — | 可选建议：定时跑 `health`/`audit` | 核心循环不依赖；不自动创建（外部动作需用户明示） |
| Memory / 项目日志 | **降级（辅助）** | — | 收尾建议：向 `.workbuddy/memory/YYYY-MM-DD.md` 追加一条进展 | 同左，并写入 `SKILL.md` 收尾清单 | `.planning/` 是唯一权威状态；Memory 只做背景，不做证据 |
| present_files / show_widget | **降级（可选）** | — | 可选：用 `show_widget` 展示路线图/验收表 | 可选：`health`/`verify` 摘要可用 `show_widget` 呈现 | 不产生状态，不强制；默认文本汇报 |
| GitHub 连接器 / gh | **用（ship）** | ❌ 不涉及 | 可选 Ship 指引（git / `gh` 命令示例，不自动执行） | Ship 增强：检测 `git status`、给分支/PR body 模板，可用 GitHub 连接器建 PR（用户确认后） | 不自动 commit / push |
| Task 管理工具 | **降级（内部可选）** | — | — | 多任务执行时可用 `TaskCreate/Update` 跟踪 | 不进 `.planning/` 产物，仅执行期辅助；状态仍落 STATE/SUMMARY |
| 项目级 skill / 插件打包 | **不用** | — | — | — | 本里程碑只做用户级目录安装；插件留待以后 |
| hooks / statusline / 上下文监控 | **不用（不可用）** | — | — | — | 替代：薄编排 + 子代理干净上下文 + 阶段产物落盘 + 门禁（计划自检 / UAT） |
| 自定义 agent 定义 / 多命令命名空间 | **不用（不可用）** | — | — | — | 替代：角色 prompt 模板 + 单 skill 内路由表 |
| Agent Team / SendMessage | **不用** | — | — | — | 单主会话 + 一次性子代理足够；避免多代理协调复杂度 |
| 其他连接器 / 多模态 | **不用** | — | — | — | 与工作流核心无关，不纳入 skill 行为 |

统计（16 行、无重叠）：**用类 7**（用 4：Skill / Agent / AskUserQuestion / 文件与搜索；用（可降级）1：Bash/Node 脚本；用（按需）1：WebFetch/WebSearch；用（ship）1：GitHub 连接器）、**降级 3**（Memory、present_files/show_widget、Task 管理）、**不用 6**（平台不可用 2：hooks/statusline、自定义 agent 定义与多命令空间；刻意不用 / 仅记录 4：automation_update、项目级 skill 与插件、Agent Team、其他连接器与多模态）。

## 3. 对三档规格的影响

1. **min 必须零依赖**：无脚本、无 references / templates，全部流程与最小字段约定内嵌 `SKILL.md`；不强制子代理 → 档位规模最小、任何环境可跑。
2. **standard 沿用 0.2.0 的 17 文件结构**，只做更名与说明；脚本三命令不扩张 → 保证「已验证的稳定档」。
3. **full 的所有增强都必须可在纯文件 + 零依赖脚本 + `general-purpose` 子代理上实现**：不能假设 hooks / 自定义 agent 类型 / 多命令空间。
4. **脚本命令遵循同一退出码约定**（0 通过 / 1 发现问题 / 2 用法或环境错误），`--root`、`--json`、`--help` 一致，便于 tests/smoke.mjs 统一断言。
5. **UAT 规则三档一致地保持「1 问 = 1 条验收项」**（min 简化为一次 1 条），这是 Phase 03 后实测教训（合并问句无法单条否决），不能因为 min 档而被简化掉。
6. **full 的覆盖感知需要 VERIFICATION 增列「方式（auto / human）」**，由 `verify-collect` 读取并只把 human / 非 pass 项交用户确认。
7. **config.json 缺省即默认**（对标原版第 4 条原则）：文件不存在 = 全部默认值，`config-check` 对缺失文件给 info 而非 error；未知键给 warning（向前兼容）。
8. **GitHub / automation / show_widget / Memory 不进入核心门禁**，只在 full 的 Ship 与收尾说明里作为可选辅助，避免 skill 依赖外部状态。
9. **三档共用 `.planning/` 约定**：同一根四件套 + 相同阶段命名 + 相同 STATE 字段（full 多一个 `milestone` 步骤、standard/full 多可选文件），因此 min 项目可无缝升 standard / full，反向也成立（full 产物对 min 只多不少，min 不读即可）。

## 4. 遗留未知

- 项目级 skill 目录（`{workspace}/.workbuddy/skills/`）与插件分发未实测 → 本里程碑不做，不写进三档规格。
- `Agent` 后台 + `resume` 的实际并发上限未实测 → full 规格写「可按需后台」，不作为必须项。
- `.workbuddy/memory` 日志与 `MEMORY.md` 的运行时注入规则（除系统说明外）未深入实测 → 只作为「收尾建议」，不作门禁。
