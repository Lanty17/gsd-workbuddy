# Phase 07 执行核查

- 核查时间：2027-01-01
- 核查方式：派 Verifier 子代理（general-purpose，只读、干净上下文）核查；首轮发现 7 项缺口（安装未同步、README 测试数、4 处 `uatMode` 口径、`config.md` §2 例外、full `SKILL.md` 命令表残留、06-VERIFICATION 历史行含旧名/路径）→ 主会话逐项修复并复测（见「缺口清单与修复」）；`node tests/smoke.mjs` 复跑 158/158 通过、`audit --root .` exit 0

| 核查项 | 类型 | 方式 | 结果 | 证据 |
|---|---|---|---|---|
| 用户验收 1：归档后校验（`milestone-close --archive` 后 `audit` / `coverage` / `state-check` / `health` 均 exit 0） | 验收标准 | human | pass | 临时 fixture 实测 6 命令 exit 0；`next` / `state-check` 输出「阶段目录：01-demo（已归档）」，`health` 输出「（归档）」；`tests/smoke.mjs:289-296` 断言通过（待用户逐条确认） |
| 用户验收 2：`config.uat_mode=all` 列全部核查项 + `config.archive_on_milestone_close=true` 自动归档 | 验收标准 | human | pass | `uat_mode=all` → `verify-collect`「待用户确认 2 条」含 `[auto / pass] DEMO-01 实现`；不带 `--archive` 的 `milestone-close` 自动移动 `phases/01-demo` → `archive/milestone-<日期>/`，随后 `audit` exit 0（待用户逐条确认） |
| 用户验收 3：min 形态项目切 full 后 `audit` exit 0（仅 warning） | 验收标准 | human | pass | 删除 `01-VERIFICATION.md` 的 fixture：`audit` exit 0 + 提醒「缺少 01-VERIFICATION.md（gsd-min 产物或未写；由 01-UAT.md 兜底）」；再删 `01-UAT.md` → exit 1；`coverage` exit 0（待用户逐条确认） |
| 用户验收 4：`smoke` 全过 + 文档/版本/安装一致 | 验收标准 | human | pass | 修复后 `node tests/smoke.mjs` 158/158 通过（exit 0）；`audit --root .` exit 0；三档 `version: 1.0.1`；`node scripts/install.mjs --profile all` 后三档 `diff -r` 一致；Verifier 抽查文档准确性通过（待用户逐条确认） |
| 用户验收 5：发布收尾（RELEASE-02：v1.0.1：commit + push main + tag + Release） | 验收标准 | human | pass | 用户确认「通过并发布」；commit `f6ab5c3` 已推送 `main`（远端一致）；tag `v1.0.1` → `f6ab5c3`；GitHub Release https://github.com/Lanty17/gsd-workbuddy/releases/tag/v1.0.1 |
| 需求 AUDIT-01（归档后校验同扫 `phases/` + `archive/`） | 需求 | auto | pass | 6 命令归档后 exit 0；`gsd.mjs` 新增 `phaseSearchBases` / `allPhaseDirs` / `phaseFiles.path` / `collectPhaseTexts` 双目录扫描 |
| 需求 AUDIT-02（`verify-collect` 读 `config.uat_mode`） | 需求 | auto | pass | `{"uat_mode":"all"}` → 2 条；无 config → 1 条（仅 human）；`--json` 含 `info.uatMode` |
| 需求 AUDIT-03（`milestone-close` 读 `config.archive_on_milestone_close`） | 需求 | auto | pass | config true 且不带 `--archive` → 自动归档；`--dry-run` 输出「（config.archive_on_milestone_close=true）」；`info.archiveFromConfig` |
| 需求 AUDIT-04（缺 VERIFICATION 降 warning） | 需求 | auto | pass | min 形态 `audit` exit 0 带提醒；缺 UAT → exit 1 |
| 需求 DOC-03（文档 / 模板漂移） | 需求 | auto | pass | `config.md` §3 三例与 `--json` 字段、`components.md`「六种 / 五条」、`MILESTONES.md` 模板、`next` @milestone 缺项、`USAGE` / `COMPONENTS` / `CHANGELOG` / `README` 全部对齐（7 处缺口已修并复测） |
| 需求 TEST-02（回归断言） | 需求 | auto | pass | `tests/smoke.mjs` 新增：归档后 6 命令、`uat_mode=all`、config 自动归档、min 形态、`next` milestone 缺项；共 158 项断言通过 |
| 需求 ENV-01（本机旧轻量 skill 清理） | 需求 | auto | pass | `~/.workbuddy/skills/<旧轻量 skill>` 不存在；备份在 `.workbuddy/backup/`（`git check-ignore` 命中 `.gitignore:2`；`git ls-files .workbuddy` 为空） |
| 决策：归档后校验同时扫 `phases/` + `archive/`（`phases/` 优先） | 决策 | auto | pass | 上述 AUDIT-01 实测；`state-check` / `next` / `health` 标「（已归档）」 |
| 决策：缺 VERIFICATION 仅 warning、缺 UAT 仍 problem | 决策 | auto | pass | AUDIT-04 两个 fixture 实测 |
| 决策：两个 config 键在脚本层生效；非法 config 按默认值并给 warning | 决策 | auto | pass | 非法 JSON fixture：`verify-collect` exit 0（默认 1 条 + 提醒）、`milestone-close` exit 0 + 提醒；`config-check` / `init-check` 仍 exit 1 |
| 决策：版本统一 1.0.1（min / standard 仅改版本号） | 决策 | auto | pass | `git diff` 两档仅 `version:` 行（standard README 仅追加变更记录） |
| 决策：本机清理备份不入库 | 决策 | auto | pass | `git ls-files .workbuddy` 为空；`.gitignore` 第 2 行 `.workbuddy/` |
| 非目标：不新增命令 / config 键 / 产物格式，向后兼容 | 决策 | auto | pass | `--help` 仍 9 命令；`CONFIG_DEFAULTS` / `CONFIG_RULES` 9 键且值未变；smoke 组 4 / 5 通过 |
| 文档准确性：`config.md` §3 示例与 `--json` 字段 | 文档准确性 | auto | pass | 临时目录实跑缺失 / 未知键 / 非法值三例逐行吻合；顶层字段 `command/root/planningDir/ok/fatal/problems/warnings/info/exitCode`，`info.config` |
| 文档准确性：`config.md` §2 与新行为闭合 | 文档准确性 | auto | pass | 已补「`verify-collect` / `milestone-close` 遇 config problem 按默认值 + 提醒，不因此 exit 1」 |
| 文档准确性：`components.md` 条数与索引 | 文档准确性 | auto | pass | 「六种子形态」「五条工程手段」；索引不再虚指 `loop.md` |
| 文档准确性：`templates/MILESTONES.md` 与生成内容一致 | 文档准确性 | auto | pass | 实测生成 `- 阶段：01 demo` / `- 需求：共 1 条（完成 1 / 取消 0）`；模板无「阶段清单」 |
| 文档准确性：`uatMode` 口径 4 处 | 文档准确性 | auto | pass | `loop.md` / `recovery.md` / `state-and-files.md` / `docs/USAGE.md` 已改为「`--json` 的 `info.uatMode`」（文本输出不列该字段） |
| 文档准确性：full `SKILL.md` 命令表 | 文档准确性 | auto | pass | `verify-collect` 行补 `config.uat_mode=all`；`audit` 行补「缺 VERIFICATION 只 warning（UAT 仍必需）；同时扫 `phases/` 与 `archive/`」 |
| 文档准确性：README 测试数 158、版本 1.0.1、Phase 07 行 | 文档准确性 | auto | pass | `README.md` L3 / L5 / L45 / L120 / L143 已改；复跑 smoke 158/158 |
| 卫生：全仓旧轻量 skill 名 0 命中 | 卫生 | auto | pass | `grep -rn` 0 命中（Phase 06 `06-VERIFICATION.md` 第 22 行原以字面引用旧名与本机路径作证据，按用户既有「仓库不出现旧名」要求仅改该行措辞，事实未变） |
| 卫生：公开文档无本机路径 | 卫生 | auto | pass | README / docs / CHANGELOG / examples / skill 0 命中 `15001` / `C:\Users` / `D:\Desktop` |
| 卫生：`skill/` 下只有三档；`examples/sample` 未动 | 卫生 | auto | pass | `ls skill` 仅三档；`git status --short examples` 为空 |
| 卫生：本机 skills 仅三档 + 既有 skill | 卫生 | auto | pass | `~/.workbuddy/skills/` = github / graphify / gsd-full / gsd-min / gsd-standard / delivery-no-pseudoblock |
| 约束：改动文件在计划范围内；Phase 01–05 未改 | 约束 | auto | pass | 改动清单 = `gsd.mjs`、references×5、MILESTONES 模板、docs×2、CHANGELOG、README、3 个 SKILL.md、2 个 skill README、smoke、`.planning` 状态与 07 产物；`git diff --name-only` 不含 `phases/01-05`（`06-VERIFICATION.md` 仅卫生措辞 1 行） |
| 测试：`node --check` / `smoke` / `audit` / `state-check` / `verify-collect` | 测试 | auto | pass | 语法通过；smoke 158/158 exit 0；`audit --root .` exit 0；`state-check --root .` exit 0；`verify-collect --root .` exit 0（列出 5 条 human 项） |

