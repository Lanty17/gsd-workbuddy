# Phase 06 上下文

## 目标
为三档 skill 做验证与文档收尾：三档加载验证、文档更新（README / USAGE / COMPONENTS / CHANGELOG / 示例 README）、统一版本 1.0.0、提交并推送到 GitHub `main`。

## 决策
- **无新增用户决策**：全部沿用 `04-TIERS-SPEC.md` §7.3 的文档清单与 §7.1 迁移说明；文档结构与措辞按三档实际形态书写。
- 文档口径：只描述现状（三档独立 skill：`gsd-min` / `gsd-standard` / `gsd-full`）；旧 `gsd` 仅出现在迁移说明中；不出现旧轻量 skill。
- 提交：沿用仓库既有署名 `Lan ty <Lanty17@users.noreply.github.com>`；提交到 `main`；不自动打 tag（除非用户要求）。
- 加载验证方式：`skill_management` 列出三档 + `Skill` 工具分别按名加载 `gsd-min` / `gsd-standard` / `gsd-full`；不依赖新会话。

## 约束
- 不改 `skill/gsd-*` 的实质行为（若文档与实现不一致，以实现/规格为准修文档；确需改代码先记录）。
- 不修改 `.planning/phases/01-05/` 历史产物（Phase 06 自身产物除外）。
- 提交前跑 `node tests/smoke.mjs`、`node skill/gsd-full/scripts/gsd.mjs audit --root .`、`state-check`，且工作区无临时文件。
- 若 `git push` 受本机代理阻断，沿用 2027-01-01 的 GitHub Git Data API 回退方式推送并核对远端。

## 非目标
- 不做插件打包、GitHub Release 页面、tag、CI 配置。
- 不重写 `examples/sample/` 代码与 `.planning/`（仅改其 README 的触发示例）。
- 不补写 Phase 04 之前的中文英文双语文档全量翻译（README 保留现有英文简介口径并更新至三档）。
