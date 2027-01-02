---
name: gsd-full
description: "GSD 全量版（WorkBuddy 适配全量档）：初始化 → 讨论 → 计划 → 执行 → 验收 →（可选 Ship）→ 里程碑收尾，核心循环 + 子代理全员（Researcher / Planner / PlanChecker / Executor / Verifier / Auditor）+ RESEARCH 门禁 + PlanChecker 复核写 VALIDATION + wave 并行执行 + 覆盖感知验收 + config.json 9 键 + 里程碑归档（MILESTONES.md / archive）+ 10 命令校验脚本（init-check / state-check / next / config-check / coverage / verify-collect / verify-fingerprint / audit / health / milestone-close），用 .planning/ 文件跨会话记状态。仅当用户明确说 gsd-full /「GSD 全量流程」时使用；用户说 gsd-min 或「极简 GSD」时用极简档，说 gsd-standard /「GSD 标准流程」/ 只说「gsd」时用标准档。普通问答和日常编码任务不要调用。用户显式 @ 本技能或点选本技能时必须走本 skill：先调用 Skill 工具加载，再按流程执行。"
description_zh: "GSD 全量版（WorkBuddy 适配全量档）：初始化 → 讨论 → 计划 → 执行 → 验收 →（可选 Ship）→ 里程碑收尾，核心循环 + 子代理全员（Researcher / Planner / PlanChecker / Executor / Verifier / Auditor）+ RESEARCH 门禁 + PlanChecker 复核写 VALIDATION + wave 并行执行 + 覆盖感知验收 + config.json 9 键 + 里程碑归档（MILESTONES.md / archive）+ 10 命令校验脚本（init-check / state-check / next / config-check / coverage / verify-collect / verify-fingerprint / audit / health / milestone-close），用 .planning/ 文件跨会话记状态。仅当用户明确说 gsd-full /「GSD 全量流程」时使用；用户说 gsd-min 或「极简 GSD」时用极简档，说 gsd-standard /「GSD 标准流程」/ 只说「gsd」时用标准档。普通问答和日常编码任务不要调用。用户显式 @ 本技能或点选本技能时必须走本 skill：先调用 Skill 工具加载，再按流程执行。"
description_en: "GSD full workflow adapted for WorkBuddy: init -> discuss -> plan -> execute -> verify -> (optional) ship -> milestone close; core loop + all six subagent roles (Researcher / Planner / PlanChecker / Executor / Verifier / Auditor) + RESEARCH gate + PlanChecker review writing VALIDATION + wave-parallel execution + coverage-aware acceptance + config.json (9 keys) + milestone archiving (MILESTONES.md / archive) + ten validation script commands (init-check / state-check / next / config-check / coverage / verify-collect / verify-fingerprint / audit / health / milestone-close), with .planning/ files for cross-session state. Use ONLY when the user explicitly says gsd-full / 'GSD full flow'; if the user says gsd-min / 'minimal GSD' use the minimal tier, and if they say gsd-standard / 'GSD standard flow' / just 'gsd' use the standard tier. Never auto-trigger on ordinary Q&A or daily coding tasks. When the user explicitly @-mentions or selects this skill, you MUST use it: first call the Skill tool to load it, then follow this workflow."
version: 1.1.3
display_name: "GSD Full"
display_name_en: "GSD Full"
visibility: "public"
---

# GSD Full（全量 GSD）

> 三档体系：`gsd-min` 极简（单文件、无脚本）/ `gsd-standard` 标准（核心循环 + 子代理 + 3 命令脚本）/ **本档 `gsd-full`** 全量（质量门禁 + config + 里程碑）；三档共用 `.planning/` 约定，可换档继续。

把 GSD 核心循环配上质量门禁落到 WorkBuddy：**初始化 → Discuss → Plan → Execute → Verify**（Ship 可选）→ **Milestone**。状态全部在项目根目录 `.planning/`，换会话可恢复。

