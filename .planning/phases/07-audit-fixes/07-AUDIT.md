# Phase 07 审计记录（gsd-full 独立只读审计）

- 审计日期：2027-01-01
- 方式：只读独立审计（另会话执行），临时复制 `.planning` 构造测试数据、实跑 9 个命令；不改仓库文件
- 复核：主会话已逐条复核到 `skill/gsd-full/scripts/gsd.mjs` 行号，4 条实质缺陷全部成立

## 1. 已核实通过（审计时）

| 项 | 证据 |
|---|---|
| 三档可加载 | 技能目录列出 `gsd-min` / `gsd-standard` / `gsd-full`；本次会话按名加载 `gsd-full` 成功 |
| 安装一致 | `skill/gsd-{min,standard,full}` 与 `~/.workbuddy/skills/` 对应目录 `diff -rq` 一致 |
| 自测与审计 | `tests/smoke.mjs` 7 组 139 项通过；仓库 `audit` / `health` exit 0；`examples/sample` 上 8 个只读命令 exit 0 |
| 9 命令可用 | 9 个命令均实测可运行；`--json`、退出码、`--dry-run` 正常 |
| 组件适配 | `docs/COMPONENTS.md` 16 类矩阵与宿主工具对得上 |

## 2. 实质缺陷（已修 / 待修状态）

| # | 缺陷 | 严重度 | 证据（复核到的位置） | 状态 |
|---|---|---|---|---|
| 1 | `milestone-close --archive` 归档 `phases/` 后，没有任何命令读 `archive/`：归档后 `audit` exit 1（4 个问题）、`coverage` exit 1、`state-check` exit 1；与 `loop.md`「`audit` 须 exit 0」冲突 | 中高 | `gsd.mjs` L159 `findPhaseDirs`、L336 `collectPhaseTexts`、L481 `state-check` 阶段目录、L653 `verify-collect`、L726-786 `audit`、L815 `health` 均只扫 `.planning/phases/`；归档目标 L910 | 已修：`phaseSearchBases`/`allPhaseDirs`/`phaseFiles`/`collectPhaseTexts` 改为 `phases/` + `archive/*/` 同扫；6 命令归档后实测 exit 0 |
| 2 | `verify-collect` 不读 `config.uat_mode`：`{"uat_mode":"all"}` 时仍只输出 `human` / 非 pass 项，与 `config.md`、`USAGE.md`、`next` 文案矛盾 | 中 | `gsd.mjs` L684 固定 `mode === 'human' \|\| result !== 'pass'`，函数内无 `readConfig` | 已修：`cmdVerifyCollect` 读 `readConfig`，`all` 列全部；`info.uatMode`；非法 config 按默认值并给 warning |
| 3 | `archive_on_milestone_close: true` 在脚本层不生效：`milestone-close` 只认 `--archive`，要模型自己补参数 | 中 | `gsd.mjs` L868-954 `cmdMilestoneClose` 只用 `args.archive`，从不 `readConfig`；该键只在 `next` 提示（L597）出现 | 已修：`cmdMilestoneClose` 读 `readConfig`，`doArchive = --archive \|\| config.archive_on_milestone_close`；`info.archiveFromConfig` |
| 4 | min → full 被审计阻断：min 不产出 `XX-VERIFICATION.md`，切 full 后 `audit` 报问题 exit 1，与 `recovery.md`「换档无需迁移」冲突 | 中 | `gsd.mjs` L782 要求完成阶段必须有 VERIFICATION；`gsd-min` 产物约定只有 CONTEXT / PLAN / SUMMARY / UAT | 已修：缺 VERIFICATION 降为 warning（由 UAT 兜底）；UAT 缺失仍 problem；min 形态 fixture `audit` exit 0 |

## 3. 文档 / 环境不一致

| # | 问题 | 位置 | 状态 |
|---|---|---|---|
| 1 | `config.md` §3 示例输出与 `--json` 字段过期：实际输出为「项目根 / config.json / 结论 / 生效配置」，`--json` 字段为 `info.config` | `references/config.md` L55-90 vs `formatResult` L1008-1018 / `cmdConfigCheck` L621 | 已修：§3 三例改为实际输出；`--json` 字段改正为 `info.config` |
| 2 | `components.md`：§3 写「四条工程手段」却列 5 条；索引称 `loop.md` 的 verify / milestone 节有 `automation_update` / `show_widget` 提示，实际没有 | `references/components.md` L42-43、L52 | 已修：「六种子形态」「五条工程手段」；索引不再虚指 `loop.md` |
| 3 | `templates/MILESTONES.md` 示例格式与 `milestone-close` 实际写入格式不一致；`next` 在步骤 `milestone` 时把本步骤要生成的 `MILESTONES.md` 列为「本步骤缺少」 | `templates/MILESTONES.md` L7-13 vs `gsd.mjs` L901、L595-597 | 已修：模板改为实际写入格式；`next` 在 milestone 步骤不再把 `MILESTONES.md` 列为缺项 |
| 4 | 本机 `~/.workbuddy/skills/` 仍保留旧轻量 skill（触发词与 `gsd-standard` 重叠）；`install.mjs --cleanup-legacy` 只清旧 `gsd` | 本机环境 | 已处理：用户要求删除，已删并备份到 `.workbuddy/backup/`（不入库）；`cleanup-legacy` 行为不变（不擅自删其他 skill） |
| 5 | 本地 `git tag` 为空，无法核对 `v1.0.0` | 本机 git | 非缺陷：远端 `refs/tags/v1.0.0 → d0edccc` 存在（`gh api` 已核），本地只是未 `fetch --tags` |

## 4. 结论

- 4 个实质缺陷全部确认，进入 Phase 07 修复（决策见 `07-CONTEXT.md`）。
- 修复范围：`skill/gsd-full/scripts/gsd.mjs` + 相关 `references` / `templates` / `docs` + `tests/smoke.mjs` 回归 + 版本 1.0.1。
