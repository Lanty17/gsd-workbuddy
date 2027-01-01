# Phase 04 规格：gsd 三档（min / standard / full）

- 版本：三档统一 `1.0.0`
- 依据：`04-CONTEXT.md`（用户确认：三个独立 skill + 极简/标准/全量 + 全组件矩阵）、`04-RESEARCH.md`（组件事实与适配结论）
- 本文件是 Phase 05 实现的唯一依据；Phase 05 若需偏离，先改本文件并记录原因

## 1. 共用约定（三档一致，保证可换档）

1. **根产物**：项目根 `.planning/` 下 `PROJECT.md`、`REQUIREMENTS.md`、`ROADMAP.md`、`STATE.md`。
2. **阶段目录**：`.planning/phases/XX-<slug>/`，阶段号两位补零，slug 小写连字符；阶段内文件以 `XX-` 开头。
   - 共用阶段产物：`XX-CONTEXT.md`、`XX-01-PLAN.md`（多 plan 用 `XX-02-PLAN.md`…）、`XX-01-SUMMARY.md`、`XX-UAT.md`
   - standard 起追加：`XX-RESEARCH.md`（可选）、`XX-VERIFICATION.md`
   - full 追加：`XX-VALIDATION.md`、`XX-UI-SPEC.md`（可选）、`config.json`（根）、`MILESTONES.md`（根）、`archive/`
3. **STATE.md 必填字段**（三档同）：
   ```
   - 当前阶段：<两位阶段号 | —>
   - 当前步骤：<步骤枚举>
   - 更新时间：<YYYY-MM-DD>
   ## 已完成 / ## 下一步 / ## 关键决策 / ## 未决问题
   ```
   - 步骤枚举：min / standard = `discuss | plan | execute | verify | ship | done`；full = 上面 + `milestone`
4. **产物命名与语义**：
   - REQUIREMENTS 表格列：`编号 | 需求 | 优先级 | 状态`，状态：待做 / 进行中 / 完成 / 取消；编号格式 `域-01`（域大写字母）
   - ROADMAP 表格列：`阶段 | 名称 | 目标 | 状态`，状态：待做 / 进行中 / 完成
   - CONTEXT 结构：目标 / 决策 / 约束 / 非目标
   - PLAN 每任务：依赖 / 文件 / 步骤 / 验收；含「执行方式」段（判定 / 子代理 / 理由）
5. **UAT 硬规则（三档同）**：1 个 `AskUserQuestion` 问题只对应 1 条验收项；`header` ≤12 字；选项「通过 / 不通过」；一次最多 2 条（min 简化为一轮 1 条），多条分轮；禁止合并成「是否验收通过」。
6. **不擅自 `git commit` / `git push`**；Ship 只给指引。
7. **子代理**：一律 `Agent`（`subagent_type: "general-purpose"`），自包含 prompt；子代理不写 `.planning/`；主会话落盘。
8. **触发词与默认归属**（description 需互相区分）：
   - `gsd-min`：仅用户明确说 `gsd-min` / 「极简 GSD」时
   - `gsd-standard`：用户说 `gsd-standard` / 「GSD 标准流程」/ 只说「gsd」或「按 GSD 流程」时（默认档）
   - `gsd-full`：仅用户明确说 `gsd-full` / 「GSD 全量流程」时
   - 三者均写明「普通问答和日常编码任务不要调用」
9. **frontmatter 必填**：`name`（=目录名）、`description`、`description_zh`、`description_en`、`version: 1.0.0`、`display_name`、`display_name_en`、`visibility: "public"`。
10. **脚本通用约定**（standard / full）：`node scripts/gsd.mjs <command> [--root <dir>] [--json] [--help]`；退出码 `0` 通过可用 / `1` 校验发现问题 / `2` 用法或环境错误；输出前缀 `[gsd <command>]`；零依赖（仅 `node:fs`/`node:path`）。

## 2. 三档总表

