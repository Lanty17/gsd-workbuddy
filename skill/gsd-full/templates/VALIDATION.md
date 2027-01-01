# Phase XX 计划校验

<!-- full 专属：PlanChecker 复核记录。config.plan_check: true 时由复核人（PlanChecker 子代理或主会话）填写，最多 plan_check_rounds 轮 -->
<!-- 若 config.plan_check: false（复核关闭），在「结论」写：结论：已关闭 + 说明关闭理由，轮次可留空 -->

- 校验时间：<YYYY-MM-DD>
- 复核人：<PlanChecker（子代理） | 主会话>

## 轮次

### 第 1 轮
- 检查项：<需求覆盖矩阵 / 决策映射 / 依赖无环 / 可验收 / 范围与非目标 / 风险与回滚 / 验证策略 auto-human 分离>
- 问题（阻塞）：
  - <阻塞问题 | 无>
- 问题（建议）：
  - <建议 | 无>
- 修订：<针对问题的修订说明 | 无>

### 第 2 轮
- 检查项：<...>
- 问题（阻塞）：
  - <阻塞问题 | 无>
- 问题（建议）：
  - <建议 | 无>
- 修订：<针对问题的修订说明 | 无>

## 结论
- 结论：<pass | fail | 已关闭>
- 说明：<通过理由；fail 时列出剩余阻塞项与建议下一步；已关闭时写关闭理由>

<!--
plan_check: false 示例：
## 结论
- 结论：已关闭
- 说明：config.plan_check = false（或用户明确要求跳过复核），本阶段不派 PlanChecker，仍须完成 10 条自检。
-->
