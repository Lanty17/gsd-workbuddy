# 循环细节（loop）—— gsd-full 执行手册

本文件是 gsd-full 各步骤的执行手册；进入某步前读对应小节。所有产出落在项目根 `.planning/`：目录与字段见 `state-and-files.md`，模板在 `../templates/`，config 9 键见 `config.md`，子代理角色模板见 `subagents.md`。

## 状态流转

```
无 .planning → 初始化 → Phase 01
Phase XX: discuss → plan → execute → verify →（ship，可选）→ 下一阶段 discuss
最后阶段 verify 通过 → ship（可选，用户不需要可直接 milestone）→ milestone → done
```

- `STATE.md` 的「当前步骤」只允许这 7 个值：`discuss | plan | execute | verify | ship | milestone | done`（`state-check` 会校验，含 `milestone`）。
- 每完成一步立即更新 `STATE.md`（当前阶段、当前步骤、已完成、下一步）；不要攒到最后。
- 顺流推进不跳步；失败回到前一步修（见文末「失败回退速查」）。
- 不擅自 `git commit` / `git push`；默认用中文沟通、写产物。
- 每步开工前可跑 `node <skill目录>/scripts/gsd.mjs next --root <项目根>` 看当前步骤、缺失产物与下一步建议。

## 0. 初始化（项目根无 `.planning/`）

1. **读现状**：README、目录结构、已有代码 / 文档 / 测试；若存在 `.planning/config.json`（断点重启或预置），先读它——**文件缺失 = 全部默认值**，不要因此报错；也可跑 `node <skill目录>/scripts/gsd.mjs config-check --root <项目根>` 看校验结果。不要空手提问。
2. **提问**：`AskUserQuestion` ≤3 个关键问题：要做什么、边界 / 不做什么、技术约束（含是否需要里程碑收尾）。能查清的不问。
3. **写根四件套**（模板目录 `../templates/`）：
   - `PROJECT.md`：目标、范围、约束、成功标准
   - `REQUIREMENTS.md`：编号需求（`域-01`），状态：待做 / 进行中 / 完成 / 取消
   - `ROADMAP.md`：2～4 个阶段，状态：待做 / 进行中 / 完成；每阶段一句话目标 + 可验证验收标准
   - `STATE.md`：当前阶段 `01`，当前步骤 `discuss`，必填三字段 + 四小节
   - 可选：按 `../templates/config.json` 写 `.planning/config.json`（不写就是默认；写入时 9 键取值见 `config.md`）。
4. **门禁**：`node <skill目录>/scripts/gsd.mjs init-check --root <项目根>` 必须 exit 0（`config.json` 存在时同时校验，问题计入 problems，修复后重跑）。
5. **路线图确认**：把路线图摘要给用户，等确认后进入 Phase 01 的 discuss。

## 1. Discuss（讨论）

目的：规划前定清「怎么做」的实现决策，避免规划者替你乱猜。

1. 读 `ROADMAP.md`、`STATE.md`、`PROJECT.md`、`.planning/config.json`（若有），必要时看相关代码。
2. 只问真正影响实现的决策（1～3 个）：`AskUserQuestion` 或纯文本编号选项；能自查的不问；每个决策给出推荐项 + 理由。
3. 写 `phases/XX-<slug>/XX-CONTEXT.md`（模板 `../templates/CONTEXT.md`）：目标、决策（选择 + 理由）、约束、非目标。
4. **UI 规格（条件必做）**：当 `config.json` 的 `ui_phase: true`，或 CONTEXT 判定本阶段含界面 / 交互工作时，**必须**同时写 `XX-UI-SPEC.md`（模板 `../templates/UI-SPEC.md`：页面 / 组件 / 交互 / 状态 / 验收点）；否则不要求，不写也不算缺。
5. 更新 `STATE.md`：步骤 → `plan`。

门禁：每条决策有选择 + 理由；非目标写清；UI 阶段（`ui_phase: true` 或判定有界面工作）必须有 `XX-UI-SPEC.md`。

## 2. Plan（计划）

