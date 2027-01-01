# Phase 03 执行核查

- 核查时间：2026-12-31

| 核查项 | 类型 | 结果 | 证据 |
|---|---|---|---|
| 样例项目完整走通 初始化 → discuss → plan → execute → verify | 验收标准 | pass | `examples/sample/.planning/`：PROJECT / REQUIREMENTS / ROADMAP / STATE + `phases/01-core-cli/` 5 个产物齐全；`node --test` → 6 tests / 6 pass / 0 fail；init-check / state-check / next 在 sample 上均 exit 0 |
| 换会话可从 `.planning/` 恢复 | 验收标准 | gap | 脚本层已验证：`next --root examples/sample` 仅凭 `.planning/` 输出「阶段 02、步骤 discuss、缺 02-CONTEXT.md」并给出下一步，exit 0；**真实 skill 在新会话被加载/触发**无法在本会话验证（技能列表启动时固定）→ 需用户按 `docs/USAGE.md` §10 清单确认（见缺口清单） |
| 使用文档（安装 / 快速开始 / 字段约定 / 脚本 / 验证清单） | 验收标准 | pass | `README.md`（仓库根）、`docs/USAGE.md`；脚本示例输出与实测 `next --root examples/sample` 一致；安装目录与源码 `diff -r` 一致 |
| 决策：新建迷你样例项目 `examples/sample/` | 决策 | pass | 样例为真实可跑的零依赖待办 CLI（`todo-core.mjs` / `todo.mjs` / `test.mjs`） |
| 决策：文档放仓库根 README + docs/USAGE.md | 决策 | pass | 两个文件存在 |
| 决策：本会话为文档驱动手工演练（写明演练模式） | 决策 | pass | `03-CONTEXT.md` 决策 2；样例 `01-UAT.md` 与 STATE 均注明「演练模式」 |
| 决策：样例零依赖 Node，测试用 `node --test` | 决策 | pass | 三个源文件仅 `node:` 内置模块 + 本地 `./todo-core.mjs`；`node --test` 6/6 |
| 决策：不改 skill 语义（仅修脚本占位符误判并同步） | 决策 | pass | `gsd.mjs` 判定改为 `^\|\s*<`；同步后 `diff -r skill/gsd ~/.workbuddy/skills/gsd` 无差异；样例 init-check 不再误报 |
| 约束：不擅自 git commit / push | 约束 | pass | 本阶段未执行任何 git 写操作 |
| 约束：不修改 `~/.workbuddy/skills/gsd-lite/` | 约束 | pass | 文件未变（SKILL.md 6023B / templates.md 1739B，时间戳 11:18） |
| 约束：命令 / 字段 / 退出码与脚本实际行为一致 | 约束 | pass | USAGE §6 的退出码 0/1/2、problems/warnings 语义与 `gsd.mjs` 实现一致；实测输出与文档示例一致 |

## 缺口清单
- 真实 skill 加载与触发（新会话中 `gsd` 出现在技能列表并可用）→ 本会话不可修复；处置：用户在**新会话**按 `docs/USAGE.md` §10「新会话验证清单」逐条确认（5 条）。若触发失败，检查 `~/.workbuddy/skills/gsd/SKILL.md` 与 frontmatter，再重开会话
