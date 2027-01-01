# 更新日志

格式参考 Keep a Changelog；版本号遵循语义化版本。

## 1.0.2 — 2027-01-01
### 变更
- 内置 caveman 文风（三档默认、不依赖外部 skill）：先给结论、一句一义、payload 逐字照抄，面向用户的提问与汇报默认短直白话；standard/full 规范见 `references/caveman.md`，min 内嵌精简版；不改 UAT 粒度与 `.planning/` 产物格式，详见 `docs/USAGE.md` §10
- 三档版本号统一 1.0.2；standard / full 文件数分别 18 / 24

## 1.0.1 — 2027-01-01
### 修复
- 归档后一致性校验：`audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next` 同时扫描 `.planning/phases/` 与 `.planning/archive/*/`，`milestone-close --archive` 后仍可 exit 0
- `verify-collect` 读取 `config.uat_mode`：`all` 时列出全部核查项
- `milestone-close` 读取 `config.archive_on_milestone_close`：`true` 时等价 `--archive`
- min → full 兼容：已完成阶段缺 `XX-VERIFICATION.md` 降为 warning（由 `XX-UAT.md` 兜底），不再阻断 `audit`
### 文档
- 同步 `config.md` 示例与 JSON 字段、`components.md` 条数与索引、`loop.md` / `recovery.md` / `state-and-files.md` 的归档与 config 口径、`MILESTONES.md` 模板格式、`docs/USAGE.md`
### 变更
- 三档版本号统一 1.0.1

## 1.0.0 — 2027-01-01
### 新增
- 三档独立 skill：gsd-min（单文件 219 行，无脚本）/ gsd-standard（17 文件，3 命令）/ gsd-full（23 文件，9 命令 + 9 config 键 + 里程碑归档 + 6 子代理角色）
- WorkBuddy 全组件适配矩阵（16 类：用 7 / 降级 3 / 不用 6）
- scripts/install.mjs（按档/全装、--dry-run、--cleanup-legacy）与 tests/smoke.mjs（7 组 139 项）
- docs/COMPONENTS.md；docs/USAGE.md 重写为三档手册
### 变更
- 原 skill `gsd` 更名为 `gsd-standard`（用户只说「gsd」默认走标准档）；旧安装目录用 --cleanup-legacy 清理
- 版本号统一为 1.0.0
## 0.2.0 — 2027-01-01
- 子代理默认开（PLAN 执行方式必填、verify 默认派 Verifier、例外留痕、自检 6 条）
- UAT 硬粒度：1 问 = 1 条验收项、一次最多 2 条、禁止合并问句
- 脚本 next 提示文案同步
## 0.1.0 — 2026-12-31
- 初版：核心循环（初始化 → discuss → plan → execute → verify，可选 ship）+ 4 角色 prompt 模板 + 三命令脚本（init-check / state-check / next）+ 10 模板
