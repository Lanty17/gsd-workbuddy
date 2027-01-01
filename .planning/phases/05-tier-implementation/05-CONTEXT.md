# Phase 05 上下文

## 目标
按 `04-TIERS-SPEC.md` 落地三个独立 skill（`gsd-min` / `gsd-standard` / `gsd-full`）、安装脚本 `scripts/install.mjs` 与自动化冒烟测试 `tests/smoke.mjs`，并完成旧 `skill/gsd/` → `skill/gsd-standard/` 的迁移与旧安装清理。

## 决策
- **无新增用户决策**：本阶段全部实现细节沿用 Phase 04 已确认的规格 `04-TIERS-SPEC.md`（三档形态 §2–§5、迁移 §7.1、仓库新增文件 §7.2）。
  - 旧 `gsd` 安装目录清理走 `scripts/install.mjs --cleanup-legacy`（显式开关，不默认删除）。
  - 文档与发布留到 Phase 06，本阶段不动 `README.md` / `docs/` / `CHANGELOG.md`（避免与代码交叉）。
  - 若实现中发现规格需微调：先改 `04-TIERS-SPEC.md` 并在 `05-01-SUMMARY.md` 记录原因，再按新规格实现。

## 约束
- 脚本零依赖（仅 `node:fs` / `node:path`），Node 18+；输出前缀 `[gsd <command>]`；退出码 0 / 1 / 2。
- 三档 `SKILL.md` frontmatter 必填键与 `version: 1.0.0`、`name` = 目录名、description 互相可区分（§1.8、§1.9）。
- 不修改 `.planning/phases/01-03/` 历史产物；不修改 `examples/sample/` 代码与 `.planning/`（其 README 的触发示例在 Phase 06 改）；不动 既有旧轻量 skill 目录。
- 不擅自 `git commit` / `git push`（Phase 06 发布时一起处理）。

## 非目标
- 不改 `README.md` / `docs/USAGE.md` / `docs/COMPONENTS.md` / `CHANGELOG.md`（Phase 06）。
- 不做插件打包、hooks、自定义 agent、多 runtime 安装器。
- 不重写 `skill/gsd-standard/` 中除 `SKILL.md`、`README.md` 外的 15 个文件。
- 例外（2027-01-01 执行中发现）：为使 full 档 `coverage` / `audit` 在本仓库自身能通过（真实问题：Phase 01 缺 `VERIFICATION.md`、历史 UAT 未写需求编号），允许对 `.planning/phases/01-04/` 做**最小可追溯补记**——新增 `01-VERIFICATION.md`（注明补记与原依据）、给 01–04 UAT 各追加一行「关联需求」；不改任何历史验收结论与结果，并在 `05-01-SUMMARY.md` 记录。
