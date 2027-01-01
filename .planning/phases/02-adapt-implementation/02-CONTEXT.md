# Phase 02 上下文

## 目标
按用户确认的方案 B 落地独立 skill `gsd`（源码在 `skill/gsd/`，安装到 `~/.workbuddy/skills/gsd/`），对齐 GSD 核心循环（初始化 → Discuss → Plan → Execute → Verify，Ship 可选），保留 gsd-lite 不动。

## 决策
- 形态：方案 B —— 薄 `SKILL.md` + `references/` + `templates/` + 零依赖 `scripts/gsd.mjs`（用户已确认）
- skill 名称：`gsd`；源码放 `<repo>/skill/gsd/`，安装=复制到 `~/.workbuddy/skills/gsd/`
- 脚本命令面：**校验三件套** —— `init-check`（`.planning` 结构校验）、`state-check`（STATE 必填字段/步骤/阶段目录一致性）、`next`（推导下一步）；均支持 `--root`、`--json`，退出码 0/1/2
- 产物模板：**补齐 RESEARCH + VERIFICATION** —— 根四件套（PROJECT / REQUIREMENTS / ROADMAP / STATE）+ 阶段产物（CONTEXT / RESEARCH / PLAN / SUMMARY / VERIFICATION / UAT），共 10 个模板
- Ship：**只给操作指引**（git 提交 / github PR 的可选步骤写在 `references/loop.md`），不自动执行
- 不移植清单沿用 Phase 01：66 命令、hooks/statusline、安装器、里程碑审计、安全门禁等
- 子代理：skill 内置 Researcher / Planner / Executor / Verifier 角色 prompt 模板，派发 `general-purpose` 子代理；并行规则沿用原版 wave 思想 + gsd-lite 判断规则

## 约束
- 零第三方依赖：脚本只用 Node 内置模块（fs/path/process），兼容 Node 18+
- 不修改 `~/.workbuddy/skills/gsd-lite/` 任何文件
- 不擅自 git commit / push
- SKILL.md 保持薄（目标 ≤ 150 行），细节下沉到 references（渐进披露）
- 模板保持精简、占位符明确，避免「模板原样留在产物里」
- 中文为主，术语与文件名沿用原版（CONTEXT/PLAN/SUMMARY/UAT/RESEARCH/VERIFICATION）
