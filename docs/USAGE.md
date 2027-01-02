# GSD 三档使用手册（USAGE）

适用于三个独立 skill：**`gsd-min`**（极简）/ **`gsd-standard`**（标准，默认档）/ **`gsd-full`**（全量）。三档共用同一套 `.planning/` 约定，**任何一档建立的 `.planning/` 都能直接换档继续，无需迁移**；三档均不自动触发，只由用户显式点档调用，只说「gsd」默认走标准档。显式 @skill 或点选技能后，助手先调用 `Skill` 工具加载对应档再按流程落盘；一个阶段循环内（discuss → plan → execute → verify）一路跑到底，不在步骤之间停下问「要不要继续」；只在门禁要用户拍板时用 `AskUserQuestion` 提问。平台组件级适配结论见 [COMPONENTS.md](COMPONENTS.md)。

## 三档怎么选

| 档 | 适用场景 |
|---|---|
| `gsd-min` | 小项目、原型、快速迭代、无 Node 常驻环境；只要「四步循环 + 逐条验收」的最小骨架（单文件 `SKILL.md`，无脚本、无模板） |
| `gsd-standard`（默认） | 常规项目；子代理默认开、3 命令校验脚本、UAT 逐条确认；不想配置 config |
| `gsd-full` | 长周期、多阶段；RESEARCH 门禁 + PlanChecker 复核、wave 并行、覆盖感知验收、`config.json` 开关与里程碑收尾 |

| 用户说法 | 进入的档 |
|---|---|
| 明确说 `gsd-min` / 「极简 GSD」 | 仅 `gsd-min` |
| 说 `gsd-standard` / 只说「gsd」或「按 GSD 流程」 | `gsd-standard`（默认） |
| 明确说 `gsd-full` / 「GSD 全量流程」 | 仅 `gsd-full` |
| 普通问答、日常编码、单次小修 | 三档均不自动触发 |
| 显式 @skill / 点选技能，或助手处于 done 且用户提新需求 / 新问题 | 先调用 Skill 工具加载对应档；done 时视作新阶段：建阶段目录、ROADMAP 加行、REQUIREMENTS 补条目、STATE 置 discuss 并落盘，再进 discuss |

## 目录