> **显式触发硬规则**：收到用户 `@skill` 引用或显式点选本技能（含点名本档 / 说 gsd）时，第一步必须先调用 `Skill` 工具加载本技能，再跑状态检测（运行 `node <skill目录>/scripts/gsd.mjs next --root <项目根>` 或读 `STATE.md`）并按本流程落盘；不得用 `Read` 读 SKILL.md 代替，不得只凭旧上下文直接回答或只口头分析。

本 skill 的全部资源都在本目录下，按需读取：

| 资源 | 用途 |
|---|---|
| `references/loop.md` | 各步执行手册（输入 / 动作 / 产物 / 门禁 / 失败回退，含 ship 增强、milestone、10 条计划自检、UAT 规则） |
| `references/subagents.md` | 6 角色 prompt 模板（Researcher / Planner / PlanChecker / Executor / Verifier / Auditor）+ 场景表 + wave / 后台规则 |
| `references/state-and-files.md` | `.planning/` 目录结构、字段约定、命名、config 摘要、命令与退出码 |
| `references/config.md` | `config.json` 9 键：类型、默认值、枚举、缺省即默认规则、`config-check` 用法 |
| `references/components.md` | WorkBuddy 全组件适配矩阵（用 / 降级 / 不用 + 三档）与组件使用位置索引 |
| `references/recovery.md` | 暂停 / 继续 / 换会话、`milestone` 中途恢复、常见故障、阶段作废（非破坏性）、档位切换注意 |
| `references/caveman.md` | 内置 caveman 文风规范（默认启用、无需外部 skill；提问与汇报文案） |
| `templates/` | 14 个模板：根四件套（`PROJECT.md` / `REQUIREMENTS.md` / `ROADMAP.md` / `STATE.md`）+ 阶段 8 个（`CONTEXT.md` / `RESEARCH.md` / `PLAN.md` / `VALIDATION.md` / `SUMMARY.md` / `VERIFICATION.md` / `UAT.md` / `UI-SPEC.md`）+ `config.json` + `MILESTONES.md` |
| `scripts/gsd.mjs` | 10 命令校验脚本（见下表），零依赖（仅 `node:fs` / `node:path` / `node:crypto`） |

## 核心原则

1. **产物先落盘**：每一步的结论写进 `.planning/`，不依赖聊天记录。
2. **薄编排 + 子代理默认开**：主会话只做加载上下文、派发、收结果、写状态；Researcher / Planner / PlanChecker / Executor / Verifier / Auditor 按 `subagents.md` 场景表派给干净上下文的子代理，子代理不写 `.planning/`。
3. **先问再做**：只问真正影响实现的决策（1～3 个），能读代码 / 文档查清的不问。
4. **质量门禁前置**：`RESEARCH → PlanChecker → Verifier → audit`，上一道不过不进下一道；计划 10 条自检不过不执行。
5. **覆盖感知验收 + 诚实汇报**：UAT 只问人该拍板的项（`human` 或非 pass），但仍逐条确认；没验证的不写通过，失败与未完成项如实记录。

## 流程路由

进入 skill 后先做状态检测（或运行 `node <skill目录>/scripts/gsd.mjs next --root <项目根>`）：

| 现状 | 动作 |
|---|---|
| 项目根无 `.planning/` | **初始化**：读项目现状 → 问 ≤3 个关键问题 → 写根四件套（`PROJECT.md` / `REQUIREMENTS.md` / `ROADMAP.md` / `STATE.md`）→ 若存在 `.planning/config.json` 一并读取（**缺失 = 全部默认值**）→ 展示路线图等用户确认 → 进入 Phase 01 |
| 有 `.planning/`，用户说继续 / 恢复 | 读 `STATE.md` + `ROADMAP.md` + `config.json`（若有）→ 核对磁盘产物 → 按当前步骤继续（详见 `references/recovery.md`） |
| 有 `.planning/`，在某个步骤中 | 按下表进入对应步骤 |
| 用户说暂停 | 把交接信息写进 `STATE.md`（当前步骤、下一步、未决问题、进行中任务 / wave） |

