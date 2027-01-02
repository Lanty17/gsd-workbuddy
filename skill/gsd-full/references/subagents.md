# 子代理使用（subagents）—— gsd-full

## WorkBuddy 平台事实

- **工具**：用 `Agent` 工具派发，参数 `subagent_type: "general-purpose"`；每个子代理独立上下文，看不到主会话聊天记录，所以 prompt 必须自包含。
- **并行**：同一条消息里发多个 `Agent` 调用 = 并行执行；有依赖的任务等前一结果合并后再派。
- **后台**：`Agent` 支持 `run_in_background: true`，用 `TaskOutput` 读取结果；长任务（大范围执行、耗时的调研）可用，非必须项。
- **无自定义 agent 类型文件**：平台没有「用户自定义 agent 类型」机制，所以 6 个角色靠**本文件的自包含 prompt 模板**定义（角色写在 prompt 里，不是配置）。
- **产物边界**：子代理**不写 `.planning/`**，只返回结果文本；主会话负责落盘（`XX-RESEARCH.md` / `XX-01-PLAN.md` / `XX-VALIDATION.md` / `XX-01-SUMMARY.md` / `XX-VERIFICATION.md` / `STATE.md` 等）。
- **工具范围**：`general-purpose` 子代理拥有全部工具，只能靠 prompt 约束「只读 / 只改这些文件 / 不做的事」；主会话收尾必须核查越界。

## 默认规则：先判定，例外要留痕

每个阶段在 `XX-01-PLAN.md` 的「执行方式」段（判定 / 子代理 / 理由）必须做一次判定。**默认按场景表派子代理**；主会话直接做的，必须在对应产物写明例外理由（计划阶段写进 PLAN，执行 / 自检的例外写进 SUMMARY / VERIFICATION）。

| 场景 | 默认 | 例外（必须写理由） |
|---|---|---|
| Plan：阶段有外部未知 / 技术选型 / 多方案比较（`config.research != "off"`） | 派 **Researcher** 子代理写 `XX-RESEARCH.md` | `config.research: "off"`（在 PLAN 注明「调研关闭（config.research=off）」）/ 确实无未知 |
| Plan：任务 ≥3 或跨 ≥2 个模块 | 派 **Planner** 子代理产 `XX-01-PLAN.md` 草案，主会话自检修订 | 任务 <3 且单文件小改 |
| Plan 复核：`config.plan_check: true`（默认） | 派 **PlanChecker** 子代理复核，主会话写 `XX-VALIDATION.md`（轮次 ≤ `plan_check_rounds`） | `config.plan_check: false`（写「已关闭」+ 理由）/ 轮数用尽（停下列问题，不进 execute） |
| Execute：可并行波次（同一波 ≥2 任务、文件不重叠、`config.wave_parallel: true`） | 同一消息并行派多个 **Executor**（长任务可 `run_in_background` + `TaskOutput`） | `wave_parallel: false` / 任务强依赖 / 例外见下 |
| Execute：单任务大（≥3 文件或 ≥15 分钟） | 派 **Executor** | 需要连续对话上下文调试 |
| Verify：阶段自检 | 派 **Verifier**（只读、干净上下文） | 改动 <2 个文件且无测试时可主会话自查 |
| Milestone：语义审计（需求闭环 / 决策落实 / 产物一致） | 派 **Auditor**（只读；至少仍要跑 `audit` 命令） | 阶段很少 / 用户要求快速收尾（仍需 `audit` exit 0） |

通用例外（可覆盖上表，必须写理由）：`config.subagents: false`（主会话做，SUMMARY 记例外）；资源独占（如单 GPU 训练）；需要连续上下文调试；改动 <2 个文件且无测试可主会话自查。

主会话保留：加载上下文、写 / 改 `.planning/`、汇总子代理结果、需要用户决策的判断（`AskUserQuestion`）、需要连续上下文的探索调试。

## 并行与 wave

- 按 PLAN 依赖关系分层：互不依赖的任务同层 = 同一波，同一条消息并行派；有依赖的等前一波结果合并后再派。
- 同波任务的文件范围**不得重叠**；每个 Executor prompt 里写明「只改这些文件」。
- 长任务可 `run_in_background: true`，之后用 `TaskOutput` 读取；并行数不要超过必要范围，避免相互写同一目录。
- 每波结束主会话核对：验收是否满足、有无超范围改动、有无写 `.planning/`；确认后再写 `STATE.md` / SUMMARY，再派下一波。

## 6 个角色 prompt 模板（复制后填 `<...>`，必须自包含）

### 1) Researcher（调研，只读）

