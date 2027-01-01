# Phase 07 上下文

## 目标

修复 2027-01-01 对 `gsd-full` 独立只读审计发现的 4 个实质缺陷与 3 处文档漂移，补回归测试并发布 1.0.1。

审计记录见 `07-AUDIT.md`（原始发现）、`07-RESEARCH.md`（复核到行号的事实）。

## 决策

- **归档后校验同时扫 `phases/` + `archive/`**：所有读取阶段产物的命令（`audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next`）把 `.planning/phases/` 与 `.planning/archive/*/` 都视为阶段来源；`phases/` 优先、归档目录兜底。理由：归档不丢可追溯性，`milestone-close --archive` 之后仍能跑 `audit`（门禁要求 exit 0），不写特殊豁免逻辑。
- **缺 `XX-VERIFICATION.md` 降为 warning**：已完成阶段没有 VERIFICATION 时只告警（由 UAT 兜底）；`XX-UAT.md` 缺失仍是 problem。理由：`gsd-min` 不产出 VERIFICATION，三档共用 `.planning/` 的承诺是「换档无需迁移」；已用 min 完成的项目切 full 不应被 `audit` 阻断。
- **config 两个键在脚本层生效**：`verify-collect` 读取 `config.uat_mode`（`all` → 列出全部核查项，`coverage-aware` → 只列 `human` 或非 `pass`）；`milestone-close` 读取 `config.archive_on_milestone_close`（`true` → 等价 `--archive`，与显式 `--archive` 取或）。理由：文档早已承诺这两个键的效果，不能让读者以为「写了 config 还要靠模型记得加参数」。
- **版本三档统一 1.0.1**：改动是缺陷修复 + 行为与文档对齐，按 patch 发布；`min` / `standard` 只改版本号。
- **本机清理**：旧轻量 skill 已删除（备份在 `.workbuddy/backup/`，被 `.gitignore` 忽略、不入库）；`install.mjs --cleanup-legacy` 仍只清旧 `gsd` 安装，不擅自删除其他 skill。

## 约束

- 脚本改动只落在 `skill/gsd-full/scripts/gsd.mjs`；`min` / `standard` 不改行为
- 不改 `.planning/phases/01-06/` 历史产物；不改 `examples/sample/` 代码
- 全仓（含 `.planning/`）不得出现旧轻量 skill 名与本机路径
- 发布前必须 `node tests/smoke.mjs` 全过 + `node skill/gsd-full/scripts/gsd.mjs audit --root .` exit 0
- 命令名、参数、退出码、config 键名与默认值保持不变（向后兼容）

## 非目标

- 不新增命令、不新增 config 键、不改 `.planning/` 产物格式
- 不做 GSD Core 原版 66 命令的移植或映射（另开里程碑讨论）
- 不改 `gsd-min` / `gsd-standard` 的流程与模板
- 不改 `docs/` 里与本次修复无关的既有表述
