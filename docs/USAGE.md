# GSD 三档使用手册（USAGE）

适用于三个独立 skill：**`gsd-min`（极简）**、**`gsd-standard`（标准）**、**`gsd-full`（全量）**，版本均为 **1.0.1**。

三档共用同一套 `.planning/` 约定（根四件套、`phases/XX-<slug>/` 目录与 `XX-` 前缀命名、STATE 必填字段、UAT 逐条硬规则），**任何一档建立的 `.planning/` 都能直接换档继续**，无需迁移、无需重写已有产物。三档均**不会自动触发**，只由用户显式点档或按默认档口径调用。

## 1. 选档指引

### 1.1 三档对比

| 维度 | gsd-min（极简） | gsd-standard（标准） | gsd-full（全量） |
|---|---|---|---|
| 文件数 | 1（仅 `SKILL.md`） | 17 | 23 |
| 流程步骤 | 初始化 → discuss → plan → execute → verify | 同左 + 可选 ship | 同左 + 可选 ship + `milestone` |
| 阶段产物 | CONTEXT / PLAN / SUMMARY / UAT | + RESEARCH（可选）/ VERIFICATION | + VALIDATION / UI-SPEC（可选）/ MILESTONES |
| 子代理 | 不强制（一句可选提示） | 场景表默认开 + 例外留痕（Researcher / Planner / Executor / Verifier） | 全角色（+ PlanChecker / Auditor）+ wave 并行 + 后台可选 |
| 计划门禁 | 4 条内嵌自检 | 6 条自检 | RESEARCH（除非 config 关）+ Planner 草案 + PlanChecker 复核（≤N 轮，记 VALIDATION）+ 10 条自检 |
| 验收门禁 | 逐条确认（1 问 = 1 条） | Verifier 子代理默认 + UAT 逐条 | Verifier + 覆盖感知（只问 `human` / 非 pass）+ UAT 逐条 |
| 脚本 | 无 | 3 命令（`init-check` / `state-check` / `next`） | 9 命令（+ `config-check` / `coverage` / `verify-collect` / `audit` / `health` / `milestone-close`） |
| templates / references | 内嵌最小骨架 / 无 | 10 个模板 / 4 个 references | 14 个模板 / 6 个 references |
| config.json | 无 | 无 | 支持（9 键，缺省即默认） |
| 里程碑收尾 | 无 | 无 | `milestone-close` + `MILESTONES.md` + 归档（`--archive` 或 `config.archive_on_milestone_close=true` 自动） |
| 适用场景 | 小项目 / 快速迭代 / 无常驻脚本环境 | 常规项目 / 需要子代理与结构化校验 | 长周期、多阶段、需要质量门禁与审计的项目 |

### 1.2 什么时候选哪档

- **选 `gsd-min`**：小项目、原型、一次性任务、快速迭代；环境没有 Node 或不想依赖脚本；只需要「四步循环 + 逐条验收」的最小骨架。
- **选 `gsd-standard`**（默认）：常规项目；希望子代理默认开、校验脚本三件套（`init-check` / `state-check` / `next`）、UAT 逐条确认；不想配置 config。
- **选 `gsd-full`**：长周期、多阶段、需要 RESEARCH 门禁、PlanChecker 复核（`XX-VALIDATION.md`）、wave 并行、覆盖感知验收、`config.json` 开关与里程碑收尾（`MILESTONES.md` + 归档）的项目。

### 1.3 触发词与互斥规则

| 用户说法 | 进入的档 |
|---|---|
| 明确说 `gsd-min` / 「极简 GSD」/「GSD 极简流程」 | 仅 `gsd-min` |
| 说 `gsd-standard` / 「GSD 标准流程」/ 只说「gsd」或「按 GSD 流程」 | `gsd-standard`（默认档） |
| 明确说 `gsd-full` / 「GSD 全量流程」 | 仅 `gsd-full` |
| 普通问答、日常编码、单次小修 | 三档均不自动触发 |

规则：三个 skill 的 description 互相区分并都写明「普通问答和日常编码任务不要调用」；说「gsd」默认走标准档，不会落到 `gsd-min` 或 `gsd-full`。

## 2. 安装 / 升级 / 卸载

### 2.1 用安装脚本（推荐）

在**仓库根**执行，默认 `--profile all` 一次装齐三档：

```bash
node scripts/install.mjs --profile all              # 装齐 gsd-min / gsd-standard / gsd-full
node scripts/install.mjs --profile standard         # 只装某档：min | standard | full
node scripts/install.mjs --profile all --dry-run    # 只打印将执行的动作，不写盘
node scripts/install.mjs --profile all --cleanup-legacy   # 额外清理旧版 gsd 安装目录（见 §6.4）
node scripts/install.mjs --help
```