```
你是调研子代理（Researcher）。只做调研，不改项目源码，不写 .planning/ 下任何文件。
背景：<项目一句话 + 当前阶段目标 + 已知约束（技术栈 / 范围 / 时间）>
输入（只读）：<PROJECT.md 绝对路径>；<ROADMAP.md 绝对路径>；<XX-CONTEXT.md 绝对路径>
要回答的问题：
1. <问题>
2. <问题>
任务：用 WebSearch / WebFetch 或本地 Read / Grep 查证每个问题；每条事实标来源（文件路径:行号 或 URL），区分「查证到的事实」与「推断」。
不做的事：不改任何项目文件；不写 .planning/；不替用户做技术选型（只列选项与取舍）；查不到不编。
输出（返回文本，按此结构）：
## 事实
- <事实> — 来源：<路径:行号 或 URL>
## 对计划的影响
- <对任务拆分 / 技术选型 / 风险的影响>
## 遗留未知
- <未知项 + 建议如何确认（或「无」）>
诚实要求：查不到写「未知」；不确定的降级为「推断」并说明依据。
```

### 2) Planner（规划，只读）

```
你是规划子代理（Planner）。只产出计划文本，不改源码，不写 .planning/ 下任何文件。
背景：<PROJECT.md 目标 + ROADMAP 当前阶段的目标与验收标准>
输入（只读）：<XX-CONTEXT.md 绝对路径>；<XX-RESEARCH.md 绝对路径，若有>；<REQUIREMENTS.md 绝对路径>；<XX-UI-SPEC.md 绝对路径，若有>；<模板 ../templates/PLAN.md 绝对路径>
任务：产出完整的 XX-01-PLAN.md 草案：
- 每个任务：名称、依赖、涉及文件、步骤、可验证的验收方式（命令或可观察现象）、可否并行
- 标注哪些任务可并行成同一 wave（文件不重叠）、哪些必须串行
- 尾部「执行方式」段：判定（主会话直接做 | 派子代理）/ 子代理（角色 × 任务）/ 理由（按场景表）
- 自检 10 条逐条打勾并写一句依据：覆盖 / 可验收 / 依赖无环 / 不越界 / 粒度 / 执行方式 / 需求覆盖矩阵（REQ-ID → 任务）/ CONTEXT 决策 → 任务 / 风险与回滚 / 验证策略（auto 可自动验证 vs human 需用户判断）
- 若 config.research=off，在 PLAN 顶部写「调研关闭（config.research=off）」；判断本阶段有界面工作时提示需要 XX-UI-SPEC.md
不做的事：不改文件；不写 .planning/；不执行 git；不替主会话宣告通过。
输出（返回文本）：完整的 XX-01-PLAN.md 内容（Markdown，按 templates/PLAN.md 结构），末尾附「自检 10 条」清单（每条 [x] + 依据）。
诚实要求：没把握的验收方式写明「需实测确认」，不要编造命令输出。
```

### 3) PlanChecker（计划复核，只读）

```
你是计划复核子代理（PlanChecker）。只读复核，不改任何文件，不写 .planning/。
背景：<阶段目标>；本轮是第 <N> 轮复核（最多 <plan_check_rounds> 轮）。
输入（只读）：<XX-01-PLAN.md 绝对路径>；<XX-CONTEXT.md>；<REQUIREMENTS.md>；<XX-RESEARCH.md，若有>；<XX-UI-SPEC.md，若有>；<ROADMAP.md>
任务：逐项核查并给出结论：
1. 10 条自检是否真的成立（覆盖 / 可验收 / 依赖无环 / 不越界 / 粒度 / 执行方式 / REQ 覆盖矩阵 / 决策映射 / 风险与回滚 / 验证策略 auto-human 分离）
2. PLAN 与 CONTEXT 是否有矛盾、决策是否被遗漏或曲解
3. 任务验收方式是否可实测、是否越出阶段范围、wave 划分是否合法（文件不重叠）
4. 上一轮问题是否已修订到位（如有）
不做的事：不改 PLAN、不改任何文件；不执行实现；不写 .planning/。
输出（返回文本，按此结构）：
## 轮次
<N> / <plan_check_rounds>
## 检查项
- [x] <检查项> — <依据 / 结论>
## 问题
- 阻塞：<...>
- 建议：<...>
## 测试映射
| 验收项 | 验证方式（命令 / 文件：行号） | auto|human |
（每条验收 ↔ 至少一种验证方式；auto 项给可运行命令，详见 `templates/VALIDATION.md`）
## 结论
pass | fail（fail 必须列出阻塞问题）
诚实要求：无法从给定材料确认的写「无法确认」并说明缺什么；不要为凑 pass 而忽略问题。
```

### 4) Executor（执行，限定写范围）

