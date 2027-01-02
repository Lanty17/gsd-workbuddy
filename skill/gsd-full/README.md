# gsd-full —— GSD 全量工作流（WorkBuddy 适配全量版）

本目录是 skill 源码。三档（`gsd-min` / `gsd-standard` / `gsd-full`）互相独立，可同时安装、按需选档；安装 = 把 `skill/gsd-full` 整个目录复制到用户级 skills 目录。

## 安装

在**仓库根**执行（推荐，一次装齐三档）：

```bash
node scripts/install.mjs --profile full
```

手动复制：

```bash
# Windows（Git Bash）
cp -r skill/gsd-full ~/.workbuddy/skills/gsd-full
# 或 PowerShell
Copy-Item -Recurse skill\gsd-full "$env:USERPROFILE\.workbuddy\skills\gsd-full"
```

安装后新开一个会话，即可通过 skill 名 `gsd-full` 触发。**仅当用户明确说 `gsd-full` /「GSD 全量流程」时使用**；说 `gsd-min` 用极简档，说 `gsd-standard` /「GSD 标准流程」/ 只说「gsd」用标准档；普通问答和日常编码任务不要调用。显式 @skill 或点选本技能后，助手第一步先调用 `Skill` 工具加载本技能再按流程执行；`done` 状态下提新需求 / 新问题视作新阶段，进 discuss 并落盘。一个阶段循环内（discuss → plan → execute → verify）一路跑到底，不在步骤之间停下问「要不要继续」；只在门禁要用户拍板时用 `AskUserQuestion` 提问。

三档独立、可同时安装到 `~/.workbuddy/skills/`，互不覆盖（分属 `gsd-min` / `gsd-standard` / `gsd-full` 三个目录）。

## 目录（24 个文件）

```
gsd-full/
├── SKILL.md                       薄编排入口（流程路由 + full 门禁 + config 摘要 + 10 命令 + 纪律）
├── README.md                      本文件（安装 / 目录 / 命令 / 关系 / 变更记录）
├── references/
│   ├── loop.md                    各步执行手册（含 ship 增强、milestone、10 条自检、失败回退）
│   ├── subagents.md               6 角色 prompt 模板 + 场景表 + wave / 后台规则
│   ├── state-and-files.md         .planning 目录结构与字段约定 + 命令与退出码
│   ├── config.md                  config.json 9 键：类型、默认值、枚举、缺省即默认规则
│   ├── components.md              WorkBuddy 全组件适配矩阵（用 / 降级 / 不用 + 三档）
│   ├── caveman.md                 内置 caveman 文风规范（默认启用、无需外部 skill）
│   └── recovery.md                暂停 / 继续 / 换会话 / milestone 中途恢复 / 故障
├── templates/
│   ├── PROJECT.md                 项目目标、范围、约束、成功标准
│   ├── REQUIREMENTS.md            编号需求表（待做 / 进行中 / 完成 / 取消）
│   ├── ROADMAP.md                 阶段表与每阶段验收标准
│   ├── STATE.md                   导航层（当前阶段 / 步骤 / 已完成 / 下一步 / 决策 / 未决问题）
│   ├── CONTEXT.md                 讨论产出：目标、决策、约束、非目标
│   ├── RESEARCH.md                调研：问题、带来源的事实、对计划的影响、遗留未知
│   ├── PLAN.md                    任务计划（每任务：依赖 / 文件 / 步骤 / 验收 / 执行方式）
│   ├── VALIDATION.md              PlanChecker 复核记录：轮次 / 复核人 / 检查项 / 问题 / 修订 / 结论
│   ├── SUMMARY.md                 执行摘要：改动 / wave / 子代理 / 验收 / 遗留
│   ├── VERIFICATION.md            核查表：核查项 / 类型 / 方式（auto 或 human）/ 结果 / 证据
│   ├── UAT.md                     用户验收逐条记录
│   ├── UI-SPEC.md                 界面规格：页面 / 组件 / 交互 / 状态 / 验收点
│   ├── config.json                默认值示例（9 键）
│   └── MILESTONES.md              里程碑记录（# 里程碑记录 + 一节示例）
└── scripts/
    └── gsd.mjs                    零依赖校验脚本（10 命令）
```

提问与汇报文案使用内置 caveman 文风规范（`references/caveman.md`），默认启用、无需外部 skill。

## 校验脚本（10 命令）

```bash
node <skill目录>/scripts/gsd.mjs --help
node <skill目录>/scripts/gsd.mjs init-check      --root <项目根>
node <skill目录>/scripts/gsd.mjs state-check     --root <项目根>
node <skill目录>/scripts/gsd.mjs next            --root <项目根> --json
node <skill目录>/scripts/gsd.mjs config-check    --root <项目根>
node <skill目录>/scripts/gsd.mjs coverage        --root <项目根>
node <skill目录>/scripts/gsd.mjs verify-collect  --root <项目根>
node <skill目录>/scripts/gsd.mjs verify-fingerprint --root <项目根>
node <skill目录>/scripts/gsd.mjs audit           --root <项目根>
node <skill目录>/scripts/gsd.mjs health          --root <项目根>
node <skill目录>/scripts/gsd.mjs milestone-close --root <项目根> [--archive] [--version <X.Y|X.Y.Z>] [--allow-open-items] [--dry-run]
```

