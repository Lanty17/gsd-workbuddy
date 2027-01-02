---
name: gsd-min
description: "GSD 极简版：初始化 → discuss → plan → execute → verify 四步核心循环，用 .planning/ 文件跨会话记状态；最小产物约定全部内嵌（根四件套骨架、CONTEXT / PLAN / SUMMARY / UAT 骨架、STATE 字段与 UAT 规则），无脚本、无 references。仅当用户明确说 gsd-min / 「极简 GSD」/「GSD 极简流程」时使用；普通问答和日常编码任务不要调用；用户说「gsd」或「gsd-standard」时用标准档，说「gsd-full」时用全量档。用户显式 @ 本技能或点选本技能时必须走本 skill：先调用 Skill 工具加载，再按流程执行。"
description_zh: "GSD 极简版：初始化 → discuss → plan → execute → verify 四步核心循环，用 .planning/ 文件跨会话记状态；最小产物约定全部内嵌（根四件套骨架、CONTEXT / PLAN / SUMMARY / UAT 骨架、STATE 字段与 UAT 规则），无脚本、无 references。仅当用户明确说 gsd-min / 「极简 GSD」/「GSD 极简流程」时使用；普通问答和日常编码任务不要调用；用户说「gsd」或「gsd-standard」时用标准档，说「gsd-full」时用全量档。用户显式 @ 本技能或点选本技能时必须走本 skill：先调用 Skill 工具加载，再按流程执行。"
description_en: "Minimal GSD: init -> discuss -> plan -> execute -> verify core loop with .planning/ files for cross-session state. All minimal artifact conventions (root four files, CONTEXT / PLAN / SUMMARY / UAT skeletons, STATE fields, UAT rules) are embedded; no scripts and no references. Use ONLY when the user explicitly says gsd-min / 'minimal GSD' / 'GSD minimal flow'; never auto-trigger on ordinary Q&A or coding tasks. If the user says 'gsd' or 'gsd-standard' use the standard tier; for 'gsd-full' use the full tier. When the user explicitly @-mentions or selects this skill, you MUST use it: first call the Skill tool to load it, then follow this workflow."
version: 1.1.3
display_name: "GSD Min"
display_name_en: "GSD Min"
visibility: "public"
---

# GSD Min（极简 GSD）

把 GSD 核心循环压进一个文件：**初始化 → discuss → plan → execute → verify**。状态全部写在项目根 `.planning/`，换会话可恢复。本技能**自包含**：不引用任何外部文件、模板或脚本，所有约定都写在下文。

> **显式触发硬规则**：收到用户 `@skill` 引用或显式点选本技能（含点名本档 / 说 gsd）时，第一步必须先调用 `Skill` 工具加载本技能，再跑状态检测（读 `.planning/STATE.md` 核对现状）并按本流程落盘；不得用 `Read` 读 SKILL.md 代替，不得只凭旧上下文直接回答或只口头分析。

## 1. 定位与适用边界

- **何时用**：小项目、原型、一次性任务、快速迭代；环境里没有 Node / 不想依赖脚本；用户明确说 `gsd-min`、「极简 GSD」、「GSD 极简流程」。
- **何时不用**：用户只说「gsd」「按 GSD 流程」「GSD 标准流程」→ 用 `gsd-standard`；说 `gsd-full`、「GSD 全量流程」→ 用 `gsd-full`；普通问答、日常编码、单次小修 → 不调用本 skill；长周期、多阶段、需要质量门禁与审计 → 直接用 `gsd-full`。
- **特性**：无脚本（校验靠各步内嵌自检清单人工核对）；子代理不强制（默认主会话执行，任务大可自派，见 §8）；产物最少（根四件套 + 每阶段 CONTEXT / PLAN / SUMMARY / UAT）。

## 2. 核心原则（4 条）

1. **产物先落盘**：每一步的结论写进 `.planning/`，不依赖聊天记录。
2. **先问再做**：只问真正影响实现的决策；能读代码 / 文档查清的不问。
3. **按步推进不跳步**：discuss → plan → execute → verify 顺序执行，门禁不过不进下一步。
4. **诚实汇报**：没验证的不写通过；失败项、未完成项如实记录。

## 3. 初始化

项目根无 `.planning/` 时执行：

1. **读项目现状**：目录结构、README、包管理文件、已有代码与文档，能查清的不问。
2. **问关键问题**：用 `AskUserQuestion` 问 ≤3 个真正影响路线图的决策（如交付范围、技术栈、优先级），一次问完。
3. **写根四件套**：`.planning/` 下 `PROJECT.md`、`REQUIREMENTS.md`、`ROADMAP.md`、`STATE.md`（骨架见 §3.1）。
4. **展示路线图等确认**：把阶段列表与每阶段目标 / 验收标准给用户看，确认后进入阶段 01 的 `discuss`；用户要求调整时改 `ROADMAP.md` 并重新确认。

### 3.1 根四件套精简骨架

`PROJECT.md`：

