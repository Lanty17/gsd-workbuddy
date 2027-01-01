# Phase 06 执行核查

<!-- 逐条对照 ROADMAP 阶段验收标准 / CONTEXT 决策 / 相关 REQUIREMENTS；结果：pass | fail | gap；证据写命令输出或文件路径 -->

- 核查时间：2027-01-01
- 核查方式：派 Verifier 子代理（general-purpose，只读、干净上下文）核查 2 轮：
  - 第 1 轮：3 个 fail / 2 个 gap（README 加载状态夸大、COMPONENTS「四条→五条」、USAGE health 示例缺行与 `结果` 枚举漏 `gap`、SUMMARY 行数与口径、`.planning` 内旧轻量 skill 名残留）→ 主会话逐项修正
  - 第 2 轮复核：4 处文档小误全部 pass，smoke 139/139，公开文档无本机路径，全仓（含 `.planning`）旧轻量 skill 名 0 命中；剩余 2 个 gap 为「按名加载待新会话」与「发布待 ship」

| 核查项 | 类型 | 结果 | 证据 |
|---|---|---|---|
| 三档出现在已安装列表（`skill_management`），旧 `gsd` 不再列出 | 验收标准 | pass | `gsd-min` / `gsd-standard` / `gsd-full` 均列出（另有既有 skill）；`~/.workbuddy/skills/` 三档目录与仓库 `diff -r` 一致 |
| 三档可按名加载（`Skill` 工具） | 验收标准 | gap | 本会话主会话与子代理均报 `Can not find skill`；会话技能目录是启动时快照（当时仅旧 `gsd`）；按约定需新会话确认（`06-REHEARSAL.md` §2） |
| 自动化测试通过 | 验收标准 | pass | Verifier 两次亲自运行 `node tests/smoke.mjs`：7 组、139 通过 / 0 失败，exit 0 |
| `docs/COMPONENTS.md` 与 `04-RESEARCH.md` §2 矩阵一致 | 验收标准 | pass | 16 行组件 / 结论 / 档位逐行一致；统计用类 7 / 降级 3 / 不用 6（Verifier 核对） |
| 文档覆盖三档选择、安装、切换、升级路径 | 验收标准 | pass | `README.md`（151 行）、`docs/USAGE.md`（420 行，9 章）、`docs/COMPONENTS.md`（40 行）、`CHANGELOG.md`（19 行）、`examples/sample/README.md`（触发示例）；Verifier 抽查文件数、命令数、9 config 键默认值、退出码、路径存在性均一致 |
| 提交已推送到 GitHub `main` | 验收标准 | gap（待 ship） | 属 `06-01-PLAN.md` 任务 5：验收通过后 `git commit` + `push`；实测 `git log` HEAD 仍为 `9468aec` |
| 需求 DOC-02（文档更新） | 需求 | pass | 上述文档 + 各 skill README；Verifier 抽查通过 |
| 需求 VERIFY-02（三档加载验证与演练） | 需求 | pass（按名加载待新会话） | `06-REHEARSAL.md`：`skill_management` 登记、full 9 命令完整 fixture 全 exit 0（`--dry-run` 未落盘）、`examples/sample` 上 standard/full `next` 路由一致；按名加载为 gap |
| 需求 RELEASE-01（1.0.0 + 提交推送） | 需求 | gap（待 ship） | 三档 `SKILL.md` 与 README / USAGE / CHANGELOG 均 1.0.0；提交推送待在 ship 执行 |
| 文档准确性（Verifier 第 2 轮） | 文档准确性 | pass | README 加载行改「部分通过（待新会话）」；COMPONENTS「五条」；USAGE health 示例补 `生效：...` 行、`结果 = pass \| fail \| gap`；SUMMARY 行数与实测一致（151/420/40/19） |
| 口径卫生 | 口径卫生 | pass | 全仓（含 `.planning`）`gsd-lite` 0 命中（`git grep` 无输出；仅 `.workbuddy/memory` 忽略目录有旧记录）；README/docs/CHANGELOG/sample README 无 `15001` / `C:\Users` / `D:\Desktop`；旧 `gsd` 仅在迁移语境 |
| 约束：`skill/gsd-*` 实质行为未改；历史 01–05 无本阶段改动；`examples/sample` 仅 README 变 | 约束 | pass | Verifier 以 `git diff` / `git status` 核对；`scripts/install.mjs` 仅帮助文案 1 处（已记入 SUMMARY） |
| 诚实性：`06-REHEARSAL.md` gap 说明属实；SUMMARY 偏差属实 | 诚实性 | pass | Verifier 实测 `skill_management` / `Skill` 结果与记录一致；数字（行数）修正后一致 |

## 缺口清单
- **按名加载待新会话**：已知会话机制（技能目录启动快照），非文件缺陷；请用户在新会话按 `docs/USAGE.md` §8 验证三档加载与触发。处置：UAT 中如实提出，用户确认后随 Phase 06 收尾记录（与 Phase 03 同类先例）
- **发布待 ship**：`06-01-PLAN.md` 任务 5，在 UAT 通过后由主会话执行 commit + push 并核对远端 `main` SHA
- （README 验证状态表「Phase 06 完成（v1.0.0）……发布提交见 git 历史」：该行在 ship 提交后即成立；若用户 UAT 不通过将同步改回「待 ship」措辞）
