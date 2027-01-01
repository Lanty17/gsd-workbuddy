# gsd —— GSD 核心循环（WorkBuddy 适配版）

本目录是 skill 源码。**安装** = 整个目录复制到用户级 skills 目录：

```bash
# Windows（Git Bash）
cp -r skill/gsd ~/.workbuddy/skills/gsd
# 或 PowerShell
Copy-Item -Recurse skill\gsd "$env:USERPROFILE\.workbuddy\skills\gsd"
```

安装后新开一个会话，即可通过 skill 名 `gsd` 触发（仅用户显式要求 GSD 流程时）。

## 目录

```
SKILL.md                  薄编排入口（流程路由 + 纪律）
references/loop.md        每步的输入/产出/门禁/失败回退 + Ship 指引
references/subagents.md   子代理规则 + 4 个角色 prompt 模板
references/state-and-files.md  .planning 结构与字段约定 + 脚本用法
references/recovery.md    暂停/继续/换会话/故障处理
templates/                10 个产物模板
scripts/gsd.mjs           零依赖校验脚本（init-check / state-check / next）
```

## 校验脚本

```bash
node scripts/gsd.mjs --help
node scripts/gsd.mjs init-check  --root <项目根>
node scripts/gsd.mjs state-check --root <项目根>
node scripts/gsd.mjs next        --root <项目根> --json
```

退出码：0 通过 / 1 校验发现问题 / 2 用法或环境错误。需要 Node 18+，无第三方依赖。

## 与 gsd-lite 的关系

独立并存、互不依赖、不修改 gsd-lite。gsd-lite 是精简四步（无 RESEARCH / VERIFICATION、无脚本）；本 skill 是核心循环完整版（角色化子代理 + 结构校验 + 可选 Ship）。

## 设计依据

调研与差异对照见项目仓库 `.planning/phases/01-research-and-decide/01-RESEARCH.md`（GSD Core × WorkBuddy × gsd-lite 14 维度对照）。

## 变更记录

- **0.2.0**（2027-01-01）：按真实项目复盘收紧两处——① 子代理从「建议」改为「默认项 + 场景表」：`PLAN` 的「执行方式」必填判定与理由，verify 默认派 Verifier，例外须留痕（PLAN / SUMMARY / VERIFICATION），计划自检 5 → 6 条；② UAT 硬粒度：1 个问题 = 1 条验收项，一次最多 2 条、多条分轮，禁止合并成一句「是否通过」。
- **0.1.0**（2026-12-31）：初版（核心循环 + 4 角色 prompt 模板 + 校验三件套脚本）。
