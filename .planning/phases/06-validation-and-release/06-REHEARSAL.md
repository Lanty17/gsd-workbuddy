# Phase 06 演练记录（三档加载验证与 full 流程演练）

- 日期：2027-01-01
- 环境：Windows / Git Bash；Node v22.23.4
- 说明：本文件是 `06-01-PLAN.md` 任务 4 的产出（VERIFY-02 证据）

## 1. 已安装技能登记（`skill_management` list）

实际返回（名称）：`github`、`graphify`、`gsd-full`、`gsd-min`、`gsd-standard`，以及 1 个既有旧轻量 skill。

- ✅ `gsd-min`、`gsd-standard`、`gsd-full` 三档均已登记，display_name 与 description 正确（description 含档位区分与「普通问答和日常编码任务不要调用」）
- ✅ 旧的 `gsd` 已不在列表（`~/.workbuddy/skills/gsd/` 已由 `install.mjs --cleanup-legacy` 清理）
- ✅旧轻量 skill 仍在（未动）

## 2. `Skill` 工具按名加载三档（本会话实测）

| 调用 | 结果 |
|---|---|
| `Skill(skill="gsd-min")` | ❌ `Can not find skill: "gsd-min". Also checked for slash command "/gsd-min" but not found.` |
| `Skill(skill="gsd-standard")` | ❌ `Can not find skill: "gsd-standard". Also checked for slash command "/gsd-standard" but not found.` |
| `Skill(skill="gsd-full")` | ❌ `Can not find skill: "gsd-full". Also checked for slash command "/gsd-full" but not found.` |
| 子代理视角（general-purpose）复核 | 其技能列表仍显示旧 `gsd`（目录已删）与旧轻量 skill，三档均为「无」；三次 `Skill` 尝试同样报 `Can not find skill` |

**原因判定**：本会话（含其子代理）的技能可调用目录是**会话启动时的快照**——启动时磁盘上只有旧的 `gsd`，所以快照里有 `gsd` 而没有三档新名字；`skill_management` 读的是当前磁盘，所以能列出三档。按 README / USAGE 约定「安装后新开会话生效」，三档的按名加载与触发**需在新会话确认**（与 Phase 03 的 `gsd` 加载验证同类：当时旧名已在快照中，故可加载；本次是改名/新增）。

**状态**：记为 `gap`（会话机制所致，非文件 / frontmatter 缺陷；`skill_management` 登记、三档 SKILL.md 的 frontmatter、脚本层面已验证通过）。待用户在新会话按 `docs/USAGE.md`「验证清单」确认。

## 3. full 档 9 命令演练（系统临时目录完整闭环 fixture，已清理）

fixture 内容：`.planning/` 根四件套 + `config.json`（空对象 = 全部默认）+ `phases/01-drill/` 下 `01-CONTEXT.md`、`01-RESEARCH.md`、`01-01-PLAN.md`、`01-VALIDATION.md`、`01-01-SUMMARY.md`、`01-VERIFICATION.md`（五列，含 `auto/pass` 与 `human/pass` 两行）、`01-UAT.md`（pass）；ROADMAP 阶段 01=完成、需求 `DRILL-01`=完成；STATE 步骤 `verify`。

| 命令 | 退出码 | 说明 |
|---|---|---|
| `init-check` | 0 | 根四件套、表格、STATE、config 校验通过 |
| `state-check` | 0 | 字段 / 步骤合法 / 当前阶段目录存在 |
| `next` | 0 | 识别阶段 01 verify，提示 Verifier + verify-collect + 覆盖感知 UAT |
| `config-check` | 0 | 缺省键走默认值，无问题 |
| `coverage` | 0 | DRILL-01 计划 & 验证均有引用 |
| `verify-collect` | 0 | 只收集 `human/pass` 一项（auto/pass 未收集） |
| `audit` | 0 | 阶段完成产物齐全、UAT/VERIFICATION 无 fail、需求闭环 |
| `health` | 0 | 概览正常输出 |
| `milestone-close --dry-run` | 0 | 报告将追加记录；确认**未创建** `MILESTONES.md` |

演练后临时目录已删除，仓库内无残留。

## 4. `examples/sample` 路由一致性（standard vs full）

| 脚本 | `state-check` | `next` 关键输出 |
|---|---|---|
| `skill/gsd-standard/scripts/gsd.mjs` | exit 0 | 阶段 02、步骤 discuss、缺 `02-CONTEXT.md` |
| `skill/gsd-full/scripts/gsd.mjs` | exit 0 | 阶段 02、步骤 discuss、缺 `02-CONTEXT.md`（full 文案多提示 config.json / UI-SPEC 条件） |

结论：两档对同一 `.planning/` 的路由结果一致（阶段 02 discuss），建议文案差异符合各自规格。

## 5. 其他同步验证

- `node tests/smoke.mjs`：7 组、139 项通过 / 0 失败（exit 0）
- 文档口径扫描（`README.md` / `docs/` / `CHANGELOG.md` / `skill/` / `examples/` / `scripts/` / `tests/`）：旧轻量 skill 名 0 命中
- `gsd-full` 在仓库根 `audit` / `coverage` / `state-check` / `next` 均 exit 0
