# 路线图

<!-- 状态：待做 / 进行中 / 完成；阶段号补零两位 -->

| 阶段 | 名称 | 目标 | 状态 |
|---|---|---|---|
| 01 | research-and-decide | 调研 GSD 原版与 WorkBuddy 能力差异，输出对照表与适配形态建议 | 完成 |
| 02 | adapt-implementation | 按 Phase 01 确认的形态落地适配成品 | 完成 |
| 03 | validate-and-docs | 在真实项目上跑通核心循环并补使用文档 | 完成 |
| 04 | tier-design | 核对 WorkBuddy 全组件能力，产出全组件适配矩阵与 min / standard / full 三档规格 | 完成 |
| 05 | tier-implementation | 落地三个独立 skill（gsd-min / gsd-standard / gsd-full）、安装脚本与自动化测试 | 完成 |
| 06 | validation-and-release | 三档加载与演练验证、文档更新、1.0.0 发布 | 完成 |
| 07 | audit-fixes | 修复 gsd-full 独立审计发现的 4 个缺陷与 3 处文档漂移，发布 1.0.1 | 完成 |
| 08 | caveman-voice | 把 caveman 文风内置进三档 skill，UAT 提问与汇报默认短、直、白话 | 完成 |

> 里程碑 1：Phase 01–03（v0.2.0，已完成）。里程碑 2：Phase 04–06（v1.0.0 三档适配）。里程碑 3：Phase 07（v1.0.1 审计修复）。里程碑 4：Phase 08（内置 caveman 文风）。

## 阶段 08：内置 caveman 文风（caveman-voice）
- 交付物：
  - `skill/gsd-standard/references/caveman.md`、`skill/gsd-full/references/caveman.md`：内置文风规范
  - `skill/gsd-min/SKILL.md` 内嵌精简版；三档 `SKILL.md` / `references/loop.md` / `templates/UAT.md` 指向内置规范
  - `docs/USAGE.md` §10、`docs/COMPONENTS.md`、`CHANGELOG.md` Unreleased 同步
- 验收标准：
  - 三档默认启用 caveman 文风，无需安装外部 skill
  - UAT 提问按「一句说清 + 1 条关键证据 + 通过吗？」改写，1 问 = 1 条验收项不变
  - `node tests/smoke.mjs` 全部通过；`gsd-full audit --root .` 通过；三档安装目录与仓库一致
  - 版本号仍 1.0.1；工作区改动未提交
- 验收结果：通过（`08-UAT.md`，4 条 / 2 轮）

## 阶段 01：调研与形态决策（research-and-decide）
- 交付物：
  - GSD 原版核心能力 × WorkBuddy 能力差异对照表
  - 适配形态建议及理由（Skill / 插件 / 文档规范）
  - 经用户确认的后续实现范围
- 验收标准：
  - 对照表覆盖核心循环（discuss / plan / execute / verify）与状态文件
  - 用户确认形态建议
  - 产出写入 `.planning/phases/01-research-and-decide/`
- 验收结果：通过（见 `01-UAT.md`），确认形态 B

## 阶段 02：适配实现（adapt-implementation）
- 交付物：独立 skill `gsd`（源码 `skill/gsd/`）：薄 `SKILL.md` + `references/` + `templates/` + `scripts/gsd.mjs`（零依赖 Node），安装复制到 `~/.workbuddy/skills/gsd/`
- 验收标准：成品可被 WorkBuddy 加载/使用，核心循环步骤齐全；脚本冒烟通过
- 验收结果：通过（`02-UAT.md`）

## 阶段 03：验证与文档（validate-and-docs）
- 交付物：一次真实跑通的验证记录 + 安装使用说明
- 验收标准：在样例项目上完整走通 discuss → plan → execute → verify，换会话可从 `.planning/` 恢复
- 验收结果：通过（`03-UAT.md`）

## 阶段 04：三档规格设计（tier-design）
- 交付物：
  - `.planning/phases/04-tier-design/04-RESEARCH.md`：WorkBuddy 全组件能力事实 + 适配矩阵（用 / 降级 / 不用 + 落入档位）
  - `.planning/phases/04-tier-design/04-TIERS-SPEC.md`：三档规格（文件清单、流程与门禁、脚本命令、模板/引用清单、`config.json` 键、旧 `gsd` 迁移与档位兼容路径）