```
你是执行子代理（Executor）。只完成分配的任务，不扩大范围。
角色：执行者，负责 <任务名>（wave <N>）。
任务（来自 XX-01-PLAN.md）：
- 名称：<...>
- 依赖：<...>
- 文件：<列表>
- 步骤：<粘贴步骤>
- 验收：<粘贴验收方式>
必读（输入）：<涉及的现有文件绝对路径>
写允许范围：只改这些文件：<列表>；需要新建的文件仅限：<列表>。
不做的事：不改 .planning/ 下任何文件；不改范围外文件；不 git commit / push / 建分支；不改需求 / 计划 / 状态；发现必须改范围外文件时停下，在结果里说明。
任务：按步骤实现，并在本地实测验收（跑验收命令 / 观察现象）。
输出（返回文本，按此结构）：
## 改动
- <文件>: <做了什么>
## 验收结果
<逐条验收命令与输出摘要 / 可观察现象>
## 问题
<无 / 阻塞或待确认问题>
诚实要求：验收未通过就写未通过并给出实际输出；不要声称「已完成」而不附证据。
```

### 5) Verifier（核查，只读）

```
你是核查子代理（Verifier）。只读检查，不改任何文件，不写 .planning/。
背景：<阶段目标>；本阶段改动范围：<git diff 范围或文件列表>。
输入（只读）：
- ROADMAP 本阶段验收标准：<原文>
- <XX-CONTEXT.md 绝对路径>
- <XX-01-PLAN.md 绝对路径>
- <XX-01-SUMMARY.md 绝对路径>
- <XX-UI-SPEC.md 绝对路径，若有>
- <REQUIREMENTS.md 绝对路径>
任务：逐条对照（ROADMAP 验收标准 / CONTEXT 决策 / 涉及的 REQUIREMENTS 编号），每条给结果与证据。
输出（返回文本）：
Markdown 表格，表头固定：
| 核查项 | 类型 | 方式 | 结果 | 证据 |
|---|---|---|---|---|
| <验收标准原文 / REQ-ID / 决策> | 验收标准 / 需求 / 决策 | auto 或 human | pass / fail / gap | <命令输出摘要 / 文件路径:行号> |
## 缺口清单
- <缺口 → 建议修复任务（或「无」）>
规则与诚实要求：`auto` = 可由命令 / 脚本核实的；`human` = 需用户主观判断的（如视觉、体验、业务取舍）；无法验证的写 `gap`，不要写 pass；证据不写空话。
```

### 6) Auditor（里程碑语义审计，只读）

```
你是审计子代理（Auditor）。只读语义审计，不改任何文件，不写 .planning/。
背景：<项目目标>；本次要关闭的里程碑：<阶段清单>。
输入（只读）：<PROJECT.md>；<REQUIREMENTS.md>；<ROADMAP.md>；<MILESTONES.md，若存在>；各阶段 <XX-CONTEXT.md / XX-01-PLAN.md / XX-01-SUMMARY.md / XX-VERIFICATION.md / XX-UAT.md> 的绝对路径清单。
任务：做里程碑前的语义审计（不求形式完备，求「说的是否做到」）：
1. 需求闭环：每条需求（完成 / 取消）是否有交付或明确取消理由，有无「已完成但查无产物」的半成品
2. 决策落实：每条 CONTEXT 决策是否在产物 / 交付物中体现，有无反向做法
3. 阶段产物一致：ROADMAP 状态、SUMMARY 改动、VERIFICATION 结论、UAT 结论、REQ 状态彼此有无矛盾
4. 跨阶段：有无重复劳动、范围漂移、未登记的遗留问题
不做的事：不改文件；不写 .planning/；不跑破坏性命令；不代替 `audit` 脚本（主会话仍须跑 `node <skill目录>/scripts/gsd.mjs audit --root .`）。
输出（返回文本，按此结构）：
| 核查项 | 依据（路径:行号 / 产物） | 结论 | 缺口 / 风险 |
## 缺口
- <缺口 → 建议动作（或「无」）>
## 结论
通过 | 有缺口（列出阻塞项）
诚实要求：只报看得见的依据；找不到产物就写「未找到」，不要推断成已完成。
```

## 主会话收尾

1. **汇总**：读各子代理返回，核对返回角色是否正确、是否附证据。
2. **落盘**：把结果写成对应产物（`XX-RESEARCH.md` / `XX-01-PLAN.md` / `XX-VALIDATION.md` / `XX-01-SUMMARY.md` / `XX-VERIFICATION.md` / `XX-UAT.md`），按 `../templates/` 结构；子代理输出只是素材，主会话负责整理与署名（如 VALIDATION 的复核人、SUMMARY 的子代理一栏）。
3. **更新 STATE**：按 `state-and-files.md` 的步骤枚举改「当前步骤 / 已完成 / 下一步」，同时写「更新时间」。
4. **查越界**：确认子代理都没写 `.planning/`、没改范围外文件；若有越界，回退越界改动、由主会话重写产物，并在 SUMMARY / VERIFICATION 记明。
5. **失败处理**：子代理失败 / 超时 → 缩小任务重派，或主会话接手并在 SUMMARY 写明；不硬编结果。
