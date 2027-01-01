# Phase 07 调研（gsd-full 审计缺陷复核）

- 调研时间：2027-01-01
- 方式：主会话逐条复核（只读代码与文档 + 审计实测结论）；未派 Researcher 子代理——事实来自本仓库代码行号与用户提供的独立审计实测输出，无需外部检索

## 1. 调研问题

1. 4 个审计缺陷在 `skill/gsd-full/scripts/gsd.mjs` 的根因位置是否成立？
2. 文档承诺（`config.md` / `components.md` / `recovery.md` / `loop.md` / `USAGE.md` / 模板）与实际行为差在哪？
3. 修复会不会破坏既有 139 项冒烟断言或向后兼容？

## 2. 事实与来源

| # | 事实 | 来源 |
|---|---|---|
| F1 | 阶段目录只在 `.planning/phases/` 下查找：`findPhaseDirs`（L159-171）、`phaseFiles`（L173-184）、`readPhaseDirFiles`（L186-193）、`collectPhaseTexts`（L336-361） | `gsd.mjs` |
| F2 | `cmdStateCheck` L481 `findPhaseDirs`；`cmdVerifyCollect` L653 `phaseFiles` + L664 `join(pd,'phases',cp.dir,fname)`；`cmdAudit` L726-731 `phasesBase`/`diskDirs`；`cmdHealth` L815-818 `diskDirs` | `gsd.mjs` |
| F3 | `milestone-close --archive` 把 `phases/*` 移到 `.planning/archive/milestone-<日期>/`（L909-948） | `gsd.mjs` |
| F4 | `verify-collect` 过滤条件固定为 `mode === 'human' \|\| result !== 'pass'`（L684），无 `readConfig`；`config.uat_mode` 定义在 L21 / L33 | `gsd.mjs` |
| F5 | `cmdMilestoneClose`（L868-954）只用 `args.archive`；`archive_on_milestone_close` 仅在 `next` 提示 L597 被引用 | `gsd.mjs` |
| F6 | `cmdAudit` L782：完成阶段缺 `VERIFICATION` 记为 problem；`gsd-min` 产物约定（CONTEXT / PLAN / SUMMARY / UAT）无 VERIFICATION | `gsd.mjs`；`skill/gsd-min/SKILL.md` |
| F7 | `config.md` §3 示例输出/字段与 `formatResult`（L1008-1018）、`cmdConfigCheck`（L621 `info.config`）不一致；§6 却承诺 `uat_mode=all` 与 `archive_on_milestone_close=true` 的效果 | `references/config.md` L55-90、L130-145 |
| F8 | `components.md` L52「四条工程手段」下列了 5 条；L42-43 称 `loop.md` verify / milestone 节有 `show_widget` / `automation_update` 提示，实际 `loop.md` 中无 `show_widget` / `automation_update` / `present_files` 字样 | `references/components.md`；`references/loop.md` 全文 |
| F9 | `templates/MILESTONES.md` 示例为「阶段清单 + 需求统计 + 归档」，`milestone-close` 实际写入 `- 阶段：…` / `- 需求：…`；`next` 在 `milestone` 步骤把 `MILESTONES.md` 列入缺项（L596） | `templates/MILESTONES.md`；`gsd.mjs` L901、L596 |
| F10 | `recovery.md` §6 承诺 min → full「换档无需迁移」；`audit` 的 VERIFICATION 硬门禁与之冲突 | `references/recovery.md` §6 |
| F11 | 三档 `SKILL.md` version 均为 `1.0.0`；`tests/smoke.mjs` L177 断言 version `1.0.0`；现有 139 项通过 | `skill/gsd-*/SKILL.md`；`tests/smoke.mjs` |
| F12 | 仓库根 `.planning/` 历史 Phase 06 `06-VERIFICATION.md` 表头缺「方式」列 → `verify-collect` 在仓库根 exit 1（当前 STATE 阶段 06）；新建 Phase 07 后 `verify-collect` 会看阶段 07，不受影响 | 实测 `verify-collect --root .` |
| F13 | 远端 tag `v1.0.0` 指向 `d0edccc`；本地 `git tag` 为空（未 fetch） | `gh api` 实测 |
| F14 | 本机旧轻量 skill 已删除并备份到 `.workbuddy/backup/`；`skill_management` 列表仅剩 `github` / `graphify` / `gsd-min` / `gsd-standard` / `gsd-full` | 实测 |

## 3. 对计划的影响

- 需在 `gsd.mjs` 抽一个「阶段搜索」helper（`phases/` + `archive/*/`，`phases/` 优先），替换 F1/F2 六处直接读 `phases/` 的位置；输出信息加 `archived` 标记，向后兼容（`info.phaseDir` 仍为目录名）。
- `verify-collect` 与 `milestone-close` 各自引入 `readConfig(root)`，行为只在 `all` / `true` 时变化。
- `audit` 的 VERIFICATION 从 problem 降为 warning；UAT 缺失仍为 problem；消息注明「gsd-min 产物或未写」。
- `next` 在 `milestone` 步骤不再把 `MILESTONES.md` 当缺项（它是本步骤产物）。
- 文档 6 处 + 模板 1 处按实际行为改写；`CHANGELOG.md` 新增 `1.0.1`；三档 `SKILL.md` 版本号改 `1.0.1`；`smoke.mjs` 版本断言改 `1.0.1` 并新增 4 组回归（归档后 4 命令 exit 0、`uat_mode=all`、`archive_on_milestone_close=true`、min→full `audit` 0 且输出提醒）。
- 向后兼容风险：低。命令名 / 参数 / 退出码 / config 键 / 产物格式均不变；`audit` 在「完整项目」上的输出除多 warning 文本外不变。

## 4. 遗留未知

- 远端 `git push` 是否仍受本地代理影响不稳定（v1.0.0 时曾用 GitHub API 回退）；发布时按实际结果处理并记录。