- 验收标准：
  - 组件矩阵覆盖 ≥10 类 WorkBuddy 组件，每类写出「用 / 降级 / 不用」并指明落在哪几档
  - 三档各自的文件清单、步骤、门禁、脚本命令具体到文件名与命令名，可直接照做
  - 规格包含旧 `gsd` → `gsd-standard` 迁移方案与三档共用 `.planning/` 的兼容约定
- 验收结果：通过（`04-UAT.md`，3 条 / 2 轮）

## 阶段 05：三档实现（tier-implementation）
- 交付物：
  - `skill/gsd-min/`（单文件 `SKILL.md`）
  - `skill/gsd-standard/`（由现行 `gsd` 迁移更名：`references/` ×4 + `templates/` ×10 + `scripts/gsd.mjs` 三命令）
  - `skill/gsd-full/`（standard + 进阶能力：RESEARCH 门禁、PlanChecker、wave 并行、`config.json`、里程碑归档、AUDIT/HEALTH、VERIFY-COLLECT、组件矩阵、扩展脚本）
  - `scripts/install.mjs`（按档 / 全装到 `~/.workbuddy/skills/`）
  - `tests/smoke.mjs`（三档结构、frontmatter、脚本命令与边界冒烟）
  - 旧 `skill/gsd/` → `skill/gsd-standard/` 迁移，旧安装 `~/.workbuddy/skills/gsd/` 清理
- 验收标准：
  - 三档文件清单与 `04-TIERS-SPEC.md` 一致
  - `node tests/smoke.mjs` 全部通过
  - standard / full 的脚本命令符合规格（含退出码与边界）
  - 三档已安装到 `~/.workbuddy/skills/`，旧 `gsd` 安装已迁移
- 验收结果：通过（`05-UAT.md`，4 条 / 2 轮）

## 阶段 06：验证与发布（validation-and-release）
- 交付物：
  - 三档加载验证（`skill_management` / `Skill` 按名加载）与 full 流程演练记录
  - 文档：`README.md`、`docs/USAGE.md`、`docs/COMPONENTS.md`、`CHANGELOG.md`、各 skill `README.md`
  - GitHub 提交并发布 v1.0.0
- 验收标准：
  - 三个 skill 均出现在已安装技能列表且可按名加载
  - 自动化测试通过；`docs/COMPONENTS.md` 与 `04-RESEARCH.md` 的矩阵一致
  - 文档覆盖三档选择、安装、切换、升级路径；提交已推送到 GitHub `main`
- 验收结果：通过（`06-UAT.md`，4 条 / 2 轮）；按用户确认打 `v1.0.0` tag 并建 GitHub Release

## 阶段 07：审计修复（audit-fixes）
- 交付物：
  - `07-AUDIT.md`：独立审计原始发现与修复状态
  - `skill/gsd-full/scripts/gsd.mjs`：4 个缺陷修复（归档感知、`uat_mode`、`archive_on_milestone_close`、min→full 兼容）
  - 文档与模板漂移修复（`references/config.md`、`components.md`、`loop.md`、`recovery.md`、`state-and-files.md`、`templates/MILESTONES.md`、`docs/USAGE.md`、`docs/COMPONENTS.md`、`CHANGELOG.md`）
  - `tests/smoke.mjs`：4 个修复的回归断言
  - 三档版本 1.0.1、安装同步、提交推送与 tag
- 验收标准：
  - 归档后 `audit` / `coverage` / `state-check` / `health` 均 exit 0（`--archive` 后实测）
  - `config.uat_mode = "all"` 时 `verify-collect` 列出全部核查项；`config.archive_on_milestone_close = true` 时 `milestone-close` 自动归档
  - min 完成的项目切 full 后 `audit` exit 0（仅 warning）
  - `node tests/smoke.mjs` 全部通过；仓库 `audit` exit 0
  - 三档版本号统一 1.0.1，已安装目录与仓库 `diff -r` 一致
- 验收结果：通过（`07-UAT.md`，5 条 / 3 轮）；发布 `v1.0.1`（commit + push main + tag + Release）