## 缺口清单与修复

Verifier 首轮（7 项）与本轮修复：

1. 安装未同步 → `node scripts/install.mjs --profile all`，三档 `diff -r` 一致（1.0.1）— 已修
2. README 测试数 156 → 158（断言总数）— 已修
3. 4 处「输出含 `uatMode`」→ 改为「`--json` 的 `info.uatMode`」— 已修
4. `config.md` §2 未写 `verify-collect` / `milestone-close` 遇 config problem 的例外 → 补一行 — 已修
5. full `SKILL.md` 命令表 `verify-collect` / `audit` 两行残留 → 补全 — 已修
6. `README.md` 的「Phase 07 完成（v1.0.1）」提前声明 → 安装同步已做，ship 待本轮 UAT 通过后执行（UAT 第 5 条）— 待 ship 收口
7. Phase 06 `06-VERIFICATION.md:22` 含旧轻量 skill 名与本机路径字面 → 改为中性措辞（仅卫生一行，历史事实未变）— 已修

## 缺口清单（当前）

- 无（Verifier 首轮 7 项缺口全部修复并复测；`RELEASE-02` 已在 ship 执行完成：commit `f6ab5c3`、tag `v1.0.1`、Release 已建；最终复测 `node tests/smoke.mjs` 158/158、`audit --root .` exit 0）
