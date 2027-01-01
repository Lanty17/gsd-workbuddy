# 循环细节（loop）

本文件是各步骤的执行手册。进入某步前读对应小节。所有产出落在项目根 `.planning/`，路径与字段见 `state-and-files.md`，模板在 `../templates/`。

## 状态流转

```
无 .planning → 初始化 → Phase 01
Phase XX: discuss → plan → execute → verify →（可选 ship）→ 下一阶段 / done
```

每完成一步立即更新 `STATE.md` 的当前步骤与已完成；失败则回到前一步修，不跳步。

## 0. 初始化（项目根无 `.planning/`）

1. 先读项目现状：README、目录结构、已有代码 / 文档；不要空手提问。
2. 用 `AskUserQuestion` 问 ≤3 个关键问题：要做什么、边界 / 不做什么、技术约束。能查清的不问。
3. 用 `../templates/` 的模板写四个文件：
   - `PROJECT.md`：目标、范围、约束、成功标准
   - `REQUIREMENTS.md`：编号需求（`<域>-01`），状态：待做 / 进行中 / 完成 / 取消
   - `ROADMAP.md`：2～4 个阶段，状态：待做 / 进行中 / 完成；每阶段一句话目标 + 可验证验收标准
   - `STATE.md`：当前阶段 `01`，当前步骤 `discuss`
4. 可选：`node scripts/gsd.mjs init-check --root <项目根>` 自检。
5. 把路线图摘要给用户，等确认后进入 Phase 01 的 discuss。

## 1. Discuss（讨论）

目的：在规划前确定「怎么做」的实现决策，避免规划者替你乱猜。

1. 读 `ROADMAP.md`、`STATE.md`、`PROJECT.md`，必要时看相关代码。
2. 只问真正影响实现的决策（1～3 个），用 `AskUserQuestion` 或纯文本编号选项；能自查的不问。
3. 写 `phases/XX-<slug>/XX-CONTEXT.md`（模板 `templates/CONTEXT.md`）：目标、决策与理由、约束、非目标。
4. 更新 `STATE.md`：步骤 → `plan`。

门禁：CONTEXT 每条决策有明确选择与理由；非目标写清。

## 2. Plan（计划）

目的：把阶段拆成可独立验证的任务，并让计划自洽。

1. **可选轻量调研**：阶段有外部未知 / 技术选型 / 多方案比较时，先查证并写 `XX-RESEARCH.md`（模板 `templates/RESEARCH.md`：问题、带来源的事实、对计划的影响、遗留未知）。小阶段可跳过，但要在 PLAN 里注明「无需调研」。事实必须带来源，查不到写「未知」，不要编。
2. **拆任务**写 `XX-01-PLAN.md`（多文件可 `XX-02-PLAN.md`…；模板 `templates/PLAN.md`）：
   - 每个任务：名称、依赖、涉及文件、步骤、**可验证的验收方式**（命令或可观察现象）
   - 标注哪些任务可并行、哪些必须串行
   - **执行方式必填**：按 `subagents.md` 的场景表判定，写清「主会话直接做 / 派子代理（角色 × 任务）」+ 理由；**默认派子代理**，主会话自做要写例外理由
3. **计划自检**（对应原版 plan-checker，6 条，全过才算过）：
   - [ ] 覆盖：每条需求（REQUIREMENTS）与每个 CONTEXT 决策都有任务承接
   - [ ] 可验收：每个任务都有明确验收方式，不写「完成 XX」这种空话
   - [ ] 依赖：依赖关系明确且无环，可并行的有标注
   - [ ] 不越界：没有夹带阶段范围外的额外工作
   - [ ] 粒度：单个任务一个上下文能做完（涉及 ≥3 个文件或 ≥15 分钟的，考虑拆）
   - [ ] 执行方式：已按 `subagents.md` 场景表判定并写理由（主会话自做的例外已写明）
4. 自检不过 → 改计划再检查；通过 → 更新 `STATE.md` 步骤 → `execute`。

门禁：6 条自检全部打勾；目标阶段 ROADMAP 已标「完成」→ 禁止重 plan（放行须用户明示、STATE「关键决策」留痕、ROADMAP 状态回退「进行中」，旧产物不删）。

## 3. Execute（执行）

