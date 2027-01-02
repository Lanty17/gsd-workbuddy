# 更新日志

格式参考 Keep a Changelog；版本号遵循语义化版本。

## 1.1.3 — 2027-01-02

### 新增
- `gsd-standard` / `gsd-full` 子代理卡住防护（STALL-01）：
  - 子代理命令守则（防卡住）：命令显式超时（`timeout` 参数，建议单条 ≤180000ms、默认 120000ms），不无限等；不得用 `run_in_background: true` 起普通验证命令后再 `TaskOutput block: true` 长等（界面会停在「正在确认 `<task_id>` 的状态」）；只有服务 / 常驻进程才后台，用 `TaskOutput block: false` 短轮询（单次 ≤30 秒）且有界后停掉（`TaskStop` 或按 `task_id` 终止）；命令超时、进程挂住、后台任务不返回 → 立刻停止（杀进程 / `TaskStop`），写进输出的「问题」并附最后一条命令与最后输出；不重试空等、不改超时再来一轮
  - 卡住判定与处置（主会话）：子代理 ≥3 分钟无新进展（无新文件改动 / 新输出）或界面停在「正在确认 `<task_id>` 的状态」→ 按卡住处理：① 看最后一条动作定位卡在哪条命令 ② 停掉后台任务（`TaskStop` 或按 `task_id` 终止）③ 收窄任务重派（同一卡住任务重派 ≤1 次）或主会话接手 ④ 记入 `SUMMARY` / `STATE`
  - 落点：两档 `SKILL.md` 执行纪律「子代理防卡」1 条；`references/subagents.md` 两小节 + 非模板交叉引述；`references/loop.md` §3 与失败回退表；`references/recovery.md` 新故障行；4（full 6）个角色 prompt 模板正文不改；`gsd-min` 规则不改
- `tests/smoke.mjs` 新增组 10（standard / full 正断言 + `gsd-min` 负断言）+ 组 2 版本断言 → `1.1.3`

### 文档
- 两档 README 新增「子代理防卡」小节；`docs/USAGE.md` 新增「子代理防卡（standard / full）」与故障速查行；根 `README.md` 补引用句

### 变更
- 三档版本号统一 `1.1.3`；根 README 中英版本号、两档 README 变更记录同步

### 升级
- 重跑 `node scripts/install.mjs --profile all`（覆盖安装后新开会话生效）；回归 `node tests/smoke.mjs` 564/564 通过、`node skill/gsd-full/scripts/gsd.mjs audit --root .` exit 0 无 stale

## 1.1.2 — 2027-01-02

### 新增
- `gsd-standard` 并行提速（平衡）（SPEED-01）：只在真省墙钟且文件不重叠时并行，不为并行硬拆、不新增用户往返；不改 `gsd-min` / `gsd-full`，不改 UAT 粒度与轮次上限（仍 1 问 = 1 条、一次 ≤2 条）
  - 拆细整波并发：按「文件不重叠」拆细（单任务 ≤3 文件），依赖排成 ≤3 波；同一依赖层同一消息一次全部发出（整波并发），并行派发数 2~4 个；同文件 / 强耦合 / 需连续上下文调试保持串行；整波发出后主会话可并行做上一波收尾
  - 自检并行：核查维度 ≥2 或验收项 ≥3 时按维度（验收标准 / CONTEXT 决策 / REQUIREMENTS 覆盖）拆 2~3 个并行只读 Verifier，同一条消息一次派发，主会话合并去重写一份 `XX-VERIFICATION.md`；单一维度小阶段仍派 1 个 Verifier
  - 调研前置：阶段有外部未知时，进 discuss 先并行派 Researcher（可 `run_in_background: true`），与用户答决策同时进行；无未知不派
- `tests/smoke.mjs` 新增组 9：断言 standard 三处规则含并行提速关键词，并断言 min / full 的 `SKILL.md` 不含新口径标记

### 文档
- `skill/gsd-standard/README.md`、`docs/USAGE.md`（standard 段）、根 `README.md` 同步 standard 并行提速（平衡）说明

## 1.1.1 — 2027-01-02

### 变更
- 三档版本号统一 1.1.1

### 修复
- 显式 @skill 触发链：三档 SKILL.md 的 `description` / `description_zh` / `description_en` 补「显式 @ / 点选本技能时必须先调用 `Skill` 工具加载并走本流程」口径
- 三档 SKILL.md 新增「显式触发硬规则」：显式触发时第一步先调用 `Skill` 工具加载，再跑状态检测并按流程落盘（不得用 `Read` 读 SKILL.md 代替、不得只凭旧上下文回答）
- 三档 SKILL.md 的 `done` 路由改为：纯状态查询直接总结；用户提新需求 / 新问题 → 视作新阶段（建阶段目录、ROADMAP 加行、REQUIREMENTS 补条目、STATE 置 `discuss` 并落盘），再进 discuss
- `tests/smoke.mjs` 新增显式触发口径与 `done` 路由回归断言；`gsd-min` 行数上限由 160–220 放宽为 160–230；新增组 8 循环连续性断言
- 三档 SKILL.md 新增「连续跑完一个循环」纪律：discuss → plan → execute → verify 一路跑到底，不在步骤之间停下问「要不要继续」；只在门禁要用户拍板时用 `AskUserQuestion` 提问，UAT 全过并更新 ROADMAP / STATE 才收尾
- full 档 `gsd.mjs` 的 `--version` 等号与空格写法统一接受 `X.Y` / `X.Y.Z`（共享 `VERSION_RE`），`--help` 与报错文案同步；SKILL.md / `state-and-files.md` / README 补 `--version <X.Y|X.Y.Z>` 与 `--allow-open-items` 说明