| 命令 | 参数 | 作用 |
|---|---|---|
| `init-check` | `--root` `--json` | 根四件套与 ROADMAP / REQUIREMENTS 校验；`config.json` 存在时一并校验 |
| `state-check` | `--root` `--json` | STATE 必填字段 / 步骤枚举（含 `milestone`）/ 阶段目录校验 |
| `next` | `--root` `--json` | 当前步骤 + 缺失产物 + 下一步建议（full 文案） |
| `config-check` | `--root` `--json` | 校验 `.planning/config.json`：缺失 exit 0（用默认值）、未知键 warning、非法值 exit 1 |
| `coverage` | `--root` `--json` | 需求闭环：REQUIREMENTS 每行是否被 PLAN（计划）与 VERIFICATION / UAT（验证）引用 |
| `verify-collect` | `--root` `--json` | 从 `XX-VERIFICATION.md` 收集待确认项：默认 `方式=human` 或 `结果!=pass`，`config.uat_mode=all` 时列出全部 |
| `verify-fingerprint` | `--root` `--json` | 生成可粘贴的 VERIFICATION 指纹行（覆盖 SUMMARY 与其「改动文件」），供 audit stale 重查 |
| `audit` | `--root` `--json` | 一致性审计（只读）：根文件 / STATE / 已完成阶段产物齐备性 / 需求闭环 / ROADMAP 对齐；同时扫 `phases/` 与 `archive/`，缺 VERIFICATION 只 warning（UAT 缺失仍是 problem） |
| `health` | `--root` `--json` | 只读概览：当前阶段与步骤、产物矩阵、需求统计、config 摘要、MILESTONES 记录数 |
| `milestone-close` | `--root` `--json` `--archive` `--version <X.Y\|X.Y.Z>` `--allow-open-items` `--dry-run` | 里程碑收尾：校验全部阶段完成与需求闭环；未决项默认拦截、`--allow-open-items` 放行 → 追加 `MILESTONES.md`；`config.archive_on_milestone_close: true` 或 `--archive` 时归档 `phases/`；`--version` 版本化归档目录，归档排除哨兵目录；`--dry-run` 只报告 |

- 通用参数：`--root <dir>`（默认当前目录）、`--json`、`--help`（exit 0）；未知命令 exit 2。`milestone-close` 额外支持 `--archive`、`--version <X.Y|X.Y.Z>`、`--allow-open-items`、`--dry-run`；未决项默认拦截、`--allow-open-items` 放行；`--version` 版本化归档目录、归档排除哨兵目录；`config.archive_on_milestone_close: true` 时无需 `--archive` 即自动归档。
- 退出码：`0` 通过 / 可用；`1` 校验发现问题；`2` 用法或环境错误。
- 零依赖（仅 `node:fs` / `node:path`），需要 Node 18+。

## config.json 9 键速查（`.planning/config.json`，可选，缺省即默认）

| 键 | 默认 |
|---|---|
| `research` | `"auto"` |
| `plan_check` | `true` |
| `plan_check_rounds` | `2` |
| `subagents` | `true` |
| `wave_parallel` | `true` |
| `uat_mode` | `"coverage-aware"` |
| `commit` | `"suggest"` |
| `archive_on_milestone_close` | `false` |
| `ui_phase` | `false` |

文件缺失 = 全部默认；未知键 → warning（向前兼容）；类型 / 枚举 / 范围错 → problem / exit 1。完整说明与枚举见 `references/config.md`。

## 与另外两档的关系

三档共用同一套 `.planning/` 约定（根四件套、`phases/XX-<slug>/` 目录、`XX-` 前缀命名、STATE 必填字段与步骤枚举、UAT 硬粒度规则），**任何一档建立的 `.planning/` 都能换档继续**：

- `gsd-min`：极简版，单文件、无脚本，只保留四步循环与逐条验收（步骤枚举与标准档相同 `discuss | plan | execute | verify | ship | done`，不强制子代理）。
- `gsd-standard`：标准版，核心循环 + 子代理默认开 + UAT 逐条 + `init-check` / `state-check` / `next` 三命令。
- `gsd-full`（本档）：在标准版之上增加 RESEARCH 门禁、PlanChecker 复核（`XX-VALIDATION.md`）、wave 并行执行、覆盖感知验收、`config.json`、里程碑收尾（`MILESTONES.md` + 可选归档）与 10 命令脚本。步骤枚举多一个 `milestone`。

