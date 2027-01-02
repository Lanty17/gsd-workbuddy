# 状态与文件（state-and-files）

所有状态都在项目根 `.planning/`，纯文本（Markdown），人类可读、可入 git；换会话 / 换人都以它为准。

## 目录结构

```
.planning/
  PROJECT.md            项目目标、范围、约束、成功标准
  REQUIREMENTS.md       编号需求表（状态：待做 / 进行中 / 完成 / 取消）
  ROADMAP.md            阶段列表 + 状态表（状态：待做 / 进行中 / 完成）
  STATE.md              导航层：当前阶段与步骤、已完成、下一步、决策、未决问题
  phases/
    XX-<slug>/          每个阶段一个目录，XX 两位数
      XX-CONTEXT.md     Discuss 产出：决策与理由
      XX-RESEARCH.md    （可选）Plan 前调研
      XX-01-PLAN.md     任务计划（多 plan 时 XX-02-PLAN.md …）
      XX-01-SUMMARY.md  执行摘要（每个 plan 一份）
      XX-VERIFICATION.md 执行后自检核查
      XX-UAT.md         用户验收记录
```

命名：阶段号补零两位（`01`、`02`）；slug 用小写连字符英文；阶段内文件名以 `XX-` 开头，plan / summary 再加 `NN-`。

## 各文件要点

| 文件 | 必含内容 |
|---|---|
| PROJECT.md | 名称、目标、范围（做 / 不做）、约束、成功标准（可验证） |
| REQUIREMENTS.md | 表格：编号（`域-01`）、需求、优先级、状态 |
| ROADMAP.md | 状态表（阶段 / 名称 / 目标 / 状态）+ 每阶段：交付物、验收标准 |
| STATE.md | 见下 |
| XX-CONTEXT.md | 目标、决策（选择 → 理由）、约束、非目标 |
| XX-RESEARCH.md | 调研问题、事实与来源、对计划的影响、遗留未知 |
| XX-01-PLAN.md | 每个任务：依赖 / 文件 / 步骤 / 验收；执行方式 |
| XX-01-SUMMARY.md | 完成时间、改动文件、结果、遗留问题 |
| XX-VERIFICATION.md | 逐条核查表（核查项 / 类型 / 结果 / 证据）+ 缺口清单 |
| XX-UAT.md | 逐条验收表（验收项 / 结果 / 备注） |

## STATE.md 约定

```
- 当前阶段：<01 | 02 | —>
- 当前步骤：<discuss | plan | execute | verify | ship | done>
- 更新时间：<YYYY-MM-DD>
```

另含四个小节：`## 已完成`（`- [x]` 列表）、`## 下一步`、`## 关键决策`、`## 未决问题`。

步骤含义：

| 步骤 | 含义 |
|---|---|
| `discuss` | 本阶段讨论中（或还没开始） |
| `plan` | 规划中 |
| `execute` | 执行中 |
| `verify` | 待验收（自检 / 用户 UAT） |
| `ship` | （可选）交付与归档 |
| `done` | 全部阶段完成 |

无阶段时：当前阶段填 `—`，步骤 `discuss`。

规则：

- 每完成一步立即写 STATE（当前步骤、已完成、下一步），不要攒到最后。
- 冲突时以磁盘产物为准修正 STATE（`next` 会提示缺失产物）。
- 用户说暂停：把交接信息写进 STATE 即可，不需要额外文件。

## 脚本用法

```bash
node <skill目录>/scripts/gsd.mjs init-check  [--root <项目根>] [--json]   # .planning 结构与根文件校验
node <skill目录>/scripts/gsd.mjs state-check [--root <项目根>] [--json]   # STATE 必填字段 / 步骤 / 阶段目录
node <skill目录>/scripts/gsd.mjs next        [--root <项目根>] [--json]   # 输出当前状态与建议下一步
```

- `--root` 默认当前目录；`--json` 输出机器可读 JSON；`-h/--help` 看帮助。
- 退出码：`0` 通过 / 可用；`1` 校验有问题（输出 problems 列表）；`2` 环境 / 用法错误。
- `state-check` 的 problems 为硬问题（缺字段 / 步骤非法 / 阶段目录缺失(非 discuss)）；warnings 为提醒（缺小节 / ROADMAP 无对应行 / 讨论阶段目录未建 / 本步骤缺产物，不阻断，exit 0）。
- 脚本不可用时（无 Node）按上面的字段清单人工检查，流程不因此卡住。
