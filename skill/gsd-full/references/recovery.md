# 恢复与故障（recovery · gsd-full）

适用：暂停 / 继续 / 换会话、`milestone` 步骤中途被打断、校验命令报错、子代理出问题、改已确认决策、三档切换。

## 1. 暂停

1. 把交接信息写进 `.planning/STATE.md`：
   - `当前阶段` / `当前步骤` / `更新时间`（必填字段，步骤枚举 `discuss | plan | execute | verify | ship | milestone | done`）
   - `## 下一步`：具体到文件与任务（如「写 `XX-02-PLAN.md`，任务 3 未开始」）
   - `## 未决问题`：卡点、待用户确认的事
   - `## 关键决策`：本轮已定的决策（与 CONTEXT 对齐）
2. 进行中的子代理：等它返回或停掉；已产出的改动要落在磁盘上（子代理不写 `.planning/`，由主会话把结论抄进 SUMMARY / STATE）。
3. 不新增「交接文件」，`.planning/` 里已有的文件就是交接载体。

## 2. 继续（含换会话）

1. 读 `.planning/STATE.md` → `.planning/ROADMAP.md` → 当前阶段目录（`.planning/phases/XX-<slug>/`）的 CONTEXT / RESEARCH / PLAN / VALIDATION / SUMMARY / VERIFICATION / UAT。
2. 如有 `.planning/config.json` 读一遍并 `node <skill目录>/scripts/gsd.mjs config-check`（缺失 = 默认值，不影响继续）。
3. 核对磁盘与 STATE：**不一致时以磁盘产物为准**修 STATE（例：PLAN 已写但步骤还是 `plan` → 改为 `execute`；VERIFICATION 已写但步骤还是 `verify` → 看 UAT 是否完成）。
4. 跑 `node <skill目录>/scripts/gsd.mjs state-check --root <项目根>` 与 `node <skill目录>/scripts/gsd.mjs next --root <项目根>`：前者查 STATE 字段 / 步骤合法性 / 阶段目录；后者给「当前步骤 + 缺失产物 + 下一步建议」。
5. 按 `next` 建议接着做当前步骤；进入 `milestone` 前先看 §3。若重进的是 `execute`，先按 loop.md §3 第 1 条做断点恢复核对（已有 SUMMARY 的 plan 跳过；有改动缺 SUMMARY 走 safe-resume 三选项门——补写 SUMMARY / 重派 Executor / 回滚重做，三选一须用户明示并记入 STATE「关键决策」）。
6. 永远以 `.planning/` 为准，不依赖聊天记录、Memory、`.workbuddy/memory/` 日日志。

## 3. `milestone` 中途恢复

`milestone` 步骤会写盘（追加 `MILESTONES.md`、可能移动 `phases/`），中断后**先看盘、再动手，不要重复追加**：

| 中断点 | 判断依据 | 恢复动作 |
|---|---|---|
| 已写 `MILESTONES.md` 但未归档 | `.planning/MILESTONES.md` 有本节（同日 + 同阶段清单），`.planning/phases/` 仍有阶段目录 | 不要重跑会重复追加的部分；需归档时直接 `node <skill目录>/scripts/gsd.mjs milestone-close --archive`（同日同阶段不会重复追加一节），或显式说明「已记录、仅归档」 |
| 归档进行中（部分目录已在 `archive/`） | `.planning/archive/milestone-<日期>/` 里已有阶段目录，`.planning/phases/` 里剩一部分 | 先对比两处实际内容，确认哪些阶段已移走；`milestone-close --archive --dry-run` 看将会移动什么，缺什么补什么；**不要手工重命名**已归档目录 |
| `MILESTONES.md` 已写、归档也完成 | `phases/` 已空或只剩新里程碑目录，`archive/` 有完整快照 | 只差 STATE 未更新 → 按实际把 STATE 改为 `done`（或新里程碑的 `discuss`），并重置 `当前阶段` |
| 完全没开始写盘 | `MILESTONES.md` 无本节、`archive/` 无本次目录 | 正常走：`audit` →（可选 Auditor）→ `milestone-close`（归档前先 `--dry-run`）→ 更新 STATE |

