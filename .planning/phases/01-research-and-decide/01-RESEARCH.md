# Phase 01 调研：GSD Core × WorkBuddy × gsd-lite

- 调研时间：2026-12-31
- 目的：摸清 GSD 原版核心循环与跨 runtime 机制，对照 WorkBuddy 平台能力与现有 gsd-lite，给出适配形态建议（DECIDE-01）

## 0. 信息来源

| 来源 | 内容 |
|---|---|
| `open-gsd/gsd-core` @ main：`README.md` | 定位、五步循环概览、quickstart、文档索引 |
| `docs/COMMANDS.md` | 66 个具体 skill + 6 个命名空间路由、各阶段命令与 flag |
| `docs/explanation/the-phase-loop.md` | 五步循环的设计理由、`.planning/` 状态流转 |
| `docs/ARCHITECTURE.md` | 五层架构、33 个 agent、wave 并行、安装器与 5 个 runtime 抽象点、CLI 与 hooks |
| `docs/how-to/install-on-your-runtime.md` | 安装器路径、各 runtime 命令语法、hooks 注册 |
| 本地 `~/.workbuddy/skills/gsd-lite/` | `SKILL.md`（frontmatter + 流程说明）、`references/templates.md` |
| 本会话平台上下文 + 环境探测 | WorkBuddy 工具面；Windows，Node v22.23.4 / Python 3.13.14 / git 2.55.0 |

注：`glittercowboy/get-shit-done` 仓库已停止开发，README 明示开发迁至 `open-gsd/gsd-core`，本文均以 gsd-core 为准。

## 1. GSD Core 原版核心事实

### 1.1 循环与概念
- 每个 milestone 内按 phase 重复五步：**Discuss →（可选 UI）→ Plan → Execute → Verify → Ship**。
- 各步存在的理由：Discuss 防「按错误假设做规划」；Plan 防「执行一个根本有问题的设计」；Verify 防「交付没对上初衷」。
- **Milestone** = 版本周期（可发布增量）；**Phase** = milestone 内有边界的工作单元（目标 + 覆盖的需求 + 一组 plan）。好的 phase：一句话目标、研究有界、可拆成少量不重叠 plan、有可测的完成定义。

### 1.2 五层架构
```
用户 /gsd-<command>
  → commands/gsd/*.md        命令层（frontmatter + 提示正文）
  → gsd-core/workflows/*.md   薄编排器（加载上下文、派生 agent、设门禁、更新状态）
  → agents/*.md               33 个子代理（各自全新上下文）
  → gsd-tools.cjs             CLI 层（init / state / config / check / template fill …）
  → .planning/                纯文件状态（Markdown + JSON）
```
另有 `gsd-core/references/`（共享知识）、`gsd-core/templates/`（产物模板）、`hooks/`（宿主钩子）。

### 1.3 五条设计原则（ARCHITECTURE.md）
1. 每个 agent 全新上下文（解决 context rot）
2. 编排器保持轻薄（只做加载 → 派生 → 收结果 → 更新状态）
3. 状态文件化（`.planning/` 全人类可读，`/clear` 后仍在，可入 git）
4. 缺省即启用（`config.json` 缺键默认 true）
5. 纵深防御（plan-checker → 原子提交 → 执行后验证 → 人工 UAT）