STATE 步骤枚举：`discuss | plan | execute | verify | ship | milestone | done`。

| 步骤（STATE.md） | 动作 | 产物 | 门禁 |
|---|---|---|---|
| `discuss` | 1–3 个影响实现的决策；当 `config.ui_phase: true` 或 CONTEXT 判定本阶段含界面 / 交互工作时，必须写 `XX-UI-SPEC.md`，否则不要求 | `XX-CONTEXT.md`、（`XX-UI-SPEC.md`） | 每条决策有选择 + 理由；非目标写清；UI 阶段须有 UI-SPEC |
| `plan` | ① `config.research != "off"` → 派 **Researcher** 写 `XX-RESEARCH.md`（事实带来源）；`off` → 在 PLAN 注明。② **Planner** 子代理出 `XX-01-PLAN.md` 草案。③ **10 条自检**（6 基础 + 需求覆盖矩阵逐条映射 REQ-ID / CONTEXT 决策逐条映射任务 / 风险与回滚 / 验证策略 auto-human 分离）。④ `plan_check: true` 时派 **PlanChecker** 复核并写 `XX-VALIDATION.md`，最多 `plan_check_rounds` 轮；用尽仍 fail → 停下列问题，不进 execute | `XX-RESEARCH.md`、`XX-01-PLAN.md`、`XX-VALIDATION.md` | 10 条自检全过 + VALIDATION 结论 pass（或 `plan_check=false` 并在 PLAN 写明） |
| `execute` | 依赖分层成 **wave**；`wave_parallel: true` 且同波 ≥2 任务 → 同消息并行派多个 **Executor**（长任务可 `run_in_background` + `TaskOutput`）；`subagents: false` → 主会话做并在 SUMMARY 写例外；不自动 commit（`commit: "suggest"` 时给建议 message） | `XX-01-SUMMARY.md`（每 plan 一份；记 wave / 子代理 / 改动 / 验收 / 遗留） | 每任务按验收方式实测通过 |
| `verify` | 派 **Verifier**（只读、干净上下文）写 `XX-VERIFICATION.md`（列：核查项 / 类型 / 方式 auto 或 human / 结果 / 证据）；跑 `verify-collect` 取待确认清单；`uat_mode: "coverage-aware"` → 只把 `方式=human` 或 `结果!=pass` 的项交用户；`all` → 全部验收项；UAT 仍 **1 问 = 1 条**、一次 ≤2 条 | `XX-VERIFICATION.md`、`XX-UAT.md` | 所有核查项 pass；UAT 无 fail；否则回 Plan / Execute |
| `ship`（可选） | 检查 `git status --short` / `git diff --stat`，核对与 SUMMARY 一致；给分支名、commit message、PR 标题 / 正文模板；`gh` 可用时给 `gh pr create` 示例（或用 GitHub 连接器建 PR），**用户确认后才执行**；完成后有下一阶段 → `discuss`，否则 → `milestone` | 建议文本（可记入 SUMMARY / UAT 备注） | 用户确认 |
| `milestone` | ① 派 **Auditor**（可选，语义审计；至少运行 `audit`）；② `audit` 无 problems；③ `milestone-close` 写 `MILESTONES.md`（`config.archive_on_milestone_close: true` 时自动归档，等价 `--archive`；用户要求归档也可显式加 `--archive`，归档 `phases/` → `archive/milestone-<日期或版本>/`（`--version <X.Y|X.Y.Z>` 可版本化；未决项默认拦截、`--allow-open-items` 放行）；归档后 `audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next` 仍同时扫描 `archive/`）；④ 更新 STATE → `done`（或开新里程碑 `discuss`） | `MILESTONES.md`（+ 归档目录） | `audit` exit 0；`milestone-close` exit 0 |
| `done` | 全部阶段完成：纯状态查询（问进度 / 总结）直接总结现状；用户提新需求 / 新问题 → 视作新阶段：建 `phases/XX-<slug>/` 阶段目录、`ROADMAP.md` 加一行、`REQUIREMENTS.md` 补条目、`STATE.md` 置 `discuss` 并落盘，再进 discuss（纯状态查询可附最终 Ship 指引或 `health` 概览） | — | — |

