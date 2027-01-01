# Phase 03 上下文

## 目标
验证 skill `gsd` 能真正驱动一个项目走完核心循环，并补齐使用文档（仓库根 README + docs/USAGE.md），使交付物可被他人安装使用。

## 决策
- 样例项目：**新建迷你真实项目** `examples/sample/`（零依赖 Node 待办 CLI「todo」），按 skill gsd 的流程（初始化 → discuss → plan → execute → verify）完整走一遍 Phase 01；Phase 02（搜索与统计）留在 ROADMAP 中作为「待做」，演示 `next` 推下一步与续跑入口
- 样例演练方式：本会话技能列表已固定，无法用 Skill 工具加载 `gsd`；本轮为 **文档驱动的手工演练**（严格按 `SKILL.md` + `references/*` 步骤执行并在 `examples/sample/.planning/` 留下全套产物），真实「skill 加载与触发」留给用户在新会话按 `docs/USAGE.md` 的验证清单确认（已在 Phase 02 UAT 约定）
- 文档落点：仓库根 `README.md`（安装 / 快速开始 / 结构 / 验证状态）+ `docs/USAGE.md`（详细用法、字段约定、脚本、恢复、验证清单、与 gsd-lite 对比）
- 演练中的「用户确认」环节（初始化的 2～3 问、阶段 UAT）：由执行方以书面记录代替（写入对应产物并注明「演练模式」），不伪造真实用户交互

## 约束
- 样例项目零第三方依赖（只用 Node 22 内置模块 + `node --test`）；代码与测试必须真实可跑
- 不修改 `skill/gsd/` 已安装版本的行为语义（文档若需修正措辞可同步更新源与安装目录）
- 不擅自 git commit / push；不修改 `~/.workbuddy/skills/gsd-lite/`
- 文档里的命令、字段、退出码必须与 `scripts/gsd.mjs` 实际输出一致

## 非目标
- 不实现样例项目的 Phase 02（搜索 / 统计）
- 不做真实新会话的 skill 触发验证（需要用户操作，只提供清单）
- 不重做 Phase 02 已验收的 skill 结构
