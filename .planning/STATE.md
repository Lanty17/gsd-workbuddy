# 状态

- 当前阶段：08
- 当前步骤：done
- 更新时间：2027-01-01

## 已完成
- [x] 初始化 `.planning/`：PROJECT.md、REQUIREMENTS.md、ROADMAP.md、STATE.md
- [x] Phase 01 完成（调研与形态决策）：`01-RESEARCH.md`、`01-UAT.md`；形态定方案 B
- [x] Phase 02 完成（skill 实现）：`skill/gsd/` 17 个文件 + 安装到 `~/.workbuddy/skills/gsd/`；脚本三命令与边界测试通过
- [x] Phase 03 完成（验证与文档）：
  - 样例项目 `examples/sample/` 走完 Phase 01 全循环（`node --test` 6/6；产物 CONTEXT / PLAN / SUMMARY / VERIFICATION / UAT）
  - 恢复验证（脚本层）：`next` / `state-check` 在 sample 上 exit 0，正确指向「阶段 02 discuss、缺 02-CONTEXT.md」
  - 文档：`README.md`（仓库根）+ `docs/USAGE.md`
  - 脚本修复：占位符误判（`<text>`）已修；其他 skill 未动
- 三个阶段的验收全部通过（`01/02/03-UAT.md`）；里程碑 1 的 ROADMAP 三阶段=完成；REQUIREMENTS（RESEARCH-01/02、DECIDE-01、IMPL-01、VERIFY-01、DOC-01）=完成
- [x] 补测（用户要求）：`skill_management` 已安装技能列表含 `gsd`；`Skill` 工具按名加载 `gsd` 成功；子代理技能列表可见 `gsd`；路由脚本空目录 → 初始化建议、`examples/sample` → 阶段 02 discuss
- [x] 复盘修订 skill 0.2.0（2027-01-01）：按机器翻译项目实测反馈强化——子代理默认开（PLAN 执行方式必填 + verify 默认派 Verifier + 例外留痕，自检 5→6 条）；UAT 硬粒度（1 问 = 1 条验收项，一次最多 2 条）；源码与 `~/.workbuddy/skills/gsd/` 同步
- [x] Ship（2027-01-01，v1.0.0）：开源发布到 GitHub `https://github.com/Lanty17/gsd-workbuddy`（public，MIT，main 分支）；发布前脱敏本机路径、加 LICENSE / .gitignore / .gitattributes、提交邮箱用 GitHub noreply、README 补英文简介
- [x] 清理仓库中的旧轻量 skill 引用（2027-01-01）：全仓改为中性表述，扫描 0 命中；本机旧轻量 skill 未动
- [x] 里程碑 2 启动（2027-01-01）：Phase 04 discuss 完成——用户确认「三个独立 skill + 极简/标准/全量三档 + 全组件矩阵」
- [x] Phase 04 完成（三档规格设计）：`04-RESEARCH.md`（16 类组件矩阵：用类 7 / 降级 3 / 不用 6）、`04-TIERS-SPEC.md`（三档规格：min 1 文件 / standard 17 文件 + 3 命令 / full 23 文件 + 9 命令 + 9 config 键 + 7 步门禁）；Verifier 2 轮自检通过；用户 3 条验收全通过（`04-UAT.md`）；TIER-01/02 完成
- [x] Phase 05 完成（验收通过，`05-UAT.md` 4 条 / 2 轮）；分批推进三档实现（下条为 execute 记录）：
- [x] Phase 05 execute 完成（三档实现）：`skill/gsd-min/`（219 行单文件）、`skill/gsd-standard/`（由 `skill/gsd/` 迁移，17 文件，1.0.0）、`skill/gsd-full/`（23 文件，9 命令脚本）、`scripts/install.mjs`、`tests/smoke.mjs`（7 组 139 项全过）；已安装三档到 `~/.workbuddy/skills/`，旧 `gsd` 安装经 `--cleanup-legacy` 删除，旧轻量 skill 未动