要点：
- 幂等靠「同日同阶段不重复追加」，但**归档是移动操作**，不可重复执行；恢复时优先 `--dry-run` 看清状态。
- `milestone-close` 校验不通过（exit 1）时不写盘，补齐后再跑（见 §4）。
- `config.archive_on_milestone_close: true` 时 `milestone-close` 会自动归档（等价 `--archive`），恢复时不用再手动加 `--archive`；`--dry-run` 会写明「（config.archive_on_milestone_close=true）」。
- 归档后若还要继续新阶段：阶段目录需重新建立在 `.planning/phases/`，`ROADMAP.md` 保留历史状态即可。
- 归档后校验仍能通过：`state-check` / `next` / `health`（以及 `audit` / `coverage` / `verify-collect`）同时扫描 `.planning/phases/` 与 `.planning/archive/*/`（`phases/` 优先、归档兜底），归档后跑这三条应仍 exit 0；`state-check` / `next` 输出阶段目录时标「（已归档）」，`health` 标「（归档）」。

## 4. 常见故障

| 现象 | 原因 / 定位 | 处理 |
|---|---|---|
| `state-check` 报阶段目录缺失 | STATE 的 `当前阶段` 指向 `.planning/phases/XX-<slug>/` 但目录不存在（或 slug / 补零写错），且 `.planning/archive/*/` 里也没有同名目录（脚本会同时扫描归档） | 建目录（含 `XX-CONTEXT.md` 骨架）或把 STATE 的阶段号改成实际目录；阶段号两位补零、slug 小写连字符 |
| `state-check` 报步骤非法 | `当前步骤` 不在 `discuss | plan | execute | verify | ship | milestone | done` 内 | 改成合法枚举；**`milestone` 只在 `gsd-full` 允许**，standard / min 用 `ship` 或 `done`；同时确认没有把 `init` 写成步骤（初始化不入 STATE 步骤） |
| `init-check` 提示占位符 | 根四件套里还留着模板占位文本（如 `<项目名>`、`TBD`、`待填`） | 逐处替换为真实内容；表格缺列 / 状态非法同样按 `init-check` 输出改 |
| `config-check` exit 1 | `.planning/config.json` 类型 / 枚举 / 范围错，或 JSON 解析失败、顶层非对象 | 按 `problems` 逐条改 JSON（键名、类型、允许值见 `references/config.md`）；**或直接删除 `config.json` 回到全部默认值**；只有 warning（未知键）时 exit 0，不必处理 |
| `config-check` exit 2 | 找不到 `.planning/`，或参数用法错 | 确认 `--root <项目根>` 正确；`.planning/` 不存在则先 `init` |
| `verify-collect` exit 1 | 当前阶段缺 `XX-VERIFICATION.md`，或表头缺 `核查项 / 类型 / 方式 / 结果 / 证据` 五列 | 派 Verifier 补写 VERIFICATION（表头五列齐全、`方式 = auto \| human`、`结果 = pass \| fail`）；表头列名一字不改；补好重跑即可列出待确认清单。脚本读 `config.uat_mode`：默认 `coverage-aware` 只列 `方式=human` 或 `结果!=pass` 项，`all` 列全部项（`--json` 的 `info.uatMode` 为当前 `uat_mode`） |
| `audit` exit 1 | ROADMAP 状态 = 完成的阶段缺 CONTEXT / PLAN / SUMMARY / UAT；UAT 或 VERIFICATION 有 `fail`；需求状态 = 完成但未被验证引用 | 按 `audit` 输出的问题清单补产物（缺哪个补哪个）或修状态（回退阶段状态、修 UAT / VERIFICATION 结果并重验）；`audit` 只读，不会替你改文件。已完成阶段缺 `XX-VERIFICATION.md` **只 warning** 不算问题（`gsd-min` 产物或未写，由 `XX-UAT.md` 兜底），缺 `XX-UAT.md` 才阻断；`audit` 同时扫描 `phases/` 与 `archive/`，归档后仍可 exit 0 |
| `milestone-close` exit 1 | 仍有阶段未完成，或仍有需求不在 {完成, 取消}，或需求未被验证引用 | 不写盘是正确的：先补齐未完成阶段 / 未闭环需求（修状态或回退阶段），再跑；`--archive` 前先 `--dry-run` 确认将移动的目录。`config.archive_on_milestone_close=true` 时自动归档（等价 `--archive`，无需显式加），`--dry-run` 文案会写「（config.archive_on_milestone_close=true）」 |
| `next` 提示「本步骤缺少 …」 | 当前步骤的门禁产物没落盘（如 `plan` 缺 RESEARCH / PLAN / VALIDATION，`verify` 缺 VERIFICATION） | 按提示补产物，不要跳过门禁；确实要豁免则改配置并在产物里写明理由（info `research: "off"` / `plan_check: false` 的例外） |
| `coverage` exit 1 | 需求状态 = 完成但没被 `*-VERIFICATION.md` / `*-UAT.md` 引用 | 补验证引用（重验或把该需求写进 UAT / VERIFICATION 的核查项） |
| 验收失败 | VERIFICATION 或 UAT 出现 `fail` / 用户「不通过」 | 按 loop.md §4 三步序列修复：① 诊断 Executor 定根因（结论记入 VERIFICATION 证据列）→ ② 回 Plan 写 gap-closure 修复计划 `XX-02-PLAN.md`（只含缺口任务）→ ③ execute 只跑缺口（`--gaps-only` 语义）→ 重验，直到所有核查项 pass 且 UAT 无 fail；UAT 断点续问：`XX-UAT.md` 逐行即断点，跳过已 pass 项从未完成项继续（1 问 = 1 条）；失败记录保留在 UAT 备注，不删改历史 |
| 验收后只差人工确认 | `verify-collect` 已列出待确认项 | 严格 1 个 `AskUserQuestion` 只对应 1 条验收项，一次 ≤2 条，多条分轮；`uat_mode: "all"` 时才逐条问全部项 |
| 子代理失败 / 超时 / 跑偏 | 任务过大、prompt 不够自包含、子代理越界 | 缩小任务重派，或主会话接手；核对是否越界改了文件（子代理不应写 `.planning/`，主会话复查改动）；`run_in_background` 只用于服务 / 常驻进程，`TaskOutput block: false` 短轮询（见 `subagents.md`「子代理命令守则（防卡住）」） |
| 子代理卡住（界面停在「正在确认 `<task_id>` 的状态」） | 子代理命令没显式超时或后台任务长等（见 `subagents.md`「子代理命令守则（防卡住）」） | 按 `subagents.md`「卡住判定与处置（主会话）」：① 看最后一条动作，定位卡在哪条命令 ② 停掉后台任务（`TaskStop` 或按 `task_id` 终止）③ 收窄任务重派（同一卡住任务重派 ≤1 次）或主会话接手 ④ 把卡住原因与处置记入 `SUMMARY` / `STATE` |
| PlanChecker 用尽 `plan_check_rounds` 仍 fail | 复核结论一直不通过 | 停下列问题给用户，**不进 execute**；按 VALIDATION 问题修 PLAN 后再复核，或调高 `plan_check_rounds`（0–5） |
| 改已确认决策 | 用户改主意 / 新事实 | 先改 CONTEXT（记修改原因与日期）；影响需求的同步改 REQUIREMENTS，影响范围的改 ROADMAP；再评估受影响任务（回退 / 重做），并重验 |
| 需求变更 / 新增 | 范围变化 | 先改 REQUIREMENTS / ROADMAP，再评估当前阶段与 PLAN 是否受影响，必要时新增任务重跑门禁 |
| 产物误删 | 误删阶段产物 | 从 `templates/` 重建骨架，参照 SUMMARY / STATE / UAT 补回已定内容 |
| 工作目录不对 / 中文乱码 | 脚本在非项目根执行；Windows 终端编码 | 所有脚本带 `--root <项目根>`；`.planning/` 必须在项目根；中文输出异常时用 `--json` 或 `chcp 65001` 重试 |

