# gsd-standard —— GSD 标准工作流（WorkBuddy 适配标准版）

本目录是 skill 源码。**安装** = 整个目录复制到用户级 skills 目录：

```bash
# Windows（Git Bash）
cp -r skill/gsd-standard ~/.workbuddy/skills/gsd-standard
# 或 PowerShell
Copy-Item -Recurse skill\gsd-standard "$env:USERPROFILE\.workbuddy\skills\gsd-standard"
```

安装后新开一个会话，即可通过 skill 名 `gsd-standard` 触发（用户只说「gsd」或「按 GSD 流程」时默认用本档；另有 `gsd-min` / `gsd-full` 两档，明确说出档名时才用对应档；普通问答和日常编码任务不要调用）。显式 @skill 或点选本技能后，助手第一步先调用 `Skill` 工具加载本技能再按流程执行；`done` 状态下提新需求 / 新问题视作新阶段，进 discuss 并落盘。一个阶段循环内（discuss → plan → execute → verify）一路跑到底，不在步骤之间停下问「要不要继续」；只在门禁要用户拍板时用 `AskUserQuestion` 提问。

## 目录

```
SKILL.md                  薄编排入口（流程路由 + 纪律）
references/loop.md        每步的输入/产出/门禁/失败回退 + Ship 指引
references/subagents.md   子代理规则 + 4 个角色 prompt 模板
references/state-and-files.md  .planning 结构与字段约定 + 脚本用法
references/recovery.md    暂停/继续/换会话/故障处理
references/caveman.md     内置 caveman 文风规范（默认启用、无需外部 skill）
templates/                10 个产物模板
scripts/gsd.mjs           零依赖校验脚本（init-check / state-check / next）
```

## 校验脚本

```bash
node <skill目录>/scripts/gsd.mjs --help
node <skill目录>/scripts/gsd.mjs init-check  --root <项目根>
node <skill目录>/scripts/gsd.mjs state-check --root <项目根>
node <skill目录>/scripts/gsd.mjs next        --root <项目根> --json
```

退出码：0 通过 / 1 校验发现问题 / 2 用法或环境错误。需要 Node 18+，无第三方依赖。

## 与另外两档的关系

三档共用同一套 `.planning/` 产物约定，可按项目需要换档或升级：

- `gsd-min`：极简版，单文件、无脚本，只保留四步循环与逐条验收。
- `gsd-standard`（本档）：核心循环 + 子代理默认开 + UAT 逐条 + 校验脚本三命令。
- `gsd-full`：在标准版之上增加 RESEARCH / PlanChecker 复核 / wave 并行 / 覆盖感知验收 / 里程碑收尾等质量门禁。

## 并行提速（平衡）

只在真省墙钟且文件不重叠时并行，不为并行硬拆，不新增用户往返；不改 UAT 粒度与轮次上限（仍 1 问 = 1 条、一次 ≤2 条）。本档规则，`gsd-min` / `gsd-full` 不适用：

- **拆细整波并发**：按「文件不重叠」拆细，单任务 ≤3 文件；同一依赖层同一条消息一次全部发出（整波并发），并行派发数建议 2~4 个，依赖排成 ≤3 波；不为并行硬拆（同文件 / 强耦合 / 需连续上下文调试保持串行）；整波发出后主会话可并行做上一波收尾
- **自检并行**：核查维度 ≥2 或验收项 ≥3 时，按维度（验收标准 / CONTEXT 决策 / REQUIREMENTS 覆盖）拆 2~3 个并行只读 Verifier，同一条消息一次派发，主会话合并去重写一份 `XX-VERIFICATION.md`；单一维度小阶段仍派 1 个 Verifier
- **调研前置**：阶段有外部未知时，进 discuss 先并行派 Researcher（可 `run_in_background: true`），与用户答决策同时进行；无未知不派

## 子代理防卡

子代理命令守则 + 主会话卡住处置；本档与 `gsd-full` 适用，`gsd-min` 不适用：

