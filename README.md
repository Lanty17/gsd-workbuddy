# GSD × WorkBuddy 适配

> **English**: [GSD (Get Shit Done)](https://github.com/open-gsd/gsd-core) is a spec-driven workflow for AI coding agents. This repo adapts its core loop — **init → discuss → plan → execute → verify** (+ optional ship) — into a WorkBuddy skill named `gsd`. State lives in plain Markdown under `.planning/`, so work resumes across sessions. Contains `skill/gsd/` (thin `SKILL.md`, references, 10 templates), a zero-dependency Node script `gsd.mjs` (`init-check` / `state-check` / `next`), and a worked example in `examples/sample/`. Install = copy `skill/gsd/` to `~/.workbuddy/skills/gsd/`. Documentation is in Chinese (`docs/USAGE.md`). MIT licensed.

把 [GSD（Get Shit Done）](https://github.com/open-gsd/gsd-core) 的核心循环适配成 WorkBuddy skill **`gsd`**：
**初始化 → Discuss → Plan → Execute → Verify**（可选 Ship）。状态全部落在项目根 `.planning/`（纯 Markdown），换会话可恢复。

- 调研对照：`open-gsd/gsd-core` × WorkBuddy × gsd-lite（14 维度）见 `.planning/phases/01-research-and-decide/01-RESEARCH.md`
- 本项目自身的开发记录（Phase 01~03）都在 `.planning/`，由 gsd-lite 流程驱动
- 样例演练项目：`examples/sample/`（零依赖 Node 待办 CLI，完整跑过一轮循环）
- 详细使用手册：`docs/USAGE.md`

## 目录结构

```
skill/gsd/             skill 源码（安装 = 复制到 ~/.workbuddy/skills/gsd/）
  SKILL.md             薄编排入口：流程路由 + 核心原则 + 纪律
  README.md            安装与目录说明
  references/          loop.md / subagents.md / state-and-files.md / recovery.md
  templates/           10 个 .planning 产物模板
  scripts/gsd.mjs      零依赖校验脚本（init-check / state-check / next）
examples/sample/       样例项目：gsd 流程驱动建成的 todo CLI（含完整 .planning 产物）
docs/USAGE.md          详细使用手册（步骤 / 字段约定 / 脚本 / 验证清单）
.planning/             本仓库自己的项目记录（PROJECT / REQUIREMENTS / ROADMAP / STATE / phases/）
```

## 安装

把 `skill/gsd/` 整个目录复制到用户级 skills 目录即可（无其他依赖）：

```bash
# Git Bash
cp -r skill/gsd ~/.workbuddy/skills/gsd
```

```powershell
# PowerShell
Copy-Item -Recurse skill\gsd "$env:USERPROFILE\.workbuddy\skills\gsd"
```

安装后**新开一个会话**生效（技能列表在会话启动时加载）。卸载 = 删除 `~/.workbuddy/skills/gsd/` 目录。

## 快速开始

在任意项目里对助手说（显式触发，不会对日常任务自动生效）：

```
用 gsd 开个项目
按 gsd 流程做 <你的需求>
用 gsd 继续            # 恢复到 .planning/STATE.md 记录的步骤
```

流程：初始化（读现状 → ≤3 个问题 → 写四件套 → 展示路线图等确认）→ 每个阶段 discuss → plan → execute → verify →（可选 ship）→ 下一阶段。

脚本（可选，用于结构校验与下一步推导）：

```bash
node ~/.workbuddy/skills/gsd/scripts/gsd.mjs next --root <项目根>
node ~/.workbuddy/skills/gsd/scripts/gsd.mjs state-check --root <项目根>
node ~/.workbuddy/skills/gsd/scripts/gsd.mjs init-check --root <项目根>
```

退出码：`0` 通过 / `1` 校验发现问题 / `2` 用法或环境错误。

## 验证状态

| 项 | 状态 | 说明 |
|---|---|---|
| Phase 01 调研与形态决策 | 完成 | `01-RESEARCH.md` + `01-UAT.md`（用户确认方案 B） |
| Phase 02 skill 实现 | 完成 | `skill/gsd/` 17 个文件；脚本三命令与边界用例通过；安装到 `~/.workbuddy/skills/gsd/` |
| Phase 03 样例演练与文档 | 完成（见 `03-UAT.md`） | `examples/sample/` 按 skill 流程走完 Phase 01 循环（`node --test` 6/6）；文档 `README.md` + `docs/USAGE.md` |
| skill 真实加载与触发 | 通过 | `skill_management` 已列出 `gsd`；`Skill` 按名加载成功；子代理技能列表可见；空目录/样例项目路由输出正确（主会话启动时注入的技能清单快照需新会话刷新，属宿主机制） |
| 真实项目复盘修订（v0.2.0） | 完成 | 按机器翻译项目实测反馈强化：子代理默认开（PLAN「执行方式」必填、verify 默认派 Verifier、例外留痕，自检 5→6 条）+ UAT 硬粒度（1 问 = 1 条验收项，一次最多 2 条） |

## 与 gsd-lite 的关系

两者**独立并存、互不依赖**，`~/.workbuddy/skills/gsd-lite/` 未做任何改动。

| | gsd-lite（精简版） | gsd（本 skill，核心循环完整版） |
|---|---|---|
| 循环 | 初始化 → discuss → plan → execute → verify | 同左 + 可选 Ship 指引 |
| 阶段产物 | CONTEXT / PLAN / SUMMARY / UAT | + RESEARCH（可选）/ VERIFICATION |
| 子代理 | 给出判断规则 | + Researcher / Planner / Executor / Verifier 4 个角色 prompt 模板 |
| 脚本 | 无 | `gsd.mjs`：`init-check` / `state-check` / `next` |
| 模板 | 根四件套 + 4 个阶段模板 | 10 个模板（根四件套 + 6 个阶段模板） |

## 不移植项（相对 GSD Core 原版）

66 个具体命令 + 6 个命名空间路由、hooks / statusline / 上下文余量监控、npx 安装器与多 runtime 转换、里程碑审计 / forensics / 健康诊断 / 安全与包合法性门禁 / broken-windows 账本 / workspace / 跨 AI 评审收敛。详见 `01-RESEARCH.md` §4.4。

## License

[MIT](LICENSE) © 2026-2027 Lan ty
