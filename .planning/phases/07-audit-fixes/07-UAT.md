# Phase 07 验收（UAT）

- 验收时间：2027-01-01
- 确认方式：AskUserQuestion（5 条 / 3 轮）
- 规则：1 个问题 = 1 条验收项；一次最多 2 条；多条分轮

| 验收项 | 结果 | 备注 |
|---|---|---|
| 1. 归档后校验（缺陷 1）：`--archive` 后 `audit` / `coverage` / `state-check` / `health` / `verify-collect` / `next` 全部 exit 0 | pass | 用户确认通过；实测 6 命令 exit 0，`next`/`state-check` 标「（已归档）」 |
| 2. config 两键生效（缺陷 2+3）：`uat_mode=all` 列全部；`archive_on_milestone_close=true` 自动归档 | pass | 用户确认通过；`verify-collect` 列 2 条（含 auto+pass）；自动归档后 `audit` exit 0 |
| 3. min→full 兼容（缺陷 4）：缺 `XX-VERIFICATION.md` 只 warning（UAT 兜底），缺 UAT 仍 exit 1 | pass | 用户确认通过；min 形态 `audit` exit 0 + 提醒；`coverage` exit 0 |
| 4. 文档漂移修复、版本 1.0.1 与安装同步：Verifier 7 项缺口已修，smoke 158/158，三档 1.0.1，`diff -r` 一致 | pass | 用户确认通过；`node tests/smoke.mjs` 158/158；三档 `version: 1.0.1`；安装目录一致 |
| 5. 发布收尾（RELEASE-02）：commit + push main + tag `v1.0.1` + Release（noreply 署名） | pass | 用户选择「通过并发布」；发布结果见 `07-01-SUMMARY.md` 与 STATE 的 Ship 记录 |

- 关联需求：AUDIT-01、AUDIT-02、AUDIT-03、AUDIT-04、DOC-03、TEST-02、ENV-01、RELEASE-02（供 full 档 coverage 追踪）

## 结论

5 条全部通过，Phase 07 验收通过；进入 ship / milestone。
