# 状态与文件（state-and-files）—— gsd-full

所有状态都在项目根 `.planning/`，纯文本（Markdown + 可选 JSON），人类可读、可入 git；换会话 / 换人 / 换档都以磁盘产物为准。路径与字段遵循「三档共用约定」：min / standard / full 读写同一份 `.planning/`，full 只多不少（多 `config.json`、`XX-VALIDATION.md`、`XX-UI-SPEC.md`、`MILESTONES.md`、`archive/` 与 `milestone` 步骤）。

## 目录结构

```
.planning/
  PROJECT.md            项目目标、范围、约束、成功标准
  REQUIREMENTS.md       编号需求表（状态：待做 / 进行中 / 完成 / 取消）
  ROADMAP.md            阶段列表 + 状态表（状态：待做 / 进行中 / 完成）
  STATE.md              导航层：当前阶段与步骤、已完成、下一步、关键决策、未决问题
  config.json           （可选）full 配置，缺失 = 全部默认值；9 键见下与 config.md
  MILESTONES.md         （里程碑关闭时生成）里程碑记录，由 milestone-close 追加
  archive/              （可选）归档目录，milestone-close --archive 或 config.archive_on_milestone_close=true 时生成
    milestone-<YYYY-MM-DD>/
      XX-<slug>/        已归档的阶段目录（原 phases/XX-<slug>/ 整目录移入）
  phases/
    XX-<slug>/          每个阶段一个目录，XX 两位补零
      XX-CONTEXT.md     Discuss 产出：目标、决策与理由、约束、非目标
      XX-RESEARCH.md    Plan 调研（config.research != "off" 时必须；带来源的事实）
      XX-UI-SPEC.md     （可选）界面 / 交互规格：页面 / 组件 / 交互 / 状态 / 验收点
      XX-01-PLAN.md     任务计划（多 plan 时 XX-02-PLAN.md …）
      XX-01-SUMMARY.md  执行摘要（每个 plan 一份，与 PLAN 一一对应）
      XX-VALIDATION.md  PlanChecker 复核记录 + 测试映射（plan_check: true 时；false 时写「已关闭」+ 理由）
      XX-VERIFICATION.md 阶段核查表（核查项 / 类型 / 方式 / 结果 / 证据）
      XX-UAT.md         用户验收记录（每条验收项一行）
```

说明：

- 根四件套 `PROJECT.md` / `REQUIREMENTS.md` / `ROADMAP.md` / `STATE.md` 三档一致，始终存在（初始化后）。
- `config.json` 是可选的：**文件缺失 = 9 个键全取默认值**，不是错误；`config-check` 对缺失文件 exit 0 并给 info。
- `MILESTONES.md` 在首次 `milestone-close` 成功时生成（若已存在则追加一节，同日同阶段不重复）。
- `archive/` 只在 `milestone-close --archive` 或 `config.archive_on_milestone_close=true`（等价 `--archive`，无需显式加参数；用户要求归档时也可显式传）时生成；归档后 `.planning/phases/` 下的阶段目录被移入 `.planning/archive/milestone-<YYYY-MM-DD>/`。归档后脚本仍同时扫描 `phases/` 与 `archive/`（`phases/` 优先、归档兜底），校验不受影响。

## 命名约定

- 阶段号**两位补零**：`01`、`02`、…；阶段目录 `phases/XX-<slug>/`，slug 用小写连字符英文（如 `auth-login`、`tier-design`）。
- 阶段内文件**以 `XX-` 开头**：`XX-CONTEXT.md`、`XX-RESEARCH.md`、`XX-VERIFICATION.md`、`XX-UAT.md`、`XX-VALIDATION.md`、`XX-UI-SPEC.md`。
- 多 plan / 多 summary 用两位序号：`XX-01-PLAN.md`、`XX-02-PLAN.md` …；`XX-01-SUMMARY.md` 与 `XX-01-PLAN.md` 编号对应。
- 文件名与目录名保持一致的大小写与连字符风格；不要自造其它前缀（脚本按 `*-PLAN.md` / `*-VERIFICATION.md` / `*-UAT.md` 检索）。

