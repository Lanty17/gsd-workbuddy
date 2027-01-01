# 路线图

| 阶段 | 名称 | 目标 | 状态 |
|---|---|---|---|
| 01 | core-cli | 实现待办 CLI 的添加 / 查看 / 完成 / 删除与 JSON 持久化 | 完成 |
| 02 | search-and-stats | 增加搜索与统计 | 待做 |

## 阶段 01：核心 CLI（core-cli）
- 交付物：`todo-core.mjs`、`todo.mjs`、`test.mjs`、更新 `README.md`
- 验收标准：
  - `node --test` 全部通过
  - `add` / `list` / `done` / `remove` 按 REQUIREMENTS TODO-01~04 工作
  - 非法 id / 未知命令 / 空文本：退出码非 0 且 stderr 有提示（TODO-05）

## 阶段 02：搜索与统计（search-and-stats）
- 交付物：`search`、`stats` 子命令 + 对应测试
- 验收标准：`node --test` 全部通过，`search` / `stats` 满足 TODO-06 / TODO-07
