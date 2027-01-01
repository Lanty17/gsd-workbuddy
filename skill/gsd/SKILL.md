---
name: gsd
description: "GSD 工作流（WorkBuddy 适配完整版）：初始化 → 讨论 → 计划 → 执行 → 验收（可选 Ship），用 .planning/ 文件跨会话记状态，含角色化子代理与结构校验脚本。仅当用户明确要求用 GSD / 按 GSD 流程做，或显式提到 skill 名 gsd 时使用；普通问答和日常编码任务不要调用。"
description_zh: "GSD 工作流（WorkBuddy 适配完整版）：初始化 → 讨论 → 计划 → 执行 → 验收（可选 Ship），用 .planning/ 文件跨会话记状态，含角色化子代理与结构校验脚本。仅当用户明确要求用 GSD / 按 GSD 流程做，或显式提到 skill 名 gsd 时使用；普通问答和日常编码任务不要调用。"
description_en: "GSD workflow adapted for WorkBuddy: init -> discuss -> plan -> execute -> verify (+ optional ship) with .planning/ files for cross-session state, role-based subagents and a validation script. Use ONLY when the user explicitly asks for GSD / the GSD flow / skill 'gsd'; never auto-trigger on ordinary coding or Q&A tasks."
version: 0.2.0
display_name: "GSD"
display_name_en: "GSD"
visibility: "public"
---

# GSD（WorkBuddy 适配版）

把 GSD 核心循环落到 WorkBuddy：**初始化 → Discuss → Plan → Execute → Verify**（Ship 可选）。状态全部在项目根目录 `.planning/`，换会话可恢复。

本 skill 的全部资源都在本目录下，按需读取：

| 资源 | 用途 |
|---|---|
| `references/loop.md` | 每步的输入/产出/门禁/失败回退 + Ship 操作指引 |
| `references/subagents.md` | 子代理默认场景表、例外规则、4 个角色 prompt 模板 |
| `references/state-and-files.md` | `.planning/` 目录结构、字段约定、脚本用法 |
| `references/recovery.md` | 暂停 / 继续 / 换会话恢复、常见故障 |
| `templates/` | 10 个产物模板（根四件套 + CONTEXT / RESEARCH / PLAN / SUMMARY / VERIFICATION / UAT） |
| `scripts/gsd.mjs` | 校验脚本：`init-check` / `state-check` / `next` |

## 核心原则

1. **产物先落盘**：每一步的结论写进 `.planning/`，不依赖聊天记录。
2. **薄编排、重活交子代理**：主会话只做加载上下文、派发、收结果、写状态；重活按 `subagents.md` 场景表派给干净上下文的子代理。
3. **先问再做**：只问真正影响实现的决策（1～3 个），能读代码 / 文档查清的不问。
4. **门禁在前**：计划自检不过不执行；验收没逐条确认不算完成。
5. **诚实汇报**：没验证的不写通过，失败项如实记录。

## 流程路由

进入 skill 后先做状态检测（或运行 `node scripts/gsd.mjs next --root <项目根>`）：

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
| `ship` | 可选：按 `loop.md` 的 Ship 指引给出 git / PR 操作（不自动执行）→ 阶段归档 |
| `done` | 全部阶段完成；可按需给 Ship 指引或总结 |

## 脚本（校验三件套）

```bash
node scripts/gsd.mjs init-check  [--root <项目根>] [--json]
node scripts/gsd.mjs state-check [--root <项目根>] [--json]
node scripts/gsd.mjs next        [--root <项目根>] [--json]
```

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
- 默认中文输出；文件名与字段名沿用本 skill 约定，不改名