## full 专属门禁摘要

1. **RESEARCH 门禁**：`config.research != "off"`（默认 `auto`）时，plan 前必须有 `XX-RESEARCH.md`，事实带来源，查不到写「未知」；设为 `off` 时须在 PLAN 里注明「无需调研」。
2. **PlanChecker + VALIDATION**：`plan_check: true`（默认）时 Planner 草案须经 PlanChecker 复核，结论写 `XX-VALIDATION.md`（轮次 / 复核人 / 检查项 / 问题 / 修订 / 结论），最多 `plan_check_rounds` 轮（默认 2，0 = 仅 1 次）；用尽仍 fail → 停下向用户列问题，不进 execute。
3. **wave 并行**：execute 按依赖分层成 wave，`wave_parallel: true`（默认）且同波 ≥2 任务时，同一条消息并行派多个 Executor；长任务用后台 + `TaskOutput` 取回；SUMMARY 记录每个 wave 的任务与结果。
4. **覆盖感知 UAT**：`verify` 用 `verify-collect` 筛出 `方式=human` 或 `结果!=pass` 的项才交用户（`uat_mode: "coverage-aware"`，默认）；`uat_mode: "all"` 则全部验收项都问。粒度不变：**1 问 = 1 条**验收项、一次最多 2 条、多条分轮，禁止合并成「是否验收通过」。提问与面向用户的汇报用内置 caveman 文风：一句说清确认什么再问「通过吗？」，不堆命令、配置键与内部黑话（细则见 `references/caveman.md`，默认启用、无需外部 skill）
5. **audit + milestone-close**：里程碑收尾必须 `audit` exit 0（一致性审计无 problems）且 `milestone-close` exit 0；后者追加 `MILESTONES.md` 一节，未决项默认拦截、`--allow-open-items` 放行；`--archive`（或 `config.archive_on_milestone_close: true` 自动归档）把 `phases/` 移到 `archive/milestone-<YYYY-MM-DD>/`，`--version <X.Y|X.Y.Z>` 版本化归档目录（归档排除哨兵目录），`--dry-run` 只报告不写盘。

## config 摘要（`.planning/config.json`，可选；缺省即默认）

| 键 | 默认 | 作用 |
|---|---|---|
| `research` | `"auto"` | plan 前是否强制 RESEARCH 产物（`"off"` 则跳过并在 PLAN 注明） |
| `plan_check` | `true` | 是否派 PlanChecker 复核并写 VALIDATION |
| `plan_check_rounds` | `2` | PlanChecker 最多复核轮数（0–5，0 = 仅 1 次） |
| `subagents` | `true` | 是否默认派子代理（`false` = 主会话做，SUMMARY 记例外） |
| `wave_parallel` | `true` | execute 是否按 wave 并行派 Executor |
| `uat_mode` | `"coverage-aware"` | UAT 只问 human / 非 pass 项，还是全部问（`"all"`） |
| `commit` | `"suggest"` | 是否在 SUMMARY 给 commit message 建议（`"never"` = 不提） |
| `archive_on_milestone_close` | `false` | `true` = `milestone-close` 自动归档（等价 `--archive`） |
| `ui_phase` | `false` | 为 `true` 时 discuss 必须产出 `XX-UI-SPEC.md`；`false` 且无界面工作时不要求 |

文件缺失 = 全部默认值；未知键 → warning（向前兼容）；类型 / 枚举 / 范围错 → problem（exit 1）。完整表格与规则见 `references/config.md`，自检用 `node <skill目录>/scripts/gsd.mjs config-check`。

## 脚本（10 命令）