- **子代理命令守则（防卡住）**：子代理跑命令必须显式超时（`timeout` 参数，建议单条 ≤180000ms、默认 120000ms），不无限等；不得用 `run_in_background: true` 起普通验证命令后再 `TaskOutput block: true` 长等（界面会停在「正在确认 `<task_id>` 的状态」）；只有服务 / 常驻进程才后台，用 `TaskOutput block: false` 短轮询（单次 ≤30 秒）且有界后停掉（`TaskStop` 或按 `task_id` 终止）；命令超时、进程挂住、后台任务不返回 → 立刻停止（杀进程 / `TaskStop`），写进输出的「问题」并附最后一条命令与最后输出；不重试空等、不改超时再来一轮
- **卡住判定与处置（主会话）**：子代理 ≥3 分钟无新进展（无新文件改动 / 新输出）或界面停在「正在确认 `<task_id>` 的状态」→ 按卡住处理：① 看最后一条动作定位卡在哪条命令 ② 停掉后台任务（`TaskStop` 或按 `task_id` 终止）③ 收窄任务重派（同一卡住任务重派 ≤1 次）或主会话接手 ④ 记入 `SUMMARY` / `STATE`

## 设计依据

调研与差异对照见项目仓库 `.planning/phases/01-research-and-decide/01-RESEARCH.md`（GSD Core × WorkBuddy 14 维度差异对照）。

## 变更记录

- **1.1.3**（2027-01-02）：新增「子代理防卡」——子代理命令守则（显式超时 / 禁后台长等 / 超时即上报）+ 主会话卡住判定与处置（停后台任务 → 收窄重派 ≤1 次或接手 → 记入 SUMMARY / STATE）；`gsd-min` 不适用；三档版本号统一 1.1.3。
- **1.1.2**（2027-01-02）：新增「并行提速（平衡）」规则——拆细整波并发 / 自检并行 / 调研前置；只为真省墙钟且文件不重叠时并行，不改 UAT 粒度与轮次上限（仍 1 问 = 1 条、一次 ≤2 条），`gsd-min` / `gsd-full` 不适用；三档版本号统一 1.1.2。
- **1.1.1**（2027-01-02）：补齐显式触发链（三档 SKILL.md 的 description 显式触发口径、「显式触发硬规则」、`done` 路由改为「新需求 / 新问题 → 新阶段 discuss 并落盘」）与「连续跑完一个循环」纪律；full 档 `--version` 等号 / 空格写法统一接受 `X.Y` / `X.Y.Z`，补齐 `--version` 与 `--allow-open-items` 文档；smoke 扩到 300 条断言；三档版本号统一 1.1.1。
- **1.1.0**（2027-01-01）：原版逐阶段对照审计的 8 条差距全部闭环——VERIFICATION 内容指纹与 stale 重查、版本化归档与未决项拦截、verify 失败诊断闭环、断点恢复与 UAT 断点续问、重 plan 拦截、PLAN YAML 头与 VALIDATION 测试映射、阶段作废流程；同步修正用户可见文档计数与命令漂移；三档版本号统一 1.1.0。
- **1.0.2**（2027-01-01）：内置 caveman 文风（三档默认、不依赖外部 skill）：先给结论、一句一义、payload 逐字照抄，面向用户的提问与汇报默认短直白话；standard/full 规范见 `references/caveman.md`，min 内嵌精简版；不改 UAT 粒度与 `.planning/` 产物格式；三档版本号统一 1.0.2，standard / full 文件数分别 18 / 24。
- **1.0.1**（2027-01-01）：版本号随三档统一（行为与文档未变）。
- **1.0.0**（2027-01-01）：更名 `gsd` → `gsd-standard`（目录、skill 名、触发词同步）；纳入三档体系（`gsd-min` / `gsd-standard` / `gsd-full`，用户只说「gsd」时默认本档）；`SKILL.md` 正文开头补三档体系说明；流程与脚本行为不变。
- **0.2.0**（2027-01-01）：按真实项目复盘收紧两处——① 子代理从「建议」改为「默认项 + 场景表」：`PLAN` 的「执行方式」必填判定与理由，verify 默认派 Verifier，例外须留痕（PLAN / SUMMARY / VERIFICATION），计划自检 5 → 6 条；② UAT 硬粒度：1 个问题 = 1 条验收项，一次最多 2 条、多条分轮，禁止合并成一句「是否通过」。
- **0.1.0**（2026-12-31）：初版（核心循环 + 4 角色 prompt 模板 + 校验三件套脚本）。
