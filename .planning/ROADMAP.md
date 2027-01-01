# 路线图

| 阶段 | 名称 | 目标 | 状态 |
|---|---|---|---|
| 01 | research-and-decide | 调研 GSD 原版与 WorkBuddy 能力差异，输出对照表与适配形态建议 | 完成 |
| 02 | adapt-implementation | 按 Phase 01 确认的形态落地适配成品 | 完成 |
| 03 | validate-and-docs | 在真实项目上跑通核心循环并补使用文档 | 完成 |

## 阶段 01：调研与形态决策（research-and-decide）
- 交付物：
  - GSD 原版核心能力 × WorkBuddy 能力 × gsd-lite 差异对照表
  - 适配形态建议及理由（Skill / 插件 / 文档规范）
  - 经用户确认的后续实现范围
- 验收标准：
  - 对照表覆盖核心循环（discuss / plan / execute / verify）与状态文件
  - 用户确认形态建议
  - 产出写入 `.planning/phases/01-research-and-decide/`
- 验收结果：通过（见 `01-UAT.md`），确认形态 B

## 阶段 02：适配实现（adapt-implementation）
- 交付物：独立 skill `gsd`（源码 `skill/gsd/`）：薄 `SKILL.md` + `references/` + `templates/` + `scripts/gsd.mjs`（零依赖 Node），安装复制到 `~/.workbuddy/skills/gsd/`
- 验收标准：成品可被 WorkBuddy 加载/使用，核心循环步骤齐全；脚本冒烟通过

## 阶段 03：验证与文档（validate-and-docs）
- 交付物：一次真实跑通的验证记录 + 安装使用说明
- 验收标准：在样例项目上完整走通 discuss → plan → execute → verify，换会话可从 `.planning/` 恢复