目的：把阶段拆成可独立验证的任务，用 RESEARCH + Planner 草案 + 10 条自检 + PlanChecker 复核把质量问题挡在执行前。

1. **调研（Researcher）**：
   - `config.research != "off"`（默认 `auto`）→ 派 **Researcher** 子代理（只读，prompt 见 `subagents.md`）写 `XX-RESEARCH.md`（模板 `../templates/RESEARCH.md`：问题、带来源的事实、对计划的影响、遗留未知）。事实必须带来源（路径或 URL）；查不到写「未知」，不要编。
   - `config.research == "off"` → 不派 Researcher，在 `XX-01-PLAN.md` 顶部注明「调研关闭（config.research=off）」。
2. **Planner 草案**：派 **Planner** 子代理（只读，返回计划文本）出 `XX-01-PLAN.md` 草案；主会话负责落盘并自检修订。每个任务写：名称、依赖、涉及文件、步骤、**可验证的验收方式**（命令或可观察现象）、可否并行；文件尾部必须有「执行方式」段（判定 / 子代理 / 理由），按 `subagents.md` 场景表判定，默认派子代理，主会话自做要写例外理由。
3. **10 条自检（全过才算过；标准 6 条 + full 4 条）**：
   - [ ] 1 覆盖：每条需求（REQUIREMENTS）与每个 CONTEXT 决策都有任务承接
   - [ ] 2 可验收：每个任务都有明确验收方式，不写「完成 XX」这种空话
   - [ ] 3 依赖：依赖关系明确且无环，可并行的有标注
   - [ ] 4 不越界：没有夹带阶段范围外的额外工作
   - [ ] 5 粒度：单个任务一个上下文能做完（涉及 ≥3 个文件或 ≥15 分钟的，考虑拆）
   - [ ] 6 执行方式：已按 `subagents.md` 场景表判定并写理由（主会话自做的例外已写明）
   - [ ] 7 需求覆盖矩阵：逐条把 REQUIREMENTS 的 REQ-ID 映射到任务（矩阵表，无遗漏、无孤儿任务）
   - [ ] 8 决策映射：CONTEXT 每条决策都映射到具体任务（决策 → 任务）
   - [ ] 9 风险与回滚：列出主要风险、应对与回滚方式（改坏了怎么退）
   - [ ] 10 验证策略：区分 `auto`（可自动验证：命令 / 脚本 / 检查）与 `human`（需用户判断），并在 PLAN 中写明每条验收属于哪类
4. **PlanChecker 复核（`config.plan_check`，默认 `true`）**：
   - `plan_check: true` → 派 **PlanChecker** 子代理（只读，prompt 见 `subagents.md`）复核 PLAN 与 CONTEXT / REQUIREMENTS / RESEARCH，主会话写 `phases/XX-<slug>/XX-VALIDATION.md`（模板 `../templates/VALIDATION.md`）。结构：轮次 / 复核人 / 检查项 / 问题（阻塞 / 建议）/ 修订 / 结论（`pass | fail`）+ 测试映射（每条验收 ↔ 验证方式，见模板）。
   - 轮次 `1..plan_check_rounds`（默认 2，允许 0–5；`plan_check_rounds: 0` 视为仅复核 1 次）。每轮记录检查项、问题、修订、结论。
   - 结论 `fail` → 按问题修订 PLAN → 下一轮复核；轮数用尽仍 `fail` → **停下**，把阻塞问题与候选方案交用户，**不进 execute**。
   - `plan_check: false`（或 `plan_check_rounds: 0` 且已复核过 1 次）→ 主会话执行 10 条自检并在 `XX-VALIDATION.md` 写「PlanChecker 已关闭（config.plan_check=false）」+ 理由 + 自检结论；不派 PlanChecker；同一理由在 PLAN / SUMMARY 的「执行方式」或备注里一并注明。
5. 自检不过 → 改计划再检查；通过且 VALIDATION 结论为 `pass`（或已关闭并写明）→ 更新 `STATE.md`：步骤 → `execute`。
6. **重 plan 门禁**：目标阶段在 `ROADMAP.md` 已标「完成」→ **禁止重 plan**（`next` 会给拦截 warning）。确要重做，放行条件缺一不可：用户对话明示（等价原版 `--force`）+ 把决定与原因记入 STATE「关键决策」+ ROADMAP 该阶段状态回退「进行中」；旧产物（PLAN / VALIDATION / SUMMARY / VERIFICATION / UAT）不删，新 plan 编号续接（`XX-02-PLAN.md`…）。