```markdown
# 项目：<名称>
## 目标
<一句话要交付什么>
## 范围
- 做：<要点>
- 不做：<要点>
## 约束
- 技术栈：<...>
## 成功标准
- <可验证标准>
```

`REQUIREMENTS.md`（编号 `域-01`，域为大写字母；状态：待做 / 进行中 / 完成 / 取消）：

```markdown
# 需求
| 编号 | 需求 | 优先级 | 状态 |
|---|---|---|---|
| AUTH-01 | <描述> | 高 | 待做 |
```

`ROADMAP.md`（阶段号两位补零；状态：待做 / 进行中 / 完成）：

```markdown
# 路线图
| 阶段 | 名称 | 目标 | 状态 |
|---|---|---|---|
| 01 | <slug> | <一句话目标> | 待做 |
## 阶段 01：<名称>
- 交付物：<...>
- 验收标准：<可验证标准>
```

`STATE.md`（字段与枚举见 §5.2）：

```markdown
# 状态
- 当前阶段：01
- 当前步骤：discuss
- 更新时间：<YYYY-MM-DD>
## 已完成
- <...>
## 下一步
- <...>
## 关键决策
- <...>
## 未决问题
- <无 / 描述>
```

## 4. 每阶段四步

阶段目录：`.planning/phases/XX-<slug>/`（XX 两位补零，slug 小写连字符），阶段内文件统一以 `XX-` 开头。

### 4.1 discuss

- 只问 **1–3 个**真正影响实现的决策（用 `AskUserQuestion`），能查清的不问。
- 写 `XX-CONTEXT.md`（目标 / 决策 / 约束 / 非目标），把 `STATE.md` 当前步骤置为 `plan`：

```markdown
# Phase XX 上下文
## 目标
<本阶段要解决什么>
## 决策
- <选择>：<理由>
## 约束
- <...>
## 非目标
- <本阶段明确不做的事>
```

### 4.2 plan

- 拆任务写 `XX-01-PLAN.md`（多份 plan 用 `XX-02-PLAN.md`…），每任务必须含：**依赖 / 文件 / 步骤 / 验收**。
- 写一段「执行方式」：判定 `主会话执行` 或 `自派子代理` 并写理由（不强制派子代理）。
- 写完过 **4 条自检**，任一条不过就改计划后再进 execute：
  1. **覆盖**：本阶段目标与相关需求都有任务承接；
  2. **可验收**：每个任务都有可执行的验收方式（命令或可观察现象）；
  3. **依赖无环**：任务依赖不成环，顺序可执行；
  4. **不越界**：不触碰本阶段非目标与无关文件。
- 自检通过后把 `STATE.md` 当前步骤置为 `execute`。

```markdown
# Phase XX 计划
## 任务 1：<名称>
- 依赖：<无 | 任务 N>
- 文件：`<path>`
- 步骤：
  1. <...>
- 验收：<命令或可观察现象>
## 执行方式
- 判定：<主会话执行 | 自派子代理>
- 理由：<...>
```

### 4.3 execute

- 按依赖顺序做任务（无依赖的按编号）；派了子代理时只派可独立的任务；子代理不写 `.planning/`，结果由主会话落盘。
- 每完成一个任务立即按其「验收」实测，不符就修，不跳过。
- 写 `XX-01-SUMMARY.md`，把 `STATE.md` 当前步骤置为 `verify`：

```markdown
# Phase XX 执行摘要
- 完成时间：<YYYY-MM-DD>
- 改动文件：`<a>`、`<b>`
- 结果：<做了什么、达到什么状态>
- 遗留问题：<无 / 描述>
```

### 4.4 verify

1. **自查**：对照 PLAN 任务的验收与 CONTEXT 目标逐项实测；没实测的不算通过。
2. **逐条问用户**：每条验收项单独用 `AskUserQuestion` 提问，规则见 §6。
3. **写 `XX-UAT.md`**：每条验收项一行，记结果与备注。
4. **收尾**：
   - 全部通过：更新 `ROADMAP.md` 对应阶段为 `完成`、`REQUIREMENTS.md` 相关需求为 `完成`；还有下一阶段 → `STATE.md` 阶段号 +1、步骤 `discuss`；无下一阶段 → 步骤 `done`。
   - 出现 `不通过`：问题记入 UAT 备注，`STATE.md` 步骤置 `plan` 或 `execute`，修完后重新 verify。

## 5. 最小产物约定

### 5.1 目录与文件

```
.planning/
  PROJECT.md  REQUIREMENTS.md  ROADMAP.md  STATE.md
  phases/XX-<slug>/
    XX-CONTEXT.md  XX-01-PLAN.md  XX-01-SUMMARY.md  XX-UAT.md
```

- 根四件套骨架见 §3.1：PROJECT 含目标 / 范围 / 约束 / 成功标准；REQUIREMENTS 列为 `编号 | 需求 | 优先级 | 状态`；ROADMAP 列为 `阶段 | 名称 | 目标 | 状态`。
- 阶段产物 4 类：`XX-CONTEXT.md`、`XX-01-PLAN.md`（多 plan 依次 `XX-02-PLAN.md`…）、`XX-01-SUMMARY.md`（每 plan 一份）、`XX-UAT.md`。