- 源：`skill/gsd-<tier>`；目标：`~/.workbuddy/skills/gsd-<tier>`（Windows：`C:\Users\<你>\.workbuddy\skills\gsd-<tier>\`）。
- 覆盖安装：先清空目标目录再递归复制；三档独立、可同时安装、互不覆盖，不触碰其他已安装 skill。
- `--dry-run` 连同 `--cleanup-legacy` 的删除一起预览，不实际执行。
- 退出码：`0` 成功 / `1` IO 失败或源目录缺 `SKILL.md` / `2` 用法错误（未知档位或未知选项）。

### 2.2 手动复制

```bash
# Git Bash
cp -r skill/gsd-standard ~/.workbuddy/skills/gsd-standard
# PowerShell
Copy-Item -Recurse skill\gsd-standard "$env:USERPROFILE\.workbuddy\skills\gsd-standard"
```

`min` / `full` 同理，换目录名即可。

### 2.3 生效、升级、卸载与依赖

- **生效**：安装后**新开会话**生效（技能列表在会话启动时加载）。
- **升级**：重跑 `install.mjs` 覆盖（或手动重新复制）；`diff -r skill/gsd-<tier> ~/.workbuddy/skills/gsd-<tier>` 可确认一致。
- **卸载**：删除 `~/.workbuddy/skills/gsd-<tier>/` 对应目录即可（不需要清理登记）；只卸载一档不影响其他档。
- **依赖**：仅 `gsd-standard` / `gsd-full` 的校验脚本需要 **Node 18+**（零第三方依赖，只用 `node:fs` / `node:path`）；`gsd-min` 无脚本、不依赖 Node；无 Node 时 standard / full 也可按字段清单人工核对，流程不卡死。

## 3. gsd-min 用法

### 3.1 资源与定位

| 项目 | 说明 |
|---|---|
| 文件 | 1 个：`skill/gsd-min/SKILL.md` |
| 脚本 / references / templates | 全部没有；最小产物约定**内嵌**在 SKILL.md 中 |
| 流程 | 初始化 → discuss → plan → execute → verify（四步核心循环） |
| 子代理 | 不强制：默认主会话执行，任务大可自派子代理 |

### 3.2 初始化

项目根无 `.planning/` 时：

1. **读现状**：目录结构、README、包管理文件、已有代码与文档，能查清的不问。
2. **问关键问题**：用 `AskUserQuestion` 问 **≤3 个**真正影响路线图的决策（交付范围 / 技术栈 / 优先级等），一次问完。
3. **写根四件套**：`.planning/` 下 `PROJECT.md`、`REQUIREMENTS.md`、`ROADMAP.md`、`STATE.md`（骨架内嵌于 SKILL.md）。
4. **展示路线图等确认**：确认后进入阶段 01 的 `discuss`。

### 3.3 每阶段四步循环

阶段目录 `.planning/phases/XX-<slug>/`（XX 两位补零，slug 小写连字符），阶段内文件统一以 `XX-` 开头。

| 步骤（STATE） | 做什么 | 产出 | 门禁 |
|---|---|---|---|
| `discuss` | 只问 1–3 个真正影响实现的决策 | `XX-CONTEXT.md`（目标 / 决策 / 约束 / 非目标） | 每条决策有选择 + 理由；非目标写清 |
| `plan` | 拆任务，每任务含依赖 / 文件 / 步骤 / 验收；写「执行方式」判定（主会话 或 自派子代理） | `XX-01-PLAN.md`（多 plan 用 `XX-02-PLAN.md`…） | 4 条自检全过，见 §3.4 |
| `execute` | 按依赖顺序做任务，每完成一个任务立即按其「验收」实测 | `XX-01-SUMMARY.md`（完成时间 / 改动文件 / 结果 / 遗留） | 验收实测通过，不跳过 |
| `verify` | 自查 → 逐条问用户 → 写验收表；全过则更新 ROADMAP / REQUIREMENTS 并推进，有「不通过」则回 `plan` / `execute` 修后重验 | `XX-UAT.md`（每条验收项一行） | 全部通过；UAT 无 fail |

### 3.4 4 条计划自检

1. **覆盖**：本阶段目标与相关需求都有任务承接；
2. **可验收**：每个任务都有可执行的验收方式（命令或可观察现象）；
3. **依赖无环**：任务依赖不成环，顺序可执行；
4. **不越界**：不触碰本阶段非目标与无关文件。

任一条不过，先改计划再进 `execute`。

### 3.5 UAT 规则

- **逐条问、一次 1 条**：每条验收项单独用 `AskUserQuestion` 提问，记下结果再问下一条。
- 1 问 = 1 条验收项；`header` ≤12 字；选项只有「通过 / 不通过」，补充说明走 Other；禁止把多条合成「是否验收通过」。
- 提问与汇报文案用内置 caveman 文风，三档通用规则与改写示例见 §10。

### 3.6 恢复与升级提示

- **恢复**：读 `STATE.md` → 核对磁盘产物 → 有出入以磁盘为准对齐 STATE → 按当前步骤接着做；暂停时把交接信息写进 `STATE.md`。
- **升级**：项目变大时装 `gsd-standard` 或 `gsd-full`，两者读同一 `.planning/` 与同一套文件名，**无需迁移**，缺什么补什么即可（如按需补 `XX-VERIFICATION.md`、`XX-RESEARCH.md`）。

## 4. gsd-standard 用法

### 4.1 资源

| 资源 | 内容 |
|---|---|
| `references/`（4） | `loop.md`（每步输入/产出/门禁/失败回退 + Ship 指引）、`subagents.md`（场景表 + 4 角色 prompt 模板）、`state-and-files.md`（目录结构 / 字段 / 脚本用法）、`recovery.md`（暂停 / 继续 / 故障） |
| `templates/`（10） | `PROJECT.md`、`REQUIREMENTS.md`、`ROADMAP.md`、`STATE.md`、`CONTEXT.md`、`RESEARCH.md`、`PLAN.md`、`SUMMARY.md`、`VERIFICATION.md`、`UAT.md` |
| `scripts/gsd.mjs` | 3 命令：`init-check` / `state-check` / `next` |

### 4.2 触发与路由

进入 skill 后先做状态检测（或运行 `node scripts/gsd.mjs next --root <项目根>`）：

| 现状 | 行为 |
|---|---|
| 无 `.planning/` | 初始化：读项目现状 → `AskUserQuestion` 问 ≤3 个关键问题 → 写根四件套 → 展示路线图等确认 → 阶段 01 |
| 有 `.planning/`，用户说继续 / 恢复 | 读 `STATE.md` + `ROADMAP.md` → 核对磁盘产物 → 按当前步骤继续 |
| 有 `.planning/`，在某个步骤中 | 按下表进入对应步骤 |
| 用户说暂停 | 把交接信息写进 `STATE.md`（当前步骤、下一步、未决问题、进行中任务） |

### 4.3 五步循环（含可选 Ship）

| 步骤（STATE） | 做什么 | 产出 | 门禁 |
|---|---|---|---|
| `discuss` | 只问 1–3 个影响实现的决策（能自查的不问） | `XX-CONTEXT.md` | 每条决策有选择 + 理由；非目标写清 |
| `plan` | 可选轻量 RESEARCH → 拆任务写 PLAN → 判定执行方式（默认派子代理）→ 过 6 条计划自检 | `XX-RESEARCH.md`（可选）、`XX-01-PLAN.md` | 自检 6 条全过：覆盖 / 可验收 / 依赖无环 / 不越界 / 粒度合适 / 执行方式已判定 |
| `execute` | 按 PLAN 的执行方式执行（可并行 / 大任务派子代理，例外写理由）；不擅自 commit | `XX-01-SUMMARY.md`（每 plan 一份） | 每任务按验收方式实测通过 |
| `verify` | 默认派 Verifier 写 `XX-VERIFICATION.md` 自检 → 逐条问用户 → 写 UAT；全过则更新 ROADMAP 并进下一阶段，否则回 Plan / Execute 修 | `XX-VERIFICATION.md`、`XX-UAT.md` | 每条 `pass`；有 `fail` / `gap` 回修后重验 |
| `ship`（可选） | 只给 git 提交 / PR 操作指引，不自动执行 | 提交信息建议 / PR body | 用户确认后由用户执行 |
| `done` | 全部阶段完成 | — | — |

步骤流转：`discuss → plan → execute → verify →（ship 可选）→ 下一阶段 discuss`；每完成一步立即更新 `STATE.md`。

### 4.4 `.planning/` 结构与 STATE 字段约定

```
.planning/
  PROJECT.md            目标、范围（做 / 不做）、约束、成功标准
  REQUIREMENTS.md       表格：编号（域-01）、需求、优先级、状态（待做/进行中/完成/取消）
  ROADMAP.md            状态表（阶段/名称/目标/状态）+ 每阶段 交付物 / 验收标准
  STATE.md              导航层（见下）
  phases/
    XX-<slug>/
      XX-CONTEXT.md     discuss 产出：目标 / 决策（选择→理由）/ 约束 / 非目标
      XX-RESEARCH.md    （可选）调研：问题 / 事实与来源 / 对计划的影响 / 遗留未知
      XX-01-PLAN.md     任务：依赖 / 文件 / 步骤 / 验收；执行方式；计划自检
      XX-01-SUMMARY.md  完成时间 / 改动文件 / 子代理 / 结果 / 遗留问题
      XX-VERIFICATION.md 核查表（核查项 / 类型 / 结果 / 证据）+ 缺口清单
      XX-UAT.md         验收表（一条验收项一行：验收项 / 结果 / 备注）