| 命令 | 作用 |
|---|---|
| `init-check` | 根四件套与 ROADMAP / REQUIREMENTS 校验；`config.json` 存在时一并校验（问题计入 problems） |
| `state-check` | STATE 必填字段 / 步骤枚举（含 `milestone`）/ 阶段目录校验 |
| `next` | 当前步骤 + 缺失产物 + 下一步建议（full 文案：plan 提 RESEARCH / PlanChecker / VALIDATION，verify 提 verify-collect 与覆盖感知，milestone 提 milestone-close，done 提 health / 新里程碑） |
| `config-check` | 校验 `.planning/config.json`：缺失 → exit 0（提示使用默认值）；未知键 → warning；非法值 → exit 1 |
| `coverage` | 需求闭环追踪：REQUIREMENTS 每行是否在 `*-PLAN.md`（计划）、`*-VERIFICATION.md` / `*-UAT.md`（验证）被引用 |
| `verify-collect` | 从当前阶段的 `XX-VERIFICATION.md`（`phases/` 或 `archive/`）收集待用户确认项：默认 `方式=human` 或 `结果!=pass`，`config.uat_mode=all` 时列出全部核查项；输出编号清单（含 1 问 = 1 条提醒） |
| `verify-fingerprint` | 为当前阶段生成可粘贴的 VERIFICATION 指纹行（覆盖全部 SUMMARY 与其「改动文件」）；Verifier 结束时粘贴，供 `audit` stale 重查 |
| `audit` | 一致性审计（只读）：根文件 / STATE / 已完成阶段的 CONTEXT、PLAN、SUMMARY、UAT 齐备性 / 需求闭环 / ROADMAP 与阶段目录对齐；缺 `XX-VERIFICATION.md` 只 warning（UAT 仍必需）；同时扫 `phases/` 与 `archive/` |
| `health` | 只读概览：当前阶段与步骤、各阶段产物完成矩阵、需求统计、config 摘要、`MILESTONES.md` 记录数 |
| `milestone-close` | 里程碑收尾：校验所有阶段=完成、所有需求∈{完成, 取消} → 追加 `MILESTONES.md` 一节；`--archive` 归档 `phases/`；`--version <X.Y|X.Y.Z>` 版本化归档；未决项默认拦截、`--allow-open-items` 放行；`--dry-run` 只报告 |

```bash
node <skill目录>/scripts/gsd.mjs init-check      [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs state-check     [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs next            [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs config-check    [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs coverage        [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs verify-collect  [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs verify-fingerprint [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs audit           [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs health          [--root <项目根>] [--json]
node <skill目录>/scripts/gsd.mjs milestone-close [--root <项目根>] [--json] [--archive] [--version <X.Y|X.Y.Z>] [--allow-open-items] [--dry-run]
```

`<skill目录>` 指本 skill 的安装目录（如 `~/.workbuddy/skills/gsd-full`）或仓库源码目录（`skill/gsd-full`）；也可先 `cd` 到 skill 目录再执行相对路径命令。

- 通用参数：`--root <dir>`（默认当前目录）、`--json`（机器可读）、`--help`（帮助，exit 0）；未知命令 → exit 2。
- 退出码：`0` 通过 / 可用；`1` 校验发现问题（输出问题列表）；`2` 用法或环境错误（如没有 `.planning/`）。
- 输出前缀 `[gsd <command>]`；零依赖（仅 `node:fs` / `node:path`），Node 18+。步骤开始与收尾各跑一次（如 `state-check`、`next`）；里程碑收尾必须 `audit` + `milestone-close`；脚本不可用（无 Node）时按 `state-and-files.md` 的字段清单人工检查，不要卡住流程。

## 按需加载（最小上下文原则）

SKILL.md 自含常规流程（流程路由表 / 门禁摘要 / config 摘要 / 命令表），常规步骤**不读 references**。仅在命中下表情况时按需加载，且只读需要的小节：

