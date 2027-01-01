# Phase 01 上下文

## 目标
实现待办 CLI 的核心闭环：添加、查看、完成、删除与 JSON 持久化（对应 TODO-01 ~ TODO-05），`node --test` 全绿。

## 决策
- **存储**：单个 JSON 数组文件，默认 `./todos.json`，`TODO_FILE` 环境变量可覆盖 —— 零依赖、易断言、测试可隔离
- **代码分层**：`todo-core.mjs`（纯函数：读写 / add / done / remove / list 过滤）+ `todo.mjs`（CLI 解析与输出）+ `test.mjs`（node:test）—— 核心逻辑可单测，CLI 保持薄
- **id**：自增整数（当前最大 id + 1）—— 简单直观、输出可读
- **`list` 默认只列未完成**，`--all` / `--done` / `--open` 切换 —— 最常用场景优先
- **错误处理**：未知命令 / 非法 id / 空文本 → stderr 中文提示 + 退出码 1 —— 对应 TODO-05
- **输出格式**：`#1 [ ] 文本`（未完成）/ `#1 [x] 文本`（已完成）—— 纯文本、跨平台、好断言

## 约束
- Node 22 仅内置模块，零第三方依赖
- 测试用 `node --test`（`node:test` + `node:assert`）
- Windows / Git Bash 可运行（路径用 `node:path`，不写死分隔符）

## 非目标
- 搜索、统计（属 Phase 02：TODO-06 / TODO-07）
- 并发写入保护、多文件存储、彩色输出、交互式界面
