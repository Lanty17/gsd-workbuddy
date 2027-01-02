# config.json（gsd-full 配置参考）

`.planning/config.json` 是 `gsd-full` 唯一的配置文件，**可选**。它只影响 full 的门禁强度（是否强制调研、是否派 PlanChecker、是否并行执行、UAT 问多少条），不影响 `.planning/` 的目录与产物约定，也不影响 `gsd-min` / `gsd-standard`（它们不读本文件）。

## 0. 原则：缺省即默认、缺省即启用

- **文件不存在 = 全部默认值**。不写 `config.json` 也能跑完整个流程，行为等同「按默认值配置」。
- **只写想改的键**：无需复制全部 9 键，未出现的键按默认值生效；文件只是「覆盖默认」的补丁。
- 「缺省即启用」：默认值优先让门禁生效（`plan_check: true`、`subagents: true`、`wave_parallel: true`、`research: "auto"`），需要放松时才显式写 `false` / `"off"`。
- 文件位置固定在项目根 `.planning/config.json`（与 `STATE.md` 同级），不要放到阶段目录。
- 文件必须是合法 JSON；读取失败按「类型/格式错」处理（见 §2）。

## 1. 9 个键的完整表

| 键 | 类型 | 默认 | 允许值 | 作用 |
|---|---|---|---|---|
| `research` | string | `"auto"` | `"auto"` / `"off"` | plan 前是否强制 RESEARCH 产物：`"auto"` = 必须派 Researcher 写 `XX-RESEARCH.md`；`"off"` = 不派，并在 PLAN 注明「调研已关闭」 |
| `plan_check` | boolean | `true` | `true` / `false` | 是否派 PlanChecker 复核 PLAN 并写 `XX-VALIDATION.md`；`false` 时须在 PLAN / SUMMARY 写明原因 |
| `plan_check_rounds` | integer | `2` | `0`–`5` 的整数 | PlanChecker 最多复核轮数（`0` = 只做 1 次检查，不回环）；用尽仍 fail → 停下列问题，不进 execute |
| `subagents` | boolean | `true` | `true` / `false` | 是否默认派子代理（Researcher / Planner / PlanChecker / Executor / Verifier / Auditor）；`false` = 主会话代做，并在 SUMMARY 写例外 |
| `wave_parallel` | boolean | `true` | `true` / `false` | execute 是否按依赖分层成 wave，同波 ≥2 个任务同消息并行派多个 Executor；`false` = 单线顺序执行 |
| `uat_mode` | string | `"coverage-aware"` | `"coverage-aware"` / `"all"` | UAT 问多少条：`"coverage-aware"` = 只把 `方式=human` 或 `结果!=pass` 的核查项交用户（`verify-collect` 输出）；`"all"` = 全部核查项都逐条问 |
| `commit` | string | `"suggest"` | `"suggest"` / `"never"` | `"suggest"` = 在 SUMMARY 给出 commit message 建议（只建议，不执行）；`"never"` = 连建议也不写；两种取值下都不擅自 `git commit` / `git push` |
| `archive_on_milestone_close` | boolean | `false` | `true` / `false` | `true` = `milestone-close` 自动归档（等价 `--archive`，把 `phases/*` 移到 `archive/milestone-<YYYY-MM-DD>/`）；`false` 时需显式传 `--archive` 或用户要求 |
| `ui_phase` | boolean | `false` | `true` / `false` | `true` = discuss 必须产出 `XX-UI-SPEC.md`；`false` = 仅当 CONTEXT 判定本阶段含界面 / 交互工作时才要求 |

说明：
- 互斥 / 组合效果：`plan_check: false` 时 `plan_check_rounds` 不生效；`subagents: false` 时 `wave_parallel` 不生效（无子代理可并行）；`uat_mode: "all"` 时 `verify-collect` 的筛选结果需按全部项展开。
- `commit` / `research` / `uat_mode` 之外的字段都是布尔或整数，不要写成字符串 `"true"` / `"2"`。

## 2. 校验规则

| 情况 | 级别 | 结果 |
|---|---|---|
| `.planning/` 目录不存在 | 环境错 | exit `2`（先 `init` 建 `.planning/`） |
| `.planning/config.json` 不存在 | info | exit `0`，提示「使用默认值」——不算问题 |
| 出现 9 键之外的键 | warning | 不失败（exit `0`），该键被忽略、其余键照常生效 → 向前兼容，旧版本写的新键不会把流程卡死 |
| 类型错（如 `subagents: "yes"`、`plan_check_rounds: "2"`） | problem | exit `1` |
| 枚举错（如 `research: "on"`、`uat_mode: "partial"`、`commit: "auto"`） | problem | exit `1` |
| 范围错（`plan_check_rounds` 为负数或 `> 5`、非整数） | problem | exit `1` |
| JSON 解析失败 / 顶层不是对象 | problem | exit `1` |

- problem 存在 → `config-check` / `init-check` exit `1`，此时不要把配置当默认值悄悄跑过去：先改 JSON 或删文件。
- 例外：`verify-collect` / `milestone-close` 遇到 config problem 时按默认值运行，并在「提醒」里写 `config.json 有校验问题，已按默认值处理（先运行 config-check）`，不因此 exit 1。
- 多个 problem 一次全列出，不「修一个报一个」。
- 未知键只进 warnings，不进 problems；但**不要靠删文件来表达「未知」**——未知键留着没关系。
- 校验通过后，后续步骤用「默认值 ⊕ 文件覆盖」合成最终生效值，并在需要时写入 SUMMARY / VALIDATION 的说明段（如 research off、plan_check false 的例外理由）。