1. 按 PLAN 依赖顺序执行；**按 PLAN 的「执行方式」派子代理**（可并行的 Executor 同一条消息发出；场景表与例外理由见 `subagents.md`）。计划里判定要派而实际没派的，在 `XX-01-SUMMARY.md` 的「子代理」一行写清原因。
2. 子代理只做任务本身，**不写 `.planning/` 状态文件**；主会话汇总结果、写 SUMMARY、更新 STATE。
3. 每个任务完成后更新 `STATE.md` 的「已完成」；任务失败或阻塞：记录现象 → 停下或修 → 不硬编。
4. 全部任务完成后写 `XX-01-SUMMARY.md`（模板 `templates/SUMMARY.md`）：完成时间、改动文件、子代理使用、结果、遗留问题；多 plan 时每个 plan 一份。
5. 更新 `STATE.md`：步骤 → `verify`。

纪律：不擅自 `git commit` / `git push`。

## 4. Verify（验收）

1. **自检**：**默认派 Verifier 子代理**（只读、干净上下文，避免「自己查自己」）按 `templates/VERIFICATION.md` 产出核查；仅当本阶段改动 <2 个文件且无测试时可主会话自查，并在 VERIFICATION 写明例外理由。逐条对照：
   - ROADMAP 中本阶段的每条验收标准
   - CONTEXT 中每个决策是否落到产物
   - 涉及的 REQUIREMENTS 编号是否被交付

   每条给结果 `pass | fail | gap` 与证据（命令输出 / 文件路径）；有 gap 列出建议修复任务。
2. 自检有 `fail` / `gap` → 回 Plan / Execute 建修复任务并执行，再重验。
3. **用户验收**（硬粒度，不许合并）：
   - 先整理验收项清单：取 ROADMAP 阶段验收标准 + PLAN 中各任务的验收（同类合并后通常 3～6 条）
   - **一条验收项 = 一个 `AskUserQuestion` 问题**：`question` 按 `references/caveman.md` 写：一句说清确认什么 + 最关键 1 条实测结果 + 「通过吗？」，一问 ≤2 句；`header` 用 ≤12 字短标签；选项给「通过 / 不通过」（补充说明走 Other）
   - **一次最多 2 条**；清单超过 2 条就分多轮问完，全部问完再写 UAT 结论
   - 禁止把多条验收项合成一句「是否验收通过」；禁止用总结性问句代替逐条确认
4. 写 `XX-UAT.md`（模板 `templates/UAT.md`）：**每条验收项占一行**（与提问一一对应），结果 `pass` 或问题描述。
5. 有失败项：记录问题 → 回 Plan / Execute 修 → 重新验收，直到通过。
6. 全部通过：`ROADMAP.md` 阶段状态改为「完成」；`REQUIREMENTS.md` 中已交付的需求置「完成」；`STATE.md` 当前阶段改为下一阶段、步骤 `discuss`（若无下一阶段则步骤 `done`）。收尾后**主动建议用户 `/clear` 或新开会话**（新会话说「gsd-standard 继续」即可接着上一步做），不在同一会话连跑多个阶段——主会话历史越厚，每请求的上下文开销越大。

## 5. Ship（可选）

仅在用户要求或项目使用 git 时执行；**只给操作指引，不自动执行**：

1. 检查：`git status`、`git diff --stat`，确认改动与 SUMMARY 一致、无多余文件（`.planning/` 一并提交是常见做法）。
2. 给出提交信息建议（让用户确认）：
   `<type>(phase-XX): <阶段名>`，正文列：主要改动、验收状态（UAT pass）、关联 REQ-ID。
3. 需要 PR 时：可用 github 连接器建 PR；PR body 包含 ROADMAP 阶段目标、SUMMARY 改动摘要、REQ-ID、验收状态、关键决策（CONTEXT）。
4. 归档：确认 ROADMAP 阶段=完成、STATE 记录关键决策；进入下一阶段。

不做：不建 worktree、不做里程碑审计 / 打 tag（超出核心循环）。

## 失败回退速查

| 现象 | 去向 |
|---|---|
| 规划完发现决策缺失 / 矛盾 | 回 Discuss 补 CONTEXT |
| 执行中发现设计错了 | 停下 → 改 CONTEXT / PLAN（记原因）→ 重做受影响任务 → 重新验证 |
| 验收失败 | 记问题 → 回 Plan / Execute 修复 → 重验 |
| 子代理失败 / 超时 | 缩小任务重派，或主会话接手 |
| 用户中途改需求 | 先改 REQUIREMENTS / ROADMAP，再评估受影响阶段与任务 |
