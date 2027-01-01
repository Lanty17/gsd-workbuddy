# Phase 08 执行核查

- 核查时间：2027-01-01
- 核查方式：派 Verifier 子代理（只读、干净上下文）逐条对照 ROADMAP 阶段 08 验收标准、CONTEXT 决策与 VOICE-01；首轮 3 项 gap 已修并复测

| 核查项 | 类型 | 结果 | 证据 |
|---|---|---|---|
| 三档默认启用 caveman、无需外部 skill | 验收标准 / VOICE-01 | pass | `skill/gsd-standard/references/caveman.md:5`、`skill/gsd-full/references/caveman.md:5` 逐字相同（`diff -q` exit 0）；`skill/gsd-min/SKILL.md:186` 内嵌；`~/.workbuddy/skills` 无 caveman 目录 |
| 无外部 skill 安装 / 依赖 | CONTEXT 决策 / VOICE-01 | pass | `caveman.md:5`「仅作来源说明，不引入依赖」；`grep -rniE "npm install\|npx \|skill install\|curl \|git clone"` 无命中；`git diff --stat` 无 `install.mjs` / `package.json` 改动 |
| UAT 提问「一句说清 + 1 条关键证据 + 通过吗？」、1 问 = 1 条不变 | 验收标准 / VOICE-01 | pass | `caveman.md:19,21,45`；`skill/gsd-standard/references/loop.md:78`、`skill/gsd-full/references/loop.md:99`、`skill/gsd-min/SKILL.md:184,186`；`templates/UAT.md:3-4` 仅增注释，表格骨架未变 |
| 覆盖提问与汇报、`.planning/` 产物格式不变 | CONTEXT 决策 | pass | `caveman.md:11-14,44`；`skill/gsd-standard/SKILL.md:37,85`；`docs/USAGE.md:441` |
| gsd-min 单文件且 160–220 行 | CONTEXT 约束 | pass | `219` 行；`ls skill/gsd-min` 仅 `SKILL.md` |
| `node tests/smoke.mjs` 全部通过 | 验收标准 | pass | `smoke 结果：通过 158，失败 0（全部通过）`，exit 0；`tests/smoke.mjs:139,149` 仅 +2 行；排版修复后复跑同结果 |
| `gsd-full audit --root .` 通过 | 验收标准 | pass | `结论：通过`，`AUDIT_EXIT=0` |
| 三档安装目录与仓库一致 | 验收标准 / 约束 | pass | `diff -rq skill/gsd-<tier> ~/.workbuddy/skills/gsd-<tier>` 三档 exit 0；安装目录含 `caveman.md` |
| 版本 1.0.1、CHANGELOG 仅 Unreleased、未提交 / 未打 tag | 验收标准 / 决策 | pass | 三档 `SKILL.md:6` 为 `version: 1.0.1`；`CHANGELOG.md:5,9`；`git tag -l` 仅 `v1.0.0` / `v1.0.1`；`git log -1` 为 `ae2efca` |
| 脚本命令 / 退出码 / config 键未动 | CONTEXT 非目标 | pass | `git diff --stat -- '*/scripts/*' scripts/` 为空；无 `config.json` 改动 |
| 目录表路径格式一致 | CONTEXT 交付物 | pass | 首轮 gap 已修：`skill/gsd-standard/SKILL.md:26`、`skill/gsd-full/SKILL.md:28`、`skill/gsd-standard/README.md:22` 补反引号；重装后 `diff -rq` 与 smoke 158/158 复测通过 |
| 阶段 08 验收产物与状态闭环 | CONTEXT / ROADMAP | pass | 首轮 gap 已修：`08-VERIFICATION.md` 本文件落盘，`08-UAT.md` 在逐条 UAT 后落盘；`08-01-SUMMARY.md` 已更正「产物在 verify 步骤落盘」表述 |
| 运行时实际提问 / 汇报按 caveman 生效 | 验收标准 / VOICE-01 | pass | 首轮 gap 已修：本阶段 UAT 本身即按 `references/caveman.md` 逐条提问（一句说清 + 1 条证据 + 「通过吗？」、1 问 = 1 条、一次 ≤2 条），实测文案记入 `08-UAT.md` |

## 缺口清单

- 无（Verifier 首轮 3 项 gap：SUMMARY 提前声明产物、运行时未实测、目录表反引号，均已修复并复测）
