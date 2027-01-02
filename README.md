# GSD × WorkBuddy 适配

> **状态落盘 · 门禁前置 · 验收逐条。**

把 [GSD（Get Shit Done）](https://github.com/open-gsd/gsd-core) 的核心循环适配成 WorkBuddy 三档独立 skill：**`gsd-min`**（极简，1 文件）/ **`gsd-standard`**（标准，18 文件）/ **`gsd-full`**（全量，24 文件），版本统一 **1.1.2**。三档共用同一套 `.planning/`（纯 Markdown）产物约定，换会话可恢复、可换档继续；用户只说「gsd」时默认走标准档。

**English**: GSD (Get Shit Done) is a spec-driven workflow for AI coding agents. This repo adapts its core loop into three independent WorkBuddy skills — `gsd-min` / `gsd-standard` / `gsd-full`, all at v1.1.2, sharing one plain-Markdown `.planning/` convention. MIT licensed.

## 工作方式

每个阶段走同一套五步循环：

1. **discuss** — 动手前把实现决策问清，落成 `XX-CONTEXT.md`
2. **plan** — 拆任务、排依赖、过计划自检，产出 `XX-01-PLAN.md`
3. **execute** — 逐任务按验收方式实测（standard / full 默认派子代理干重活）
4. **verify** — Verifier 核查 + 逐条 UAT 问你，fail 就回炉重修
5. **ship / milestone**（可选）— 提交指引、里程碑收尾与归档

## 文档地图

| 想做什么 | 去哪 |
|---|---|
| 看一遍全流程（从初始化到第二次循环结束，含换会话恢复与验收不通过） | [docs/TUTORIAL.md](docs/TUTORIAL.md) |
| 查选档 / 安装 / 产物约定 / 脚本命令 / UAT 细则 / 换档 | [docs/USAGE.md](docs/USAGE.md) |
| 查 WorkBuddy 组件适配边界（用 / 降级 / 不用） | [docs/COMPONENTS.md](docs/COMPONENTS.md) |
| 查版本变更 | [CHANGELOG.md](CHANGELOG.md) |

## 三档总表

| 维度 | `gsd-min`（极简） | `gsd-standard`（标准） | `gsd-full`（全量） |
|---|---|---|---|
| 文件数 | 1（`SKILL.md`，223 行） | 18 | 24 |
| 流程 | 初始化 → discuss → plan → execute → verify（四步循环） | 同左 + 可选 ship | 同左 + 可选 ship + `milestone` |
| references / templates | 无（最小骨架内嵌） | references ×5 / templates ×10 | references ×7 / templates ×14 |
| 子代理 | 不强制（主会话默认，任务大可自派） | 默认开（Researcher / Planner / Executor / Verifier，例外留痕） + 并行提速（平衡）：拆细整波并发 / 自检并行 / 调研前置 | 全角色（+ PlanChecker / Auditor）+ wave 并行 + 后台可选 |
| 门禁与验收 | 计划 4 条内嵌自检；UAT 逐条（1 问 = 1 条） | 6 条自检；Verifier 默认 + UAT 逐条 | RESEARCH 门禁 + PlanChecker 复核（`XX-VALIDATION.md`）+ 10 条自检 + 覆盖感知验收（只问 `human` / 非 pass 项） |
| 脚本 | 无 | 3 命令：`init-check` / `state-check` / `next` | 10 命令：上述 3 个 + `config-check` / `coverage` / `verify-collect` / `verify-fingerprint` / `audit` / `health` / `milestone-close` |
| config.json | 无 | 无 | 支持（`.planning/config.json`，9 个键，缺省即默认） |
| 里程碑收尾 | 无 | 无 | `milestone-close` + `MILESTONES.md` + 版本化归档（哨兵排除、未决项拦截，详见 [USAGE §校验脚本](docs/USAGE.md#校验脚本)） |
| 适用场景 | 小项目、原型、快速迭代、无 Node 常驻环境 | 常规项目、需要子代理与结构化校验 | 长周期、多阶段、需要质量门禁与一致性审计 |

> 子代理防卡（`gsd-standard` / `gsd-full`）：子代理命令必须显式超时（建议单条 ≤180000ms、默认 120000ms），不得用 `run_in_background: true` 起普通验证命令后 `TaskOutput block: true` 长等（界面会停在「正在确认 `<task_id>` 的状态」）；主会话判定卡住（≥3 分钟无新进展）→ 停后台任务 → 收窄重派（≤1 次）或接手。详见 [docs/USAGE.md](docs/USAGE.md)。

## 目录结构

```
skill/gsd-min/            极简档（1 个文件）
  SKILL.md                单文件自包含：四步循环、产物骨架、UAT 规则、恢复、升级提示
skill/gsd-standard/       标准档（18 个文件）
  SKILL.md                薄编排入口：流程路由 + 核心原则 + 纪律
  README.md               安装 / 目录 / 命令 / 变更记录
  references/             loop.md / subagents.md / state-and-files.md / recovery.md / caveman.md（×5）
  templates/              10 个 .planning 产物模板
  scripts/gsd.mjs         零依赖校验脚本（3 命令）
skill/gsd-full/           全量档（24 个文件）
  SKILL.md                薄编排入口：流程路由 + full 门禁 + config 摘要 + 10 命令
  README.md               安装 / 目录 / 命令 / 关系 / 变更记录
  references/             loop / subagents / state-and-files / config / components / recovery / caveman（×7）
  templates/              14 个模板（根四件套 + 阶段 8 个 + config.json + MILESTONES.md）
  scripts/gsd.mjs         零依赖校验脚本（10 命令）
scripts/install.mjs       安装脚本：把三档复制到 ~/.workbuddy/skills/gsd-<tier>（支持 dry-run / 清理旧安装）
scripts/measure-tokens.mjs 会话 token 用量聚合器（只读本地会话记录，选档 / 优化参考）
tests/smoke.mjs           冒烟测试：`node tests/smoke.mjs`（仓库根执行，零依赖）
docs/USAGE.md             使用手册（选档 / 安装 / 核心循环 / 脚本 / UAT / 恢复 / 换档 / config / 故障速查）
docs/TUTORIAL.md          全流程对话案例（从项目开始到第二次循环结束）
docs/COMPONENTS.md        WorkBuddy 全组件适配矩阵（组件 / 结论 / 三档 / 方式）
CHANGELOG.md              版本变更记录
```

> 项目自身的 GSD 开发记录（`.planning/`）不入库：`.gitignore` 已忽略，本地保留，流程与三档产物约定一致。

## 安装

在仓库根执行安装脚本（零依赖，需要 Node 18+）：

```bash
node scripts/install.mjs --profile all                     # 安装全部三档（默认）
node scripts/install.mjs --profile standard                # 只装某一档：min | standard | full
node scripts/install.mjs --dry-run                         # 只打印将执行的动作，不写文件
node scripts/install.mjs --profile all --cleanup-legacy    # 同时删除旧版 gsd 安装目录（显式传入才删，不存在则跳过）
```

行为：把 `skill/gsd-<tier>` 递归复制到 `~/.workbuddy/skills/gsd-<tier>`（覆盖安装 = 先清目标目录再复制）；三档互相独立，可同时安装。

手动复制（Git Bash / PowerShell 各一例，三档目录一并复制）：

```bash
# Git Bash
mkdir -p ~/.workbuddy/skills
for t in min standard full; do cp -r "skill/gsd-$t" ~/.workbuddy/skills/; done
```

```powershell
# PowerShell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.workbuddy\skills" | Out-Null
"min","standard","full" | ForEach-Object { Copy-Item -Recurse "skill\gsd-$_" "$env:USERPROFILE\.workbuddy\skills\gsd-$_" }
```

只装一档把循环换成对应目录即可，例如 `cp -r skill/gsd-standard ~/.workbuddy/skills/gsd-standard`。

安装后**新开一个会话**生效（技能列表在会话启动时加载）。卸载 = 删除 `~/.workbuddy/skills/gsd-*` 对应目录。安装参数与升级细节见 [USAGE §安装](docs/USAGE.md#安装)。

## 快速开始

在任意项目里对助手说（显式触发：输入 `@` 选技能或直接说档名 /「gsd」；不会对日常任务自动生效。显式触发后助手第一步先调用 `Skill` 工具加载技能再按流程落盘；`done` 状态下提新需求 / 新问题会开新阶段进 discuss；一个阶段循环内一路跑到底，不在步骤之间停下问「要不要继续」，只在门禁要用户拍板时用 `AskUserQuestion` 提问）：

```
用 gsd-min 帮我做个 <小项目>          # 极简档：单文件、四步循环
用 gsd-standard 开个项目              # 标准档（显式）
用 gsd 按流程做 <你的需求>            # 只说「gsd」→ 默认走标准档
用 gsd-full 规划这个多阶段项目        # 全量档：质量门禁 + 里程碑
用 gsd-standard 继续                  # 从 .planning/STATE.md 记录的步骤接着做
```

第一次用？跟一遍 [docs/TUTORIAL.md](docs/TUTORIAL.md) 的对话案例，从初始化到第二次循环结束。

脚本用法（可选，用于结构校验与下一步推导）：

```bash
# 标准档 3 命令
node ~/.workbuddy/skills/gsd-standard/scripts/gsd.mjs init-check  --root <项目根>
node ~/.workbuddy/skills/gsd-standard/scripts/gsd.mjs state-check --root <项目根>
node ~/.workbuddy/skills/gsd-standard/scripts/gsd.mjs next        --root <项目根> --json

# 全量档 10 命令
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs init-check      --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs state-check     --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs next            --root <项目根> --json
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs config-check    --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs coverage        --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs verify-collect  --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs verify-fingerprint --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs audit           --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs health          --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs milestone-close --root <项目根> [--archive] [--version <X.Y|X.Y.Z>] [--allow-open-items] [--dry-run]
```

未安装时可直接用仓库内脚本，如 `node skill/gsd-full/scripts/gsd.mjs audit --root <项目根>`。通用参数：`--root <dir>`（默认当前目录）、`--json`、`--help`；未知命令 exit 2。退出码：`0` 通过 / 可用；`1` 校验发现问题；`2` 用法或环境错误。

各命令作用与关键行为见 [USAGE §校验脚本](docs/USAGE.md#校验脚本)；核心循环五步与 `.planning/` 产物约定见 [USAGE §核心循环五步](docs/USAGE.md#核心循环五步) 与 [USAGE §.planning/ 约定](docs/USAGE.md#planning-约定)；换会话恢复见 [USAGE §恢复与换会话](docs/USAGE.md#恢复与换会话)。

## 不移植项（相对 GSD Core 原版）

66 个具体命令 + 6 个命名空间路由、hooks / statusline / 上下文余量监控、npx 安装器与多 runtime 转换、自定义 agent 定义文件、forensics / 安全与包合法性门禁 / broken-windows 账本 / 跨 AI 评审收敛。`gsd-full` 已提供轻量版 `audit`（一致性审计）/ `health`（只读概览）/ `milestone-close`（里程碑收尾与归档）。取舍依据见 [USAGE §其他](docs/USAGE.md#其他)。

## License

[MIT](LICENSE) © 2026-2027 Lan ty

**模型负责生成，流程负责兜底。**
