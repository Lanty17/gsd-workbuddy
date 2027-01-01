# GSD skill 使用手册（USAGE）

适用于 `skill/gsd/` 安装后的用户级 skill `gsd`（当前版本 0.2.0）。全部状态都在项目根 `.planning/`，纯 Markdown，换会话 / 换人可恢复。

## 1. 何时用 / 不用

- **用**：用户显式要求「用 gsd」「按 gsd 流程」「用 GSD 开个项目 / 继续」，或显式提到 skill 名 `gsd`。
- **不用**：普通问答、单文件小修、临时调试（skill 的 description 已写明「不要对日常任务自动触发」）。
- 和 `gsd-lite` 同时安装时：说 `gsd-lite` / 「按 GSD 走一遍」用精简版；说 `gsd` / 「用 gsd 流程」用本 skill（更完整：RESEARCH / VERIFICATION、角色化子代理、校验脚本）。

## 2. 安装、升级、卸载

- **安装**：把 `skill/gsd/` 整个目录复制到 `~/.workbuddy/skills/gsd/`（Windows：`C:\Users\<你>\.workbuddy\skills\gsd\`）。
  ```bash
  cp -r skill/gsd ~/.workbuddy/skills/gsd          # Git Bash
  Copy-Item -Recurse skill\gsd "$env:USERPROFILE\.workbuddy\skills\gsd"   # PowerShell
  ```
- 安装后**新开会话**生效（技能列表在会话启动时加载）。
- **升级**：重新复制覆盖；`diff -r skill/gsd ~/.workbuddy/skills/gsd` 可确认一致。
- **卸载**：删除 `~/.workbuddy/skills/gsd/` 目录即可（不需要清理登记）。
- 依赖：仅校验脚本需要 Node 18+（无第三方包）；不用脚本也能走完整流程。

安装后应包含（17 个文件）：

```
SKILL.md  README.md
references/loop.md  references/subagents.md  references/state-and-files.md  references/recovery.md
templates/PROJECT.md  REQUIREMENTS.md  ROADMAP.md  STATE.md  CONTEXT.md
templates/RESEARCH.md  PLAN.md  SUMMARY.md  VERIFICATION.md  UAT.md
scripts/gsd.mjs
```

## 3. 触发与路由

触发后 skill 先做状态检测（或看 `node scripts/gsd.mjs next --root <项目根>` 的输出）：

| 现状 | 行为 |
|---|---|
| 无 `.planning/` | 初始化：读现状 → `AskUserQuestion` 问 ≤3 个关键问题 → 写 PROJECT / REQUIREMENTS / ROADMAP / STATE → 展示路线图等确认 → Phase 01 |
| 有 `.planning/` | 读 `STATE.md` 的「当前步骤」，进入对应步骤（见 §4） |
| 用户说暂停 | 交接信息写进 `STATE.md`，不生成额外文件 |
| 用户说继续 / 恢复 | 读 STATE → ROADMAP → 当前阶段产物 → 核对磁盘 → 接着做 |

## 4. 五步循环（每阶段）

| 步骤（STATE） | 做什么 | 产出 | 门禁 |
|---|---|---|---|
| `discuss` | 只问 1～3 个影响实现的决策（能自查的不问） | `phases/XX-<slug>/XX-CONTEXT.md` | 每条决策有明确选择与理由；非目标写清 |
| `plan` | 可选轻量调研；拆任务；判定执行方式（默认派子代理）；过 6 条计划自检 | `XX-RESEARCH.md`（可选）、`XX-01-PLAN.md`（多 plan 时 `XX-02-PLAN.md`…） | 自检 6 条全过：覆盖 / 可验收 / 依赖无环 / 不越界 / 粒度合适 / 执行方式已判定 |
| `execute` | 按 PLAN 的执行方式执行（可并行 / 大任务派子代理，例外写理由）；不擅自 commit | `XX-01-SUMMARY.md`（每 plan 一份） | 每任务按验收方式实测通过 |
| `verify` | 默认派 Verifier 子代理写 `XX-VERIFICATION.md` 自检 → `AskUserQuestion` 逐条问用户：1 问 = 1 条验收项，一次最多 2 条 | `XX-VERIFICATION.md` + `XX-UAT.md` | 每条 `pass`；有 `fail`/`gap` 回 Plan / Execute 修 → 重验 |
| `ship`（可选） | 只给 git 提交 / PR 操作指引，不自动执行 | 提交信息建议 / PR body | 用户确认后由用户执行 |
| `done` | 全部阶段完成 | — | — |

步骤流转：`discuss → plan → execute → verify →（ship 可选）→ 下一阶段 discuss`；每完成一步立即更新 `STATE.md`。

**两条硬规则（v0.2.0 起）**：

- **子代理默认开**：`PLAN` 的「执行方式」必须判定并写理由（场景表见 §7）；verify 自检默认派 Verifier（只读、干净上下文）；不派的例外必须写进 PLAN / SUMMARY / VERIFICATION。
- **UAT 逐条问**：1 个 `AskUserQuestion` 问题只对应 1 条验收项（`header` ≤12 字、选项「通过 / 不通过」，补充说明走 Other）；一次调用最多 2 条，多条分轮问完；禁止把多条合成一句「是否验收通过」。

## 5. `.planning/` 结构与字段约定

```
.planning/
  PROJECT.md            目标、范围（做 / 不做）、约束、成功标准
  REQUIREMENTS.md       表格：编号（域-01）、需求、优先级、状态（待做/进行中/完成/取消）
  ROADMAP.md            状态表（阶段/名称/目标/状态）+ 每阶段 交付物 / 验收标准
  STATE.md              导航层（见下）
  phases/
    XX-<slug>/
      XX-CONTEXT.md     discuss 产出：目标 / 决策（选择→理由）/ 约束 / 非目标
      XX-RESEARCH.md    （可选）调研：问题 / 事实与来源 / 对计划的影响 / 遗留未知
      XX-01-PLAN.md     任务：依赖 / 文件 / 步骤 / 验收；执行方式；计划自检
      XX-01-SUMMARY.md  完成时间 / 改动文件 / 子代理 / 结果 / 遗留问题
      XX-VERIFICATION.md 核查表（核查项 / 类型 / 结果 / 证据）+ 缺口清单
      XX-UAT.md         验收表（一条验收项一行：验收项 / 结果 / 备注）