## 3. `config-check` 用法与输出

```bash
node <skill目录>/scripts/gsd.mjs config-check [--root <项目根>] [--json]
```

- `--root`：项目根（含 `.planning/`），省略 = 当前工作目录。
- `--json`：结构化输出，顶层字段固定为 `command` / `root` / `planningDir` / `ok` / `fatal` / `problems` / `warnings` / `info` / `exitCode`；其中 `info` 含 `exists` / `path` / `config`（`config` 即「默认值 ⊕ 文件覆盖」后的生效配置）。
- 退出码：`0` 通过（含「文件缺失 = 默认值」与「仅有未知键 warning」）/ `1` 校验发现问题 / `2` 用法或环境错误（未知参数、找不到 `.planning/`）。

示例（文件缺失）：

```
$ node <skill目录>/scripts/gsd.mjs config-check --root .
[gsd config-check] 项目根：<项目根>
config.json：不存在（使用默认值）
结论：通过
生效配置：
  research = "auto"
  plan_check = true
  plan_check_rounds = 2
  subagents = true
  wave_parallel = true
  uat_mode = "coverage-aware"
  commit = "suggest"
  archive_on_milestone_close = false
  ui_phase = false
```

exit `0`。

示例（未知键 + 合法值，假设文件里写了 `research: "off"` 与 `telemetry`）：

```
$ node <skill目录>/scripts/gsd.mjs config-check
[gsd config-check] 项目根：<项目根>
config.json：<项目根>/.planning/config.json
结论：通过
提醒：
- config.json 未知键：telemetry（已忽略）
生效配置：
  research = "off"
  plan_check = true
  plan_check_rounds = 2
  subagents = true
  wave_parallel = true
  uat_mode = "coverage-aware"
  commit = "suggest"
  archive_on_milestone_close = false
  ui_phase = false
```

exit `0`。

示例（非法值）：

```
$ node <skill目录>/scripts/gsd.mjs config-check
[gsd config-check] 项目根：<项目根>
config.json：<项目根>/.planning/config.json
结论：未通过
问题：
- config.json 键 plan_check_rounds 应在 0–5 之间，实际是 9
- config.json 键 uat_mode 只能取 "coverage-aware" / "all"，实际是 "always"
生效配置：
  research = "auto"
  plan_check = true
  plan_check_rounds = 2
  subagents = true
  wave_parallel = true
  uat_mode = "coverage-aware"
  commit = "suggest"
  archive_on_milestone_close = false
  ui_phase = false
```

exit `1`。输出里「生效配置」始终是合并后的值：非法键不生效、按默认值显示（如上面的 `plan_check_rounds = 2`、`uat_mode = "coverage-aware"`）；但 `结论：未通过` 表明必须先改 JSON 或删文件，不要把「生效配置」当放行依据。

## 4. 与 `init-check` 的关系

- `init-check` 校验根四件套（PROJECT / REQUIREMENTS / ROADMAP / STATE）与 ROADMAP / REQUIREMENTS 表结构。
- **`config.json` 存在时，`init-check` 会一并校验 config**：把 config 的 problems 计入 `init-check` 自己的 problems（warnings 计入 warnings），因此 init 阶段只跑一条 `init-check` 就能发现配置写错，不必单跑 `config-check`。
- `config.json` 不存在时，`init-check` 不为它报错（缺省即默认）。
- init 之后任何一步改了 `config.json`，单独跑 `config-check` 即可；它在 9 个命令里是纯只读校验，不改文件。

## 5. 默认 JSON 示例（9 键默认值）

`templates/config.json` 即此内容，复制到 `.planning/config.json` 即为「显式写全默认值」。纯默认场景其实**不需要**这个文件。

```json
{
  "research": "auto",
  "plan_check": true,
  "plan_check_rounds": 2,
  "subagents": true,
  "wave_parallel": true,
  "uat_mode": "coverage-aware",
  "commit": "suggest",
  "archive_on_milestone_close": false,
  "ui_phase": false
}
```

## 6. 常见改法示例

- **关掉强制调研**（小改动、不需要查证）：

```json
{ "research": "off" }
```

  效果：plan 不派 Researcher、不要求 `XX-RESEARCH.md`，须在 PLAN 注明「调研已关闭」。其余 8 键仍为默认。

- **关掉子代理**（想全程主会话做，或环境不便派子代理）：

```json
{ "subagents": false, "wave_parallel": false }
```

  效果：所有角色由主会话代做，SUMMARY 记「例外：subagents=false」；`wave_parallel` 已无意义，可一并写 `false`（不写也不生效）。若只想关并行、保留其他角色：`{ "wave_parallel": false }`。

- **全量 UAT 模式**（每条核查项都要用户确认，包括 `auto` 且已 pass 的项）：

```json
{ "uat_mode": "all" }
```

  效果：`verify-collect` 不再只筛 `human` / 非 pass，而是列出全部核查项；仍遵守「1 问 = 1 条验收项、一次 ≤2 条」。

- **里程碑收尾默认归档**：

```json
{ "archive_on_milestone_close": true }
```

  效果：`milestone-close` 等价于带 `--archive`，把 `phases/*` 移到 `archive/milestone-<YYYY-MM-DD>/`。第一次用建议先 `--dry-run` 看要移动什么。

- **本里程碑含界面工作**：

```json
{ "ui_phase": true }
```

  效果：discuss 必须产出 `XX-UI-SPEC.md`；若只想个别阶段要，不写本键，改为在 CONTEXT 里判定「含界面 / 交互工作」即可。

- **不改流程、什么都不配**：不建 `config.json`，9 键默认值生效。
