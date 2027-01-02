---
name: gsd-standard
description: "GSD 标准工作流（WorkBuddy 适配标准版 gsd-standard）：初始化 → 讨论 → 计划 → 执行 → 验收（可选 Ship），核心循环 + 子代理默认开 + UAT 逐条确认 + 校验脚本三命令（init-check / state-check / next），用 .planning/ 文件跨会话记状态。用户说 gsd-standard、只说「gsd」或「按 GSD 流程」时默认用本档；明确说 gsd-min 或 gsd-full 时改用对应档。普通问答和日常编码任务不要调用。用户显式 @ 本技能或点选本技能时必须走本 skill：先调用 Skill 工具加载，再按流程执行。"
description_zh: "GSD 标准工作流（WorkBuddy 适配标准版 gsd-standard）：初始化 → 讨论 → 计划 → 执行 → 验收（可选 Ship），核心循环 + 子代理默认开 + UAT 逐条确认 + 校验脚本三命令（init-check / state-check / next），用 .planning/ 文件跨会话记状态。用户说 gsd-standard、只说「gsd」或「按 GSD 流程」时默认用本档；明确说 gsd-min 或 gsd-full 时改用对应档。普通问答和日常编码任务不要调用。用户显式 @ 本技能或点选本技能时必须走本 skill：先调用 Skill 工具加载，再按流程执行。"
description_en: "GSD standard workflow adapted for WorkBuddy (skill 'gsd-standard'): init -> discuss -> plan -> execute -> verify (+ optional ship) with .planning/ files for cross-session state; core loop + subagents on by default + item-by-item UAT + three validation script commands (init-check / state-check / next). Use this tier by default when the user says 'gsd-standard' or just 'gsd' / 'the GSD flow'; use gsd-min or gsd-full only when the user explicitly names that tier. Never auto-trigger on ordinary Q&A or daily coding tasks. When the user explicitly @-mentions or selects this skill, you MUST use it: first call the Skill tool to load it, then follow this workflow."
version: 1.1.3
display_name: "GSD Standard"
display_name_en: "GSD Standard"
visibility: "public"
---

# GSD（WorkBuddy 适配版）

> 三档体系：`gsd-min` 更轻（单文件、无脚本）/ 本档 `gsd-standard`（核心循环 + 子代理 + 校验脚本）/ `gsd-full` 更全（质量门禁 + 里程碑）；三档共用 `.planning/` 约定，按需选档。

把 GSD 核心循环落到 WorkBuddy：**初始化 → Discuss → Plan → Execute → Verify**（Ship 可选）。状态全部在项目根目录 `.planning/`，换会话可恢复。

> **显式触发硬规则**：收到用户 `@skill` 引用或显式点选本技能（含点名本档 / 说 gsd）时，第一步必须先调用 `Skill` 工具加载本技能，再跑状态检测（运行 `node <skill目录>/scripts/gsd.mjs next --root <项目根>` 或读 `STATE.md`）并按本流程落盘；不得用 `Read` 读 SKILL.md 代替，不得只凭旧上下文直接回答或只口头分析。

本 skill 的全部资源都在本目录下，按需读取：

| 资源 | 用途 |
|---|---|
| `references/loop.md` | 每步的输入/产出/门禁/失败回退 + Ship 操作指引 |
| `references/subagents.md` | 子代理默认场景表、例外规则、4 个角色 prompt 模板 |
| `references/state-and-files.md` | `.planning/` 目录结构、字段约定、脚本用法 |
| `references/recovery.md` | 暂停 / 继续 / 换会话恢复、常见故障 |
| `references/caveman.md` | 内置 caveman 文风规范（默认启用、无需外部 skill；提问与汇报文案） |
| `templates/` | 10 个产物模板（根四件套 + CONTEXT / RESEARCH / PLAN / SUMMARY / VERIFICATION / UAT） |
| `scripts/gsd.mjs` | 校验脚本：`init-check` / `state-check` / `next` |

## 核心原则

