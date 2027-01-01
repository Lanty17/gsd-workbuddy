# Phase 08 上下文

## 目标
把 caveman 文风内置进三档 GSD skill，让 AskUserQuestion 验收提问与面向用户的汇报默认短、直、白话；保留「1 问 = 1 条验收项」粒度与 `.planning/` 产物格式。

## 决策
- **范围 = 只定规则，不发布**：只写规则 / 内置文风规范与同步安装，不加版本号、不提交、不打 tag；理由：用户确认本轮只解决「描述看不懂」，发布另议。
- **力度 = caveman 内置，不依赖外部 skill**：参考 `https://github.com/JuliusBrussee/caveman` 的规则，在标准档 / 全量档新增 `references/caveman.md`，极简档内嵌在单 `SKILL.md` 中；默认启用，无需安装外部 skill；理由：用户明确要求「就用 caveman，能不能内置」，且三档须自包含、无外部依赖。
- **文风覆盖面向用户的提问与汇报**：`AskUserQuestion` 问题、状态与结论汇报用 caveman；`.planning/` 表格、脚本输出、代码与命令原文不变；理由：只改用户体验层，不破坏门禁与产物约定。

## 约束
- `gsd-min` 仍是单文件且 `tests/smoke.mjs` 的 160–220 行上限不可破。
- 三档安装目录必须与仓库 `diff -rq` 一致；`node tests/smoke.mjs` 158/158 通过；`gsd-full audit --root .` 通过。
- 版本号维持 1.0.1，CHANGELOG 仅写 Unreleased 条目；不自动 commit / push。

## 非目标
- 不安装或封装外部 caveman skill / 本地代理。
- 不改脚本命令、退出码、config 键、`.planning/` 产物格式与 UAT 粒度。
- 不升版本、不发布、不提交推送。
