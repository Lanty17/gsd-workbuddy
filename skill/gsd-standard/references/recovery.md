# 恢复与故障（recovery）

## 暂停

1. 把交接信息写进 `.planning/STATE.md`：当前步骤、下一步（具体到文件 / 任务）、未决问题、进行中的任务及卡点。
2. 不用额外文件。

## 继续（含换会话）

1. 读 `.planning/STATE.md` → `.planning/ROADMAP.md` → 当前阶段目录里的 CONTEXT / PLAN / SUMMARY 等。
2. 跑 `node <skill目录>/scripts/gsd.mjs next --root <项目根>` 与 `state-check`（缺失字段 / 产物会提示）。
3. 核对磁盘与 STATE：不一致时**以磁盘产物为准**修 STATE，再接着做当前步骤。
4. 永远以 `.planning/` 为准，不依赖聊天记录 / 记忆。
5. 重进 `execute` 按上述断点恢复核对（SUMMARY 存在即跳过；有改动缺 SUMMARY 停下确认「续做 / 重做 / 作废」并留痕，不硬编）；重进 `verify` / UAT 按断点续问：读已有 `XX-UAT.md`，跳过已 pass 项，从第一条未完成项续问、失败记录保留不删改（1 问 = 1 条、一次 ≤2 条不变）。

## 常见故障

| 现象 | 处理 |
|---|---|
| STATE 与磁盘产物不一致 | 以磁盘产物为准修 STATE（如 CONTEXT 已写但步骤还是 discuss → 改为 plan） |
| 会话中断后重进 execute | 按 loop.md §3 断点恢复核对：SUMMARY 存在即跳过；有改动缺 SUMMARY 停下确认「续做 / 重做 / 作废」并记入 STATE「关键决策」，不硬编 |
| 会话中断后重进 verify / UAT | UAT 断点续问：读已有 `XX-UAT.md`，跳过已 pass 项，从第一条未完成项（无结果或「不通过」）续问；1 问 = 1 条、一次 ≤2 条不变；失败记录保留不删改，修复后重新确认该条 |
| `next` 提示缺某产物 | 按对应模板补写（不要跳过门禁） |
| 验收失败 | 写进 UAT 备注 → 回 Plan 建修复任务或 Execute 修 → 重验，直到通过 |
| 子代理失败 / 超时 / 跑偏 | 缩小任务重派，或主会话接手；检查它没有越界改文件 |
| 子代理卡住（界面停在「正在确认 `<task_id>` 的状态」） | 子代理命令没显式超时或后台任务长等（见 `subagents.md`「子代理命令守则（防卡住）」）→ 按 `subagents.md`「卡住判定与处置（主会话）」：① 看子代理最后一条动作，定位卡在哪条命令 ② 停掉后台任务（`TaskStop` 或按 `task_id` 终止）③ 收窄任务重派（同一卡住任务重派 ≤1 次）或主会话接手 ④ 把卡住原因与处置记入 `SUMMARY` / `STATE` |
| 用户要改已确认决策 | 更新 CONTEXT（记修改原因与日期）→ 评估受影响任务回退 / 重做 → 重验 |
| 需求变更 / 新增 | 先改 REQUIREMENTS / ROADMAP，再评估当前阶段是否受影响 |
| 脚本跑不了（无 Node） | 按 `state-and-files.md` 的字段清单人工检查，继续流程 |
| 产物误删 | 从 templates 重建骨架，参照 SUMMARY / STATE 补回已确定内容 |
| 工作目录不对 | 所有脚本命令带 `--root <项目根>`；`.planning/` 必须在项目根 |