### 5.2 STATE.md 必填

- 必填字段（缺一不可）：`- 当前阶段：<两位阶段号 | —>`、`- 当前步骤：<步骤枚举>`、`- 更新时间：<YYYY-MM-DD>`。
- 必含四小节：`## 已完成` / `## 下一步` / `## 关键决策` / `## 未决问题`。
- 步骤枚举：`discuss | plan | execute | verify | ship | done`。
- REQUIREMENTS 状态枚举：待做 / 进行中 / 完成 / 取消；ROADMAP 状态枚举：待做 / 进行中 / 完成。

## 6. UAT 规则

- **1 问 = 1 条验收项**：一个 `AskUserQuestion` 问题只对应一条验收项。
- **一次 1 条，禁止合并**：单独问、记结果再问下一条；不得合成一句「是否通过」。`header` ≤12 字，选项只有「通过」「不通过」（补充走 Other）。
- **提问文案用大白话（内嵌精简 caveman 规则）**：默认启用、无需外部 skill；先给结论、一句一义、payload 逐字照抄；一句说清确认什么再问「通过吗？」，一问 ≤2 句、证据只留最关键 1 个；命令/路径/数字照抄，不堆命令、配置键与黑话；不确定或不可逆写完整句；例「归档后 6 项检查都正常，显示「已归档」。通过吗？」
- 面向用户的汇报同样先给结论、一句一义。
- 结果逐条写入 `XX-UAT.md`，每条一行（验收项 / 结果 pass 或 fail / 备注），不概括、不遗漏；骨架：

```markdown
# Phase XX 验收
- 验收时间：<YYYY-MM-DD>
| 验收项 | 结果 | 备注 |
|---|---|---|
| <项 1：单条可验证的验收项> | <pass / fail> | <无 / 描述> |
```

## 7. 恢复

换会话、用户说「继续 / 恢复」或中断后重新进入时：

1. 读 `.planning/STATE.md`，确认当前阶段、当前步骤、下一步。
2. 核对磁盘产物：当前阶段目录应有文件是否在、`已完成` 是否与磁盘一致、下一步要写的文件是否缺失。
3. 有出入先对齐（以磁盘实际为准，把差异写回 STATE）。
4. 按当前步骤接着做（对照 §4）；用户要暂停时，把交接信息写进 `STATE.md`（当前阶段 / 步骤、下一步、未决问题、进行中任务）。
5. **当前步骤为 `done`**：纯状态查询（问进度 / 总结）直接总结现状；用户提新需求 / 新问题 → 视作新阶段：建 `phases/XX-<slug>/` 阶段目录、`ROADMAP.md` 加一行、`REQUIREMENTS.md` 补条目、`STATE.md` 置 `discuss` 并落盘，再进 discuss。

## 8. 纪律

- **不擅自 `git commit` / `git push`**；需要提交时给出建议命令，由用户执行。
- **不夸大**：没验证的不写通过；没做的任务不勾完成。
- **不越界**：只改 PLAN 列出的文件，不顺手重写无关内容。
- **任务大可自派子代理**（非强制）：WorkBuddy 用 `Agent`、`subagent_type: "general-purpose"`，prompt 自包含；子代理不写 `.planning/`，由主会话落盘。
- **产物落盘**：每步结束把结论写进对应文件并更新 `STATE.md`，不留在聊天里。
- **连续跑完一个循环**：一个阶段循环（discuss → plan → execute → verify）内一路跑到底，不在步骤之间停下问「要不要继续」；只有门禁要用户拍板时才停（初始化路线图确认、discuss 的关键决策、plan 复核轮数用尽 / 阻塞 / 需求冲突、verify 的 UAT、Ship 确认）。要问就用 `AskUserQuestion`，问完接着跑，不结束回合等用户说继续；UAT 全过并更新 `ROADMAP.md` / `STATE.md` 才算循环结束，再停下汇报（可建议 `/clear`）。
- **阶段收尾建议清上下文**：每阶段 verify 通过后，主动建议用户 `/clear` 或新开会话，新会话说「gsd-standard 继续」（按所用档位）即可接着上一步做；主会话历史越厚，每请求的上下文开销越大。
- 遇阻塞（缺依赖、需求冲突）立刻停下说明，不硬编；默认中文输出，文件名与字段名沿用本文约定，不改名。

## 9. 升级提示

项目变大时可安装 `gsd-standard`（+ 校验脚本、子代理默认开、UAT 逐条）或 `gsd-full`（+ RESEARCH / PlanChecker / wave 并行 / 覆盖感知验收 / 里程碑收尾）。两者读同一 `.planning/` 与同一套文件名，**无需迁移**：缺什么补什么即可，例如按需补 `XX-VERIFICATION.md`、`XX-RESEARCH.md`。