| 维度 | gsd-min（极简） | gsd-standard（标准） | gsd-full（全量） |
|---|---|---|---|
| 文件数 | 1（`SKILL.md`） | 17 | 23 |
| 流程步骤 | 初始化 → discuss → plan → execute → verify | 同左 + 可选 ship | 同左 + 可选 ship + `milestone` |
| 阶段产物 | CONTEXT / PLAN / SUMMARY / UAT | + RESEARCH（可选）/ VERIFICATION | + VALIDATION / UI-SPEC（可选）/ MILESTONES |
| 子代理 | 不强制（一句可选提示） | 场景表默认开 + 例外留痕（Researcher / Planner / Executor / Verifier） | 全角色（+ PlanChecker / Auditor）+ wave 并行 + 后台可选 |
| 计划门禁 | 4 条内嵌自检 | 6 条自检 | RESEARCH（除非 config 关）+ Planner 草案 + PlanChecker 复核（≤N 轮，记 VALIDATION）+ 10 条自检 |
| 验收门禁 | 逐条确认（1 问=1 条） | Verifier 子代理默认 + UAT 逐条 | Verifier + 覆盖感知（只问 `human` / 非 pass）+ UAT 逐条 |
| 脚本 | 无 | 3 命令 | 9 命令 |
| config.json | 无 | 无 | 支持（9 个键，缺省即默认） |
| 模板 | 内嵌最小骨架 | 10 个模板文件 | 14 个模板文件 |
| references | 无 | 4 个 | 6 个 |
| 里程碑收尾 | 无 | 无 | `milestone-close` + `MILESTONES.md` + 可选归档 |
| 适用场景 | 小项目 / 快速迭代 / 无常驻脚本环境 | 常规项目 / 需要子代理与结构化校验 | 长周期、多阶段、需要质量门禁与审计的项目 |

## 3. `gsd-min` 规格

**目录**：`skill/gsd-min/SKILL.md`（唯一文件；无 references / templates / scripts / README）。

**frontmatter**：`name: gsd-min`；`display_name: "GSD Min"`；`description_zh/en`：极简版四步循环、内嵌最小产物约定、无脚本；触发词见 §1.8。

**正文必须包含（约 160–220 行）**：
1. 定位与适用边界（何时用 / 不用）
2. 核心原则（4 条：产物先落盘、先问再做、按步推进不跳步、诚实汇报）
3. 初始化：读现状 → `AskUserQuestion` ≤3 问 → 写根四件套（附内嵌精简骨架）→ 展示路线图确认
4. 每阶段四步：discuss（1–3 个决策 → `XX-CONTEXT.md`）→ plan（拆任务 → `XX-01-PLAN.md`，4 条自检：覆盖 / 可验收 / 依赖无环 / 不越界）→ execute（按序做 → `XX-01-SUMMARY.md`）→ verify（自查 → 逐条问用户 → `XX-UAT.md`）
5. 最小产物约定（内嵌）：根四件套表格骨架 + STATE 字段 + 阶段产物清单；文件命名与 §1.2/§1.3 相同
6. 验收规则：逐条确认；1 问 = 1 条验收项；一次 1 条；禁止合并问句
7. 恢复：读 `STATE.md` → 核对磁盘 → 接着做
8. 纪律：不擅自 commit；不夸大结果；子代理不强制（任务大可自派）
9. 升级提示：装 `gsd-standard` / `gsd-full` 可读同一 `.planning/`，按需补 `VERIFICATION` / `RESEARCH` 等产物即可

## 4. `gsd-standard` 规格

**来源**：现行 `skill/gsd/` 原样迁移更名（`skill/gsd/` → `skill/gsd-standard/`）。

**文件清单（17）**：
```
SKILL.md  README.md
references/loop.md  references/subagents.md  references/state-and-files.md  references/recovery.md
templates/PROJECT.md  REQUIREMENTS.md  ROADMAP.md  STATE.md  CONTEXT.md  RESEARCH.md  PLAN.md  SUMMARY.md  VERIFICATION.md  UAT.md
scripts/gsd.mjs
```

**改动点（仅这两类文件）**：
- `SKILL.md`：`name: gsd-standard`；`version: 1.0.0`；`display_name: "GSD Standard"`；description 三处改为「标准版 / 用户只说 gsd 时默认本档 / 明确 gsd-min / gsd-full 时用对应档」；正文开头加一行「三档体系：gsd-min 更轻 / 本档 / gsd-full 更全」。
- `README.md`：标题改 `gsd-standard`，安装示例改 `gsd-standard`，变更记录加 1.0.0（更名 + 三档体系）。
- 其余 15 个文件内容**不变**（脚本输出前缀仍为 `[gsd ...]`；0.2.0 规则全部保留）。