```

`STATE.md` 必填字段与四个小节：

```markdown
- 当前阶段：<01 | 02 | —>
- 当前步骤：<discuss | plan | execute | verify | ship | done>
- 更新时间：<YYYY-MM-DD>

四个必含小节：`已完成` / `下一步` / `关键决策` / `未决问题`
```

- 每完成一步立即写 STATE；冲突时**以磁盘产物为准**修 STATE。
- 无阶段时当前阶段填 `—`，步骤 `discuss`。

### 4.5 脚本（3 命令）

```bash
node scripts/gsd.mjs init-check  [--root <项目根>] [--json]   # .planning 结构与根四件套校验
node scripts/gsd.mjs state-check [--root <项目根>] [--json]   # STATE 必填字段 / 步骤枚举 / 阶段目录
node scripts/gsd.mjs next        [--root <项目根>] [--json]   # 当前阶段 / 步骤 / 已有产物 / 建议下一步
node scripts/gsd.mjs --help
```

- 参数：`--root <dir>` 默认当前目录；`--json` 输出机器可读结果（含 `exitCode`、`problems`、`warnings`、`info`）；`--help` 显示帮助（exit 0）；未知命令 → exit 2。
- 退出码：`0` 通过 / 可用；`1` 校验发现问题；`2` 用法或环境错误（未知命令、缺少 `.planning/`、STATE.md 缺失）。
- problems（exit 1）＝硬问题：缺根文件 / 缺 STATE 字段 / 非法步骤 / 非 discuss 步骤找不到阶段目录等；warnings ＝提醒：占位符残留、缺小节、更新时间格式、discuss 阶段目录未建、ROADMAP 无对应阶段行等。
- `next` 不改任何文件，只输出建议与「本步骤缺少」的产物。示例：

```bash
$ node scripts/gsd.mjs next --root examples/sample
[gsd next] 项目根：<repo>\examples\sample
当前阶段：02；当前步骤：discuss；更新时间：2026-12-31
ROADMAP 阶段状态：待做
本步骤缺少：02-CONTEXT.md
建议下一步：阶段 02 的 discuss：读 ROADMAP / PROJECT，只问 1～3 个影响实现的决策，写 .planning/phases/02-<slug>/02-CONTEXT.md，然后把 STATE 步骤置 plan。
```

- 脚本不可用（无 Node）时，按 `references/state-and-files.md` 的字段清单人工检查即可，流程不因此卡住。

### 4.6 子代理默认场景表

**默认开、例外留痕**：每个阶段在 `PLAN` 的「执行方式」里判定并写理由（主会话直接做 / 派子代理），默认按场景表派：

| 角色 | 默认场景 | 例外（写理由） |
|---|---|---|
| Researcher | 有外部未知 / 选型 | 无未知 |
| Planner | Plan：任务 ≥3 或跨 ≥2 模块 | 任务 <3 且单文件小改 |
| Executor | Execute：可并行任务（同波、文件不重叠）同消息并行派多个；或单任务大（≥3 文件或 ≥15 分钟） | 资源独占（如单 GPU 训练）/ 强依赖 / 需连续上下文调试 |
| Verifier | Verify：阶段自检（只读、干净上下文） | 改动 <2 文件且无测试可主会话自查 |

- WorkBuddy 侧用 `Agent` 工具（`subagent_type: "general-purpose"`），同一条消息多个调用 = 并行；子代理**不写 `.planning/`**，主会话汇总并落盘；`SUMMARY` 记一行「子代理：角色 × 任务」。
- 角色 prompt 模板在 `references/subagents.md`，派发前复制并填好上下文与约束。

### 4.7 两条硬规则

- **子代理默认开**：`PLAN` 的「执行方式」必须判定并写理由；verify 自检默认派 Verifier（只读、干净上下文）；不派的例外必须写进 PLAN / SUMMARY / VERIFICATION。
- **UAT 逐条问**：1 个 `AskUserQuestion` 问题只对应 1 条验收项（`header` ≤12 字、选项「通过 / 不通过」，补充说明走 Other）；**一次最多 2 条**，多条分轮问完；禁止把多条合成一句「是否验收通过」；提问与汇报文案用内置 caveman 文风（见 §10）。

### 4.8 暂停 / 继续 / 换会话

- **暂停**：让助手把交接信息写进 `STATE.md`。
- **继续（新会话）**：说「用 gsd-standard 继续」→ 读 STATE → ROADMAP → 当前阶段产物 → 跑 `next` / `state-check` 核对 → 接着做当前步骤。
- 以 `.planning/` 为唯一事实来源，不依赖聊天记录。

## 5. gsd-full 用法

### 5.1 资源

| 资源 | 内容 |
|---|---|
| `references/`（6） | `loop.md`、`subagents.md`、`state-and-files.md`、`config.md`、`components.md`（全组件适配矩阵）、`recovery.md` |
| `templates/`（14） | 根四件套 4 个 + 阶段 8 个（`CONTEXT` / `RESEARCH` / `PLAN` / `VALIDATION` / `SUMMARY` / `VERIFICATION` / `UAT` / `UI-SPEC`）+ `config.json` + `MILESTONES.md` |
| `scripts/gsd.mjs` | 9 命令：`init-check` / `state-check` / `next` / `config-check` / `coverage` / `verify-collect` / `audit` / `health` / `milestone-close` |

初始化同 standard（读现状 → 问 ≤3 问 → 写根四件套），但需**同时读取 `.planning/config.json`（若存在；缺失 = 全部默认值）**；STATE 步骤枚举为 `discuss | plan | execute | verify | ship | milestone | done`。

### 5.2 七步路由表与门禁

| 步骤（STATE） | 动作 | 产物 | 门禁 |
|---|---|---|---|
| `discuss` | 1–3 个影响实现的决策；当 `config.ui_phase: true` 或 CONTEXT 判定本阶段含界面 / 交互工作时，必须写 `XX-UI-SPEC.md`，否则不要求 | `XX-CONTEXT.md`、（`XX-UI-SPEC.md`） | 每条决策有选择 + 理由；非目标写清；UI 阶段须有 UI-SPEC |
| `plan` | ① `config.research != "off"` → 派 **Researcher** 写 `XX-RESEARCH.md`（事实带来源）；`off` → 在 PLAN 注明。② **Planner** 子代理出 `XX-01-PLAN.md` 草案。③ **10 条自检**（standard 6 条 + 需求覆盖矩阵逐条映射 REQ-ID / CONTEXT 决策逐条映射任务 / 风险与回滚 / 验证策略 auto-human 分离）。④ `plan_check: true` 时派 **PlanChecker** 复核并写 `XX-VALIDATION.md`，最多 `plan_check_rounds` 轮；用尽仍 fail → 停下列问题，不进 execute | `XX-RESEARCH.md`、`XX-01-PLAN.md`、`XX-VALIDATION.md` | 10 条自检全过 + VALIDATION 结论 pass（或 `plan_check: false` 并在 PLAN 写明） |
| `execute` | 依赖分层成 **wave**；`wave_parallel: true` 且同波 ≥2 任务 → 同消息并行派多个 **Executor**（长任务可 `run_in_background` + `TaskOutput`）；`subagents: false` → 主会话做并在 SUMMARY 写例外；不自动 commit（`commit: "suggest"` 时给建议 message） | `XX-01-SUMMARY.md`（每 plan 一份；记 wave / 子代理 / 改动 / 验收 / 遗留） | 每任务按验收方式实测通过 |
| `verify` | 派 **Verifier**（只读、干净上下文）写 `XX-VERIFICATION.md`（列：核查项 / 类型 / 方式 auto 或 human / 结果 / 证据）；跑 `verify-collect` 取待确认清单（脚本读 `config.uat_mode`：`coverage-aware` → 只列 `方式=human` 或 `结果!=pass` 的项；`all` → 列出全部核查项）；按清单逐条问用户，UAT 仍 1 问 = 1 条、一次 ≤2 条 | `XX-VERIFICATION.md`、`XX-UAT.md` | 所有核查项 pass；UAT 无 fail；否则回 Plan / Execute |
| `ship`（可选） | 检查 `git status --short` / `git diff --stat`，核对与 SUMMARY 一致；给分支名、commit message、PR 标题 / 正文模板；`gh` 可用时给 `gh pr create` 示例（或用 GitHub 连接器建 PR），**用户确认后才执行**；完成后有下一阶段 → `discuss`，否则 → `milestone` | 建议文本（可记入 SUMMARY / UAT 备注） | 用户确认；不自动执行 |
| `milestone` | ① 派 **Auditor**（可选，语义审计；至少运行 `audit`）；② `audit` 无 problems；③ `milestone-close` 写 `MILESTONES.md`（`archive_on_milestone_close: true` 时**自动归档**，等价 `--archive`，无需显式加参数；为 `false` 且用户要求归档时加 `--archive`；归档 `phases/` → `archive/milestone-<YYYY-MM-DD>/`）；④ 更新 STATE → `done`（或开新里程碑 `discuss`） | `MILESTONES.md`（+ 归档目录） | `audit` exit 0；`milestone-close` exit 0 |
| `done` | 全部完成；可给最终 Ship 总结 / `health` 概览 | — | — |

### 5.3 `.planning/config.json`（9 键）

`.planning/config.json` 可选，**文件缺失 = 全部默认值**；只写想改的键，其余按默认；未知键 → warning（向前兼容）；类型 / 枚举 / 范围错 → problem（exit 1）。完整说明见 `references/config.md`。

| 键 | 类型 | 默认 | 允许值 | 作用 |
|---|---|---|---|---|
| `research` | string | `"auto"` | `"auto"` / `"off"` | plan 前是否强制 RESEARCH 产物：`"auto"` = 必须派 Researcher 写 `XX-RESEARCH.md`；`"off"` = 不派，并在 PLAN 注明「调研已关闭」 |
| `plan_check` | boolean | `true` | `true` / `false` | 是否派 PlanChecker 复核 PLAN 并写 `XX-VALIDATION.md`；`false` 时须在 PLAN / SUMMARY 写明原因 |
| `plan_check_rounds` | integer | `2` | `0`–`5` 的整数 | PlanChecker 最多复核轮数（`0` = 只做 1 次检查，不回环）；用尽仍 fail → 停下列问题，不进 execute |
| `subagents` | boolean | `true` | `true` / `false` | 是否默认派子代理（Researcher / Planner / PlanChecker / Executor / Verifier / Auditor）；`false` = 主会话代做，并在 SUMMARY 写例外 |
| `wave_parallel` | boolean | `true` | `true` / `false` | execute 是否按依赖分层成 wave，同波 ≥2 个任务同消息并行派多个 Executor；`false` = 单线顺序执行 |
| `uat_mode` | string | `"coverage-aware"` | `"coverage-aware"` / `"all"` | `verify-collect` 的筛选口径：`"coverage-aware"` = 只把 `方式=human` 或 `结果!=pass` 的核查项交用户（`verify-collect` 输出）；`"all"` = 列出全部核查项、都逐条问 |
| `commit` | string | `"suggest"` | `"suggest"` / `"never"` | `"suggest"` = 在 SUMMARY 给出 commit message 建议（只建议，不执行）；`"never"` = 连建议也不写；两种取值下都不擅自 `git commit` / `git push` |
| `archive_on_milestone_close` | boolean | `false` | `true` / `false` | `true` = `milestone-close` 自动归档（等价 `--archive`，把 `phases/*` 移到 `archive/milestone-<YYYY-MM-DD>/`，无需显式加参数）；`false` 时需显式传 `--archive` 或用户要求 |
| `ui_phase` | boolean | `false` | `true` / `false` | `true` = discuss 必须产出 `XX-UI-SPEC.md`；`false` = 仅当 CONTEXT 判定本阶段含界面 / 交互工作时才要求 |

### 5.4 脚本（9 命令）

通用调用：`node scripts/gsd.mjs <command> [--root <dir>] [--json] [--help]`；`milestone-close` 额外支持 `--archive`、`--dry-run`。`--root` 默认 cwd，`--json` 输出机器可读 JSON（含 `exitCode`），`--help` exit 0，未知命令 → exit 2。输出前缀 `[gsd <command>]`；零依赖，需 Node 18+。

| 命令 | 作用 | 关键行为 | 退出码 |
|---|---|---|---|
| `init-check` | 根四件套与 ROADMAP / REQUIREMENTS 校验 | 同 standard；`config.json` 存在时同时校验（问题计入 problems） | 0 / 1 / 2 |
| `state-check` | STATE 字段 / 步骤枚举（含 `milestone`）/ 阶段目录 | 同 standard；接受 `milestone` 步骤；同时扫 `phases/` 与 `archive/*/`，归档目录在输出里标「（已归档）」 | 0 / 1 / 2 |
| `next` | 当前步骤 + 缺失产物 + 下一步建议 | full 文案：plan 提 RESEARCH / PlanChecker / VALIDATION；verify 提 `verify-collect` 与覆盖感知；`milestone` 提 `milestone-close`（不把 `MILESTONES.md` 列为缺少；`archive_on_milestone_close=true` 时提示将自动归档，否则提示「需要归档时加 --archive」）；`done` 提 `health` / 新里程碑；阶段目录同时扫 `archive/*/`，标「（已归档）」 | 0 / 1 / 2 |
| `config-check` | 校验 `.planning/config.json` | 缺失 → exit 0（info「使用默认值」）；未知键 warning；非法值 problem | 0 / 1 / 2 |
| `coverage` | 需求闭环追踪 | REQUIREMENTS 每行 → 是否在 `*-PLAN.md` 被引用（计划）、在 `*-VERIFICATION.md` 或 `*-UAT.md` 被引用（验证）；问题：状态=完成但未被验证引用；warning：待做/进行中且未在 PLAN 引用；输出表 + 统计；同时扫 `phases/` 与 `archive/*/` | 0 / 1 / 2 |
| `verify-collect` | 收集待用户确认的验收项 | 读当前阶段目录（`phases/` 或 `archive/`）的 `XX-VERIFICATION.md`（表头需含 核查项/类型/方式/结果/证据）；读 `config.uat_mode`：默认 `coverage-aware` 只列 `方式=human` 或 `结果!=pass` 项，`all` 列全部核查项（`--json` 的 `info.uatMode` 给出当前 `uat_mode`）；输出编号清单（含 1 问 = 1 条提醒）；文件缺失 / 表头不符 → 1 | 0 / 1 / 2 |
| `audit` | 一致性审计（只读） | 检查：根文件 / STATE；ROADMAP 状态=完成的阶段具备 CONTEXT、≥1 PLAN、≥1 SUMMARY、UAT 且 UAT 无 fail；`XX-VERIFICATION.md` 缺失**只 warning**（gsd-min 产物或未写；由 `XX-UAT.md` 兜底），存在则无 fail（gap → warning）；需求闭环问题（同 coverage）；阶段目录无对应 ROADMAP 行 → warning；同时扫 `phases/` 与 `archive/*/`（归档后仍可 exit 0） | 0 / 1 / 2 |
| `health` | 只读概览 | 当前阶段 / 步骤；各阶段产物完成矩阵（归档阶段标「（归档）」）；需求统计；config 摘要；`MILESTONES.md` 记录数；同时扫 `archive/*/` | 0 / 2（缺 `.planning` 或 STATE 无法解析） |
| `milestone-close` | 里程碑收尾 | 校验：所有阶段=完成、所有需求∈{完成, 取消}，否则 exit 1 且不写盘；向 `MILESTONES.md` 追加一节（`## <YYYY-MM-DD> 里程碑关闭` / `- 阶段：…` / `- 需求：共 N 条（完成 N / 取消 N）`；同日同阶段不重复）；读 `config.archive_on_milestone_close`：`true` 时自动归档（等价 `--archive`，无需显式加），`--archive` 仍可用，移动 `phases/*` 到 `archive/milestone-<YYYY-MM-DD>/`；`--dry-run` 只报告（config 触发时文案写「（config.archive_on_milestone_close=true）」）；非法 config 按默认值并在提醒里说明 | 0 / 1 / 2 |