### 1.4 各阶段产物（`the-phase-loop.md` / `ARCHITECTURE.md`）
| 阶段 | 产物 | 说明 |
|---|---|---|
| Discuss | `{phase}-CONTEXT.md`（+ `DISCUSSION-LOG.md`） | 记录实现决策（选型、边界、错误处理等），planner/executor/verifier 都读 |
| UI（可选） | `{phase}-UI-SPEC.md` | 前端设计契约 |
| Plan | `{phase}-RESEARCH.md`、`{phase}-{N}-PLAN.md`、`{phase}-VALIDATION.md` | researcher → planner → plan-checker 校验循环（最多 3 次）；含需求覆盖门禁、决策覆盖门禁（BLOCKING）；带包合法性审计（反 slopsquatting） |
| Execute | 每 plan 一个 `{phase}-{N}-SUMMARY.md`、git 原子提交、`{phase}-VERIFICATION.md` | 按 wave 并行；每个 executor 从干净 200k 上下文起，只读它需要的 CONTEXT/RESEARCH/PLAN |
| Verify | `{phase}-UAT.md` | 用户验收测试；可对每条需求走自动诊断并生成 fix plan；覆盖感知路由（`coverage:` 块：自动验证 pass 的不问，`human_judgment: true` 才问人） |
| Ship | PR、STATE 更新、归档 | 依赖 `gh` + `jq`；有 ship 前门禁（安全能力、broken-windows 账本） |

### 1.5 状态与导航
- 根文件：`PROJECT.md`、`REQUIREMENTS.md`、`ROADMAP.md`、`STATE.md`、`config.json`，`phases/`、`research/`、`codebase/`。
- `STATE.md` 是导航层：任何 workflow/agent 先读它定位「哪个 milestone、哪个 phase、哪些 plan 完成」；同一事实在 frontmatter 与正文双写时**正文为权威**，写入靠 `gsd-tools state.*` 命令并加锁。
- phase 完成判定是 **disk-strict**：只看磁盘上是否有通过的 `*-VERIFICATION.md`；ROADMAP 打勾只是人类注解。
- 上下文传播链：CONTEXT → RESEARCH → PLAN → Executor → SUMMARY → Verifier → VERIFICATION/UAT。

### 1.6 跨 runtime 机制（本次调研重点之一）
- 支持 Claude Code、Codex、Copilot、Cursor、Windsurf、OpenCode、Kilo、Kimi CLI、Antigravity 等 11 个 runtime；安装入口 `npx @opengsd/gsd-core@latest`。
- 安装器（`bin/install.js`，约 10,700 行）做 9 件事：runtime 检测 → 全局/本地位置 → 部署文件 → **按 runtime 转换内容** → 路径规范化（`~/.claude/` → 对应 runtime 路径）→ 写 settings 注册 hooks → 备份本地补丁 → 写 `gsd-file-manifest.json` 清单 → 支持卸载。
- **5 个抽象点**：工具名映射（如 `Bash`→`execute`）、hook 事件名、agent frontmatter 格式、配置路径约定、模型引用（`inherit` 交给 runtime 解析）。
- 关键约定：**工作流与 agent 源文件一律按 Claude Code 原生格式写，转换全部发生在安装时，不在运行时**。
- 命令暴露形态因 runtime 而异：Claude Code / OpenCode / Copilot 是 `/gsd-*` 斜杠命令；Codex 是 `$gsd-*` Skills；Kimi CLI 是 `/skill:gsd-*`。
- 两阶段路由（v1.40）：6 个命名空间路由包 + 66 个具体 skill，把「预加载技能列表」token 从约 2,150 降到约 120；嵌套/扁平布局按 runtime 的 skill loader 能力选择。
- hooks：statusLine（`gsd-statusline.js` 写上下文余量桥接文件）、PostToolUse / SessionStart / PreToolUse / SubagentStop / Stop / PreCompact / FileChanged（配置热重载）。上下文监控是**建议性**的，不是硬门禁。
- CLI：`gsd-tools.cjs` 单一入口，命令族 `init` / `state.*` / `config-*` / `query *` / `check *` / `template fill` 等；`jq` 与 `gh` 是 ship 的前置依赖。

## 2. WorkBuddy 平台能力盘点（与适配相关）