门禁：10 条自检全部打勾 + `XX-VALIDATION.md` 结论 `pass`（或 `plan_check: false` 并写明理由）；ROADMAP 已标「完成」的阶段禁止擅自重 plan（须先过第 6 条重 plan 门禁）。

## 3. Execute（执行）

1. **断点恢复（进入 execute 先核对）**：逐个 plan 核对阶段目录——`XX-NN-SUMMARY.md` 已存在 → 该 plan **视为已完成**，跳过不重派；有改动（文件已改 / Executor 已跑）但缺 SUMMARY → **safe-resume 三选项门**：a 补写 SUMMARY 后跳过 / b 重派 Executor 续做 / c 回滚重做，三选一必须用户明示，并把选择记入 STATE「关键决策」。
2. **分波（wave）**：按 PLAN 的依赖关系分层——无依赖的同一层为一波，有依赖的等前一波完成后再派。
3. **并行执行**：`config.wave_parallel: true`（默认）且同一波 ≥2 个任务、各任务文件范围不重叠 → 在**同一条消息**里并行派多个 **Executor**（prompt 写明「只改这些文件」，模板见 `subagents.md`）。长任务可加 `run_in_background: true`，用 `TaskOutput` 读结果（指主会话派 Agent；子代理内部命令按 `subagents.md`「子代理命令守则（防卡住）」显式超时、不后台长等）。
4. **单任务 / 串行**：单任务大（≥3 文件或 ≥15 分钟）或不可并行时，逐个派 **Executor**；`wave_parallel: false` 时全部串行。
5. **例外（主会话自做）**：`config.subagents: false`、资源独占（如单 GPU 训练）、需要连续上下文调试等 → 主会话直接做，并在对应 `XX-01-SUMMARY.md` 的「子代理」一栏写明例外理由。
6. **每波收尾**：主会话核对子代理返回——验收是否满足、有无范围外改动、有没有写 `.planning/`（子代理不得写）；确认后更新 `STATE.md`「已完成」，再派下一波。子代理卡住（≥3 分钟无新进展或界面停在「正在确认 `<task_id>` 的状态」）→ 按 `subagents.md`「卡住判定与处置（主会话）」处理（停后台任务 → 收窄重派 ≤1 次或主会话接手 → 记入 SUMMARY / STATE）。
7. **commit 建议**：`config.commit: "suggest"`（默认）→ 在每个 `XX-01-SUMMARY.md` 给出建议 commit message（不自动执行）；`"never"` → 不提 commit。
8. **写 SUMMARY**：每个 plan 一份 `XX-01-SUMMARY.md`（模板 `../templates/SUMMARY.md`）：完成时间、改动文件、子代理（角色 × 任务 / 例外理由）、wave、结果、验收实测、遗留问题、建议 commit message（`commit: "suggest"` 时）。多 plan 时 `XX-02-SUMMARY.md` …
9. 全部任务完成（或确认阻塞）后更新 `STATE.md`：步骤 → `verify`。

纪律：不擅自 `git commit` / `git push`；任务失败不硬编，记录现象后停下或回退修。

## 4. Verify（验收）

1. **阶段自检（默认派 Verifier）**：派 **Verifier** 子代理（只读、干净上下文，避免「自己查自己」）按 `../templates/VERIFICATION.md` 产出核查；主会话落盘 `XX-VERIFICATION.md`。逐条对照：
   - `ROADMAP.md` 中本阶段的每条验收标准
   - `XX-CONTEXT.md` 中每个决策是否落到产物
   - 涉及的 `REQUIREMENTS.md` 编号是否被交付
   - 例外：本阶段改动 <2 个文件且无测试时，可主会话自查，并在 VERIFICATION 写明例外理由。
   - 表头固定为：`| 核查项 | 类型 | 方式 | 结果 | 证据 |`；`类型 = 验收标准 / 需求 / 决策`，`方式 = auto | human`，`结果 = pass | fail | gap`，`证据 = 命令输出或 文件路径:行号`。`auto` = 可由命令 / 脚本自动验证；`human` = 需用户主观判断。