示例（`examples/sample` 上的只读概览）：

```bash
$ node scripts/gsd.mjs health --root examples/sample
[gsd health] 项目根：<repo>\examples\sample
当前阶段：02；当前步骤：discuss；更新时间：2026-12-31
阶段产物：
  01 core-cli [完成] CONTEXT=✓ RESEARCH=– PLAN=1 SUMMARY=1 VALIDATION=– VERIFICATION=✓ UAT=✓ UI=–
  02 search-and-stats [待做] CONTEXT=– RESEARCH=– PLAN=0 SUMMARY=0 VALIDATION=– VERIFICATION=– UAT=– UI=–
需求统计：共 7 条（完成 5 / 进行中 0 / 待做 2 / 取消 0）
config.json：不存在（全部默认值）
  生效：research=auto, plan_check=true, plan_check_rounds=2, subagents=true, wave_parallel=true, uat_mode=coverage-aware, commit=suggest, archive_on_milestone_close=false, ui_phase=false
MILESTONES.md：不存在
```

### 5.5 关键产物格式

**`XX-VERIFICATION.md`** 表头固定五列（顺序与列名照抄，`verify-collect` 依赖它）：

```markdown
| 核查项 | 类型 | 方式 | 结果 | 证据 |
|---|---|---|---|---|
| <...> | 验收标准 / 需求 / 决策 | auto / human | pass / fail / gap | <命令输出 / 文件路径:行号> |
```