## 字段约定

### REQUIREMENTS.md

表格列固定：`编号 | 需求 | 优先级 | 状态`

```
| 编号 | 需求 | 优先级 | 状态 |
|---|---|---|---|
| AUTH-01 | 用户可以邮箱+密码登录 | P0 | 待做 |
```

- 编号格式 `域-01`（域为大写字母，如 `AUTH-01`、`UI-02`），全局唯一。
- 状态仅允许：`待做` / `进行中` / `完成` / `取消`。`coverage` 与 `milestone-close` 按此判定：状态=完成但未被 VERIFICATION / UAT 引用 → 问题；状态=待做/进行中且未被 PLAN 引用 → warning；里程碑关闭要求全部需求 ∈ {完成, 取消}。

### ROADMAP.md

状态表列固定：`阶段 | 名称 | 目标 | 状态`；状态仅允许：`待做` / `进行中` / `完成`。

```
| 阶段 | 名称 | 目标 | 状态 |
|---|---|---|---|
| 01 | 登录 | 邮箱密码登录可用 | 待做 |
```

- 每阶段另写「交付物」「验收标准」（可验证、可观察）。
- 阶段状态=完成时，`audit` 会检查该阶段具备 CONTEXT、≥1 PLAN、≥1 SUMMARY、UAT，且 UAT 无 fail；`XX-UAT.md` 必须存在，`XX-VERIFICATION.md` 缺失只记 warning（gsd-min 产物或未写；由 `XX-UAT.md` 兜底）；若存在 VERIFICATION 则检查其无 fail（gap 记 warning）。阶段目录在 `phases/` 或 `archive/` 下都能被扫到。

### STATE.md（必填）

```
- 当前阶段：<两位阶段号 01 | 02 | … | —>
- 当前步骤：<步骤枚举>
- 更新时间：<YYYY-MM-DD>
```

- 三字段为**必填**（`state-check` 校验）；另含四个小节：`## 已完成`（`- [x]` 列表）、`## 下一步`、`## 关键决策`、`## 未决问题`。
- 步骤枚举（full）：`discuss | plan | execute | verify | ship | milestone | done`；其它值会被 `state-check` 判为非法。
- 无阶段时当前阶段填 `—`，步骤 `discuss`。

| 步骤 | 含义 |
|---|---|
| `discuss` | 本阶段讨论中（或还没开始） |
| `plan` | 规划中：Researcher / Planner / 10 条自检 / PlanChecker |
| `execute` | 执行中：按 wave 派 Executor |
| `verify` | 待验收：Verifier 核查 + `verify-collect` + 覆盖感知 UAT |
| `ship` | （可选）交付指引：git 核对、分支 / commit / PR 建议 |
| `milestone` | 里程碑收尾：Auditor（可选）→ `audit` → `milestone-close` |
| `done` | 全部阶段完成、里程碑已关闭（或有新里程碑时改回 `discuss`） |

### XX-CONTEXT.md

固定小节：目标 / 决策（选择 + 理由）/ 约束 / 非目标。`ui_phase: true` 或判定本阶段含界面 / 交互工作时必须另有 `XX-UI-SPEC.md`（页面 / 组件 / 交互 / 状态 / 验收点）。

### XX-01-PLAN.md

- 顶部 YAML frontmatter 元信息头：`phase / plan_no / waves / depends / files / requirements / must_haves`（`must_haves` 必须可断言）；头为元信息、正文任务结构不变；旧 PLAN 无头兼容（无 frontmatter 不报错）。
- 每个任务：名称、依赖、涉及文件、步骤、可验证的验收方式（含 `auto` / `human` 标注）、可否并行（wave）。
- **「执行方式」段必填**：`判定`（主会话直接做 | 派子代理）/ `子代理`（角色 × 任务）/ `理由`（按 `subagents.md` 场景表；主会话自做须写例外理由）。`config.research: "off"` 时在此注明「调研关闭（config.research=off）」。
- 计划末尾附 10 条自检（6 基础 + 4 full：需求覆盖矩阵 / CONTEXT 决策映射 / 风险与回滚 / 验证策略 auto-human 分离），逐条打勾。

