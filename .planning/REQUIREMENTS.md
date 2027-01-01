# 需求

| 编号 | 需求 | 优先级 | 状态 |
|---|---|---|---|
| RESEARCH-01 | 调研 GSD 原版（open-gsd/gsd-core）的核心循环、命令与 `.planning/` 文件约定 | 高 | 完成 |
| RESEARCH-02 | 对照 WorkBuddy 能力（skill / 子代理 / 提问交互 / 文件工具）与既有轻量 skill 基线，识别差距 | 高 | 完成 |
| DECIDE-01 | 基于差异给出适配形态建议（Skill / 插件 / 文档规范）并经用户确认 | 高 | 完成（方案 B） |
| IMPL-01 | 按确认的形态落地适配成品（范围见 Phase 01 结论） | 高 | 完成 |
| VERIFY-01 | 在样例/真实项目上跑通核心循环，记录验收结果 | 高 | 完成 |
| DOC-01 | 安装与使用说明、交接文档 | 中 | 完成 |
| TIER-01 | 产出 WorkBuddy 全组件适配矩阵（≥10 类组件：用 / 降级 / 不用 + 落入档位） | 高 | 完成 |
| TIER-02 | 定义三档（min / standard / full）规格：文件清单、步骤门禁、脚本命令、模板/引用、config 键、迁移与兼容路径 | 高 | 完成 |
| TIER-03 | 实现 `gsd-min`：单文件 `SKILL.md`（极简四步 + 内嵌最小产物约定，无 references / 无脚本 / 不强制子代理） | 高 | 完成 |
| TIER-04 | 实现 `gsd-standard`：现行 `gsd` 0.2.0 迁移更名（references×4 + templates×10 + 脚本三命令） | 高 | 完成 |
| TIER-05 | 实现 `gsd-full`：standard + 可移植进阶能力（RESEARCH 门禁、PlanChecker、wave 并行、config.json、里程碑归档、audit / health / verify-collect、组件矩阵、扩展脚本） | 高 | 完成 |
| INSTALL-01 | 安装脚本（按档 / 全装）与旧 `gsd` 迁移；三档独立目录可同时安装、按名触发 | 中 | 完成 |
| TEST-01 | 三档自动化冒烟测试（结构 / frontmatter / 脚本命令 / 退出码 / 边界） | 高 | 完成 |
| DOC-02 | 更新 README、USAGE、COMPONENTS、CHANGELOG 与三档选择指引 | 中 | 完成 |
| VERIFY-02 | 三档加载验证、full 流程演练与验收记录 | 高 | 完成 |
| RELEASE-01 | 统一版本号 1.0.0 并提交推送 GitHub | 中 | 完成（tag v1.0.0 + Release） |
| AUDIT-01 | 归档后一致性校验修复：`audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next` 同时扫描 `.planning/phases/` 与 `.planning/archive/` | 高 | 完成 |
| AUDIT-02 | `verify-collect` 读取 `config.uat_mode`：`all` 时列出全部核查项 | 高 | 完成 |
| AUDIT-03 | `milestone-close` 读取 `config.archive_on_milestone_close`：`true` 时等价 `--archive` | 中 | 完成 |
| AUDIT-04 | min→full 兼容：已完成阶段缺 `XX-VERIFICATION.md` 降为 warning（`XX-UAT.md` 仍必须） | 中 | 完成 |
| DOC-03 | 修复文档漂移：`config.md` §3 示例与 JSON 字段、`components.md` 条数与索引、`MILESTONES` 模板、`next` 在 `milestone` 步骤的缺项、`USAGE` / `COMPONENTS` / `CHANGELOG` | 中 | 完成 |
| TEST-02 | 冒烟测试补充 4 个修复的回归断言（归档后校验、`uat_mode=all`、config 自动归档、min→full 降级告警）并通过 | 高 | 完成 |
| ENV-01 | 清理本机旧轻量 skill（备份到 `.workbuddy/backup/`，不入库） | 低 | 完成 |
| RELEASE-02 | 三档版本统一 1.0.1 + CHANGELOG + 安装同步 + 提交推送与 tag | 中 | 完成（tag v1.0.1 + Release） |
| VOICE-01 | 内置 caveman 文风：三档默认短、直、白话提问与汇报，不依赖外部 skill，不改 UAT 粒度与产物格式 | 高 | 完成 |