**脚本命令（3）**：`init-check` / `state-check` / `next`（沿用现有实现与退出码）。

## 5. `gsd-full` 规格

**目录（23 文件）**：
```
SKILL.md                     薄编排：路由表 + full 专属门禁 + config 摘要 + 9 命令 + 纪律
README.md                    安装/目录/命令/与另外两档关系/变更记录
references/loop.md           各步执行手册（含 ship 增强、milestone、失败回退）
references/subagents.md      6 角色 prompt 模板 + 场景表 + wave/后台规则
references/state-and-files.md  目录结构 / 字段 / config / 命令 / 退出码
references/config.md         config.json 9 键：类型、默认值、枚举、缺省即默认规则
references/components.md     WorkBuddy 全组件适配矩阵（来自 04-RESEARCH 的落地版）
references/recovery.md       暂停/继续/换会话/故障
templates/PROJECT.md REQUIREMENTS.md ROADMAP.md STATE.md
templates/CONTEXT.md RESEARCH.md PLAN.md VALIDATION.md SUMMARY.md VERIFICATION.md UAT.md UI-SPEC.md
templates/config.json MILESTONES.md
scripts/gsd.mjs              零依赖；9 命令
```
（`templates/` = 4 根 + 8 阶段 + `config.json` + `MILESTONES.md` = 14；合计 1+1+6+14+1 = 23）

### 5.1 流程步骤与门禁

**STATE 步骤枚举**：`discuss | plan | execute | verify | ship | milestone | done`。

| 步骤 | 动作 | 产物 | 门禁 |
|---|---|---|---|
| init | 同 standard；config 可选（无文件 = 默认值） | 根四件套 | `init-check` exit 0 |
| discuss | 1–3 个决策（同 standard）；当 `config.ui_phase: true` 或 CONTEXT 判定本阶段含界面 / 交互工作时，必须写 `XX-UI-SPEC.md`，否则不要求 | `XX-CONTEXT.md`、（`XX-UI-SPEC.md`） | 每条决策有选择+理由；非目标写清；UI 阶段须有 UI-SPEC |
| plan | ① `config.research != "off"` → 派 **Researcher** 写 `XX-RESEARCH.md`（事实带来源）；`off` → 在 PLAN 注明。② **Planner** 子代理出 `XX-01-PLAN.md` 草案。③ 10 条自检（standard 6 条 + 需求覆盖矩阵逐条映射 REQ-ID / CONTEXT 决策逐条映射任务 / 风险与回滚 / 验证策略 auto-human 分离）。④ `plan_check: true` 时派 **PlanChecker** 复核，写 `XX-VALIDATION.md`，最多 `plan_check_rounds` 轮；用尽仍 fail → 停下列问题，不进 execute。 | `XX-RESEARCH.md`、`XX-01-PLAN.md`、`XX-VALIDATION.md` | 10 条自检全过 + VALIDATION 结论 pass（或 plan_check=false 并写明） |
| execute | 依赖分层成 wave；`wave_parallel: true` 且同波 ≥2 任务 → 同消息并行派多个 **Executor**（长任务可 `run_in_background` + `TaskOutput`）；`subagents: false` → 主会话做并在 SUMMARY 写例外；不自动 commit（`commit: "suggest"` 时给建议 message） | `XX-01-SUMMARY.md`（每 plan 一份；记 wave / 子代理 / 改动 / 验收 / 遗留） | 每任务按验收方式实测通过 |
| verify | 派 **Verifier**（只读、干净上下文）写 `XX-VERIFICATION.md`（表格列：核查项 \| 类型 \| 方式(auto/human) \| 结果 \| 证据）。跑 `verify-collect` 取待确认清单；`uat_mode: "coverage-aware"` → 只把 `方式=human` 或 `结果!=pass` 的项交用户；`all` → 全部验收项。UAT 仍 1 问 = 1 条、一次 ≤2。 | `XX-VERIFICATION.md`、`XX-UAT.md` | 所有核查项 pass；UAT 无 fail；否则回 Plan/Execute |
| ship（可选） | 检查 `git status --short` / `git diff --stat`；核对与 SUMMARY 一致；给分支名、commit message、PR 标题/正文模板；`gh` 可用时给 `gh pr create` 示例（或用 GitHub 连接器建 PR），**用户确认后执行**；不自动执行。完成后：还有下一阶段 → `discuss`；否则 → `milestone` | 建议文本（可记入 SUMMARY/UAT 备注） | 用户确认 |
| milestone | ① 派 **Auditor**（可选，语义审计；至少运行 `audit`）；② `audit` 无 problems；③ `milestone-close` 写 `MILESTONES.md`（`archive_on_milestone_close: true` 或用户要求时 `--archive` 归档 `phases/` → `archive/milestone-<date>/`）；④ 更新 STATE → `done`（或新里程碑 `discuss`） | `MILESTONES.md`（+ 归档目录） | `audit` exit 0；`milestone-close` exit 0 |
| done | 全部完成；可给最终 Ship 总结 / `health` 概览 | — | — |