### XX-VALIDATION.md

由 PlanChecker 复核得出、主会话落盘。定位 = **PlanChecker 复核记录 + 测试映射**（不改名）。结构：**轮次 / 复核人 / 检查项 / 问题 / 修订 / 测试映射 / 结论**，每轮一节，轮次 `1..plan_check_rounds`（默认 2；`0` 视为仅复核 1 次）；「测试映射」小节在「结论」前，表头 `| 验收项 | 验证方式（命令 / 文件：行号） | auto|human |`，每条验收 ↔ 至少一种验证方式（Nyquist 语义，auto 项给可运行命令）：

```
## 轮次 1
- 复核人：PlanChecker（子代理）
- 检查项：<...>
- 问题：阻塞 <...>；建议 <...>
- 修订：<PLAN 改了什么>
- 结论：pass | fail
```

`plan_check: false` 时不派 PlanChecker，写明「已关闭（config.plan_check=false）」+ 理由 + 主会话 10 条自检结论。

### XX-VERIFICATION.md

表头固定（顺序与列名照抄，`verify-collect` 依赖它）：

```
| 核查项 | 类型 | 方式 | 结果 | 证据 |
|---|---|---|---|---|
| <...> | 验收标准 / 需求 / 决策 | auto / human | pass / fail / gap | <命令输出 / 文件路径:行号> |
```

- `类型` ∈ {验收标准, 需求, 决策}；`方式` ∈ {`auto`, `human`}（`auto` 可自动验证，`human` 需用户判断）；`结果` ∈ {`pass`, `fail`, `gap`}。
- 表后附 `## 缺口清单`（缺口 → 建议修复任务）。

### XX-UAT.md

每条验收项一行（与提问一一对应）：`| 验收项 | 结果 | 备注 |`；结果写 `pass` 或问题描述。`uat_mode: "coverage-aware"` 时未提问的 `auto` 且 `pass` 项可在备注注明「覆盖感知跳过」。

### XX-01-SUMMARY.md

完成时间、改动文件、子代理（角色 × 任务 / 例外理由）、wave、结果、验收实测、遗留问题；`commit: "suggest"` 时另附建议 commit message（不自动执行）。

### MILESTONES.md

`# 里程碑记录` + 每节：`## <YYYY-MM-DD> 里程碑关闭`、`- 阶段：01 <阶段名>、02 <阶段名>`、`- 需求：共 <N> 条（完成 <N> / 取消 <N>）`；由 `milestone-close` 追加（同日同阶段不重复）。

## config.json 键表摘要

`.planning/config.json` 可选；**缺省即默认**。完整类型 / 枚举 / 规则见 `config.md`。

| 键 | 类型 | 默认 | 允许值 | 作用 |
|---|---|---|---|---|
| `research` | string | `"auto"` | `"auto"` / `"off"` | plan 前是否强制 `XX-RESEARCH.md` |
| `plan_check` | boolean | `true` | true / false | 是否派 PlanChecker 并写 `XX-VALIDATION.md` |
| `plan_check_rounds` | integer | `2` | 0–5 | PlanChecker 最多复核轮数（0 = 仅 1 次） |
| `subagents` | boolean | `true` | true / false | 是否默认派子代理（false = 主会话做，SUMMARY 记例外） |
| `wave_parallel` | boolean | `true` | true / false | execute 是否按 wave 并行派 Executor |
| `uat_mode` | string | `"coverage-aware"` | `"coverage-aware"` / `"all"` | `verify-collect` 筛选口径：`coverage-aware` 只列 `方式=human` 或 `结果!=pass` 项，`all` 列全部核查项 |
| `commit` | string | `"suggest"` | `"suggest"` / `"never"` | SUMMARY 是否给 commit message 建议 |
| `archive_on_milestone_close` | boolean | `false` | true / false | `true` = `milestone-close` 自动归档（等价 `--archive`，无需显式加参数） |
| `ui_phase` | boolean | `false` | true / false | 为 true 时 discuss 必须产出 `XX-UI-SPEC.md` |