| 触发情况 | 读什么 |
|---|---|
| 首次派某角色子代理 | `references/subagents.md` 对应角色模板小节（同会话同角色不重读） |
| 首次写某类 `.planning/` 产物 | `templates/` 对应模板（同类型不重读） |
| 恢复 / 换会话 / 中断故障 | `references/recovery.md` 对应小节 |
| config 键细节 / 校验报错排查 | `references/config.md` |
| 组件能力边界（后台任务、连接器等） | `references/components.md` |
| verify 首次做 UAT 提问 | `references/caveman.md` |
| SKILL.md 步骤表不够细（失败回退 / Ship 增强 / milestone 细节） | `references/loop.md` 对应小节 |

**纪律：同一会话不重复读已读过的文件**。上下文基数每 1k tokens 会乘以会话内全部请求数，按需加载是三档最大的 token 杠杆（依据见仓库 `.planning/phases/09-token-optimization/09-BASELINE.md`）。

## 执行纪律

- 不擅自 `git commit` / `git push`；Ship 只给指引并核对 git 状态，用户确认后才执行
- **子代理默认开**：`subagents: true` 时按 `subagents.md` 场景表派；不派的例外要写进产物（PLAN / SUMMARY / VERIFICATION）；子代理不写 `.planning/`，主会话落盘
- **10 条自检**：PLAN 必须过 10 条计划自检（6 基础 + 4 full）才进 execute；`plan_check: true` 时另需 `XX-VALIDATION.md` 结论 pass
- **UAT 硬粒度**：1 问 = 1 条验收项，一次最多 2 条，多条分轮；禁止把多条合成一句「是否验收通过」
- **子代理防卡**：子代理跑命令必须显式超时（`timeout` 参数，建议单条 ≤180000ms、默认 120000ms），不无限等；不得用 `run_in_background: true` 起普通验证命令后再 `TaskOutput block: true` 长等（界面会停在「正在确认 `<task_id>` 的状态」）；只有服务 / 常驻进程才后台，用 `TaskOutput block: false` 短轮询（单次 ≤30 秒）且有界后停掉；命令超时、进程挂住、后台任务不返回 → 立刻停止（杀进程 / `TaskStop`），写进输出的「问题」并附最后一条命令与最后输出，不重试空等、不改超时再来一轮；主会话侧：子代理 ≥3 分钟无新进展（无新文件改动 / 新输出）或界面停在「正在确认 `<task_id>` 的状态」→ 按卡住处理：① 看最后一条动作定位卡在哪条命令 ② 停掉后台任务（`TaskStop` 或按 `task_id` 终止）③ 收窄任务重派（同一卡住任务重派 ≤1 次）或主会话接手 ④ 记入 `SUMMARY` / `STATE`。此条限子代理内部命令（主会话派 Agent 的后台用法照旧）。细则见 `references/subagents.md`「子代理命令守则（防卡住）」「卡住判定与处置（主会话）」
- 不越界：不做阶段范围外的额外工作；不重写已有文件里无关内容，只改需要改的部分
- 任务按依赖顺序做；遇到阻塞（缺依赖、需求冲突、门禁用尽仍 fail）立刻停下说明，不硬编
- 脚本优先：`state-check` / `next` 每步首尾各跑一次；`verify-collect` 取待确认清单；`audit` + `milestone-close` 必跑；需要解析时加 `--json`
- **连续跑完一个循环**：一个阶段循环（discuss → plan → execute → verify）内一路跑到底，不在步骤之间停下问「要不要继续」；只有门禁要用户拍板时才停（初始化路线图确认、discuss 的关键决策、plan 复核轮数用尽 / 阻塞 / 需求冲突、verify 的 UAT、Ship 确认）。要问就用 `AskUserQuestion`，问完接着跑，不结束回合等用户说继续；UAT 全过并更新 `ROADMAP.md` / `STATE.md` 才算循环结束，再停下汇报（可建议 `/clear`）。
- **阶段收尾建议清上下文**：每阶段 verify 全过收尾时，主动建议用户 `/clear` 或新开会话，新会话说「gsd-full 继续」即可接着上一步做；主会话历史越厚，每请求的上下文开销越大，不要在一个会话里连跑多个阶段
- 默认中文输出；文件名与字段名沿用本 skill 约定，不改名
