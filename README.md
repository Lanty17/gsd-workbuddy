# GSD × WorkBuddy 适配

> **English**: [GSD (Get Shit Done)](https://github.com/open-gsd/gsd-core) is a spec-driven workflow for AI coding agents. This repo adapts its core loop into three independent WorkBuddy skills — **`gsd-min`** (single file), **`gsd-standard`** (18 files), and **`gsd-full`** (24 files) — all at **v1.0.2**. State lives in plain Markdown under `.planning/`, so work resumes across sessions. Install via `node scripts/install.mjs` (or copy `skill/gsd-<tier>/` into `~/.workbuddy/skills/`), verify with `node tests/smoke.mjs` (7 groups, 158 checks), read `docs/USAGE.md` for usage. MIT licensed.

把 [GSD（Get Shit Done）](https://github.com/open-gsd/gsd-core) 的核心循环适配成 WorkBuddy 三档独立 skill：**`gsd-min`**（极简）/ **`gsd-standard`**（标准）/ **`gsd-full`**（全量），版本统一 **1.0.2**。三档共用同一套 `.planning/`（纯 Markdown）产物约定，换会话可恢复、可换档继续；用户只说「gsd」时默认走标准档。

- 调研对照：`open-gsd/gsd-core` 原版 × WorkBuddy 平台能力（14 维度差异分析）见 `.planning/phases/01-research-and-decide/01-RESEARCH.md`
- 本项目自身的开发记录（Phase 01~07）都在 `.planning/`，按同样的 discuss → plan → execute → verify 流程留档
- 样例项目：`examples/sample/`（零依赖 Node 待办 CLI，完整跑过一轮循环）
- 文档：`docs/USAGE.md`（使用手册）、`docs/COMPONENTS.md`（WorkBuddy 全组件适配矩阵）
- 变更记录：`CHANGELOG.md`

## 三档总表

| 维度 | `gsd-min`（极简） | `gsd-standard`（标准） | `gsd-full`（全量） |
|---|---|---|---|
| 文件数 | 1（`SKILL.md`，219 行） | 17 | 23 |
| 流程 | 初始化 → discuss → plan → execute → verify（四步循环） | 同左 + 可选 ship | 同左 + 可选 ship + `milestone` |
| references / templates | 无（最小骨架内嵌） | references ×4 / templates ×10 | references ×6 / templates ×14 |
| 子代理 | 不强制（主会话默认，任务大可自派） | 默认开（Researcher / Planner / Executor / Verifier，例外留痕） | 全角色（+ PlanChecker / Auditor）+ wave 并行 + 后台可选 |
| 门禁与验收 | 计划 4 条内嵌自检；UAT 逐条（1 问 = 1 条） | 6 条自检；Verifier 默认 + UAT 逐条 | RESEARCH 门禁 + PlanChecker 复核（`XX-VALIDATION.md`）+ 10 条自检 + 覆盖感知验收（只问 `human` / 非 pass 项） |
| 脚本 | 无 | 3 命令：`init-check` / `state-check` / `next` | 9 命令：上述 3 个 + `config-check` / `coverage` / `verify-collect` / `audit` / `health` / `milestone-close` |
| config.json | 无 | 无 | 支持（`.planning/config.json`，9 个键，缺省即默认） |
| 里程碑收尾 | 无 | 无 | `milestone-close` + `MILESTONES.md` + 归档（`archive/`，`config.archive_on_milestone_close: true` 或 `--archive`） |
| 适用场景 | 小项目、原型、快速迭代、无 Node 常驻环境 | 常规项目、需要子代理与结构化校验 | 长周期、多阶段、需要质量门禁与一致性审计 |

## 目录结构

```
skill/gsd-min/            极简档（1 个文件）
  SKILL.md                单文件自包含：四步循环、产物骨架、UAT 规则、恢复、升级提示
skill/gsd-standard/       标准档（18 个文件）
  SKILL.md                薄编排入口：流程路由 + 核心原则 + 纪律
  README.md               安装 / 目录 / 命令 / 变更记录
  references/             loop.md / subagents.md / state-and-files.md / recovery.md（×4）
  templates/              10 个 .planning 产物模板
  scripts/gsd.mjs         零依赖校验脚本（3 命令）
skill/gsd-full/           全量档（24 个文件）
  SKILL.md                薄编排入口：流程路由 + full 门禁 + config 摘要 + 9 命令
  README.md               安装 / 目录 / 命令 / 关系 / 变更记录
  references/             loop / subagents / state-and-files / config / components / recovery（×6）
  templates/              14 个模板（根四件套 + 阶段 8 个 + config.json + MILESTONES.md）
  scripts/gsd.mjs         零依赖校验脚本（9 命令）
scripts/install.mjs       安装脚本：把三档复制到 ~/.workbuddy/skills/gsd-<tier>（支持 dry-run / 清理旧安装）
tests/smoke.mjs           冒烟测试：7 组 158 项（结构 / frontmatter / min / standard / full / install / 样例回归）
examples/sample/          样例项目：按流程建成的 todo CLI（含完整 .planning 产物）
docs/USAGE.md             使用手册（选档 / 各档用法 / 切换升级 / 故障速查 / 验证清单）
docs/COMPONENTS.md        WorkBuddy 全组件适配矩阵（组件 / 结论 / 三档 / 方式）
CHANGELOG.md              版本变更记录（1.0.2 / 1.0.1 / 1.0.0 / 0.2.0 / 0.1.0）
.planning/                本仓库自己的项目记录（PROJECT / REQUIREMENTS / ROADMAP / STATE / phases/）
```

## 安装

在仓库根执行安装脚本（零依赖，需要 Node 18+）：

```bash
node scripts/install.mjs --profile all                     # 安装全部三档（默认）
node scripts/install.mjs --profile standard                # 只装某一档：min | standard | full
node scripts/install.mjs --dry-run                         # 只打印将执行的动作，不写文件
node scripts/install.mjs --profile all --cleanup-legacy    # 同时清理旧安装（见「从旧 gsd 迁移」）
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

安装后**新开一个会话**生效（技能列表在会话启动时加载）。卸载 = 删除 `~/.workbuddy/skills/gsd-*` 对应目录。

## 快速开始

在任意项目里对助手说（显式触发，不会对日常任务自动生效）：

```
用 gsd-min 帮我做个 <小项目>          # 极简档：单文件、四步循环
用 gsd-standard 开个项目              # 标准档（显式）
用 gsd 按流程做 <你的需求>            # 只说「gsd」→ 默认走标准档
用 gsd-full 规划这个多阶段项目        # 全量档：质量门禁 + 里程碑
用 gsd-standard 继续                  # 恢复到 .planning/STATE.md 记录的步骤
```

脚本用法（可选，用于结构校验与下一步推导）：

```bash
# 标准档 3 命令
node ~/.workbuddy/skills/gsd-standard/scripts/gsd.mjs init-check  --root <项目根>
node ~/.workbuddy/skills/gsd-standard/scripts/gsd.mjs state-check --root <项目根>
node ~/.workbuddy/skills/gsd-standard/scripts/gsd.mjs next        --root <项目根> --json

# 全量档 9 命令
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs init-check      --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs state-check     --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs next            --root <项目根> --json
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs config-check    --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs coverage        --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs verify-collect  --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs audit           --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs health          --root <项目根>
node ~/.workbuddy/skills/gsd-full/scripts/gsd.mjs milestone-close --root <项目根> [--archive] [--dry-run]
```

未安装时可直接用仓库内脚本，如 `node skill/gsd-full/scripts/gsd.mjs audit --root <项目根>`。通用参数：`--root <dir>`（默认当前目录）、`--json`、`--help`；未知命令 exit 2。

退出码：`0` 通过 / 可用；`1` 校验发现问题；`2` 用法或环境错误。

测试（仓库根执行，零依赖）：`node tests/smoke.mjs` —— 7 组（结构 / frontmatter / min / standard / full / install / 样例回归）共 158 项断言，全部通过。

## 从旧 `gsd` 迁移

- 仓库内旧的单档 `skill/gsd/` 已更名为 `skill/gsd-standard/`，内容与现行 `gsd-standard` 等价（仅更名、版本 1.0.0、三档描述），不再单独提供旧目录。
- 已装过旧版的话，旧安装目录 `~/.workbuddy/skills/gsd/` 用安装脚本清理：

  ```bash
  node scripts/install.mjs --profile all --cleanup-legacy
  ```

  `--cleanup-legacy` 仅在显式传入时删除旧目录（不存在则提示跳过），加 `--dry-run` 可先预览。
- 触发词：旧版的「用 gsd …」习惯保持不变 —— 用户只说「gsd」或「按 GSD 流程」默认走 `gsd-standard`；明确说 `gsd-min` / `gsd-full` 才用另外两档。
- 已有的 `.planning/` 产物无需迁移，`gsd-standard` 直接可读。

## 验证状态

| 项 | 状态 | 说明 |
|---|---|---|
| Phase 01–03（v0.2.0 历史） | 完成（历史记录） | 调研与形态决策、单档 skill 实现、样例演练与文档；`examples/sample/` `node --test` 6/6 |
| Phase 04 三档规格设计 | 完成 | `04-TIERS-SPEC.md`：三档总表、共用 `.planning/` 约定、迁移 / 安装 / 测试与文档清单 |
| Phase 05 三档实现 | 完成 | 3 个 skill（`gsd-min` 1 文件 / `gsd-standard` 17 / `gsd-full` 23）+ `scripts/install.mjs` + `tests/smoke.mjs`（7 组 139 项全过） |
| Phase 06 文档与发布 | 完成（v1.0.0） | README / `docs/USAGE.md` / `docs/COMPONENTS.md` / `CHANGELOG.md` / 各 skill README 统一三档口径；发布提交见 git 历史 |
| Phase 07 审计修复 | 完成（v1.0.1） | 4 个缺陷修复（归档后校验同扫 `phases/` + `archive/`、`verify-collect` 读 `uat_mode`、`milestone-close` 读 `archive_on_milestone_close`、min→full 缺 VERIFICATION 降 warning）+ 文档/模板漂移修复 + 冒烟回归增至 7 组 158 项 |
| Phase 08 内置 caveman 文风 | 完成（v1.0.2） | 三档默认内置 caveman 文风（standard/full `references/caveman.md`、min 内嵌精简版），提问与汇报先给结论、一句一义、payload 逐字照抄；不改 UAT 粒度与产物格式 |
| 真实加载与触发 | 通过 | `skill_management` 列出 `gsd-min` / `gsd-standard` / `gsd-full`（旧 `gsd` 不再列出）；新会话已按名加载 `gsd-full` 成功（三档 frontmatter 同构）；install 副本与仓库 `diff -r` 一致 |

## 不移植项（相对 GSD Core 原版）

66 个具体命令 + 6 个命名空间路由、hooks / statusline / 上下文余量监控、npx 安装器与多 runtime 转换、自定义 agent 定义文件、forensics / 安全与包合法性门禁 / broken-windows 账本 / 跨 AI 评审收敛。`gsd-full` 已提供轻量版 `audit`（一致性审计）/ `health`（只读概览）/ `milestone-close`（里程碑收尾与归档）。详见 `01-RESEARCH.md` §4.4 与 `docs/USAGE.md` §不移植项。

## License

[MIT](LICENSE) © 2026-2027 Lan ty