### 5.2 `config.json`（`.planning/config.json`，可选；缺省即默认）

| 键 | 类型 | 默认 | 允许值 | 作用 |
|---|---|---|---|---|
| `research` | string | `"auto"` | `"auto"` / `"off"` | plan 前是否强制 RESEARCH 产物 |
| `plan_check` | boolean | `true` | true / false | 是否派 PlanChecker 复核并写 VALIDATION |
| `plan_check_rounds` | integer | `2` | 0–5 | PlanChecker 最多复核轮数（0 = 仅 1 次） |
| `subagents` | boolean | `true` | true / false | 是否默认派子代理（false = 主会话做，SUMMARY 记例外） |
| `wave_parallel` | boolean | `true` | true / false | execute 是否按 wave 并行派 Executor |
| `uat_mode` | string | `"coverage-aware"` | `"coverage-aware"` / `"all"` | UAT 只问 human 项，还是全部问 |
| `commit` | string | `"suggest"` | `"suggest"` / `"never"` | 是否在 SUMMARY 给 commit message 建议（`never` = 不提） |
| `archive_on_milestone_close` | boolean | `false` | true / false | milestone-close 默认是否 `--archive` |
| `ui_phase` | boolean | `false` | true / false | 为 `true` 时 discuss 必须产出 `XX-UI-SPEC.md`；`false` 且无界面工作时不要求 |

规则：文件缺失 = 全部默认；未知键 → warning（向前兼容）；类型 / 枚举 / 范围错 → problem（exit 1）。

### 5.3 脚本命令（9）

| 命令 | 作用 | 关键行为 | 退出码 |
|---|---|---|---|
| `init-check` | 根四件套与 ROADMAP/REQUIREMENTS 校验 | 同 standard；`config.json` 存在时同时校验（问题计入 problems） | 0/1/2 |
| `state-check` | STATE 字段 / 步骤枚举（含 `milestone`）/ 阶段目录 | 同 standard | 0/1/2 |
| `next` | 当前步骤 + 缺失产物 + 下一步建议 | full 文案：plan 提 RESEARCH/PlanChecker/VALIDATION；verify 提 verify-collect 与覆盖感知；`milestone` 提 milestone-close；`done` 提 health / 新里程碑 | 0/1/2 |
| `config-check` | 校验 `.planning/config.json` | 缺失 → exit 0（info「使用默认值」）；未知键 warning；非法问题 1 | 0/1/2 |
| `coverage` | 需求闭环追踪 | REQUIREMENTS 每行 → 是否在 `*-PLAN.md` 被引用（计划）、在 `*-VERIFICATION.md` 或 `*-UAT.md` 被引用（验证）；问题：状态=完成但未被验证引用；warning：待做/进行中且未在 PLAN 引用；输出表 + 统计 | 0/1/2 |
| `verify-collect` | 收集待用户确认的验收项 | 读 STATE 当前阶段目录的 `XX-VERIFICATION.md`（表头需含 核查项/类型/方式/结果/证据）；筛出 `方式=human` 或 `结果!=pass`；输出编号清单（含 1 问 = 1 条提醒）；文件缺失 / 表头不符 → 1 | 0/1/2 |
| `audit` | 一致性审计（只读） | 检查：根文件/STATE；ROADMAP 状态=完成的阶段具备 CONTEXT、≥1 PLAN、≥1 SUMMARY、VERIFICATION、UAT 且 UAT 无 fail、VERIFICATION 无 fail（gap → warning）；需求闭环问题（同 coverage）；阶段目录无对应 ROADMAP 行 → warning | 0/1/2 |
| `health` | 只读概览 | 当前阶段/步骤；各阶段产物完成矩阵；需求统计；config 摘要；MILESTONES.md 记录数 | 0 / 2（缺 .planning 或 STATE 无法解析） |
| `milestone-close` | 里程碑收尾 | 校验：所有阶段=完成、所有需求∈{完成, 取消}，否则 exit 1 且不写盘；向 `MILESTONES.md` 追加一节（日期、阶段清单、需求统计；同日同阶段不重复）；`--archive` 移动 `phases/*` 到 `archive/milestone-<YYYY-MM-DD>/`；`--dry-run` 只报告 | 0/1/2 |

