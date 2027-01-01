# Phase 06 执行摘要

- 完成时间：2027-01-01
- 改动文件：`README.md`、`docs/USAGE.md`、`docs/COMPONENTS.md`（新）、`CHANGELOG.md`（新）、`examples/sample/README.md`、`scripts/install.mjs`（帮助文案 1 行）、`.planning/phases/06-validation-and-release/**`、`.planning/STATE.md`（`.planning` 其余阶段产物在 ship 收尾时更新）
- 子代理：
  - Planner × 计划草案（`06-01-PLAN.md`）
  - Executor × 任务 1（根 README）、任务 2（docs/USAGE.md）、任务 3（docs/COMPONENTS.md + CHANGELOG.md + examples/sample/README.md）—— 三个文档任务同消息并行派发
  - 主会话直接做：任务 4（三档加载验证与 full 演练，会话级工具 + `.planning` 落盘）、任务 5（发布收尾，见 ship 步骤）
- 结果：
  - 根 `README.md`（151 行，8 个一级节）：三档总表、安装（install.mjs + 手动）、快速开始、目录结构、从旧 gsd 迁移、验证状态、不移植项、License；英文简介同步三档
  - `docs/USAGE.md`（420 行，9 章）：选档指引 / 安装升级卸载 / min 用法 / standard 用法 / full 用法（9 命令、9 config 键、7 步门禁）/ 三档切换与升级 / 故障速查 / 验证清单 / 不移植项
  - `docs/COMPONENTS.md`（40 行）：公开版 16 类组件矩阵（用 7 / 降级 3 / 不用 6）+ 替代方式，已去内部化
  - `CHANGELOG.md`（19 行）：1.0.0 / 0.2.0 / 0.1.0 三节
  - `examples/sample/README.md`：触发示例改为 `gsd-standard`（说 gsd 也走标准档）
  - `scripts/install.mjs` 帮助文案删除旧轻量 skill 名提及（全仓含 .planning 扫描 0 命中）
  - 演练验证（`06-REHEARSAL.md`）：`skill_management` 列出三档、旧 `gsd` 消失；full 9 命令在完整 fixture 上全部 exit 0（`--dry-run` 不落盘）；`examples/sample` 上 standard 与 full 的 `next` 路由一致；smoke 139/139
- 偏差 / 调整（Verifier 自检检出 4 处文档小误已修：README 加载状态措辞与 Phase 06 状态、COMPONENTS「四条→五条」、USAGE health 示例补 生效 行与结果枚举补 gap、SUMMARY 行数/口径；另将 `.planning` 内旧轻量 skill 名中性化）：
  1. `Skill` 工具按名加载三档在本会话失败（主会话与子代理均报 `Can not find skill`）：本会话技能可调用目录是启动时快照（当时磁盘只有旧 `gsd`），`skill_management` 读当前磁盘可见三档；判定为会话机制 gap，需新会话确认，已记入 `06-REHEARSAL.md` 并将在 UAT 中如实提出（与 Phase 03 同类处理）
  2. 任务 5（发布提交推送）属本阶段 `ship` 步骤，在 verify + 用户 UAT 全部通过后执行（计划约定），故未在本摘要的 execute 阶段执行
- 遗留问题：新会话确认三档按名加载与触发（`docs/USAGE.md` 验证清单）；发布提交在 ship 步骤完成并记入 STATE