2. **有 `fail` / `gap` → 固定三步闭环**（不许口头带过）：
   - ① **诊断**：派诊断型 **Executor** 子代理定位根因（prompt 用 `subagents.md` Executor 模板加诊断约束：只读不改码，只输出根因与证据），结论记入 `XX-VERIFICATION.md` 对应核查项的「证据」列；
   - ② **修复计划**：回 Plan 写 gap-closure 修复计划，编号续 `XX-02-PLAN.md`（只含缺口任务，照常过 10 条自检）；
   - ③ **执行缺口**：execute 只跑缺口任务（即 `--gaps-only` 语义：只执行 `XX-02-PLAN.md` 中的缺口任务，不动已 pass 部分；纯执行纪律，不加脚本参数、不加 config 键）→ 重跑 Verifier 重新验证。
   - 不要带着 fail / gap 进 UAT 结论。
3. **收集待确认项**：运行 `node <skill目录>/scripts/gsd.mjs verify-collect --root <项目根>`，得到待用户确认的编号清单。脚本读取 `config.uat_mode`：`coverage-aware`（默认）只筛出 `方式=human` 或 `结果!=pass` 的项，`all` 时列出全部核查项（文本输出只列检查项 / 总计；`--json` 的 `info.uatMode` 为当前 `uat_mode`）；文件缺失 / 表头不符会 exit 1。
4. **按 `config.uat_mode` 决定问什么**（默认 `coverage-aware`）：
   - `coverage-aware` → 只把 `方式=human` 或 `结果!=pass` 的项交用户确认（`auto` 且 `pass` 的项直接采信 VERIFICATION 证据，不再逐条问）。
   - `all` → 全部验收项都问（`verify-collect` 已列出全部核查项）。
5. **UAT 硬规则（不允许合并 / 简化）**：
   - **1 个 `AskUserQuestion` 问题只对应 1 条验收项**；`question` 按 `references/caveman.md` 写：一句说清确认什么 + 最关键 1 条实测结果 + 「通过吗？」，一问 ≤2 句；
   - **一次最多 2 条**；超过 2 条就分多轮问完，全部问完再写 UAT 结论。
   - **禁止**把多条验收项合并成一句「是否验收通过」；禁止用总结性问句代替逐条确认。
   - `header` ≤12 字短标签；选项给「通过 / 不通过」（补充说明走 Other）。
   - **断点续问**：`XX-UAT.md` 逐行记录即断点载体——会话中断后重进 UAT，先读已有行，跳过已 pass 项，从第一条未完成（无结果或「不通过」）的项继续逐条问（1 问 = 1 条不变）。
6. **写 `XX-UAT.md`**（模板 `../templates/UAT.md`）：**每条验收项占一行**（与提问一一对应），结果 `pass` 或问题描述；可加备注（如覆盖感知跳过的项）。每问完一条立即写一行（逐行即断点，中断后按上条续问）。
7. **有「不通过」**：按第 2 步三步闭环修复（① 诊断 → ② gap-closure 修复计划 → ③ 只跑缺口）→ 重新验证 + 重新确认该条，直到通过。
8. **全部通过后**：
   - `ROADMAP.md` 本阶段状态改「完成」；`REQUIREMENTS.md` 中已交付需求置「完成」。
   - 还有下一阶段 → `STATE.md` 当前阶段改为下一阶段、步骤 `discuss`。
   - 已是最后阶段 → `STATE.md` 步骤置 `ship`（可选，见第 5 节；用户不需要 ship 时直接置 `milestone`）。
   - **收尾建议清上下文**：主动建议用户 `/clear` 或新开会话（新会话说「gsd-standard 继续」或「gsd-full 继续」即可接着上一步做），不在同一会话连跑多个阶段——主会话历史越厚，每请求的上下文开销越大；`STATE.md` 已落盘，十几秒就能接上。