通用参数：`--root <dir>`（默认 cwd）、`--json`、`--help`（exit 0）。未知命令 → exit 2。

### 5.4 `gsd-full/references/` 内容要点

| 文件 | 必含内容 |
|---|---|
| `loop.md` | 状态流转（含 milestone）；init / discuss / plan / execute / verify / ship / milestone 各节（输入、动作、产物、门禁、失败回退）；10 条计划自检；UAT 规则；失败回退速查 |
| `subagents.md` | 平台事实；默认场景表（含 PlanChecker/Auditor）；并行与 wave、后台；6 个角色 prompt 模板（Researcher / Planner / PlanChecker / Executor / Verifier / Auditor）；主会话收尾 |
| `state-and-files.md` | 目录树（含 config / VALIDATION / UI-SPEC / MILESTONES / archive）；字段约定；命名；STATE 字段与步骤；脚本命令表与退出码；config 键表指向 `config.md` |
| `config.md` | 9 个键的完整表格、默认值、未知键策略、「缺省即启用」原则、`config-check` 用法 |
| `components.md` | WorkBuddy 全组件适配矩阵（用 / 降级 / 不用 + 三档），及本 skill 内各组件使用位置索引 |
| `recovery.md` | 暂停 / 继续 / 换会话；`milestone` 中途恢复；常见故障（含 audit/verify-collect/milestone-close 失败处理）；档位切换注意 |

### 5.5 `gsd-full/templates/` 差异说明

- 与 standard 同名模板（PROJECT / REQUIREMENTS / ROADMAP / STATE / CONTEXT / RESEARCH / PLAN / SUMMARY / UAT）：与 standard 一致或只加注释。
- `PLAN.md`：自检提示写 10 条（6 基础 + 4 full）。
- `VERIFICATION.md`：表头 `| 核查项 | 类型 | 方式 | 结果 | 证据 |`，注释说明 `方式 = auto | human`。
- `VALIDATION.md`（新）：轮次 / 复核人 / 检查项 / 问题 / 修订 / 结论。
- `UI-SPEC.md`（新）：页面 / 组件 / 交互 / 状态 / 验收点。
- `MILESTONES.md`（新）：里程碑记录模板（`# 里程碑记录` + 一节示例）。
- `config.json`（新）：默认值的 JSON 示例。

## 6. `gsd-full/SKILL.md` 要点

1. 资源表（references ×6 / templates ×14 / scripts 9 命令）
2. 核心原则（5 条，full 版强调：质量门禁前置、子代理默认开、覆盖感知验收）
3. 流程路由表（含 `milestone`）；初始化应同时读 `config.json`（若存在）
4. full 专属门禁摘要（RESEARCH、PlanChecker、wave、覆盖感知 UAT、audit + milestone）
5. config 摘要（指向 `config.md`）
6. 脚本 9 命令
7. 各步必读
8. 执行纪律（同 standard + 10 条自检 + 里程碑收尾）

## 7. 迁移、安装与测试

### 7.1 迁移（旧 `gsd` → 三档）
- 仓库：`git mv skill/gsd skill/gsd-standard`；新增 `skill/gsd-min/`、`skill/gsd-full/`；旧 `skill/gsd` 不再存在。
- 安装：`~/.workbuddy/skills/gsd/` 由 `gsd-standard/` 取代；使用 `scripts/install.mjs --profile all --cleanup-legacy` 清理旧目录。
- 文档：README / USAGE / skill README 全部改为三档说法；`examples/sample/README.md` 的「用 gsd 继续」改为 `gsd-standard`。
- 历史：`.planning/phases/01-03/` 中的旧路径与措辞不改（历史记录）。