从 `gsd-min` / `gsd-standard` 升级到 `gsd-full`（或直接换档）：装好本档后在同一项目里继续，按 `next` 提示补齐 full 要求的产物即可：

- `XX-RESEARCH.md`：plan 前若 `research != "off"` 需补（或把 `research` 设为 `"off"` 并在 PLAN 注明）。
- `XX-VALIDATION.md`：`plan_check: true` 时需补 PlanChecker 复核记录（或把 `plan_check` 设为 `false` 并在 PLAN 写明）。
- `XX-VERIFICATION.md`：建议补（含 `方式` auto / human 列，`verify-collect` 依赖该列筛选待确认项）；缺它时 `audit` 只给 warning（由 `XX-UAT.md` 兜底），不阻断。
- 界面 / 交互阶段补 `XX-UI-SPEC.md`（`ui_phase: true` 时必需）。
- 收尾阶段补 `MILESTONES.md`（由 `milestone-close` 生成）与 `.planning/config.json`（可选）。

反向换档（`full` → `standard` / `min`）无需删除任何文件，多余产物被忽略即可。

## 子代理防卡

子代理命令守则 + 主会话卡住处置；本档与 `gsd-standard` 适用，`gsd-min` 不适用：

- **子代理命令守则（防卡住）**：子代理跑命令必须显式超时（`timeout` 参数，建议单条 ≤180000ms、默认 120000ms），不无限等；不得用 `run_in_background: true` 起普通验证命令后再 `TaskOutput block: true` 长等（界面会停在「正在确认 `<task_id>` 的状态」）；只有服务 / 常驻进程才后台，用 `TaskOutput block: false` 短轮询（单次 ≤30 秒）且有界后停掉（`TaskStop` 或按 `task_id` 终止）；命令超时、进程挂住、后台任务不返回 → 立刻停止（杀进程 / `TaskStop`），写进输出的「问题」并附最后一条命令与最后输出；不重试空等、不改超时再来一轮
- **卡住判定与处置（主会话）**：子代理 ≥3 分钟无新进展（无新文件改动 / 新输出）或界面停在「正在确认 `<task_id>` 的状态」→ 按卡住处理：① 看最后一条动作定位卡在哪条命令 ② 停掉后台任务（`TaskStop` 或按 `task_id` 终止）③ 收窄任务重派（同一卡住任务重派 ≤1 次）或主会话接手 ④ 记入 `SUMMARY` / `STATE`

## 变更记录

- **1.1.3**（2027-01-02）：新增「子代理防卡」（与 standard 同口径）：「子代理命令守则（防卡住）」+「卡住判定与处置（主会话）」；`SKILL.md` / `references/subagents.md` / `references/loop.md` / `references/recovery.md` 同步；三档版本号统一 1.1.3。
- **1.1.2**（2027-01-02）：随三档统一 1.1.2；本档规则无改动（standard 新增「并行提速（平衡）」规则，min / full 不适用）。
- **1.1.1**（2027-01-02）：补齐显式触发链（三档 SKILL.md 的 description 显式触发口径、「显式触发硬规则」、`done` 路由改为「新需求 / 新问题 → 新阶段 discuss 并落盘」）与「连续跑完一个循环」纪律；full 档 `--version` 等号 / 空格写法统一接受 `X.Y` / `X.Y.Z`，补齐 `--version` 与 `--allow-open-items` 文档；smoke 扩到 300 条断言；三档版本号统一 1.1.1。
- **1.1.0**（2027-01-01）：原版逐阶段对照审计的 8 条差距全部闭环——新增 `verify-fingerprint` 与 VERIFICATION 内容指纹 stale 重查、`milestone-close --version` 版本化归档与未决项拦截、verify 失败诊断闭环、断点恢复与 UAT 断点续问、重 plan 拦截、PLAN YAML 头与 VALIDATION 测试映射、阶段作废流程；同步修正文档计数与命令漂移；三档版本号统一 1.1.0。
- **1.0.2**（2027-01-01）：内置 caveman 文风（三档默认、不依赖外部 skill）：先给结论、一句一义、payload 逐字照抄，面向用户的提问与汇报默认短直白话；standard/full 规范见 `references/caveman.md`，min 内嵌精简版；不改 UAT 粒度与 `.planning/` 产物格式；三档版本号统一 1.0.2，standard / full 文件数分别 18 / 24（full 10 命令脚本）。
- **1.0.1**（2027-01-01）：修复审计发现的 4 个缺陷——归档后 `audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next` 同时扫描 `phases/` 与 `archive/`；`verify-collect` 读取 `config.uat_mode`；`milestone-close` 读取 `config.archive_on_milestone_close`；完成阶段缺 `XX-VERIFICATION.md` 降为 warning（UAT 兜底）。同步文档与模板漂移。
- **1.0.0**（2027-01-01）：初版（全量档：三档体系、9 命令脚本、9 个 config 键、6 个子代理角色、里程碑收尾与归档）。
