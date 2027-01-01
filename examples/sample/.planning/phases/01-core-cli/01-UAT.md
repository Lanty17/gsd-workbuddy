# Phase 01 验收

- 验收时间：2026-12-31
- 确认方式：**演练模式** —— 样例项目的用户确认环节按 `03-CONTEXT.md` 约定以书面记录代替：由执行方依据 `01-VERIFICATION.md` 与实测输出确认（真实项目应由用户经 AskUserQuestion 逐条确认）

| 验收项 | 结果 | 备注 |
|---|---|---|
| `node --test` 全部通过 | pass | 6 tests / 6 pass / 0 fail |
| add / list / done / remove 按预期工作 | pass | CLI 演练输出见 `01-VERIFICATION.md` |
| 非法输入退出码非 0 + stderr 提示 | pass | `done 99`、`foo` 实测 exit 1 |
| 数据重启不丢（JSON 持久化，TODO_FILE 可覆盖） | pass | 多次独立进程调用共享同一数据文件 |