```

命名：阶段号补零两位（`01`、`02`）；slug 用小写连字符英文；阶段内文件名以 `XX-` 开头，plan / summary 再加 `NN-`。

`STATE.md` 必填字段与四个小节：

```markdown
- 当前阶段：<01 | 02 | —>
- 当前步骤：<discuss | plan | execute | verify | ship | done>
- 更新时间：<YYYY-MM-DD>

## 已完成    ## 下一步    ## 关键决策    ## 未决问题
```

- 每完成一步立即写 STATE；冲突时**以磁盘产物为准**修 STATE。
- 无阶段时：当前阶段填 `—`，步骤 `discuss`。

## 6. 校验脚本 `scripts/gsd.mjs`

```bash
node scripts/gsd.mjs init-check  [--root <项目根>] [--json]   # .planning 结构与根四件套校验
node scripts/gsd.mjs state-check [--root <项目根>] [--json]   # STATE 必填字段 / 步骤枚举 / 阶段目录
node scripts/gsd.mjs next        [--root <项目根>] [--json]   # 当前阶段 / 步骤 / 已有产物 / 建议下一步
node scripts/gsd.mjs --help
```

- `--root` 默认当前目录；`--json` 输出机器可读结果（含 `exitCode`、`problems`、`warnings`、`info`）。
- 退出码：`0` 通过 / 可用；`1` 校验发现问题；`2` 用法或环境错误（未知命令、缺少 `.planning/`、STATE.md 缺失）。
- problems（exit 1）＝硬问题：缺根文件 / 缺 STATE 字段 / 非法步骤 / 非 discuss 步骤找不到阶段目录等；warnings ＝提醒：占位符残留、缺小节、更新时间格式、discuss 阶段目录未建、ROADMAP 无对应阶段行等。
- `next` 不会改任何文件，只输出建议（例如「阶段 02 的 discuss：写 02-CONTEXT.md …」）与「本步骤缺少」的产物。
- 示例：
  ```bash
  $ node scripts/gsd.mjs next --root examples/sample
  [gsd next] 项目根：<repo>\examples\sample
  当前阶段：02；当前步骤：discuss；更新时间：2026-12-31
  ROADMAP 阶段状态：待做
  本步骤缺少：02-CONTEXT.md
  建议下一步：阶段 02 的 discuss：读 ROADMAP / PROJECT，只问 1～3 个影响实现的决策，写 .planning/phases/02-<slug>/02-CONTEXT.md，然后把 STATE 步骤置 plan。
  ```
- 脚本不可用（无 Node）时，按 §5 字段清单人工检查即可，流程不因此卡住。

## 7. 子代理

**默认开、例外留痕**：每个阶段在 `PLAN` 的「执行方式」里判定并写理由（主会话直接做 / 派子代理），默认按场景表派：

| 场景 | 默认 | 例外（写理由） |
|---|---|---|
| Plan：任务 ≥3 或跨 ≥2 模块 | Planner 子代理出草案，主会话自检 | 任务 <3 且单文件小改 |
| Execute：可并行任务（同波、文件不重叠） | 同消息并行派多个 Executor | 资源独占（如单 GPU 训练）/ 强依赖 |
| Execute：单任务大（≥3 文件或 ≥15 分钟） | Executor | 需连续上下文调试 |
| Verify：阶段自检 | Verifier（只读、干净上下文） | 改动 <2 文件且无测试可主会话自查 |
| 有外部未知 / 选型 | Researcher | 无未知 |

- WorkBuddy 侧用 `Agent` 工具（`general-purpose`），同一条消息多个调用 = 并行；子代理**不写 `.planning/`**，主会话汇总并落盘；`SUMMARY` 记一行「子代理：角色 × 任务」。
- 角色 prompt 模板（Researcher / Planner / Executor / Verifier）在 `references/subagents.md`，派发前复制并填好上下文与约束。

## 8. 暂停 / 继续 / 换会话

- **暂停**：让助手把交接信息写进 `STATE.md`。
- **继续（新会话）**：说「用 gsd 继续」→ 读 STATE → ROADMAP → 当前阶段产物 → `next` / `state-check` 核对 → 接着做当前步骤。
- 以 `.planning/` 为唯一事实来源，不依赖聊天记录。

## 9. 常见故障

| 现象 | 处理 |
|---|---|
| `state-check` 报「找不到阶段目录」 | 建立 `.planning/phases/XX-<slug>/` 并写 `XX-CONTEXT.md`，或修正 STATE 的阶段号 |
| `state-check` 报步骤非法 | 改为 `discuss / plan / execute / verify / ship / done` 之一 |
| `init-check` 提醒占位符 | 把模板里 `<...>` 占位替换成实际内容（如 `| <域-01> |`） |
| `next` 提示「本步骤缺少 …」 | 按对应模板补写产物，不跳步 |
| 验收失败 | UAT 记问题 → 回 Plan 建修复任务或 Execute 修 → 重验 |
| 子代理失败 / 跑偏 | 缩小任务重派或主会话接手；核对它是否改了范围外文件 |
| 改已确认决策 / 需求 | 先改 CONTEXT（记原因）或 REQUIREMENTS / ROADMAP，再重估受影响任务 |

## 10. 新会话验证清单（真实 skill 加载与触发）

本仓库的开发会话里技能列表已固定，以下需在新会话手工确认：

- [ ] 新会话中，说「**用 gsd 看看当前项目状态**」（或直接提「用 skill gsd」）→ 助手能按 `gsd` skill 的流程读取 `.planning/STATE.md` 并给出当前阶段 / 下一步
- [ ] 在 `examples/sample/` 上说「**用 gsd 继续**」→ 应读出「阶段 02、步骤 discuss」，建议写 `02-CONTEXT.md`（而不是当新项目重新初始化）
- [ ] 在一个空目录里说「**用 gsd 开个项目**」→ 应先读现状、问 ≤3 个关键问题、写四件套，而不是直接写代码
- [ ] 脚本：`node ~/.workbuddy/skills/gsd/scripts/gsd.mjs state-check --root examples/sample` → exit 0
- [ ] 到 verify 阶段：验收项**逐条单独提问**（1 问 = 1 条验收项，一次最多 2 条），而不是合并成一句「是否通过」；PLAN 的「执行方式」写了判定与理由，阶段自检默认派 Verifier
- [ ] 若第 1 条无反应：确认文件在 `~/.workbuddy/skills/gsd/SKILL.md`，frontmatter 含 `name: gsd` 与 `description`，然后重开会话

## 11. 与 gsd-lite 对比（简述）

| | gsd-lite | gsd |
|---|---|---|
| 定位 | 精简轻量四步 | 核心循环完整版（WorkBuddy 适配） |
| 阶段产物 | CONTEXT / PLAN / SUMMARY / UAT | + RESEARCH（可选）/ VERIFICATION |
| 子代理 | 判断规则 | 默认场景表（Planner / Executor / Verifier / Researcher）+ 4 角色模板 |
| 脚本 | 无 | `init-check` / `state-check` / `next` |
| Ship | 无 | 可选指引（不自动执行） |

不移植项（相对 GSD Core 原版）：66 命令 + 6 命名空间、hooks / statusline、安装器与多 runtime 转换、里程碑审计 / 安全门禁 / workspace 等，理由见 `.planning/phases/01-research-and-decide/01-RESEARCH.md` §4.4。
