# Phase 05 执行核查

<!-- 逐条对照 ROADMAP 阶段验收标准 / CONTEXT 决策 / 相关 REQUIREMENTS；结果：pass | fail | gap；证据写命令输出或文件路径 -->

- 核查时间：2027-01-01
- 核查方式：派 Verifier 子代理（general-purpose，只读、干净上下文）核查；第 1 轮发现 1 个 fail（`gsd-full/README.md` 误述 min 档步骤枚举无 `ship`）→ 主会话修正 → 重装 full 档同步安装目录 → 同子代理复核 pass；`node tests/smoke.mjs` 复跑 139/139 通过

| 核查项 | 类型 | 结果 | 证据 |
|---|---|---|---|
| 三档文件清单与 `04-TIERS-SPEC.md` 一致（min 1 / standard 17 / full 23；`skill/gsd` 已不存在；`skill/` 仅三档） | 验收标准 | pass | Verifier `find` 计数 1/17/23；smoke 组 1 ✓；`ls skill/` 仅三档 |
| `node tests/smoke.mjs` 全部通过 | 验收标准 | pass | 7 组 139 项通过 / 0 失败，exit 0（首轮修复后复跑一致） |
| standard 脚本 3 命令符合规格 | 验收标准 | pass | 仓库根与 examples/sample 均 exit 0；空目录 state-check 2；未知命令 2；`--json` 可解析 |
| full 脚本 9 命令符合规格 | 验收标准 | pass | 仓库根 init-check/state-check/next/health/config-check/coverage/audit = 0，verify-collect = 1（缺 05-VERIFICATION）；`--help` exit 0 列 9 命令；未知命令 2；fixtures 覆盖完整闭环 / 缺口 / config 非法 / 表头不符 / milestone 步骤 |
| config 9 键在脚本、config.md、templates/config.json 一致 | 验收标准 | pass | Verifier 逐键核对 `scripts/gsd.mjs` CONFIG_DEFAULTS/RULES 与两处文档同名同默认同枚举 |
| 三档已安装到 `~/.workbuddy/skills/` 且旧 `gsd` 已迁移；`diff -r` 一致 | 验收标准 | pass | 目录含 gsd-min/gsd-standard/gsd-full，无 gsd；旧轻量 skill 仍在；三档 diff IDENTICAL；`--dry-run` 不改文件 |
| 需求 TIER-03（gsd-min） | 需求 | pass | `skill/gsd-min/SKILL.md` 219 行，无子目录，关键词齐 |
| 需求 TIER-04（gsd-standard） | 需求 | pass | 15 个非 SKILL/README 文件与 HEAD 旧文件逐字节一致；仅 SKILL.md、README.md 改名改动 |
| 需求 TIER-05（gsd-full） | 需求 | pass | 23 文件；9 命令与 fixtures 通过；6 参考、14 模板、config 9 键齐 |
| 需求 INSTALL-01 | 需求 | pass | `scripts/install.mjs` 参数/退出码/dry-run 通过；旧安装清理成功 |
| 需求 TEST-01 | 需求 | pass | `tests/smoke.mjs` 7 组 139 项通过 |
| 约束：不改 README/docs/CHANGELOG/examples/sample 代码；历史仅做 amended 允许的补记 | 约束 | pass | Verifier `git diff -- README.md docs examples` 为空；历史改动仅 01–03 UAT 追加一行 + 新增 01-VERIFICATION.md |
| 自洽性：三档 frontmatter 8 键 / version 1.0.0 / 档位区分 / 无旧轻量 skill / 无乱码 | 自洽性 | pass | Verifier 逐项核对；新文件无旧轻量 skill（脚本注释 1 处说明不碰其他 skill 除外）、无 U+FFFD |
| 修正复核：README min 档步骤枚举表述与安装副本同步 | 自洽性 | pass | 第 2 轮复核 3 项 pass；`gsd-full/README.md:109` 已对齐规格与 min SKILL.md |
| 诚实性：SUMMARY 的 4 条偏差属实 | 自洽性 | pass | amended 行、01-VERIFICATION.md 补记、01–04 UAT 关联需求、状态归一、description 补档位名均可核 |

## 缺口清单
- 无（第 1 轮 1 个 fail 已修并经 Verifier 第 2 轮复核；`SUMMARY` 已记录对应调整）
