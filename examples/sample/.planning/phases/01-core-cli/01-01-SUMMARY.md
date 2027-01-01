# Phase 01 执行摘要

- 完成时间：2026-12-31
- 改动文件：`todo-core.mjs`（新增）、`todo.mjs`（新增）、`test.mjs`（新增）、`README.md`（更新）
- 结果：
  - 任务 1：核心模块 `todo-core.mjs`（`loadItems` / `saveItems` / `addItem` / `markDone` / `removeItem` / `listItems`，纯函数、不改入参）
  - 任务 2：CLI `todo.mjs`（`add` / `list` / `done` / `remove` / 帮助；错误 → stderr + 退出码 1；`TODO_FILE` 覆盖数据路径）
  - 任务 3：`test.mjs` 6 个用例（4 单元 + 2 CLI e2e，覆盖 7 种非法输入）
  - 验证：`node --test` → 6 tests / 6 pass / 0 fail
  - CLI 演练：`add 买牛奶` → `已添加 #1：买牛奶`；`add 写周报` → `#2`；`list` 列两条；`done 1` → 完成；`list --done` 显示 `#1 [x] 买牛奶`；`remove 2` → 删除；非法 id / 未知命令 → stderr 提示 + exit 1
- 遗留问题：无（Phase 02 的 search / stats 在 ROADMAP 中待做，未开工）
