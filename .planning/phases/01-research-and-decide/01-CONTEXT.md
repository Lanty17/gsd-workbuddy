# Phase 01 上下文

## 目标
调研 GSD 原版（open-gsd/gsd-core）的核心循环与跨 runtime 机制，对照 WorkBuddy 能力与现有 gsd-lite，输出差异对照表和适配形态建议，供用户拍板 Phase 02 的实现形态。

## 决策
- 参考基准：`open-gsd/gsd-core` 的 `main` 分支文档（原 `glittercowboy/get-shit-done` 已迁移）；以 README 与 `docs/` 为准，关键处抽样源码目录
- 调研范围：核心五步循环（Discuss / Plan / Execute / Verify / Ship）+ 跨 runtime 机制（安装器、多 runtime 抽象、命令/agent 文件如何生成）；不做源码级全量分析
- 与 gsd-lite 的关系：适配成品独立新建 skill，现有 `~/.workbuddy/skills/gsd-lite` 保留不动、两者并存
- 成品形态：本阶段保持开放，只给建议与理由，由用户在 Phase 01 验收时确认
- 调研产出落点：`.planning/phases/01-research-and-decide/01-RESEARCH.md`（对照表 + 建议）

## 约束
- 本阶段只读调研，不修改 `~/.workbuddy/skills/gsd-lite` 或工作区外任何文件
- 对照必须基于查到的原版事实，不凭印象；结论里写清出处（文档路径/链接）
- 对照维度至少覆盖：阶段循环、命令入口、`.planning/` 产物、子代理/上下文管理、用户交互、跨 runtime 机制
