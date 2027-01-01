# 全流程对话案例（TUTORIAL）

这是 `gsd-standard` 档的完整对话记录（节选），用虚构示例项目示范**两个完整的阶段循环**：初始化 → 阶段 01 → 阶段 02（含换会话恢复与一次验收不通过）→ done。真实会话中助手输出更长，这里只留关键节拍。看完你应该知道：真用 gsd-standard 时每一轮会发生什么、自己要回答什么、磁盘上会多出什么文件。

**示例项目 mtime-check**：一个 Node 命令行小工具，扫描目录里 mtime 比指定时间新的文件并输出清单。简单到能看懂，又不至于无聊。

## 目录

- [第 0 幕：初始化](#第-0-幕初始化)
- [第一阶段循环：核心扫描](#第一阶段循环核心扫描)
- [第二阶段循环：过滤与输出格式](#第二阶段循环过滤与输出格式)
- [尾声：全流程结束](#尾声全流程结束)

---

## 第 0 幕：初始化

项目根是空目录，只有一句需求。

**用户：** gsd-standard，帮我做个 mtime-check：扫描目录里 mtime 比指定时间新的文件，输出清单。

> **助手**：先读了项目现状：空目录，只有这条需求，没有已有代码可查。有 2 个决策会真正影响路线图，逐个问。

```
AskUserQuestion #1
  header: 交付范围
  question: 这个工具以什么形态交付？
  options: 单文件脚本（推荐） / npm 包
  → 用户：单文件脚本

AskUserQuestion #2
  header: Node 版本
  question: 最低支持哪个 Node 版本？
  options: 18+（推荐，用内置模块即可） / 22+
  → 用户：18+
```

> **助手**：按决策写好 `.planning/` 根四件套（`PROJECT.md` / `REQUIREMENTS.md` / `ROADMAP.md` / `STATE.md`）。路线图如下，确认后开始阶段 01。

| 阶段 | 名称 | 目标 | 状态 |
|---|---|---|---|
| 01 | 核心扫描 | 递归扫描目录，列出 mtime 比指定时间新的文件 | 进行中 |
| 02 | 过滤与输出格式 | 支持排除目录与 text / json 两种输出格式 | 待做 |

**用户：** 可以，就这么做。

> **助手**：跑 `node ~/.workbuddy/skills/gsd-standard/scripts/gsd.mjs init-check --root .` 通过。进入阶段 01 discuss。

此刻磁盘文件树：

```
mtime-check/
  .planning/
    PROJECT.md  REQUIREMENTS.md  ROADMAP.md  STATE.md   ← 根四件套
```

STATE 变化：

| 时点 | 当前阶段 | 当前步骤 |
|---|---|---|
| 初始化完成 | 01 | discuss |

---

## 第一阶段循环：核心扫描

### discuss

> **助手**：读 ROADMAP / STATE / PROJECT 后，只剩 1 个影响实现的决策：递归 or 仅顶层？

```
AskUserQuestion
  header: 扫描方式
  question: 目录要递归扫描还是只扫顶层？
  options: 递归（推荐） / 仅顶层
  → 用户：递归
```

> **助手**：已写 `phases/01-core-scan/01-CONTEXT.md`（决策 + 理由 + 约束 + 非目标），STATE 步骤 → plan。

### plan

> **助手**：派 Planner 子代理产出 `01-01-PLAN.md`：

| 任务 | 内容 | 依赖 | 文件 | 验收 |
|---|---|---|---|---|
| 1 | 扫描核心：递归取目录下 mtime > 指定时间的文件 | 无 | `mtime-check.js` | 造 3 新 2 旧文件，扫描只列新的 3 个 |
| 2 | CLI 参数与清单输出：`--newer <时间>` + 目录参数 | 任务 1 | `mtime-check.js` | `node mtime-check.js . --newer 2027-01-01` 输出 3 行清单 |

> **助手**：执行方式：2 个任务串行依赖，派 Executor × 2。6 条计划自检全部通过（覆盖 / 可验收 / 依赖 / 不越界 / 粒度 / 执行方式）。STATE 步骤 → execute。

### execute

> **助手**：按依赖顺序派 Executor。改动文件：`mtime-check.js`（新增）。任务 1、2 各自按 PLAN 的验收方式实测通过。写 `01-01-SUMMARY.md`（完成时间 / 改动文件 / 子代理 / 结果 / 无遗留）。STATE 步骤 → verify。

### verify

> **助手**：派 Verifier 子代理（只读、干净上下文）产出 `01-VERIFICATION.md` 核查表：

| 核查项 | 类型 | 方式 | 结果 | 证据 |
|---|---|---|---|---|
| 递归扫描只列新文件 | 验收标准 | auto | pass | 3 新 2 旧文件，扫描输出恰好 3 个 |
| 决策「递归」落到代码 | CONTEXT 决策 | auto | pass | `mtime-check.js` 递归遍历 |
| REQ-CORE-01 交付 | 需求 | auto | pass | `node mtime-check.js . --newer 2027-01-01` 3 行清单 |

> **助手**：自检全 pass。用户验收，逐条问（1 问 = 1 条，一次最多 2 条）：

```
AskUserQuestion #1
  header: 扫描结果
  question: 新文件能全扫出来，`node mtime-check.js . --newer 2027-01-01` 列出 3 个文件。通过吗？
  options: 通过 / 不通过
  → 用户：通过

AskUserQuestion #2
  header: 旧文件过滤
  question: 旧文件没被误报，结果里没有 2027-01-01 之前修改的文件。通过吗？
  options: 通过 / 不通过
  → 用户：通过
```

> **助手**：全过。写 `01-UAT.md`（每条一行）；ROADMAP 阶段 01 → 完成；REQUIREMENTS 中 REQ-CORE-01 → 完成；STATE：当前阶段 02、步骤 discuss。

本阶段结束时磁盘文件树：

```
mtime-check/
  mtime-check.js
  .planning/
    PROJECT.md  REQUIREMENTS.md  ROADMAP.md  STATE.md
    phases/01-core-scan/
      01-CONTEXT.md
      01-01-PLAN.md
      01-01-SUMMARY.md
      01-VERIFICATION.md
      01-UAT.md
```

---

## 第二阶段循环：过滤与输出格式

### 换会话恢复

隔天新开会话，只说「继续」。

**用户：** 用 gsd-standard 继续。

> **助手**（新会话）：读 `STATE.md` → `ROADMAP.md` → 阶段 01 产物。跑脚本核对：

```bash
node ~/.workbuddy/skills/gsd-standard/scripts/gsd.mjs state-check --root .   # 通过
node ~/.workbuddy/skills/gsd-standard/scripts/gsd.mjs next --root .          # 阶段 02，步骤 discuss
```

> **助手**：磁盘与 STATE 一致，不依赖聊天记录，从阶段 02 discuss 接着做。

### discuss

> **助手**：1 个实现决策：目录过滤怎么做？

```
AskUserQuestion
  header: 过滤规则
  question: 排除目录用什么规则？
  options: --exclude 目录名，可多次（推荐） / 支持 glob 模式 / 不做过滤
  → 用户：--exclude 目录名，可多次
```

> **助手**：写 `02-filters-and-format/02-CONTEXT.md`，STATE 步骤 → plan。

### plan

> **助手**：派 Planner 子代理产出 `02-01-PLAN.md`，YAML 头（可选元信息块，`gsd-full` 模板自带，旧 PLAN 无头也兼容）：

```yaml
---
phase: 02
plan_no: 01
waves: 1
depends: 无
files: mtime-check.js, README.md
requirements: FLT-01, FMT-01
must_haves: node mtime-check.js . --newer 2027-01-01 --exclude node_modules --format json 输出合法 JSON
---
```

| 任务 | 内容 | 依赖 | 文件 | 验收 |
|---|---|---|---|---|
| 1 | 目录过滤：`--exclude <目录>` 可多次 | 无 | `mtime-check.js` | 排除 node_modules 后不再列出其中文件 |
| 2 | 输出格式：`--format text / json` | 无 | `mtime-check.js`、`README.md` | `--format json` 输出合法 JSON，含 mtime / size / path 字段 |

> **助手**：2 个任务互不依赖、同一波（waves: 1）。6 条自检通过，STATE 步骤 → execute。

### execute

> **助手**：按 PLAN 执行方式，2 个任务互不依赖、文件范围不重叠，把 2 个 Executor 放在**同一条消息**里并行派出（standard 档按依赖与执行方式可选并行派发，无 `wave_parallel` 门禁；wave 分层与 `wave_parallel` 开关属 `gsd-full`，也可按依赖顺序逐任务派 Executor）；两边完成后主会话汇总改动、写 `02-01-SUMMARY.md`，STATE 步骤 → verify。改动文件：`mtime-check.js`、`README.md`。

### verify

> **助手**：派 Verifier 子代理产出 `02-VERIFICATION.md`，发现 1 个问题：

| 核查项 | 类型 | 方式 | 结果 | 证据 |
|---|---|---|---|---|
| 排除目录生效 | 需求 FLT-01 | auto | pass | `--exclude node_modules` 后不再列出其中文件 |
| JSON 输出格式 | 需求 FMT-01 | auto | fail | `--format json` 时间字段名是 time，不是约定的 mtime |

> **助手**：有 fail → 不口头带过，按三步闭环修（full 档规范；standard 档为回 Plan / Execute 建修复任务并重验）：① 派诊断型 Executor 只读定位根因，结论记入 `02-VERIFICATION.md` 对应项「证据」列 → ② 回 Plan 写 gap-closure 修复计划（只含缺口任务）→ ③ execute 只跑缺口任务，不动已 pass 部分。UAT 先问已通过的部分，fail 项如实问：

```
AskUserQuestion #1
  header: 目录过滤
  question: 加了 --exclude node_modules 后，结果里不再有 node_modules 的文件。通过吗？
  options: 通过 / 不通过
  → 用户：通过

AskUserQuestion #2
  header: JSON 输出
  question: JSON 输出和预期不一致，时间字段名是 time 不是 mtime。通过吗？
  options: 通过 / 不通过
  → 用户：不通过
```

> **助手**：记录问题 → 三步闭环：① 诊断 Executor 定根因 → ② 写 gap-closure 修复计划：`02-01-PLAN.md` 加修复任务 3（时间字段名改回 mtime，只含缺口）→ ③ 只跑该缺口任务，派 Executor 执行修复 → 重验。Verifier 重跑该项 → pass；UAT 该条重新问：

```
AskUserQuestion
  header: JSON 输出
  question: 修复后时间字段改成了 mtime，输出是合法 JSON。通过吗？
  options: 通过 / 不通过
  → 用户：通过
```

> **助手**：全过。写 `02-UAT.md`（不通过的记录保留不删改，备注「重验通过」）；ROADMAP 阶段 02 → 完成；REQUIREMENTS 的 FLT-01 / FMT-01 → 完成。**第二次循环结束**：无下一阶段，STATE 当前阶段 `—`、步骤 `done`。

ROADMAP 最终状态：

| 阶段 | 名称 | 状态 |
|---|---|---|
| 01 | 核心扫描 | 完成 |
| 02 | 过滤与输出格式 | 完成 |

STATE 最终状态：

| 字段 | 值 |
|---|---|
| 当前阶段 | — |
| 当前步骤 | done |
| 已完成 | 阶段 01、阶段 02 全部四步 + 验收 |

若要继续做新方向，开新里程碑即可（见 [USAGE §换档与升级](USAGE.md#换档与升级)）。

---

## 尾声：全流程结束

```
mtime-check/
  mtime-check.js
  README.md
  .planning/
    PROJECT.md  REQUIREMENTS.md  ROADMAP.md  STATE.md
    phases/01-core-scan/
      01-CONTEXT.md  01-01-PLAN.md  01-01-SUMMARY.md
      01-VERIFICATION.md  01-UAT.md
    phases/02-filters-and-format/
      02-CONTEXT.md  02-01-PLAN.md  02-01-SUMMARY.md
      02-VERIFICATION.md  02-UAT.md
```

接下来读什么：

- 卡住了 / 会话断了 → [USAGE §恢复与换会话](USAGE.md#恢复与换会话)
- 想加质量门禁（RESEARCH 门禁、PlanChecker 复核、里程碑收尾）→ 换 `gsd-full`，见 [USAGE §换档与升级](USAGE.md#换档与升级)
- `init-check` / `state-check` / `next` 命令细节 → [USAGE §校验脚本](USAGE.md#校验脚本)