- [x] Phase 06 完成（文档与发布，`06-UAT.md` 4 条 / 2 轮）：README 151 行 / USAGE 420 行 / COMPONENTS 40 行（16 类组件矩阵）/ CHANGELOG 19 行 / sample README；三档加载登记通过（`skill_management` 列出三档、旧 `gsd` 消失），按名加载待新会话确认（会话快照）；full 9 命令演练 exit 0；`tests/smoke.mjs` 7 组 139 项全过；发布 v1.0.0（commit + push main + tag v1.0.0 + GitHub Release）
- [x] 里程碑 3 启动（2027-01-01）：Phase 07 discuss 完成——用户确认「归档后校验同时扫 phases + archive」「缺 VERIFICATION 降为 warning」「三档版本统一 1.0.1」；本机旧轻量 skill 已删除（备份 `.workbuddy/backup/`，不入库），`skill_management` 仅余三档 + 既有 2 个 skill
- [x] Phase 07 完成（审计修复，`07-UAT.md` 5 条 / 3 轮）：4 缺陷修复（归档同扫 / `uat_mode` / `archive_on_milestone_close` / min→full VERIFICATION warning）+ 文档模板漂移 7 项 + 回归断言（`tests/smoke.mjs` 7 组 158 项全过）+ 三档 1.0.1 安装同步；Verifier 首轮 7 缺口全修；`audit --root .` exit 0；`MILESTONES.md` 已关闭；发布 v1.0.1（commit + push main + tag v1.0.1 + GitHub Release）
- [x] Phase 08 完成（内置 caveman 文风，`08-UAT.md` 4 条 / 2 轮）：按 gsd-standard 走完 discuss → plan → execute → verify；三档默认启用内置 caveman，standard/full 新增 `references/caveman.md`、min 内嵌精简版（219 行），无需外部 skill；提问与汇报默认先给结论、一句一义、payload 逐字照抄；UAT 粒度与产物格式不变；smoke 158/158、audit 通过、三档安装一致
- [x] Ship（2027-01-01，v1.0.2）：用户追加「发布吧」→ 三档版本统一 1.0.2、CHANGELOG / README 同步、安装同步、commit + push main + tag v1.0.2 + GitHub Release

## 下一步
- 里程碑 4（Phase 08）已完成；ROADMAP 8 个阶段全部完成、REQUIREMENTS 25 条全部完成/取消闭环
- 可另开新里程碑（如：GSD Core 66 命令映射到 full / 插件打包 / 更多档位），或结束项目并归档 `.planning/`（`milestone-close --archive`，注意会移动 `phases/`）

## 关键决策
- 参考基准：`open-gsd/gsd-core` 的 main 分支（原 glittercowboy/get-shit-done 已迁移）
- 里程碑 1 形态：方案 B —— 独立 skill `gsd`，源码 `skill/gsd/`，安装复制到 `~/.workbuddy/skills/gsd/`
- 里程碑 2 形态（2027-01-01 用户确认）：三个独立 skill `gsd-min` / `gsd-standard` / `gsd-full`；极简 = 单文件 SKILL.md，标准 = 现 `gsd` 0.2.0 迁移更名，全量 = standard + 可移植进阶能力；全组件适配矩阵（用 / 降级 / 不用）落到三档
- 三档共用 `.planning/` 约定（根四件套、`phases/XX-<slug>/`、STATE 字段），min 起步可直接切 standard / full
- 版本统一 `1.0.0`；旧安装 `~/.workbuddy/skills/gsd/` 由 `gsd-standard` 取代并写迁移说明
- 脚本职责：零依赖 Node；standard 三命令（`init-check` / `state-check` / `next`），full 扩展（`config-check` / `coverage` / `verify-collect` / `audit` / `health` / `milestone-close` 等，最终以 04-TIERS-SPEC.md 为准）
- Ship：只给操作指引（git 提交 / PR），不自动执行
- 里程碑 3 决策（2027-01-01 用户确认）：归档后校验同时扫 `phases/` + `archive/`；完成阶段缺 `XX-VERIFICATION.md` 降为 warning（UAT 仍必需）；`uat_mode` / `archive_on_milestone_close` 在脚本层生效；三档版本统一 1.0.1；本机旧轻量 skill 删除（备份不入库）
- 里程碑 4 决策（2027-01-01 用户确认）：caveman 内置进三档、不依赖外部 skill；文风覆盖面向用户的提问与汇报，`.planning/` 产物格式与 UAT 粒度不变；discuss 阶段原定「只定规则不发布」，后用户追加「发布吧」→ 升 1.0.2 并发布
- 样例验证：`examples/sample/` 演练模式

## 未决问题
- 无（三档按名加载已在本会话用 `gsd-full` 验证成功；`gsd-min` / `gsd-standard` frontmatter 同构，且 `skill_management` 列出三档）