## 5. 脚本不可用（无 Node 18+）

`scripts/gsd.mjs` 只依赖 Node 内置模块，需要 Node 18+。环境不满足时**流程不卡死**，改为人工核对：

1. 按 `references/state-and-files.md` 的字段清单逐项检查：根四件套字段、STATE 必填字段与步骤枚举、阶段目录命名、各步骤应产出的文件。
2. 把对应命令的检查项当清单用：
   - `init-check` → 根四件套 + ROADMAP / REQUIREMENTS 表列与状态值 + `config.json`（若存在，按 `references/config.md` 核对类型 / 枚举 / 范围）
   - `state-check` → STATE 字段、步骤合法性（含 `milestone`）、阶段目录存在
   - `verify-collect` → VERIFICATION 表头五列（`核查项 / 类型 / 方式 / 结果 / 证据`），按 `config.uat_mode` 筛：默认 `coverage-aware` 筛 `方式=human` 或 `结果!=pass`，`all` 列全部项
   - `audit` / `coverage` → 完成阶段产物齐全（缺 `XX-UAT.md` 是问题；缺 `XX-VERIFICATION.md` 只 warning）、UAT / VERIFICATION 无 fail、完成的需求被验证引用；阶段目录在 `phases/` 与 `archive/` 里都能找到
   - `milestone-close` → 所有阶段 = 完成、所有需求 ∈ {完成, 取消}；`config.archive_on_milestone_close=true` 或显式 `--archive` 时，手工追加 `MILESTONES.md` 一节（`## <YYYY-MM-DD> 里程碑关闭` / `- 阶段：…` / `- 需求：共 N 条（完成 N / 取消 N）`）并自行移动 `phases/*` → `archive/milestone-<日期>/`