规则摘要：文件缺失 = 全部默认；未知键 → warning（向前兼容）；类型 / 枚举 / 范围错 → problem（exit 1）。

## 脚本命令（9 个）

通用调用：`node <skill目录>/scripts/gsd.mjs <command> [--root <dir>] [--json] [--help]`（零依赖，仅 `node:fs` / `node:path`，Node 18+）。

| 命令 | 作用 | 退出码 |
|---|---|---|
| `init-check` | 校验根四件套与 ROADMAP / REQUIREMENTS；`config.json` 存在时同时校验（问题计入 problems） | 0 / 1 / 2 |
| `state-check` | 校验 STATE 必填字段、步骤枚举（含 `milestone`）、阶段目录（同时扫 `phases/` 与 `archive/`，归档目录标「（已归档）」） | 0 / 1 / 2 |
| `next` | 输出当前步骤、缺失产物与下一步建议（plan 提 RESEARCH / PlanChecker / VALIDATION；verify 提 `verify-collect` 与覆盖感知；`milestone` 提 `milestone-close` 且不把 `MILESTONES.md` 列为缺少，`archive_on_milestone_close=true` 时提示将自动归档、否则提示「需要归档时加 --archive」；`done` 提 `health` / 新里程碑）；阶段目录同时扫 `archive/`，归档标「（已归档）」 | 0 / 1 / 2 |
| `config-check` | 校验 `.planning/config.json`；缺失 → exit 0（info「使用默认值」）；未知键 warning；非法问题 exit 1 | 0 / 1 / 2 |
| `coverage` | 需求闭环追踪：REQUIREMENTS 每行是否在 `*-PLAN.md` 被引用（计划）、在 `*-VERIFICATION.md` 或 `*-UAT.md` 被引用（验证）；状态=完成但未验证 → 问题；待做/进行中未进 PLAN → warning；同时扫 `phases/` 与 `archive/` | 0 / 1 / 2 |
| `verify-collect` | 读当前阶段目录（`phases/` 或 `archive/`）的 `XX-VERIFICATION.md`（表头需含 核查项 / 类型 / 方式 / 结果 / 证据），按 `config.uat_mode` 筛：默认 `coverage-aware` 只列 `方式=human` 或 `结果!=pass` 的项，`all` 列全部核查项，输出待用户确认编号清单（含 1 问 = 1 条提醒）；文件缺失 / 表头不符 → exit 1；非法 config 按默认值并在「提醒」里写「config.json 有校验问题，已按默认值处理（先运行 config-check）」 | 0 / 1 / 2 |
| `audit` | 一致性审计（只读）：根文件 / STATE；ROADMAP 状态=完成的阶段具备 CONTEXT、≥1 PLAN、≥1 SUMMARY、UAT 且 UAT 无 fail；`XX-VERIFICATION.md` 缺失只记 warning（gsd-min 产物或未写；由 `XX-UAT.md` 兜底），存在则检查无 fail（gap → warning）；需求闭环（同 `coverage`）；阶段目录无 ROADMAP 行 → warning；同时扫 `phases/` 与 `archive/` | 0 / 1 / 2 |
| `health` | 只读概览：当前阶段 / 步骤、各阶段产物完成矩阵（归档阶段标「（归档）」）、需求统计、config 摘要、`MILESTONES.md` 记录数；同时扫 `archive/` | 0 / 2（缺 `.planning` 或 STATE 无法解析） |
| `milestone-close` | 里程碑收尾：校验所有阶段=完成、所有需求 ∈ {完成, 取消}，否则 exit 1 且不写盘；未决项（STATE「未决问题」/ SUMMARY「遗留问题」）非空默认拦截，`--allow-open-items` 放行；向 `MILESTONES.md` 追加一节（`## <YYYY-MM-DD> 里程碑关闭` / `- 阶段：…` / `- 需求：共 N 条（完成 N / 取消 N）`）；`config.archive_on_milestone_close=true` 时自动归档（等价 `--archive`，无需显式加参数），`--archive` 移动 `phases/*` 到 `archive/milestone-<YYYY-MM-DD>/`，`--version <X.Y|X.Y.Z>` 改为版本化归档目录 `archive/milestone-v<X.Y|X.Y.Z>/`（`MILESTONES.md` 追加「- 版本：v…」）；`--dry-run` 只报告（config 触发时会写「（config.archive_on_milestone_close=true）」）；非法 config 按默认值并在「提醒」里说明 | 0 / 1 / 2 |