1. **产物先落盘**：每一步的结论写进 `.planning/`，不依赖聊天记录。
2. **薄编排、重活交子代理**：主会话只做加载上下文、派发、收结果、写状态；重活按 `subagents.md` 场景表派给干净上下文的子代理。
3. **先问再做**：只问真正影响实现的决策（1～3 个），能读代码 / 文档查清的不问。
4. **门禁在前**：计划自检不过不执行；验收没逐条确认不算完成。
5. **诚实汇报**：没验证的不写通过，失败项如实记录。
6. **面向用户的状态 / 结论汇报同样先给结论、一句一义**。

## 流程路由

进入 skill 后先做状态检测（或运行 `node <skill目录>/scripts/gsd.mjs next --root <项目根>`）：

| 现状 | 动作 |
|---|---|
| 项目根无 `.planning/` | **初始化**：读项目现状 → 问 ≤3 个关键问题 → 写 `PROJECT.md` / `REQUIREMENTS.md` / `ROADMAP.md` / `STATE.md` → 展示路线图等用户确认 → 进入 Phase 01 |
| 有 `.planning/`，用户说继续 / 恢复 | 读 `STATE.md` + `ROADMAP.md` → 核对磁盘产物 → 按当前步骤继续（详见 `references/recovery.md`） |
| 有 `.planning/`，在某个步骤中 | 按下表进入对应步骤 |
| 用户说暂停 | 把交接信息写进 `STATE.md`（当前步骤、下一步、未决问题、进行中任务） |

| 当前步骤（STATE.md） | 执行内容（先读 `references/loop.md` 对应小节） |
|---|---|
| `discuss` | 只问影响实现的决策 → 写 `XX-CONTEXT.md` → `STATE` 置 `plan` |
| `plan` | 可选轻量 RESEARCH → 拆任务写 `XX-01-PLAN.md` → 判定执行方式（默认派子代理）→ 过 6 条计划自检 → `STATE` 置 `execute` |
| `execute` | 按 PLAN 的「执行方式」执行（可并行 / 大任务派子代理，例外写理由）→ 写 `XX-01-SUMMARY.md` → `STATE` 置 `verify` |
| `verify` | 默认派 Verifier 子代理写 `XX-VERIFICATION.md` 自检 → 用 `AskUserQuestion` 逐条验收：**1 问 = 1 条验收项，一次最多 2 问，禁止合并** → 写 `XX-UAT.md`；全过则更新 `ROADMAP.md` 并进入下一阶段，否则回 Plan / Execute 修 |
| `ship` | 可选：按 `loop.md` 的 Ship 指引给出 git / PR 建议（不自动执行、无归档步骤——归档属 full 档 milestone 能力） |
| `done` | 全部阶段完成：纯状态查询（问进度 / 总结）直接总结现状；用户提新需求 / 新问题 → 视作新阶段：建 `phases/XX-<slug>/` 阶段目录、`ROADMAP.md` 加一行、`REQUIREMENTS.md` 补条目、`STATE.md` 置 `discuss` 并落盘，再进 discuss（纯状态查询可附 Ship 指引或总结） |

## 脚本（校验三件套）

```bash
node <skill目录>/scripts/gsd.mjs init-check  [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs state-check [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs next        [--root <项目根>] [--json]
```

`<skill目录>` 指本 skill 的安装目录（如 `~/.workbuddy/skills/gsd-standard`）或仓库源码目录（`skill/gsd-standard`）；也可先 `cd` 到 skill 目录再执行相对路径命令。

- 退出码：`0` 通过；`1` 校验发现问题（输出问题列表）；`2` 用法 / 环境错误（如没有 `.planning/`）。
- 步骤开始与收尾各跑一次（如 `state-check`、`next`）；脚本不可用（无 Node）时按 `state-and-files.md` 的字段清单人工检查，不要卡住流程。

## 各步必读

- 任一阶段开始前：`references/loop.md` 对应小节 + 当前阶段的 `XX-CONTEXT.md`
- 要开子代理前：`references/subagents.md`
- 写 / 改 `.planning/` 任何文件前：`references/state-and-files.md`
- 恢复 / 异常：`references/recovery.md`

## 执行纪律