3. 核对结论写进 STATE 的「关键决策 / 未决问题」，并在 SUMMARY 里注明「脚本不可用，人工核对」。
4. 有 Node 后补跑一次 `state-check` / `next` 对齐即可，不需要重做产物。

## 6. 三档切换注意

三档**共用同一套 `.planning/` 约定**（根四件套、阶段目录命名、STATE 字段与步骤枚举），所以切换只换「用哪个 skill」，不迁移、不改写已有产物。

```bash
# 仓库内安装（示例）：按档安装，需要时清理旧 gsd 目录
node scripts/install.mjs --profile all --cleanup-legacy
```

| 方向 | 需要做什么 | 注意 |
|---|---|---|
| min → standard | 装 `gsd-standard`；可选补 `XX-VERIFICATION.md`（验收前），可选补 `XX-RESEARCH.md` | 不改已有 CONTEXT / PLAN / SUMMARY / UAT；`state-check` / `next` 可直接读同一个 `.planning/`（STATE 已是合法枚举） |
| min → full | 装 `gsd-full`；可选补 `.planning/config.json`；plan 前补 `XX-RESEARCH.md`；plan 时补 `XX-VALIDATION.md`（`plan_check: true` 时）；验收补 `XX-VERIFICATION.md`（可后补）；里程碑收尾补 `MILESTONES.md` | 步骤枚举多出 `milestone`；已完成阶段缺 `XX-VERIFICATION.md` 只 warning（由 `XX-UAT.md` 兜底），不阻断 `audit`；缺的产物按 `next` 提示逐步补，不要求回头重做已完成阶段 |
| standard → full | 装 `gsd-full`；可选补 `config.json`；plan 时补 `XX-VALIDATION.md`（若开 `plan_check`）；里程碑收尾（`milestone-close` + `MILESTONES.md`，可选归档） | standard 的阶段产物 full 全部认得；已有 `XX-RESEARCH.md` / `XX-VERIFICATION.md` 直接沿用；UAT 表已满足 1 问 = 1 条即可 |
| full → standard | 切到 `gsd-standard` 即可 | standard 只读它认得的文件，多余的 `config.json` / `VALIDATION` / `UI-SPEC` / `MILESTONES.md` / `archive/` 被忽略，不影响运行 |
| full → min | 切到 `gsd-min` 即可 | min 不读多余文件，只依赖根四件套 + `XX-CONTEXT/PLAN/SUMMARY/UAT.md`；**唯一冲突是 STATE 步骤为 `milestone` 时**，min 不认这个枚举 → 先改成 `ship` 或 `done` |
| 任意 → 降档 / 升档混用 | 不要两档同时跑同一个阶段 | 切换是一次性的：改 skill 调用（或重装 skill）→ 跑 `state-check` / `next` 对齐 → 接着做；**不要搬运 / 重命名产物**，也不要把 `archive/` 里的旧阶段移回 `phases/` |