| 能力域 | 现状 | 对适配的意义 |
|---|---|---|
| Skill 机制 | 用户级 `~/.workbuddy/skills/<name>/SKILL.md`、项目级 `{workspace}/.workbuddy/skills/`；frontmatter 含 `name`、`description`（中英）、`version`、`display_name`、`visibility`、`allowed-tools`；可带 `references/`、脚本；通过 Skill 工具或 `/name` 触发，按 description 路由 | 可直接承载 skill 形态；无需安装器即可「装好即用」 |
| 子代理 | `Agent` 工具：`general-purpose` 及内置专职类型；独立上下文；同一消息可并行发起多个；支持后台与 resume；无「用户自定义 agent 定义文件」机制 | 能实现「新鲜上下文 + 并行 wave + 角色分工」；但 33 个专职 agent 需改写为 skill 内的角色 prompt 模板，用 general-purpose 子代理承载 |
| 用户交互 | `AskUserQuestion`：1～4 问、每题 2～4 选项、可多选、自动附 Other 自由输入 | 等价于原版 `AskUserQuestion` 面；原版 `--text` 纯文本模式可作为降级 |
| 工具面 | 文件读写编辑、Glob/Grep、Bash/PowerShell、WebFetch/WebSearch、ToolSearch、任务管理、present_files、show_widget | 覆盖原版 Read/Write/Edit/Bash/Grep/Glob/Web 工具面 |
| 持久化 | 文件系统；工作区日志 `.workbuddy/memory/YYYY-MM-DD.md`；云端 MemoryUpdate/MemoryRecall；项目指令 MEMORY.md | `.planning/` 文件状态可完整保留；另有平台级记忆，但**不替代** `.planning/` 作为权威状态 |
| 自动化 | `automation_update`（一次性/周期 rrule） | 可做原版没有的定时自动跑流程，但属核心循环之外的可选扩展 |
| 扩展与分发 | 插件（技能 + 连接器 MCP + CLI，`.codebuddy-plugin/plugin.json`）；连接器（github 已连）；`search_and_install_skills` 安装技能 | 分发可走「单个 skill 目录」或「插件」；没有 agent 定义、没有自定义命令命名空namespace |
| 宿主 hooks / statusline | 对 skill 作者不开放（宿主有 hook 机制但无法由 skill 注册）；无 token 余量监控 | 原版 statusline / context-monitor / 各类 guard 钩子**不可移植**，只能以流程纪律 + 门禁检查表替代 |
| 运行环境 | Windows + Git Bash；Node v22.23.4、Python 3.13.14、git 2.55.0 可用 | 轻量 CLI 脚本可行（零依赖 Node 或 Python 单文件）；git 可做 ship 的替身 |

## 3. 三方对照表

图例：✅ 已具备 / ⚠️ 部分具备（需改写或降级）/ ❌ 缺失