### 文档
- 根 README、docs/USAGE.md、gsd-standard / gsd-full README 同步显式触发与 `done` 新阶段说明
- 根 README、docs/USAGE.md、gsd-standard / gsd-full README 同步「连续跑完一个循环」说明

## 1.1.0 — 2027-01-01
### 新增
- gsd-full 新增 `verify-fingerprint` 命令与 VERIFICATION 内容指纹；`audit` / `verify-collect` 接入 stale 重查（验收后文件变更报 stale）；`milestone-close --version` 版本化归档目录、哨兵目录排除、未决项审计
- verify 失败自动诊断闭环：诊断 Executor → gap-closure PLAN → 只跑缺口（审计 #3，GAP-05）；UAT 断点续问（审计 #7 部分，GAP-05）；execute 断点恢复（SUMMARY 存在即跳过 + safe-resume 三选项门，审计 #4，GAP-06）；recovery 新增阶段作废流程（非破坏性，审计 #7，GAP-09）
- PLAN 模板新增 YAML 元信息头（phase / plan_no / waves / depends / files / requirements / must_haves）；VALIDATION 模板新增「测试映射」小节（审计 #6，GAP-08）
### 变更
- 三档版本号统一 1.1.0
- `milestone-close` 未决项非空时默认拦截（`--allow-open-items` 放行）
- 已完成阶段重 plan 拦截：`next` 输出 warning，放行须用户明示 + STATE 留痕（审计 #5，GAP-07）
### 修复
- gsd-standard ship 步骤移除不存在的「阶段归档」表述
- loop.md / subagents.md VALIDATION 结构描述与模板「测试映射」同步
### 移除
- 仓库不再跟踪 `.planning/`（本项目开发记录）与 `examples/sample`（样例项目）：不入库、本地保留，相关测试改用临时 fixture

## 1.0.2 — 2027-01-01
### 变更
- 内置 caveman 文风（三档默认、不依赖外部 skill）：先给结论、一句一义、payload 逐字照抄，面向用户的提问与汇报默认短直白话；standard/full 规范见 `references/caveman.md`，min 内嵌精简版；不改 UAT 粒度与 `.planning/` 产物格式，详见 `docs/USAGE.md` §10
- 三档版本号统一 1.0.2；standard / full 文件数分别 18 / 24

## 1.0.1 — 2027-01-01
### 修复
- 归档后一致性校验：`audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next` 同时扫描 `.planning/phases/` 与 `.planning/archive/*/`，`milestone-close --archive` 后仍可 exit 0
- `verify-collect` 读取 `config.uat_mode`：`all` 时列出全部核查项
- `milestone-close` 读取 `config.archive_on_milestone_close`：`true` 时等价 `--archive`
- min → full 兼容：已完成阶段缺 `XX-VERIFICATION.md` 降为 warning（由 `XX-UAT.md` 兜底），不再阻断 `audit`
### 文档
- 同步 `config.md` 示例与 JSON 字段、`components.md` 条数与索引、`loop.md` / `recovery.md` / `state-and-files.md` 的归档与 config 口径、`MILESTONES.md` 模板格式、`docs/USAGE.md`
### 变更
- 三档版本号统一 1.0.1

## 1.0.0 — 2027-01-01
### 新增
- 三档独立 skill：gsd-min（单文件 219 行，无脚本）/ gsd-standard（17 文件，3 命令）/ gsd-full（23 文件，9 命令 + 9 config 键 + 里程碑归档 + 6 子代理角色）
- WorkBuddy 全组件适配矩阵（16 类：用 7 / 降级 3 / 不用 6）
- scripts/install.mjs（按档/全装、--dry-run、--cleanup-legacy）与 tests/smoke.mjs（7 组 139 项）
- docs/COMPONENTS.md；docs/USAGE.md 重写为三档手册
### 变更
- 原 skill `gsd` 更名为 `gsd-standard`（用户只说「gsd」默认走标准档）；旧安装目录用 --cleanup-legacy 清理
- 版本号统一为 1.0.0
## 0.2.0 — 2027-01-01
- 子代理默认开（PLAN 执行方式必填、verify 默认派 Verifier、例外留痕、自检 6 条）
- UAT 硬粒度：1 问 = 1 条验收项、一次最多 2 条、禁止合并问句
- 脚本 next 提示文案同步
## 0.1.0 — 2026-12-31
- 初版：核心循环（初始化 → discuss → plan → execute → verify，可选 ship）+ 4 角色 prompt 模板 + 三命令脚本（init-check / state-check / next）+ 10 模板
