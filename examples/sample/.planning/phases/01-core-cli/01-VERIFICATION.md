# Phase 01 执行核查

- 核查时间：2026-12-31

| 核查项 | 类型 | 结果 | 证据 |
|---|---|---|---|
| `node --test` 全部通过 | 验收标准 | pass | `node --test` 输出：`# tests 6 / # pass 6 / # fail 0` |
| `add` / `list` / `done` / `remove` 按 TODO-01~04 工作 | 验收标准 | pass | CLI 演练：`已添加 #1：买牛奶`、`已添加 #2：写周报` → `list` 两条 → `已完成 #1` → `list` 仅 `#2` → `list --done` 显示 `#1 [x] 买牛奶` → `已删除 #2`；e2e 用例覆盖 |
| 非法 id / 未知命令 / 空文本：退出码非 0 + stderr 提示 | 验收标准 | pass | `done 99` → stderr `todo: 找不到待办 #99`，exit 1；`foo` → stderr `todo: 未知命令：foo（可用：add / list / done / remove）`，exit 1；e2e 用例覆盖 7 种非法输入 |
| TODO-01 add | 需求 | pass | e2e `add 买 牛奶` → `已添加 #1：买 牛奶`；`addItem` 单测（自增 id、trim、不改入参、空文本报错） |
| TODO-02 list 三种过滤 + 默认 open | 需求 | pass | `listItems` 单测：all → [1,2,3]、open → [1,3]、done → [2]、默认 open；CLI `list --done` 输出 `#1 [x] 买牛奶` |
| TODO-03 done / remove | 需求 | pass | `markDone` / `removeItem` 单测（正常 + 非法 id）+ CLI 演练 |
| TODO-04 JSON 持久化 + TODO_FILE 覆盖 | 需求 | pass | `save/load` roundtrip 单测；CLI e2e 全部以 `TODO_FILE` 指向临时文件并跨进程读取；演练末尾 `todos.json` 为 JSON 数组 |
| TODO-05 非法输入 | 需求 | pass | 7 种非法输入 e2e 全部 `status === 1` 且 stderr 匹配 |
| 决策：单 JSON 数组文件存储 | 决策 | pass | `todo-core.mjs` `loadItems` / `saveItems`；演练输出 JSON 内容 |
| 决策：`todo-core` 纯函数 + `todo.mjs` 薄 CLI + `test.mjs` | 决策 | pass | 三个文件；`todo.mjs` 仅做参数解析、调用、打印 |
| 决策：自增整数 id | 决策 | pass | `addItem` 单测：id 1 → 2 |
| 决策：`list` 默认 open | 决策 | pass | `listItems(items)` 默认参数 + CLI `list` 默认 |
| 决策：错误 → stderr + 退出码 1 | 决策 | pass | `fail()` 写 stderr 并置 `process.exitCode = 1`；e2e 验证 |
| 决策：输出格式 `#N [ ]/[x] 文本` | 决策 | pass | `todo.mjs` list 输出 + 演练输出 `#1 [x] 买牛奶` |
| 决策：不做 search / stats（非目标） | 决策 | pass | 代码无 search/stats；PLAN 仅 3 个任务且自检「不越界」打勾 |

## 缺口清单
- 无