| 维度 | GSD Core 原版 | gsd-lite（现状） | WorkBuddy 平台 | 适配结论 |
|---|---|---|---|---|
| 核心循环 | Discuss → (UI) → Plan → Execute → Verify → Ship（+里程碑） | 初始化 → Discuss → Plan → Execute → Verify（四步） | 无内置概念，由 skill 定义 | 保留四步对齐核心循环；Ship 设计为可选轻装版（git 提交 / github PR），不强制 |
| 入口与命令 | 66 具体 skill + 6 命名空间路由；`/gsd-new-project`、`/gsd-onboard` | 单个 skill 触发，初始化会话里 2～3 问 | skill 目录 + `/name` 触发；无多命令命名空间 | 一个 skill 承担全流程，内部用「路由表」分流动作（初始化/下一阶段/恢复），不迁就 66 个 skill |
| 产物完备度 | PROJECT/REQUIREMENTS/ROADMAP/STATE/config + CONTEXT/RESEARCH/PLAN(+VALIDATION)/SUMMARY/VERIFICATION/UAT | 根四件套 + CONTEXT/PLAN/SUMMARY/UAT | 文件系统可写任意结构 | 补齐 RESEARCH（轻量）与 VERIFICATION；`config.json` 用可选默认值；模板全部落 `.planning/` 风格并带模板文件 |
| 子代理与上下文 | 33 个专职 agent；fresh 200k；wave 并行；模型解析；上下文余量监控 | 「满足 ≥2 条规则才开子代理」，只用 general-purpose | Agent 工具：并行/后台/独立上下文，无自定义 agent 文件 | skill 内置 4 个角色 prompt 模板（researcher/planner/executor/verifier），子代理一律 general-purpose + 自包含 prompt；并行规则沿用 gsd-lite 的判断并借鉴原版 wave 分组 |
| 状态管理 | STATE.md 正文为权威 + `gsd-tools state.*` 加锁写；disk-strict 完成判定 | STATE.md 手改，无校验 | 无边；可写脚本 | 轻量 CLI（可选）做 `init` 结构校验、STATE 关键字段检查、下一步推导；无脚本时降级为 skill 纪律检查 |
| 用户交互 | AskUserQuestion + `--auto/--batch/--text/--assumptions` 等开关 | AskUserQuestion，一次 1～2 条验收 | AskUserQuestion 完全等价 | 收敛为默认交互提问 + 「自动模式」约定（能自决的不问）；不实现 flag 面 |
| 质量门禁 | plan-checker 三循环、需求/决策覆盖门禁、TDD、安全审计、包合法性、broken-windows 账本 | 仅 UAT 逐条验收 | 无 | 核心循环版只保留：计划自检清单（对应 plan-checker 的精简）+ UAT 逐条验收；其余列入「不做的范围」 |
| 安装与分发 | npx 安装器按 runtime 转换 11 家；manifest 清单；hooks 注册 | 直接放用户级 skills 目录 | 用户级 / 项目级 skill 目录即安装；插件可打包分发；无 hooks | 本版做成「独立 skill 目录」直接可用：源码在项目仓库 `skill/` 下，安装=复制到 `~/.workbuddy/skills/gsd/`；日后可再用插件打包分享 |
| 跨 runtime 抽象 | 5 个抽象点 + 安装期转换 | 无 | 平台本身就是 runtime，无需多 runtime 转换；WorkBuddy 本身已跨会话/跨端 | **不移植安装器**；借鉴其「薄编排 + 角色模板 + 显式门禁」的分层，把「runtime 差异」收敛为「WorkBuddy 工具映射表」（见 §4.2） |
| 上下文保护 | statusline + PostToolUse/SessionStart 等 hooks | 无 | 无对等 hook | 用流程纪律替代：子代理自包含 prompt、主会话只做编排与汇总、产物落盘（Read 而不是靠长对话记忆） |
| 自动化 | `/gsd-autonomous`、`--chain` | 无 | `automation_update` 定时/一次性 | 不属于核心循环，标为「不做」；可在后续阶段作为扩展提案 |
| 里程碑/审计 | complete-milestone、audit-uat、health、forensics 等 | 无 | 无 | 核心循环不对齐；Roadmap 里保留最小「阶段归档」说明即可 |

## 4. 适配形态建议（DECIDE-01）

### 4.1 三个候选形态

| 方案 | 内容 | 优点 | 缺点 |
|---|---|---|---|
| A. 单个 Skill 完整版 | 新建 `~/.workbuddy/skills/gsd/`：薄 `SKILL.md` + `references/*.md` + `templates/*.md`，无脚本 | 安装即用、零依赖、和 gsd-lite 同构、最容易验证 | 状态校验/下一步推导全靠模型自觉，结构化校验能力弱 |
| B. Skill + 轻量脚本 | 在 A 基础上加 `scripts/gsd.mjs`（零依赖 Node 单文件）：`init` 校验 `.planning/` 结构、`state` 读/校验 STATE、`next` 推导下一步、`check` 列验收项 | 把原版 `gsd-tools` 的确定性部分拿回来；Node 22 已在机器上 | 脚本要自己维护并测；子代理调用脚本要写清路径 |
| C. 文档规范 + 模板 | 不做 skill，只出一套 Markdown 规范和模板文件 | 最轻 | 不能「开箱触发」，每步要人工照抄 |

