# 恢复与故障（recovery）

## 暂停

1. 把交接信息写进 `.planning/STATE.md`：当前步骤、下一步（具体到文件 / 任务）、未决问题、进行中的任务及卡点。
2. 不用额外文件。

## 继续（含换会话）

1. 读 `.planning/STATE.md` → `.planning/ROADMAP.md` → 当前阶段目录里的 CONTEXT / PLAN / SUMMARY 等。
2. 跑 `node scripts/gsd.mjs next --root <项目根>` 与 `state-check`（缺失字段 / 产物会提示）。
3. 核对磁盘与 STATE：不一致时**以磁盘产物为准**修 STATE，再接着做当前步骤。
4. 永远以 `.planning/` 为准，不依赖聊天记录 / 记忆。

## 常见故障

| 现象 | 处理 |
|---|---|
| STATE 与磁盘产物不一致 | 以磁盘产物为准修 STATE（如 CONTEXT 已写但步骤还是 discuss → 改为 plan） |
| `next` 提示缺某产物 | 按对应模板补写（不要跳过门禁） |
| 验收失败 | 写进 UAT 备注 → 回 Plan 建修复任务或 Execute 修 → 重验，直到通过 |
| 子代理失败 / 超时 / 跑偏 | 缩小任务重派，或主会话接手；检查它没有越界改文件 |
| 用户要改已确认决策 | 更新 CONTEXT（记修改原因与日期）→ 评估受影响任务回退 / 重做 → 重验 |
| 需求变更 / 新增 | 先改 REQUIREMENTS / ROADMAP，再评估当前阶段是否受影响 |
| 脚本跑不了（无 Node） | 按 `state-and-files.md` 的字段清单人工检查，继续流程 |
| 产物误删 | 从 templates 重建骨架，参照 SUMMARY / STATE 补回已确定内容 |
| 工作目录不对 | 所有脚本命令带 `--root <项目根>`；`.planning/` 必须在项目根 |