- `方式` 只取 `auto` 或 `human`：`auto` 可自动验证，`human` 需用户判断；表后附 `## 缺口清单`。
- **`XX-VALIDATION.md`**（PlanChecker 复核记录）：轮次 / 复核人 / 检查项 / 问题 / 修订 / 结论，每轮一节；`plan_check: false` 时写明「已关闭」+ 理由 + 主会话 10 条自检结论。
- **`MILESTONES.md`**（根目录，`milestone-close` 追加）：`# 里程碑记录` + 每节 `## <YYYY-MM-DD> 里程碑关闭`、`- 阶段：01 <阶段名>、02 <阶段名>`、`- 需求：共 <N> 条（完成 <N> / 取消 <N>）`；同日同阶段不重复追加（格式见 `templates/MILESTONES.md`）。
- **`archive/milestone-<YYYY-MM-DD>/`**：`--archive` 或 `config.archive_on_milestone_close=true` 时由 `phases/*` 整目录移入；归档内容只读，新里程碑的 `phases/` 从 `01` 重新编号。归档后脚本仍同时扫描 `phases/` 与 `archive/*/`（`phases/` 优先、归档兜底），`audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next` 仍可 exit 0。
- **`XX-UI-SPEC.md`**（可选）：页面 / 组件 / 交互 / 状态 / 验收点；`ui_phase: true` 或判定含界面工作时必需。