### 7.2 仓库新增文件
- `scripts/install.mjs`：
  - 用法：`node scripts/install.mjs [--profile min|standard|full|all] [--dry-run] [--cleanup-legacy] [--help]`；默认 `--profile all`
  - 行为：把 `skill/gsd-<profile>` 递归复制到 `~/.workbuddy/skills/gsd-<profile>`（覆盖 = 先清目标目录再复制）；`--dry-run` 只打印；`--cleanup-legacy` 仅在显式传入时删除 `~/.workbuddy/skills/gsd/`（不存在 → info）；源缺 `SKILL.md` → exit 1
  - 退出码：0 成功 / 1 IO 或源缺失 / 2 用法错误
- `tests/smoke.mjs`（零依赖，`node tests/smoke.mjs`）：分组断言，失败 exit 1：
  1. **结构**：三档文件集合与 §3/§4/§5 一致（min 1 / standard 17 / full 23）
  2. **frontmatter**：三档 `name` = 目录名、`version: 1.0.0`、description 含档位区分与「不自动触发」语义、必填键齐全
  3. **min 行为约束**：无 `scripts/` / `references/` / `templates/` 子目录；SKILL.md 含初始化/四步/UAT 规则/恢复/升级提示关键词
  4. **standard 脚本**：仓库根 `init-check`/`state-check`/`next` exit 0；`examples/sample` 同；空目录 exit 2；未知命令 exit 2；`--json` 合法
  5. **full 脚本**：仓库根 `state-check`/`next`/`health`/`config-check`/`coverage`/`audit` exit 0；临时 fixture：完整闭环（audit 0、milestone-close 0 且生成 MILESTONES.md、`--archive` 移动 phases）；缺口 fixture（coverage 1、audit 1、milestone-close 1 且不写盘）；坏 config → config-check 1；未知键 → warning 且 0；缺 config → 0；`verify-collect` 只收 `human`/非 pass 项；`state-check` 接受 `milestone` 步骤、拒绝非法步骤
  6. **安装脚本**：`--dry-run --profile all` 不改文件、exit 0；未知 profile exit 2
  7. **样例回归**：`examples/sample` 下 `node --test` 6/6
- `CHANGELOG.md`（仓库根）：`1.0.0`（三档体系 + 全组件矩阵 + full 能力 + 改名迁移）、`0.2.0`、`0.1.0`
- `docs/COMPONENTS.md`：公开版全组件矩阵（与 04-RESEARCH §2 一致，中文表述去内部化）

### 7.3 文档更新（Phase 06）
- `README.md`：三档总表、安装（install.mjs / 手动复制）、触发示例、目录结构（skill/gsd-min|standard|full、scripts、tests）、迁移（旧 `gsd` → `gsd-standard`，说「用 gsd」默认标准档）、验证状态
- `docs/USAGE.md`：选档指引；min 用法；standard 用法（原内容归位）；full 用法（步骤与门禁、config 表、9 命令、VA/VERIFICATION 方式列、里程碑收尾）；三档切换与升级；故障速查；验证清单
- `docs/COMPONENTS.md`：全组件矩阵（组件 / 结论 / 三档 / 方式）
- `skill/gsd-standard/README.md`、`skill/gsd-full/README.md`：改/写安装、目录、命令、变更记录
- `examples/sample/README.md`：触发示例改 `gsd-standard`
- 版本号：三档 `SKILL.md` frontmatter 均为 `1.0.0`

## 8. 与 04-CONTEXT 决策的对应

| CONTEXT 决策 | 本规格落点 |
|---|---|
| 三个独立 skill | §2、§3、§4、§5、§7.1 |
| 三档边界（极简/标准/全量） | §2 总表、§3、§4、§5.1–5.3 |
| 全组件适配 | §1.7、§5.2、§5.4（components.md）、§7.2（docs/COMPONENTS.md）；依据 `04-RESEARCH.md` §2 |
| 三档共用 `.planning/` 约定 | §1.1–1.5 |
| 旧 `gsd` → `gsd-standard` 迁移 | §7.1、§7.2（install.mjs `--cleanup-legacy`） |
| 版本 1.0.0 | §1.9、§4、§7.2、§7.3 |