### 4.2 推荐：B（Skill + 轻量脚本，先 A 后 B 渐进）
理由：
1. 独立新建 skill 保留 gsd-lite 已定；与 gsd-lite 同构的目录最容易验证，也不破坏现有使用。
2. 核心循环的对齐点不在「命令多」，而在**薄编排器 + 新鲜上下文子代理 + 落盘产物 + 有门禁的验收**——这四件事 WorkBuddy 都能做；平台缺的是 hooks/statusline（不可移植，用纪律替代）和确定性状态命令（可用一个小脚本补上）。
3. 脚本只做确定性、低风险的事（结构/字段校验、下一步推导、模板拷贝），不碰网络、不装依赖；无脚本时流程也能走（降级为人工检查），不会把 skill 卡死。
4. 暂不做插件：插件不增加可用的 agent/hooks 面，只是分发形态；单 skill 足够本阶段验证，之后要分享再包插件即可。

### 4.3 建议的 skill 结构（Phase 02 落地参考）
```
skill/gsd/                       # 源码在本仓库，安装时复制到 ~/.workbuddy/skills/gsd/
  SKILL.md                       # 薄编排：触发条件、五步总览、路由表、不做什么
  references/
    loop.md                      # 每步的输入/产出/门禁/失败回退
    subagents.md                 # 4 个角色 prompt 模板 + 何时开子代理/并行规则
    state-and-files.md           # .planning/ 文件结构与 STATE 字段约定
    recovery.md                  # 暂停/继续/换会话恢复、常见故障
  templates/                     # PROJECT / REQUIREMENTS / ROADMAP / STATE / CONTEXT / PLAN / SUMMARY / UAT / RESEARCH / VERIFICATION
  scripts/gsd.mjs                # 可选：init-check / state-check / next
```
与 gsd-lite 的差异定位：gsd-lite 保留不动（轻量四步、纯 skill 无脚本）；新 skill 是完整版核心循环（含 RESEARCH/VERIFICATION、角色化子代理、可选 Ship、结构校验），两者可并存，由用户显式触发区分。

### 4.4 明确不移植（本版范围外）
- 66 个命令 / 6 个命名空间 meta-skill、`--auto/--batch/--chain` 等完整 flag 面
- hooks / statusline / 上下文余量监控 / 各类 guard
- 安装器与多 runtime 转换（WorkBuddy 本身即 runtime）
- 里程碑审计、forensics、健康诊断、安全门禁、包合法性检查、broken-windows 账本、worktree/workspace、跨 AI 评审收敛

## 5. 建议的 Phase 02 范围（待确认）

1. **任务 1**：落地 `skill/gsd/` 骨架：`SKILL.md`（frontmatter + 路由 + 纪律）+ `references/loop.md`、`subagents.md`、`state-and-files.md`、`recovery.md`
2. **任务 2**：落地 `templates/` 全套模板（与原版 + gsd-lite 对齐并精简）
3. **任务 3**：落地 `scripts/gsd.mjs`（零依赖，`init-check` / `state-check` / `next`；带 `--help` 与退出码说明）
4. **任务 4**：安装到 `~/.workbuddy/skills/gsd/` 并做冒烟检查（skill 可被识别、脚本可跑）

Phase 03 仍按原路线图：在样例项目上跑通 discuss → plan → execute → verify 完整循环验证 + 文档。

## 6. 待用户确认项

1. 形态建议采纳 B（Skill + 轻量脚本）还是 A（纯 Skill）？
2. 新 skill 名称：建议 `gsd`（与 gsd-lite 区分），备选 `gsd-workbuddy`
3. 源文件放本仓库 `skill/gsd/`、安装时复制到 `~/.workbuddy/skills/gsd/`，是否同意？
4. 可选 Ship 步骤是否纳入核心循环（默认：作为可选，不强制）？