### 5.6 子代理角色与并行

| 角色 | 职责 | 所在步骤 |
|---|---|---|
| Researcher | 调研写 `XX-RESEARCH.md`（事实带来源，查不到写「未知」） | `plan` |
| Planner | 出 `XX-01-PLAN.md` 草案 | `plan` |
| PlanChecker | 复核 PLAN，写 `XX-VALIDATION.md`，最多 `plan_check_rounds` 轮 | `plan` |
| Executor | 按 wave 执行任务并返回结果 | `execute` |
| Verifier | 只读、干净上下文核查，写 `XX-VERIFICATION.md` | `verify` |
| Auditor | 可选语义审计（至少运行 `audit`） | `milestone` |

- 一律用 `Agent`（`subagent_type: "general-purpose"`），prompt 自包含；子代理不写 `.planning/`，主会话落盘。
- **并列 wave**：`execute` 按依赖分层成 wave，`wave_parallel: true` 且同波 ≥2 个任务时，同一条消息并行派多个 Executor；长任务可 `run_in_background` + `TaskOutput` 取回；SUMMARY 记录每个 wave 的任务与结果。
- 6 角色 prompt 模板与场景表见 `references/subagents.md`。

## 6. 三档切换与升级

### 6.1 切换原则

三档共用同一套 `.planning/` 约定，切换只换「用哪个 skill」，不迁移、不改写、不搬运已有产物；共用的根四件套与阶段产物（CONTEXT / PLAN / SUMMARY / UAT）原样沿用。切换后先跑 `state-check` / `next` 对齐，再接着做；**不要两档同时跑同一个阶段**。

### 6.2 升级 / 换档补产物清单

| 方向 | 需要补的产物 | 注意 |
|---|---|---|
| `min → standard` | 装 `gsd-standard`；可选补 `XX-VERIFICATION.md`（验收前）、可选补 `XX-RESEARCH.md` | 不改已有 CONTEXT / PLAN / SUMMARY / UAT；3 命令可直接读同一 `.planning/` |
| `min → full` | 装 `gsd-full`；可选补 `.planning/config.json`；plan 前补 `XX-RESEARCH.md`；plan 时补 `XX-VALIDATION.md`；验收补 `XX-VERIFICATION.md`（含方式列；可后补，已完成阶段缺它只 warning）；里程碑收尾补 `MILESTONES.md` | 步骤枚举多 `milestone`；min 阶段没有 `XX-VERIFICATION.md` 时只记 warning（由 `XX-UAT.md` 兜底），不阻断 `audit`；按 `next` 提示逐步补，不要求回头重做已完成阶段 |
| `standard → full` | 装 `gsd-full`；按需补 `XX-RESEARCH.md`、`XX-VALIDATION.md`（`plan_check: true` 时）、`XX-VERIFICATION.md` 的**方式列**、界面阶段 `XX-UI-SPEC.md`、`config.json`（可选）、`MILESTONES.md`（由 `milestone-close` 生成） | standard 已有产物 full 全部认得，已有 RESEARCH / VERIFICATION 直接沿用；UAT 满足 1 问 = 1 条即可 |
| `full → standard` | 装 `gsd-standard`，切过去即可 | **不删文件**：多出的 `config.json` / VALIDATION / UI-SPEC / `MILESTONES.md` / `archive/` 被忽略，不影响运行 |
| `full → min` | 装 `gsd-min`，切过去即可 | **不删文件**；唯一冲突：STATE 步骤为 `milestone` 时 min 不认，先改成 `ship` 或 `done` |