- 不擅自 `git commit` / `git push`（除非用户要求或项目约定，或用户接受了 Ship 指引）
- 任务按依赖顺序做；遇到阻塞（缺依赖、需求冲突）立刻停下说明，不硬编
- 不重写已有文件里无关内容，只改需要改的部分
- 验收项逐条对应，不合并、不概括
- **子代理默认开**：PLAN 的「执行方式」必须判定并写理由；阶段 verify 自检默认派 Verifier 子代理；不派的例外要写进产物（规则见 `references/subagents.md`）
- **UAT 粒度**：一个 `AskUserQuestion` 问题只对应一条验收项，一次最多问 2 条，多条分轮；禁止把多条验收项合成一句「是否验收通过」
- **子代理防卡**：子代理跑命令必须显式超时（`timeout` 参数，建议单条 ≤180000ms、默认 120000ms），不无限等；不得用 `run_in_background: true` 起普通验证命令后再 `TaskOutput block: true` 长等（界面会停在「正在确认 `<task_id>` 的状态」）；只有服务 / 常驻进程才后台，用 `TaskOutput block: false` 短轮询（单次 ≤30 秒）且有界后停掉；命令超时、进程挂住、后台任务不返回 → 立刻停止（杀进程 / `TaskStop`），写进输出的「问题」并附最后一条命令与最后输出，不重试空等、不改超时再来一轮；主会话侧：子代理 ≥3 分钟无新进展（无新文件改动 / 新输出）或界面停在「正在确认 `<task_id>` 的状态」→ 按卡住处理：① 看最后一条动作定位卡在哪条命令 ② 停掉后台任务（`TaskStop` 或按 `task_id` 终止）③ 收窄任务重派（同一卡住任务重派 ≤1 次）或主会话接手 ④ 记入 `SUMMARY` / `STATE`。此条限子代理内部命令（主会话派 Agent 的后台用法照旧）。细则见 `references/subagents.md`「子代理命令守则（防卡住）」「卡住判定与处置（主会话）」
- **并行提速（平衡）**：只在真省墙钟且文件不重叠时并行，不为并行硬拆，不新增用户往返。拆细整波并发：按「文件不重叠」拆细，单任务 ≤3 文件；同一依赖层同一条消息一次全部发出（整波并发），并行派发数建议 2~4 个，计划阶段把依赖排成 ≤3 波；自检并行：核查维度 ≥2 或验收项 ≥3 时按「验收标准 / CONTEXT 决策 / REQUIREMENTS 覆盖」拆 2~3 个并行只读 Verifier，同一条消息一次派发，每个只查自己维度、返回同一表格结构，主会话合并去重写一份 `XX-VERIFICATION.md`，单一维度的小阶段仍派 1 个 Verifier；调研前置：阶段有外部未知时，进 discuss 先并行派 Researcher（可 `run_in_background: true`），与用户答决策同时进行，无未知不派。细则见 `references/subagents.md` 与 `references/loop.md`
- **内置 caveman 文风**：提问与面向用户的汇报默认先给结论、一句一义、payload 逐字照抄，细则见 `references/caveman.md`
- **连续跑完一个循环**：一个阶段循环（discuss → plan → execute → verify）内一路跑到底，不在步骤之间停下问「要不要继续」；只有门禁要用户拍板时才停（初始化路线图确认、discuss 的关键决策、plan 复核轮数用尽 / 阻塞 / 需求冲突、verify 的 UAT、Ship 确认）。要问就用 `AskUserQuestion`，问完接着跑，不结束回合等用户说继续；UAT 全过并更新 `ROADMAP.md` / `STATE.md` 才算循环结束，再停下汇报（可建议 `/clear`）。
- **阶段收尾建议清上下文**：每阶段 verify 全过收尾时，主动建议用户 `/clear` 或新开会话，新会话说「gsd-standard 继续」即可接着上一步做（STATE 十几秒接上）；主会话历史越厚，每请求的上下文开销越大，不要在一个会话里连跑多个阶段
- 默认中文输出；文件名与字段名沿用本 skill 约定，不改名
