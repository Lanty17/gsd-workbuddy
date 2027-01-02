# Phase XX 执行核查

<!-- 逐条对照 ROADMAP 阶段验收标准 / CONTEXT 决策 / 相关 REQUIREMENTS；证据写命令输出或文件路径 -->
<!-- 类型 = 验收标准 / 需求 / 决策 -->
<!-- 方式 = auto | human（auto 可自动验证；human 需用户判断） -->
<!-- 结果 = pass | fail | gap -->
<!-- 本表是 verify-collect 的输入：表头五列「核查项 / 类型 / 方式 / 结果 / 证据」缺一不可，勿改名、勿删列、勿调序 -->
<!-- 指纹行用于 stale 重查：Verifier 结束时运行 node <skill目录>/scripts/gsd.mjs verify-fingerprint --root <项目根>，把输出的指纹行整行粘贴到下方占位处；audit / verify-collect 会重算 sha256 比对，无指纹行时按 SUMMARY mtime 兜底 -->

- 核查时间：<YYYY-MM-DD>
- 指纹：<粘贴 verify-fingerprint 输出的指纹行，格式：- 指纹：sha256=<64 位 hex>；覆盖：<文件1>、<文件2>>

| 核查项 | 类型 | 方式 | 结果 | 证据 |
|---|---|---|---|---|
| <验收标准 / 需求编号 / 决策> | <验收标准 / 需求 / 决策> | <auto / human> | <pass / fail / gap> | <命令输出 / 文件路径> |

## 缺口清单
- <缺口 → 建议修复任务（或「无」）>