- [安装](#安装)
- 🎬 全流程对话案例：[docs/TUTORIAL.md](TUTORIAL.md)（gsd-standard 完整对话记录，两个阶段循环）
- [核心循环五步](#核心循环五步)
- [闭环与中断保护](#闭环与中断保护)
- [.planning/ 约定](#planning-约定)
- [校验脚本](#校验脚本)
- [UAT 硬规则](#uat-硬规则)
- [恢复与换会话](#恢复与换会话)
- [换档与升级](#换档与升级)
- [config.json（full）](#configjsonfull)
- [故障速查](#故障速查)

## 安装

在**仓库根**执行安装脚本（零依赖；仅 standard / full 的脚本需要 Node 18+，min 无脚本不依赖 Node）：

```bash
node scripts/install.mjs --profile all              # 装齐三档（默认）
node scripts/install.mjs --profile standard         # 只装某档：min | standard | full
node scripts/install.mjs --profile all --dry-run    # 只打印动作，不写盘
node scripts/install.mjs --profile all --cleanup-legacy   # 顺带删除旧版 gsd 安装目录
```

- `--cleanup-legacy` 仅在显式传入时删除旧目录 `~/.workbuddy/skills/gsd/`（不存在则提示跳过），加 `--dry-run` 可预览删除动作。
- 源 `skill/gsd-<tier>` → 目标 `~/.workbuddy/skills/gsd-<tier>`；覆盖安装 = 先清目标目录再复制；三档独立、可同时安装、互不覆盖。
- 手动复制等价：`cp -r skill/gsd-standard ~/.workbuddy/skills/gsd-standard`（PowerShell 用 `Copy-Item -Recurse`），只装一档换目录名即可。
- **生效**：安装后新开一个会话；**升级**：重跑安装脚本覆盖；**卸载**：删除对应目录。

## 核心循环五步

初始化（项目根无 `.planning/` 时）：读项目现状 → `AskUserQuestion` 问 ≤3 个真正影响路线图的决策 → 写根四件套 → 展示路线图等确认 → 进阶段 01。

| 步骤（STATE） | 做什么 | 产物（`.planning/phases/XX-<slug>/`） |
|---|---|---|
| `discuss` | 只问 1–3 个真正影响实现的决策（能自查的不问） | `XX-CONTEXT.md` |
| `plan` | 拆任务（依赖 / 文件 / 步骤 / 验收）、判定执行方式、过计划自检 | `XX-01-PLAN.md`（多 plan 用 `XX-02-…`） |
| `execute` | 按依赖顺序做，每任务按其验收方式实测；不擅自 commit | `XX-01-SUMMARY.md` |
| `verify` | 自检 → 逐条问用户；全过则更新 ROADMAP / REQUIREMENTS 进下一阶段，否则回 `plan` / `execute` 修 | `XX-VERIFICATION.md`（standard / full）、`XX-UAT.md` |
| `ship`（可选） | 只给 git 提交 / PR 操作指引，用户确认后才执行 | 建议文本 |

每完成一步立即更新 `STATE.md`；流程为 `discuss → plan → execute → verify →（ship）→ 下一阶段`；full 档另有 `milestone` 步（里程碑收尾，见 [config.json（full）](#configjsonfull)）。

### standard 并行提速（平衡）

仅 `gsd-standard` 采用（`gsd-min` / `gsd-full` 规则不变），只在真省墙钟且文件不重叠时并行，不为并行硬拆、不新增用户往返，不改 UAT 粒度与轮次上限（仍 1 问 = 1 条、一次 ≤2 条）：

- **拆细整波并发**：按「文件不重叠」拆细，单任务 ≤3 文件；同一依赖层同一条消息一次全部发出（整波并发），并行派发数建议 2~4 个，依赖排成 ≤3 波；不为并行硬拆（同文件 / 强耦合 / 需连续上下文调试保持串行）；整波发出后主会话可并行做上一波收尾
- **自检并行**：核查维度 ≥2 或验收项 ≥3 时，按维度（验收标准 / CONTEXT 决策 / REQUIREMENTS 覆盖）拆 2~3 个并行只读 Verifier，同一条消息一次派发，主会话合并去重写一份 `XX-VERIFICATION.md`；单一维度小阶段仍派 1 个 Verifier
- **调研前置**：阶段有外部未知时，进 discuss 先并行派 Researcher（可 `run_in_background: true`），与用户答决策同时进行；无未知不派

### 子代理防卡（standard / full）

仅 `gsd-standard` / `gsd-full` 适用（`gsd-min` 不适用）：

- **子代理命令守则（防卡住）**：子代理跑命令必须显式超时（`timeout` 参数，建议单条 ≤180000ms、默认 120000ms），不无限等；不得用 `run_in_background: true` 起普通验证命令后再 `TaskOutput block: true` 长等（界面会停在「正在确认 `<task_id>` 的状态」）；只有服务 / 常驻进程才后台，用 `TaskOutput block: false` 短轮询（单次 ≤30 秒）且有界后停掉（`TaskStop` 或按 `task_id` 终止）；命令超时、进程挂住、后台任务不返回 → 立刻停止（杀进程 / `TaskStop`），写进输出的「问题」并附最后一条命令与最后输出；不重试空等、不改超时再来一轮
- **卡住判定与处置（主会话）**：子代理 ≥3 分钟无新进展（无新文件改动 / 新输出）或界面停在「正在确认 `<task_id>` 的状态」→ 按卡住处理：① 看最后一条动作定位卡在哪条命令 ② 停掉后台任务（`TaskStop` 或按 `task_id` 终止）③ 收窄任务重派（同一卡住任务重派 ≤1 次）或主会话接手 ④ 记入 `SUMMARY` / `STATE`

## 闭环与中断保护

以下为 Phase 11/12 新增的闭环与中断保护机制，按各条标注的档位执行。

- **① VERIFICATION 内容指纹与 `audit` stale 重查**（full）：`verify-fingerprint` 生成 VERIFICATION 指纹行（覆盖 `XX-NN-SUMMARY.md` 与其「改动文件」所列文件），Verifier 结束时把整行粘进 `XX-VERIFICATION.md`；`audit` / `verify-collect` 据此重查 stale（无指纹时按 SUMMARY mtime 兜底）。验收后改 SUMMARY 或覆盖文件会报 stale → 重跑 `verify-fingerprint` 更新指纹，或重跑 Verifier 重验并重做 UAT。
- **② 重 plan 拦截**（std / full；`next` warning 属 full）：目标阶段在 `ROADMAP.md` 已标「完成」→ **禁止重 plan**。确要重做，三个条件缺一不可：用户对话明示 + 决定与原因记入 `STATE.md`「关键决策」+ `ROADMAP.md` 该阶段状态回退「进行中」；旧产物（PLAN / VALIDATION / SUMMARY / VERIFICATION / UAT）不删，新 plan 编号续接（`XX-02-PLAN.md`…）。
- **③ execute 断点恢复**（full）：进入 execute 先逐个 plan 核对阶段目录——`XX-NN-SUMMARY.md` 已存在即视为已完成、跳过不重派；有改动（文件已改 / Executor 已跑）但缺 SUMMARY → **safe-resume 三选项门**：a 补写 SUMMARY 后跳过 / b 重派 Executor 续做 / c 回滚重做，三选一须用户明示并记入 `STATE.md`「关键决策」。
- **④ verify 失败三步闭环**（full；standard 仍为回 Plan / Execute 建修复任务并重验）：`XX-VERIFICATION.md` 出现 `fail` / `gap`，或 UAT 有「不通过」→ ① 派诊断型 **Executor** 只读定位根因，结论记入 VERIFICATION 对应项「证据」列 → ② 回 Plan 写 gap-closure 修复计划（编号续 `XX-02-PLAN.md`，只含缺口任务，照常过自检）→ ③ execute 只跑缺口任务（`--gaps-only` 语义，不动已 pass 部分）→ 重跑 Verifier 重验并重新问该条，直到全 pass。
- **⑤ UAT 断点续问**（full；standard 沿用 1 问 = 1 条与逐行记录）：`XX-UAT.md` 逐行记录即断点载体——会话中断后先读已有行，跳过已 pass 项，从第一条未完成（无结果或「不通过」）项继续逐条问，**1 问 = 1 条、一次最多 2 条不变**；失败记录保留不删改。
- **⑥ 阶段作废**（full）：用户明示作废某阶段时**非破坏性**处理——`ROADMAP.md` 状态回退「进行中」并注明作废、`REQUIREMENTS.md` 对应需求回退状态、`STATE.md`「关键决策」留痕；**不删任何产物**（可在 SUMMARY 顶部加「已作废」标注），**不做 git 回滚 / 删文件**；重做走正常 discuss → plan 循环，校验用 `audit` / `state-check` / `next` 对齐。
- **⑦ PLAN YAML 元信息头与 VALIDATION「测试映射」**（full；full 档 PlanChecker 复核产物）：PLAN 头部 YAML 元信息块含 `phase` / `plan_no` / `waves` / `depends` / `files` / `requirements` / `must_haves`（可断言验收项；旧 PLAN 无头兼容）；`XX-VALIDATION.md` 的「测试映射」小节逐条把 PLAN 验收项映射到验证方式（`auto` 给可运行命令，`human` 写观察对象），不得缺漏。

## .planning/ 约定

```
.planning/
  PROJECT.md  REQUIREMENTS.md  ROADMAP.md  STATE.md    ← 根四件套（任何项目必备）
  config.json                                          ← full 可选（缺省 = 全默认）
  MILESTONES.md  archive/milestone-<YYYY-MM-DD>/       ← full 里程碑记录与归档
  phases/XX-<slug>/                                    ← 阶段目录（XX 两位补零）
```

| 文件 | 关键内容 / 字段约定 |
|---|---|
| `PROJECT.md` | 目标、范围（做 / 不做）、约束、成功标准 |
| `REQUIREMENTS.md` | 表：编号（域-01）/ 需求 / 优先级 / 状态（待做 / 进行中 / 完成 / 取消） |
| `ROADMAP.md` | 阶段状态表 + 每阶段交付物 / 验收标准 |
| `STATE.md` | 当前阶段、当前步骤（步骤枚举见上表）、更新时间；必含小节：已完成 / 下一步 / 关键决策 / 未决问题 |
| `XX-CONTEXT.md` | 目标 / 决策（选择 → 理由）/ 约束 / 非目标 |
| `XX-01-PLAN.md` | 任务（依赖 / 文件 / 步骤 / 验收）+ 执行方式判定；含计划自检 |
| `XX-01-SUMMARY.md` | 完成时间 / 改动文件 / 子代理 / 结果 / 遗留问题 |
| `XX-VERIFICATION.md` | 核查表**固定五列**：核查项 / 类型 / 方式（auto 或 human）/ 结果（pass 或 fail 或 gap）/ 证据 |
| `XX-UAT.md` | 验收表：一条验收项一行（验收项 / 结果 / 备注） |

- 阶段目录 `XX-<slug>`：slug 小写连字符，阶段内文件统一 `XX-` 前缀；无阶段时 STATE 当前阶段填 `—`。
- STATE 与磁盘冲突时**以磁盘产物为准**修 STATE。

## 校验脚本

零依赖（仅 `node:fs` / `node:path`，Node 18+），standard 3 命令、full 10 命令（含前 3 个）。通用调用：`node scripts/gsd.mjs <command> --root <项目根> [--json]`；`--root` 默认当前目录；`milestone-close` 另支持 `--archive` / `--dry-run` / `--version <X.Y|X.Y.Z>`（版本化归档目录 `.planning/archive/milestone-v<X.Y>/`，MILESTONES 记录加「- 版本：v<X.Y>」）/ `--allow-open-items`（未决项非空时降为提醒放行）。退出码：`0` 通过 / `1` 校验发现问题 / `2` 用法或环境错误（未知命令、缺 `.planning/`）。`next` 只读不改文件。无 Node 时按 `references/state-and-files.md` 字段清单人工核对，流程不卡死。

| 命令 | 档 | 作用 |
|---|---|---|
| `init-check` | std / full | `.planning/` 结构与根四件套校验 |
| `state-check` | std / full | STATE 字段 / 步骤枚举 / 阶段目录（full 同时扫 `archive/*/`，标「已归档」） |
| `next` | std / full | 当前阶段 / 步骤 / 缺失产物 / 下一步建议 |
| `config-check` | full | 校验 `config.json`（缺失 = 全默认值，exit 0） |
| `coverage` | full | 需求闭环追踪：每条需求是否被 PLAN 引用、被 VERIFICATION / UAT 验证 |
| `verify-collect` | full | 按 `uat_mode` 收集待用户确认的验收项清单 |
| `verify-fingerprint` | full | 生成 VERIFICATION 指纹行（覆盖 SUMMARY 与其「改动文件」）；Verifier 把整行粘进 VERIFICATION，`audit` 据此重查 stale（无指纹按 SUMMARY mtime 兜底） |
| `audit` | full | 一致性审计（只读）；缺 `XX-VERIFICATION.md` 只 warning，由 UAT 兜底；指纹 stale 记 problem |
| `health` | full | 只读概览：当前状态 / 阶段产物矩阵 / 需求统计 / config 摘要 |
| `milestone-close` | full | 里程碑收尾：校验全完成后写 `MILESTONES.md`；归档由 config 或 `--archive` 触发（`--version` 可版本化目录）；未决项（STATE「未决问题」/ SUMMARY「遗留问题」）非空默认拦截，`--allow-open-items` 放行；哨兵目录（`999.*` / `0-*`）排除在归档外，exit 1 时不写盘 |

## UAT 硬规则

- **1 问 = 1 条验收项**：每条单独用 `AskUserQuestion` 提问，`header` ≤12 字，选项只有「通过 / 不通过」，补充说明走 Other；禁止把多条合成一句「是否验收通过」。
- **一次最多 2 条**，多条分轮问完。
- 提问与汇报文案用内置 caveman 文风（先给结论、一句一义、payload 逐字照抄），规范见 `references/caveman.md`（min 内嵌精简版），不改 UAT 粒度与产物格式。

## 恢复与换会话

- **暂停**：把交接信息写进 `STATE.md`（当前步骤、下一步、未决问题、进行中任务）。
- **继续（新会话）**：说「用 gsd-standard 继续」→ 读 `STATE.md` → `ROADMAP.md` → 当前阶段产物 → 跑 `state-check` / `next` 核对 → 接着做当前步骤。
- **中断保护**：重进 `execute` 先按 [闭环与中断保护](#闭环与中断保护) ③做断点恢复核对（SUMMARY 存在即跳过，有改动缺 SUMMARY 走 safe-resume 三选项门）；重进 `verify` 按⑤从 `XX-UAT.md` 第一条未完成项断点续问（1 问 = 1 条不变）。
- `.planning/` 是唯一事实来源，不依赖聊天记录。

## 换档与升级

三档共用同一套 `.planning/` 约定，**换档无需迁移、无需重写已有产物**，装好另一档（见 [安装](#安装)）切过去即可；切换后先跑 `state-check` / `next` 对齐；**不要两档同时跑同一个阶段**。

| 方向 | 需补的产物 |
|---|---|
| min → standard | 可选补 `XX-VERIFICATION.md`（验收前）、`XX-RESEARCH.md`；已有产物原样沿用 |
| min / standard → full | 按需补 `XX-RESEARCH.md`、`XX-VALIDATION.md`、VERIFICATION 的方式列、界面阶段 `XX-UI-SPEC.md`、`config.json`（可选）；按 `next` 提示逐步补，不回头重做已完成阶段 |
| full → standard / min | **不删任何文件**，多出的 config / VALIDATION / UI-SPEC / MILESTONES / `archive/` 被忽略；full → min 唯一冲突：STATE 步骤为 `milestone` 时先改成 `ship` 或 `done` |

降档后再升回，之前多写的产物仍在，`next` 会按当档门禁重新判断缺什么。

## config.json（full）

`.planning/config.json` 可选，**文件缺失 = 全部默认值**；只写想改的键；未知键 → warning；类型 / 枚举 / 范围错 → exit 1。完整说明见 `skill/gsd-full/references/config.md`。

| 键 | 默认 | 作用 |
|---|---|---|
| `research` | `"auto"` | plan 前强制 Researcher 写 `XX-RESEARCH.md`；`"off"` 关闭并在 PLAN 注明 |
| `plan_check` | `true` | PlanChecker 复核 PLAN 写 `XX-VALIDATION.md`；`false` 须在 PLAN 写明原因 |
| `plan_check_rounds` | `2` | 复核最多轮数（0–5）；用尽仍 fail → 停下列问题，不进 execute |
| `subagents` | `true` | 是否默认派子代理；`false` = 主会话代做并在 SUMMARY 写例外 |
| `wave_parallel` | `true` | execute 按依赖分层成 wave，同波 ≥2 任务同消息并行派多个 Executor |
| `uat_mode` | `"coverage-aware"` | `verify-collect` 筛选：只列 `方式=human` 或 `结果!=pass` 项；`"all"` 全列 |
| `commit` | `"suggest"` | SUMMARY 给 commit message 建议；两种取值都不擅自 commit / push |
| `archive_on_milestone_close` | `false` | `true` = `milestone-close` 自动归档（等价 `--archive`，移入 `archive/milestone-<YYYY-MM-DD>/`） |
| `ui_phase` | `false` | `true` = discuss 必须产出 `XX-UI-SPEC.md` |

## 故障速查

| 现象 | 处理 |
|---|---|
| `next` 提示「本步骤缺少 …」 | 按对应模板补写产物，不跳步 |
| `init-check` 提醒占位符 | 把模板 `<...>` 占位替换成实际内容；表格缺列 / 状态非法按输出改 |
| `state-check` 报步骤非法 | 合法枚举：std 为 `discuss / plan / execute / verify / ship / done`，full 另有 `milestone` |
| `config-check` exit 1 | 按 problems 改 JSON，或直接删除 `config.json` 回全部默认值 |
| `verify-collect` exit 1 | 补 `XX-VERIFICATION.md`（五列表头一字不改）后重跑 |
| `audit` / `milestone-close` exit 1 | 按输出补产物、闭环需求；exit 1 时不写盘是正确行为 |
| `audit` 报 stale（full） | 验收后 SUMMARY 或指纹覆盖文件被改 → 重跑 `verify-fingerprint` 更新 VERIFICATION 指纹行，或重跑 Verifier 重验并重做 UAT（见「闭环与中断保护」①） |
| `next` 提示已完成阶段重 plan 拦截（std / full） | ROADMAP 已标「完成」禁止重 plan；确要重做须用户明示 + STATE「关键决策」留痕 + ROADMAP 回退「进行中」，旧产物不删、新 plan 编号续接（见「闭环与中断保护」②） |
| `milestone-close` 因未决项拦截（full） | 清理 STATE「未决问题」/ SUMMARY「遗留问题」后重跑；确认可带未决项收尾则加 `--allow-open-items` 放行 |
| 验收失败 | 回 `plan` 建修复任务或 `execute` 直接修 → 重验；失败记录保留不删改；full 档按「闭环与中断保护」④三步闭环（诊断 → gap-closure 计划 → 只跑缺口） |
| 子代理卡住（界面停在「正在确认 `<task_id>` 的状态」） | 按「子代理防卡」：看最后一条动作定位 → 停掉后台任务（`TaskStop` 或按 `task_id` 终止）→ 收窄重派（≤1 次）或主会话接手 → 记入 `SUMMARY` / `STATE`；子代理命令须显式超时、不后台长等（见各档 `references/subagents.md`） |
| 无 Node 18+ | 按 `references/state-and-files.md` 字段清单人工核对，流程不卡死 |
| 中文乱码 / 工作目录不对 | 一律带 `--root <项目根>`；乱码用 `--json` 或 `chcp 65001` 重试 |

## 其他

- 平台组件适配矩阵（用 / 降级 / 不用）：[COMPONENTS.md](COMPONENTS.md)
- 相对 GSD Core 原版的未移植项清单：见仓库根 [README](../README.md)「不移植项」
- 仓库结构与安装细节：见仓库根 [README](../README.md)
