# 项目：GSD × WorkBuddy 适配

## 目标
将 GSD（Get Shit Done）的 spec-driven 工作流适配到 WorkBuddy，产出一个可在 WorkBuddy 中安装使用、能跑通核心循环的适配成品（最终形态经 Phase 01 调研后确定）。

## 范围
- 做：调研 GSD 原版核心工作流并对照 WorkBuddy 能力；以核心循环（discuss → plan → execute → verify + `.planning/` 状态文件）为基准做适配；输出方案与成品并验证
- 不做：不修改 GSD 原版的 Claude Code 实现；本版不对齐原版的高级能力（阶段/子代理/审计等全部能力），覆盖范围由 Phase 01 确认

## 约束
- 参考基准：GitHub 原版仓库，现迁至 https://github.com/open-gsd/gsd-core （原 `glittercowboy/get-shit-done` 已停止开发）
- 运行平台：WorkBuddy（skill 机制、子代理、状态文件、用户交互提问）
- 已有基础：本地 `~/.workbuddy/skills/gsd-lite`（精简版 skill，仅 `SKILL.md` + `references/templates.md`）可作为起点参考
- 技术栈：未限定，调研后推荐

## 成功标准
- 有一份 GSD 原版核心能力 × WorkBuddy 能力 × gsd-lite 的差异对照表，并给出适配形态建议与理由
- 产出的适配成品可在 WorkBuddy 中按 discuss → plan → execute → verify 跑通一个真实项目
- 状态与交接全部落在 `.planning/`，换会话可恢复
