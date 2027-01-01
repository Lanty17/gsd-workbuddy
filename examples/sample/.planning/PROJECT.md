# 项目：todo — 迷你待办 CLI

## 目标
一个零依赖的 Node 命令行待办工具：添加、查看、完成、删除待办，数据以 JSON 文件持久化。

## 范围
- 做：`add` / `list` / `done` / `remove` 四个子命令；JSON 文件存储（默认 `./todos.json`，可用 `TODO_FILE` 覆盖）；基础错误提示（非法 id / 未知命令 / 空文本）
- 不做：多用户与同步、GUI、数据库、搜索与统计（属 Phase 02）

## 约束
- 技术栈：Node 22（仅内置模块，零第三方依赖）；测试用 `node --test`（`node:test` + `node:assert`）
- 数据：单个 JSON 数组文件；id 为自增整数

## 成功标准
- `node --test` 全部通过
- 四条子命令行为符合 REQUIREMENTS（TODO-01 ~ TODO-05）
- 重新执行命令（进程重启）后数据不丢
- 非法输入退出码非 0，stderr 有提示