补充：
- 切换不改版本号、不改 `.planning/` 结构；产物以「多写不冲突」为原则（full 多出的文件对低档是透明文件）。
- 若降档后要再升回 full，之前多写的产物仍在，`next` 会按 full 门禁重新判断缺什么。

## 7. 阶段作废（非破坏性）

适用：某个阶段做到一半或做完后，用户明示「这个阶段作废 / 不要了」。作废 = **状态回退 + 留痕**，不删除任何文件（本仓纪律：不自动 git、不删产物），与 §2「以磁盘产物为准」一致——磁盘产物仍然在，只是不再视为有效计划。

1. **用户明示作废范围**：作废哪个阶段（`XX-<slug>/`）以及是否波及其他阶段；含糊时先向用户确认，不擅自扩大范围。
2. **ROADMAP 阶段状态回退**：把该阶段在 `ROADMAP.md` 的状态回退为「进行中」并在阶段备注注明已作废（日期与原因）。不用「作废」字面状态——ROADMAP 状态枚举只有 待做 / 进行中 / 完成，引入新枚举值会让 `milestone-close` 报错；作废语义由 STATE「关键决策」与 SUMMARY「已作废」标注承载。
3. **REQUIREMENTS 对应需求状态回退**：该阶段覆盖的需求若已标「完成」，回退为原状态（如「进行中」或「待开始」）；未被其他已完成阶段验证覆盖的需求不保留「完成」标记，避免 `audit` / `coverage` 报「完成但未验证引用」。
4. **STATE「关键决策」记作废**：写明日期、原因、作废范围（阶段号 / 需求 REQ-ID），与 CONTEXT 决策记录方式一致；同时更新 `当前步骤`（回 `discuss` 或 `done`，按用户下一步意图）。
5. **产物保留不删**：阶段目录里的 CONTEXT / PLAN / SUMMARY / VERIFICATION / UAT 等全部**保留不删**；需要醒目提示时，可在 `XX-SUMMARY.md` 顶部加一行「> 已作废（<日期>，原因：…）」标注，不改正文内容。
6. **不做 git 回滚 / 删文件**：本仓纪律禁止自动 git（Ship 只给指引、用户确认后才执行），作废同理——不执行 `git revert` / `git reset` / 删除产物。代码层确实需要回退时，给出建议命令（如 `git revert <commit>`、`git log --oneline -- <路径>` 定位）由**用户自行执行**，主会话只核对结果。
7. **重做走正常流程**：作废后如要重做该阶段，从 `discuss` 走正常循环（新 CONTEXT → 新 plan）；若 ROADMAP 已标「完成」需重 plan，必须先过 loop.md §2 第 6 条重 plan 门禁（用户对话明示 + STATE「关键决策」留痕 + ROADMAP 状态回退「进行中」，旧产物不删、新 plan 编号续接）。
8. **校验对齐**：作废后跑 `node <skill目录>/scripts/gsd.mjs audit --root <项目根>` 与 `state-check` / `next` 确认无 problems——重点是第 3 步的需求状态回退是否到位（需求状态 = 完成但未被验证引用是 `audit` 的阻断项）；有 problems 按输出逐条修状态，不删产物。
