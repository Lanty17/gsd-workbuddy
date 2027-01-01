# todo — 迷你待办 CLI

> 本目录是 skill `gsd-standard` 的**样例项目**：由 `gsd-standard` 的流程（初始化 → discuss → plan → execute → verify）从零驱动建成，用来演示核心循环。
> 需求、阶段规划与执行记录见本目录的 `.planning/`。
> 继续本样例：在仓库根说 `用 gsd-standard 继续`（只说 `用 gsd 继续` 也走标准档）。

一个零依赖的 Node 命令行待办工具。

## 运行

需要 Node 18+，零依赖。

```bash
node todo.mjs add "买牛奶"        # 已添加 #1：买牛奶
node todo.mjs add 写周报           # 已添加 #2：写周报
node todo.mjs list                 # 默认列出未完成
node todo.mjs list --all           # 全部
node todo.mjs done 1               # 已完成 #1
node todo.mjs list --done          # 只看已完成
node todo.mjs remove 2             # 已删除 #2
node --test                        # 运行测试
```

数据默认存于当前目录 `todos.json`；可用 `TODO_FILE=path/to/file.json` 覆盖。

## 命令

| 命令 | 说明 |
|---|---|
| `add <text>` | 添加待办（自增编号，多词自动拼接） |
| `list [--all / --done / --open]` | 列出待办，默认只看未完成 |
| `done <id>` | 标记完成 |
| `remove <id>` | 删除待办 |

非法输入（未知命令 / 非法 id / 空文本）→ stderr 提示 + 退出码 1。

## 状态

- Phase 01（核心 CLI）：已完成，见 `.planning/phases/01-core-cli/`
- Phase 02（搜索与统计）：待做（TODO-06 / TODO-07）