### 6.3 降档与再升档

- 反向换档（`full → standard` / `full → min` / `standard → min`）**无需删除任何文件**，多余产物被忽略即可。
- 降档后再升回 full，之前多写的产物仍在，`next` 会按 full 门禁重新判断缺什么。
- 切换不改版本号、不改 `.planning/` 结构；产物以「多写不冲突」为原则。

### 6.4 从旧 `gsd` 迁移

- 仓库内：旧 `skill/gsd/` 已更名为 `skill/gsd-standard/`，skill 名同步为 `gsd-standard`；旧 `skill/gsd` 不再存在。
- 已安装环境：旧的 `~/.workbuddy/skills/gsd/` 由 `gsd-standard` 取代。执行 `node scripts/install.mjs --profile all --cleanup-legacy` 会在装齐三档的同时删除该旧目录（仅在显式传入 `--cleanup-legacy` 时删除；不存在则仅提示）；不加该参数时旧目录原样保留，但不再被 `skill_management` 识别为新档。
- 触发口径：以前说「用 gsd / 按 GSD 流程」走旧 skill，现在**默认走 `gsd-standard`**；明确说 `gsd-min` / `gsd-full` 才用对应档。
- 项目里的 `.planning/` 无需迁移：旧产物命名与三档共用约定一致，切到 `gsd-standard` 后跑 `state-check` / `next` 对齐即可。

## 7. 故障速查

| 现象 | 处理 |
|---|---|
| `state-check` 报「找不到阶段目录」 | 脚本会同时扫 `.planning/phases/` 与 `.planning/archive/*/`；两处都没有才报错。建立 `.planning/phases/XX-<slug>/` 并写 `XX-CONTEXT.md`；或修正 STATE 的阶段号（两位补零、slug 小写连字符）；若阶段已归档，输出里的阶段目录会标「（已归档）」 |
| `state-check` 报步骤非法 | 改为合法枚举：min / standard 为 `discuss / plan / execute / verify / ship / done`，full 另有 `milestone`；`milestone` 只在 gsd-full 允许 |
| `init-check` 提醒占位符 | 把模板里 `<...>` 占位替换成实际内容（如 `| <域-01> |`）；表格缺列 / 状态非法按输出改 |
| `next` 提示「本步骤缺少 …」 | 按对应模板补写产物，不跳步（full 如 plan 缺 RESEARCH / VALIDATION、verify 缺 VERIFICATION；`milestone` 步骤不再把 `MILESTONES.md` 列为缺少，改提示加 `--archive` 或说明 config 会自动归档） |
| `config-check` exit 1 | `.planning/config.json` 类型 / 枚举 / 范围错或 JSON 解析失败：按 problems 逐条改 JSON（9 键类型与允许值见 §5.3），**或直接删除 `config.json` 回到全部默认值**；只有未知键 warning 时 exit 0，不必处理 |
| `config-check` exit 2 | 找不到 `.planning/` 或参数用法错：确认 `--root <项目根>` 正确；无 `.planning/` 先初始化 |
| `verify-collect` exit 1 | 当前阶段缺 `XX-VERIFICATION.md`，或表头缺 `核查项 / 类型 / 方式 / 结果 / 证据` 五列之一：派 Verifier 补写（表头五列齐全、`方式 = auto \| human`、`结果 = pass \| fail \| gap`），列名一字不改，补好重跑。脚本按 `config.uat_mode` 筛选：默认 `coverage-aware` 只列 `方式=human` 或 `结果!=pass` 项，`all` 列全部核查项 |
| `audit` exit 1 | 常见原因：ROADMAP 状态=完成的阶段缺 CONTEXT / PLAN / SUMMARY / UAT；UAT 或 VERIFICATION 有 `fail`；需求状态=完成但未被验证引用；需求闭环问题。按输出清单补产物或修状态（回退阶段状态、修结果并重验）；`audit` 只读不改文件。注意：缺 `XX-VERIFICATION.md` **只记 warning**（gsd-min 产物或未写，由 `XX-UAT.md` 兜底），不阻断 `audit`；缺 `XX-UAT.md` 才是问题；阶段已归档也能被扫到（归档后仍可 exit 0） |
| `milestone-close` exit 1 | 仍有阶段未完成，或仍有需求不在 {完成, 取消} / 未被验证引用——**exit 1 时不写盘是正确的**：先补齐未完成阶段与未闭环需求，再跑；`config.archive_on_milestone_close=true` 时自动归档（等价 `--archive`，不用再加参数），其他情况归档前先 `--dry-run` 看将移动的目录 |
| `coverage` exit 1 | 需求状态=完成但未被 `*-VERIFICATION.md` / `*-UAT.md` 引用：补验证引用（重验或把需求写进核查项 / UAT） |
| PlanChecker 用尽 `plan_check_rounds` 仍 fail | 停下列问题给用户，**不进 execute**；修 PLAN 后再复核，或调高 `plan_check_rounds`（0–5） |
| 验收失败 | UAT / VERIFICATION 记问题 → 回 `plan` 建修复任务或 `execute` 直接修 → 重验；失败记录保留在备注，不删改历史 |
| 子代理失败 / 超时 / 跑偏 | 缩小任务重派或主会话接手；核对是否越界改了文件（子代理不应写 `.planning/`）；后台任务用 `TaskOutput` 取结果 |
| `milestone` 中途中断 | 先看盘再动手：已有本节则不要重复追加，归档用 `milestone-close --archive --dry-run` 预览后再执行（`config.archive_on_milestone_close=true` 时本就会自动归档，无需再加 `--archive`）；已归档目录不要手工重命名 |
| 改已确认决策 / 需求 | 先改 CONTEXT（记原因日期）或 REQUIREMENTS / ROADMAP，再重估受影响任务并重验 |
| 改过 `config.json` 后行为没变 | 跑 `config-check` 确认生效值与 warnings；未知键会被忽略，非法值会 exit 1 |
| 工作目录不对 / 中文乱码 | 脚本一律带 `--root <项目根>`；中文输出异常时用 `--json` 或 `chcp 65001` 重试 |
| 无 Node 18+ | 按 `references/state-and-files.md` 字段清单人工核对对应命令的检查项，流程不卡死；有 Node 后补跑 `state-check` / `next` 对齐 |