门禁：VERIFICATION 所有核查项 `pass`（无 fail / gap 残留）；UAT 无「不通过」。

## 5. Ship（可选）

仅在用户要求或项目用 git 时执行；**只给指引，不自动执行**。

1. **核对改动**：跑 `git status --short` 与 `git diff --stat`，与各 `XX-01-SUMMARY.md` 的「改动文件」对照：应一致、无多余文件（`.planning/` 一并提交是常见做法，是否提交由用户定）。
2. **给建议**（让用户确认）：
   - 分支名：`feat/phase-XX-<slug>`（或 `fix/...`）
   - commit message：`<type>(phase-XX): <阶段名>`，正文列主要改动、验收状态（UAT pass）、关联 REQ-ID
   - PR 标题：`Phase XX: <阶段名>`；PR 正文模板：阶段目标（ROADMAP）→ SUMMARY 改动摘要 → REQ-ID 清单 → 验收状态（VERIFICATION / UAT 结论）→ 关键决策（CONTEXT）
3. **PR 方式**：`gh` 可用时给 `gh pr create` 示例（如 `gh pr create --title "Phase XX: <名称>" --body-file <文件>`）；或用 GitHub 连接器建 PR。**用户确认后由用户执行**，不自动 commit / push / 建 PR。
4. 完成后：还有下一阶段 → 步骤 `discuss`（回到第 1 节）；已是最后阶段 → 步骤 `milestone`（第 6 节）。
5. 不做：不建 worktree、不擅自改 ROADMAP、不自动打 tag 或发布。

门禁：用户确认建议内容；git 状态与 SUMMARY 一致。

## 6. Milestone（里程碑收尾）

1. **可选 Auditor（语义审计）**：派 **Auditor** 子代理（只读，prompt 见 `subagents.md`）对照 REQUIREMENTS / CONTEXT / ROADMAP 与全部产物，找漏项 / 矛盾 / 需求未闭环；主会话把结论记入 `MILESTONES.md` 对应小节或 STATE「未决问题」。至少必须跑第 2 步脚本。
2. **一致性审计**：运行 `node <skill目录>/scripts/gsd.mjs audit --root .`，必须 **exit 0**。exit 1 时按 problems 修正产物 / 补验证 / 修需求状态后重跑；warning 可记录但不必阻断（gap、已完成阶段缺 VERIFICATION 都记 warning）。
3. **关闭里程碑**：运行 `node <skill目录>/scripts/gsd.mjs milestone-close --root .`
   - 前置校验：所有阶段状态=完成、所有需求状态 ∈ {完成, 取消}；否则 exit 1 且不写盘 → 回对应阶段补齐。
   - 可先加 `--dry-run` 看将写入 / 将归档的内容，再正式执行。
   - **归档**：`config.archive_on_milestone_close: true` 时 `milestone-close` **自动归档**（等价 `--archive`，无需显式加参数）；用户要求归档时也可显式加 `--archive`。归档后 `.planning/phases/` 下的阶段目录移入 `.planning/archive/milestone-<YYYY-MM-DD>/`。
   - 成功则向 `.planning/MILESTONES.md` 追加一节（`## <YYYY-MM-DD> 里程碑关闭`、`- 阶段：XX <阶段名>、…`、`- 需求：共 <N> 条（完成 <N> / 取消 <N>）`；同日同阶段不重复）。
4. **更新 STATE**：`milestone-close` exit 0 后，步骤置 `done`（若用户要开新里程碑 → 新建阶段 / 改 ROADMAP，步骤置 `discuss`）。
5. 归档后注意：新里程碑的 `phases/` 重新从 `01` 起编号；历史产物在 `archive/` 下只读留档。`audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next` 同时扫描 `.planning/phases/` 与 `.planning/archive/*/`（`phases/` 优先、归档兜底），所以归档后这些校验仍可 exit 0；`state-check` / `next` 输出阶段目录时会标「（已归档）」，`health` 标「（归档）」。

门禁：`audit` exit 0（`--root .`，即当前项目根）；`milestone-close` exit 0。

## 7. Done（收尾）