通用约定：

- 参数：`--root <dir>`（默认 cwd）、`--json`（机器可读 JSON，含 `exitCode` 字段）、`--help`（exit 0）；`milestone-close` 额外支持 `--archive`、`--version <X.Y|X.Y.Z>`、`--allow-open-items`、`--dry-run`（未决项默认拦截，`--allow-open-items` 放行；`--version` 版本化归档目录）。读 config 的命令：`verify-collect` 读 `config.uat_mode`（`all` 列全部核查项；`--json` 的 `info.uatMode` 给出当前 `uat_mode`）、`milestone-close` 读 `config.archive_on_milestone_close`（`true` 等价 `--archive`）；config 非法时按默认值处理并在提醒里注明。未知命令 → exit 2。
- 退出码：`0` 通过 / 可用；`1` 校验发现问题（输出 problems 列表）；`2` 用法或环境错误（参数错、目录不存在、脚本异常）。
- 输出前缀 `[gsd <command>]`；`--json` 输出可直接被测试断言。
- 脚本不可用时（无 Node）按本文件字段清单人工核对，流程不因此卡住。

常用调用位置（详见 `loop.md`）：

```bash
node <skill目录>/scripts/gsd.mjs init-check  --root <项目根>     # 初始化后
node <skill目录>/scripts/gsd.mjs config-check --root <项目根>    # 改过 config.json 后
node <skill目录>/scripts/gsd.mjs verify-collect --root <项目根>  # verify 收集待确认项
node <skill目录>/scripts/gsd.mjs coverage --root <项目根>        # 需求闭环追踪
node <skill目录>/scripts/gsd.mjs audit --root .                  # milestone 前，须 exit 0
node <skill目录>/scripts/gsd.mjs milestone-close --root . --dry-run
node <skill目录>/scripts/gsd.mjs milestone-close --root . --archive
node <skill目录>/scripts/gsd.mjs health --root .                 # done 概览
```

## 写 / 改 `.planning/` 的纪律

- **以磁盘产物为准**：判断进度看文件是否存在、内容是否齐全，不靠记忆或聊天记录；`STATE.md` 与磁盘冲突时先对齐磁盘（`next` / `state-check` 会提示缺失产物）。
- **每完成一步立即更新 STATE**（当前步骤、已完成、下一步、更新时间），不要攒到最后；`milestone` / `done` 也一样。
- **不跳步**：不跳过 discuss 直接 plan、不跳过 verify 直接 milestone；确需跳过（如用户明确要求）在对应产物写明理由。
- **只有主会话写 `.planning/`**：子代理（Researcher / Planner / PlanChecker / Executor / Verifier / Auditor）只返回文本，产物由主会话落盘。
- **不擅自动 git**：不自动 `git commit` / `git push`；Ship 只给建议，由用户执行。
- **状态合法**：REQUIREMENTS 状态只写 `待做 / 进行中 / 完成 / 取消`；ROADMAP 状态只写 `待做 / 进行中 / 完成`；STATE 步骤只用 7 个枚举值。
- **归档只读**：`archive/milestone-<YYYY-MM-DD>/` 下的内容只读留档，不再改；新里程碑的 `phases/` 从 `01` 重新编号。
- **恢复**：用户说暂停时，把交接信息写进 `STATE.md` 的「下一步 / 未决问题」即可，不需要额外文件；详见 `recovery.md`。