## 8. 新会话验证清单

本仓库开发会话的技能列表已固定，以下需在新会话手工确认（安装后新开会话生效）：

- [ ] `skill_management` 应列出 `gsd-min` / `gsd-standard` / `gsd-full`（旧的 `gsd` 不再列出）
- [ ] 在一个空目录里说「**用 gsd-min 开个项目**」→ 读现状、问 ≤3 个关键问题、写根四件套，而不是直接写代码；无脚本、无 references
- [ ] 在 `examples/sample/` 上说「**用 gsd-standard 继续**」→ 应读出「**阶段 02、步骤 discuss**」，建议写 `02-CONTEXT.md`（而不是当新项目重新初始化）
- [ ] 在同一项目上说「**用 gsd-full 看看状态**」→ 读取 STATE / ROADMAP / config（若有），给出当前阶段与下一步
- [ ] full 脚本：`node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs audit --root examples/sample` 与 `... health --root examples/sample` 均 exit 0
- [ ] 到 verify 阶段：验收项**逐条单独提问**（1 问 = 1 条验收项、一次最多 2 条、多条分轮），而不是合并成一句「是否通过」；提问与汇报文案用内置 caveman 文风（§10），不堆命令与黑话；standard / full 的 PLAN「执行方式」写了判定与理由，自检默认派 Verifier
- [ ] 若某档无反应：确认 `~/.workbuddy/skills/gsd-<tier>/SKILL.md` 存在、frontmatter 含对应 `name` 与 `description`，然后重开会话

## 9. 不移植项（相对 GSD Core 原版）

以下 GSD Core 原版能力**未移植**到三档 skill 中：

- 66 个命令及 6 个命名空间（三档改为按阶段的自然语言路由 + 少量校验脚本）；
- hooks / statusline；
- 多 runtime 安装器与格式转换（仅面向 WorkBuddy 的用户级 skills 目录，配 `scripts/install.mjs`）；
- 自定义 agent 定义文件（子代理统一用 WorkBuddy `Agent` 工具的 `general-purpose` + skill 内 prompt 模板）；
- forensics、安全门禁、broken-windows 检测、跨 AI 评审等重型机制。

说明：`gsd-full` 已内置**轻量版**的 `audit` / `health` 一致性与状态检查，以及 `milestone-close` + `MILESTONES.md` + 可选归档的里程碑收尾，用于覆盖日常质量门禁；这与原版的里程碑审计 / 安全门禁不是同一量级，不视为移植了上述重型机制。

## 10. 内置 caveman 文风（三档通用）

三档默认启用、无需安装外部 skill；standard / full 规范见 `references/caveman.md`，min 内嵌精简版；面向用户的提问与汇报均适用。风格参考 [caveman](https://github.com/JuliusBrussee/caveman)：**先给结论、一句一义、payload 逐字照抄**。用户只需要回答「通过 / 不通过」，不需要先解码内部术语。

规则（粒度不变，仍遵守 1 问 = 1 条验收项）：

1. **先给结论、一句一义**：先说结果，一句只说一层意思；一句说清确认什么，再问「通过吗？」；一问 ≤2 句、每句尽量 ≤20 字，主动语态。
2. **一问只说一件事**：多个缺陷拆成多条问，不塞进一句话。
3. **证据只留最关键 1 个**：不罗列命令清单、配置键、类型标记与测试夹具细节。
4. **不写内部黑话**：删掉「验收项 N/M」「缺陷 N 修复」「临时 fixture 实测」「exit 0」「auto / pass」「config.xxx」这类前缀与术语；换成「测过，都正常」「自动归档」「全列出来」。
5. **payload 逐字照抄**：命令、路径、数字逐字保留原文，出现 `milestone-close --archive`、`158/158`、`2 条` 时不意译。
6. **知道何时不缩**：涉及安全、不可逆操作或用户明显困惑时写完整句子，不硬套短句。

对照示例（真实 UAT 改写）：

| 旧（难懂） | 新（大白话） |
|---|---|
| 验收项 1/5：缺陷 1 修复 —— `milestone-close --archive` 归档后，`audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next` 全部 exit 0（临时 fixture 实测）；`next`/`state-check` 标「已归档」。这条通过吗？ | 归档后 6 项检查都正常，显示「已归档」。通过吗？ |
| 验收项 2/5：缺陷 2+3 修复 —— `config.uat_mode=all` 时 `verify-collect` 列出全部 2 条（含 auto+pass 项）；`config.archive_on_milestone_close=true` 时 `milestone-close` 不带 `--archive` 也自动归档，随后 `audit` exit 0。这条通过吗？ | 拆成 2 问：①「开启全列后，2 条验收项都列出来。通过吗？」②「开启自动归档后，不带 `--archive` 也会归档，检查正常。通过吗？」 |

`XX-UAT.md` 表格仍按原格式逐条记录（验收项 / 结果 / 备注），验收粒度与 `.planning/` 产物格式不变；只改**面向用户提问与汇报的措辞**。