1. 输出总结：已完成阶段、需求完成 / 取消统计、关键决策、遗留问题。
2. 跑 `node <skill目录>/scripts/gsd.mjs health --root .` 给出概览（当前阶段 / 步骤、各阶段产物矩阵、需求统计、config 摘要、MILESTONES 记录数）。
3. 需要交付时给最终 Ship 指引（第 5 节：分支 / commit / PR 模板），仍由用户执行。
4. 可选：建议用户把进展追加到 `.workbuddy/memory/YYYY-MM-DD.md`（仅辅助，`.planning/` 仍是唯一权威状态）。

## 失败回退速查

| 现象 | 去向与处理 |
|---|---|
| `plan_check_rounds` 轮用尽仍 `fail` | **停下不进 execute**：整理阻塞问题 + 候选方案交用户决策；用户改需求 → 先改 CONTEXT / REQUIREMENTS 再重走 plan |
| PlanChecker 结论 `fail`（未用尽轮数） | 按 problems 修订 PLAN，轮次 +1 重派复核，写入 VALIDATION 下一轮 |
| `verify-collect` exit 1 | 多为 `XX-VERIFICATION.md` 缺失或表头不符 → 补齐 / 改为 `| 核查项 | 类型 | 方式 | 结果 | 证据 |` 后重跑；exit 2 查路径与 Node 环境 |
| `audit` exit 1 | 按 problems 列表逐项修：补阶段产物（缺 `XX-UAT.md` 才是 problem；缺 `XX-VERIFICATION.md` 只 warning，不阻断）、修需求状态、把阶段状态改对、修 VERIFICATION 的 fail 项；修完重跑至 exit 0 |
| `milestone-close` exit 1 | 阶段未全完成或需求未全终态（完成 / 取消）→ 回对应阶段补验收 / 改状态；exit 2 查参数与路径；`--dry-run` 先看差异 |
| Executor 失败 / 超时 / 卡住 | 卡住按 subagents.md「卡住判定与处置（主会话）」处理（停后台任务 → 收窄重派 ≤1 次或主会话接手 → 记入 SUMMARY / STATE）；失败 / 超时缩小任务重派，或主会话接手；边界外改动回滚（不保留越界改动）；在 SUMMARY 记录原因 |
| 会话中断后重进 execute | 先核对阶段目录：`XX-NN-SUMMARY.md` 已存在 → 该 plan 视为已完成，跳过不重派；有改动但缺 SUMMARY → safe-resume 三选项门（补写 SUMMARY / 重派 Executor / 回滚重做，三选一须用户明示并记 STATE「关键决策」）；详见 recovery.md §2 |
| 子代理越界（写了 `.planning/` 或改了范围外文件） | 主会话回退越界改动，产物由主会话重写；在 SUMMARY / VERIFICATION 记例外 |
| 验收发现 `fail` / `gap` | 按 §4 第 2 步三步闭环：① 诊断 Executor 定根因 → ② 写 gap-closure 修复计划 `XX-02-PLAN.md` → ③ execute 只跑缺口（`--gaps-only` 语义）→ 重验 → 重新 UAT |
| UAT 有「不通过」 | 记入 `XX-UAT.md` → 按 §4 三步闭环修 → 重验并重新逐条确认；断点续问：跳过已 pass 项从未完成项继续（1 问 = 1 条不变） |
| 规划后才发现决策缺失 / 矛盾 | 回 Discuss 补 `XX-CONTEXT.md`（必要时补 `XX-UI-SPEC.md`），重走 plan 自检 |
| 执行中发现设计错了 | 停下 → 改 CONTEXT / PLAN（记原因）→ 重做受影响任务 → 重新验证 |
| 用户中途改需求 | 先改 `REQUIREMENTS.md` / `ROADMAP.md`，再评估受影响阶段与任务；必要时回 Discuss |
| `config.json` 校验失败（exit 1） | 按 `config-check` 报错修值（类型 / 枚举 / 范围）；未知键只是 warning，不阻断 |
| 脚本不可用（无 Node） | 按 `state-and-files.md` 字段约定人工核对，流程不因此卡住 |
