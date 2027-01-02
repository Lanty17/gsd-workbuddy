#!/usr/bin/env node
// gsd.mjs — GSD skill validation helper (zero dependencies, Node 18+).
// Commands: init-check | state-check | next
// Exit codes: 0 ok / 1 check failed / 2 usage or environment error

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const STEPS = ['discuss', 'plan', 'execute', 'verify', 'ship', 'done'];
const ROOT_FILES = ['PROJECT.md', 'REQUIREMENTS.md', 'ROADMAP.md', 'STATE.md'];
const STATE_FIELDS = ['当前阶段', '当前步骤', '更新时间'];
const STATE_SECTIONS = ['已完成', '下一步', '关键决策', '未决问题'];

const HELP = `gsd — GSD skill validation helper

用法:
  node <skill目录>/scripts/gsd.mjs <command> [options]

命令:
  init-check   校验 .planning/ 结构：根四件套、目标 / 需求表 / 阶段表、STATE 关键字段
  state-check  校验 STATE.md：必填字段、步骤枚举、更新时间、当前阶段目录
  next         输出当前阶段 / 步骤 / 已有产物与建议下一步

选项:
  --root <dir>  项目根目录（默认当前目录）
  --json        输出机器可读 JSON
  -h, --help    显示本帮助

退出码:
  0  通过 / 可用
  1  校验发现问题
  2  用法或环境错误（如缺少 .planning/）
`;

class UsageError extends Error {}

function parseArgs(argv) {
  const out = { command: null, root: process.cwd(), json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '-h' || a === '--help') out.help = true;
    else if (a === '--root') {
      const v = argv[++i];
      if (!v) throw new UsageError('--root 需要一个目录参数');
      out.root = v;
    } else if (a.startsWith('--root=')) {
      out.root = a.slice('--root='.length);
    } else if (a.startsWith('-')) {
      throw new UsageError(`未知选项：${a}`);
    } else if (!out.command) {
      out.command = a;
    } else {
      throw new UsageError(`多余的参数：${a}`);
    }
  }
  return out;
}

function readText(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

function isDir(p) {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

function planningDir(root) {
  return join(root, '.planning');
}

function section(md, title) {
  if (!md) return '';
  const re = new RegExp(`^##\\s+${title}\\s*$`, 'm');
  const m = re.exec(md);
  if (!m) return '';
  const rest = md.slice(m.index + m[0].length);
  const next = rest.search(/^##\s+/m);
  return (next === -1 ? rest : rest.slice(0, next)).trim();
}

function field(md, name) {
  if (!md) return null;
  const re = new RegExp(`^\\s*-\\s*${name}\\s*[:：]\\s*(.+?)\\s*$`, 'm');
  const m = re.exec(md);
  return m ? m[1].trim() : null;
}

function readState(root) {
  const md = readText(join(planningDir(root), 'STATE.md'));
  if (md === null) {
    return { md: null, phase: null, step: null, updated: null, fields: {} };
  }
  const phaseRaw = field(md, '当前阶段');
  const stepRaw = field(md, '当前步骤');
  const updated = field(md, '更新时间');
  const phase = phaseRaw && /^(—|-|–|无)$/.test(phaseRaw) ? null : phaseRaw;
  const step = stepRaw ? stepRaw.toLowerCase() : null;
  return {
    md,
    phase,
    step,
    updated,
    fields: { 当前阶段: phaseRaw, 当前步骤: stepRaw, 更新时间: updated },
  };
}

function padPhase(p) {
  if (p == null) return null;
  const s = String(p).trim();
  return /^\d+$/.test(s) ? s.padStart(2, '0') : null;
}

function findPhaseDirs(root, phase) {
  const id = padPhase(phase);
  if (!id) return [];
  const dir = join(planningDir(root), 'phases');
  if (!existsSync(dir)) return [];
  let names = [];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }
  return names.filter((n) => n.startsWith(id + '-') && isDir(join(dir, n))).sort();
}

function phaseFiles(root, phase) {
  const dirs = findPhaseDirs(root, phase);
  const out = { dir: dirs.length ? dirs[0] : null, files: [] };
  if (!out.dir) return out;
  const p = join(planningDir(root), 'phases', out.dir);
  try {
    out.files = readdirSync(p).filter((f) => isFile(join(p, f))).sort();
  } catch {
    out.files = [];
  }
  return out;
}

function readRoadmap(root) {
  const md = readText(join(planningDir(root), 'ROADMAP.md'));
  const phases = [];
  if (md) {
    for (const line of md.split(/\r?\n/)) {
      const m = /^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*$/.exec(line);
      if (m) phases.push({ id: m[1].padStart(2, '0'), name: m[2], goal: m[3], status: m[4] });
    }
  }
  return { md, phases };
}

function cmdInitCheck(root) {
  const pd = planningDir(root);
  const problems = [];
  const warnings = [];
  const info = { planningDir: pd };

  if (!isDir(pd)) {
    return {
      command: 'init-check',
      ok: false,
      fatal: true,
      problems: ['缺少 .planning/ 目录：新项目请按 references/loop.md 的「初始化」步骤开始'],
      warnings,
      info,
    };
  }

  for (const f of ROOT_FILES) {
    if (!existsSync(join(pd, f))) problems.push(`缺少根文件：${f}`);
  }

  const project = readText(join(pd, 'PROJECT.md'));
  if (project !== null) {
    const goal = section(project, '目标');
    if (!goal) problems.push('PROJECT.md 缺少「## 目标」内容');
    else if (/<[^>]*>/.test(goal)) warnings.push('PROJECT.md 的「目标」仍含 <...> 占位符，请替换为实际内容');
    if (!/^##\s+成功标准\s*$/m.test(project)) warnings.push('PROJECT.md 缺少「## 成功标准」小节');
  }

  const req = readText(join(pd, 'REQUIREMENTS.md'));
  if (req !== null) {
    const rows = req
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^\|/.test(l) && !/^\|[\s:|-]+\|\s*$/.test(l) && !/^\|\s*编号\s*\|/.test(l));
    if (rows.length === 0) problems.push('REQUIREMENTS.md 没有需求行（至少 1 条需求）');
    else if (rows.some((r) => /^\|\s*</.test(r))) warnings.push('REQUIREMENTS.md 仍有占位符行（第一列仍是 <...>）');
  }

  const roadmap = readRoadmap(root);
  if (roadmap.md !== null) {
    info.phases = roadmap.phases;
    if (roadmap.phases.length === 0) {
      problems.push('ROADMAP.md 没有可解析的阶段行（格式：| 01 | 名称 | 目标 | 状态 |）');
    }
  }

  const st = readState(root);
  if (st.md !== null) {
    for (const k of STATE_FIELDS) if (!st.fields[k]) problems.push(`STATE.md 缺少字段：${k}`);
    if (st.step && !STEPS.includes(st.step)) {
      problems.push(`STATE.md 当前步骤「${st.step}」非法，应为：${STEPS.join(' / ')}`);
    }
    if (st.phase && roadmap.phases.length && !roadmap.phases.some((p) => p.id === padPhase(st.phase))) {
      warnings.push(`STATE.md 当前阶段 ${st.phase} 未在 ROADMAP.md 阶段表中找到`);
    }
  }

  return { command: 'init-check', ok: problems.length === 0, fatal: false, problems, warnings, info };
}

function missingForStep(root, id, step, files) {
  const has = (re) => files.some((f) => re.test(f));
  const missing = [];
  if (step === 'discuss') {
    if (!has(new RegExp(`^${id}-CONTEXT\\.md$`))) missing.push(`${id}-CONTEXT.md`);
  } else if (step === 'plan') {
    if (!has(new RegExp(`^${id}-\\d+-PLAN\\.md$`))) missing.push(`${id}-01-PLAN.md`);
  } else if (step === 'execute') {
    if (!has(new RegExp(`^${id}-\\d+-SUMMARY\\.md$`))) missing.push(`${id}-01-SUMMARY.md`);
  } else if (step === 'verify') {
    if (!has(new RegExp(`^${id}-VERIFICATION\\.md$`))) missing.push(`${id}-VERIFICATION.md`);
    if (!has(new RegExp(`^${id}-UAT\\.md$`))) missing.push(`${id}-UAT.md`);
  }
  return missing;
}

function cmdStateCheck(root) {
  const pd = planningDir(root);
  const problems = [];
  const warnings = [];
  const info = {};

  if (!isDir(pd)) {
    return {
      command: 'state-check',
      ok: false,
      fatal: true,
      problems: ['缺少 .planning/ 目录'],
      warnings,
      info,
    };
  }

  const st = readState(root);
  if (st.md === null) {
    return {
      command: 'state-check',
      ok: false,
      fatal: true,
      problems: ['缺少 .planning/STATE.md'],
      warnings,
      info,
    };
  }

  for (const k of STATE_FIELDS) if (!st.fields[k]) problems.push(`STATE.md 缺少字段：${k}`);
  for (const s of STATE_SECTIONS) {
    if (!new RegExp(`^##\\s+${s}\\s*$`, 'm').test(st.md)) warnings.push(`STATE.md 缺少小节：## ${s}`);
  }

  info.phase = st.phase;
  info.step = st.step;
  info.updated = st.updated;

  if (st.step && !STEPS.includes(st.step)) {
    problems.push(`STATE.md 当前步骤「${st.step}」非法，应为：${STEPS.join(' / ')}`);
  }
  if (st.updated && !/^\d{4}-\d{2}-\d{2}$/.test(st.updated)) {
    warnings.push('STATE.md 更新时间格式应为 YYYY-MM-DD');
  }

  if (st.phase) {
    const id = padPhase(st.phase);
    if (!id) {
      warnings.push(`当前阶段「${st.phase}」不是数字编号（建议 01、02 …）`);
    } else {
      const dirs = findPhaseDirs(root, st.phase);
      info.phaseDir = dirs[0] || null;
      if (dirs.length === 0) {
        if (st.step === 'discuss') {
          warnings.push(`阶段 ${id} 目录尚未创建（.planning/phases/${id}-<slug>/），写 CONTEXT.md 时创建`);
        } else if (st.step !== 'done') {
          problems.push(`找不到阶段目录 .planning/phases/${id}-<slug>/`);
        }
      } else if (dirs.length > 1) {
        warnings.push(`阶段 ${id} 匹配到多个目录：${dirs.join(', ')}`);
      }
      const missing = missingForStep(root, id, st.step, phaseFiles(root, st.phase).files);
      if (missing.length) warnings.push(`阶段 ${id} 的 ${st.step} 步骤缺少产物：${missing.join(', ')}`);
      const roadmap = readRoadmap(root);
      const row = roadmap.phases.find((p) => p.id === id);
      info.roadmapStatus = row ? row.status : null;
      if (roadmap.phases.length && !row) warnings.push(`ROADMAP.md 阶段表没有阶段 ${id} 的行`);
    }
  } else if (st.step && st.step !== 'done') {
    warnings.push('当前阶段为空（—）：如已初始化尚未定义阶段，请先在 ROADMAP.md 写阶段');
  }

  return { command: 'state-check', ok: problems.length === 0, fatal: false, problems, warnings, info };
}

function cmdNext(root) {
  const pd = planningDir(root);
  const warnings = [];
  const problems = [];

  if (!isDir(pd)) {
    return {
      command: 'next',
      ok: true,
      fatal: false,
      problems,
      warnings,
      suggestion:
        '新项目：读项目现状 → 用 AskUserQuestion 问 ≤3 个关键问题 → 按 templates 写 PROJECT / REQUIREMENTS / ROADMAP / STATE（见 references/loop.md §0 初始化）',
      info: { initialized: false },
    };
  }

  const st = readState(root);
  const roadmap = readRoadmap(root);
  const info = {
    initialized: true,
    phase: st.phase,
    step: st.step,
    updated: st.updated,
    phaseDir: null,
    phaseFiles: [],
    roadmapStatus: null,
    missingForStep: [],
  };

  if (st.md === null || !st.fields['当前步骤']) {
    return {
      command: 'next',
      ok: false,
      fatal: false,
      problems: ['STATE.md 缺失或缺少「当前步骤」：先修复 .planning/STATE.md（可用 state-check 定位）'],
      warnings,
      suggestion: '先修复 .planning/STATE.md，再运行 next',
      info,
    };
  }

  const step = st.step;
  if (!STEPS.includes(step)) {
    return {
      command: 'next',
      ok: false,
      fatal: false,
      problems: [`STATE.md 当前步骤「${step}」非法，应为：${STEPS.join(' / ')}`],
      warnings,
      suggestion: '修正 STATE.md 的「当前步骤」字段，再运行 next',
      info,
    };
  }

  const id = st.phase ? padPhase(st.phase) : null;
  let suggestion = '';

  if (!id) {
    if (step === 'done') {
      suggestion = '全部阶段完成（步骤 done）。可给出收尾 / Ship 指引；用户提新需求 / 新问题 → 视作新阶段：建 `phases/XX-<slug>/` 阶段目录、`ROADMAP.md` 加一行、`REQUIREMENTS.md` 补条目、`STATE.md` 置 `discuss` 并落盘，再进 discuss（纯状态查询 / 收尾可附 Ship 指引）。';
    } else {
      const first = roadmap.phases.find((p) => p.status !== '完成');
      suggestion = first
        ? `当前没有进行中的阶段：从阶段 ${first.id}（${first.name}）的 discuss 开始：写 .planning/phases/${first.id}-<slug>/${first.id}-CONTEXT.md，并把 STATE 当前阶段置 ${first.id}、步骤置 discuss。`
        : '当前没有进行中的阶段：先在 ROADMAP.md 定义阶段，再从阶段 01 的 discuss 开始。';
    }
  } else {
    const pf = phaseFiles(root, st.phase);
    info.phaseDir = pf.dir;
    info.phaseFiles = pf.files;
    const row = roadmap.phases.find((p) => p.id === id);
    info.roadmapStatus = row ? row.status : null;

    const missing = info.missingForStep;
    missing.push(...missingForStep(root, id, step, pf.files));
    const dirLabel = pf.dir || `${id}-<slug>`;

    if (step === 'discuss') {
      suggestion = `阶段 ${id} 的 discuss：读 ROADMAP / PROJECT，只问 1～3 个影响实现的决策，写 .planning/phases/${dirLabel}/${id}-CONTEXT.md，然后把 STATE 步骤置 plan。`;
    } else if (step === 'plan') {
      suggestion = `阶段 ${id} 的 plan：必要时写 ${id}-RESEARCH.md，拆任务写 ${id}-01-PLAN.md，判定执行方式（默认派子代理），过 6 条计划自检，然后把 STATE 步骤置 execute。`;
    } else if (step === 'execute') {
      suggestion = `阶段 ${id} 的 execute：按 PLAN 的执行方式执行（可并行 / 大任务派子代理），写 ${id}-01-SUMMARY.md（每个 plan 一份），然后把 STATE 步骤置 verify。`;
    } else if (step === 'verify') {
      suggestion = `阶段 ${id} 的 verify：默认派 Verifier 子代理写 ${id}-VERIFICATION.md 自检；用 AskUserQuestion 逐条确认验收项（1 问 = 1 条验收项，一次最多 2 条）并写 ${id}-UAT.md；全过后更新 ROADMAP / REQUIREMENTS，并进入下一阶段（或置 done）。`;
    } else if (step === 'ship') {
      suggestion = `阶段 ${id} 的 ship（可选）：按 references/loop.md §5 给出 git 提交 / PR 操作指引（不自动执行）；确认 ROADMAP 阶段为完成，然后进入下一阶段或置 done。`;
    } else if (step === 'done') {
      suggestion = 'STATE 步骤为 done：全部阶段完成。可给出收尾 / Ship 指引；用户提新需求 / 新问题 → 视作新阶段：建 `phases/XX-<slug>/` 阶段目录、`ROADMAP.md` 加一行、`REQUIREMENTS.md` 补条目、`STATE.md` 置 `discuss` 并落盘，再进 discuss（纯状态查询 / 收尾可附 Ship 指引）。';
    }
  }

  if (roadmap.phases.length === 0) warnings.push('ROADMAP.md 没有可解析的阶段行');
  if (id && roadmap.phases.length && !roadmap.phases.some((p) => p.id === id)) {
    warnings.push(`ROADMAP.md 阶段表没有阶段 ${id} 的行`);
  }

  return { command: 'next', ok: problems.length === 0, fatal: false, problems, warnings, suggestion, info };
}

function formatResult(res, root) {
  const lines = [];
  const L = (s = '') => lines.push(s);

  if (res.command === 'init-check') {
    L(`[gsd init-check] 项目根：${root}`);
    L(`结论：${res.ok ? '通过' : res.fatal ? '无法校验' : '未通过'}${res.problems.length ? `（${res.problems.length} 个问题）` : ''}`);
    if (res.problems.length) {
      L('问题：');
      res.problems.forEach((p) => L(`- ${p}`));
    }
    if (res.warnings.length) {
      L('提醒：');
      res.warnings.forEach((w) => L(`- ${w}`));
    }
  } else if (res.command === 'state-check') {
    L(`[gsd state-check] 项目根：${root}`);
    const i = res.info || {};
    if (i.phase !== undefined) {
      L(`当前阶段：${i.phase ?? '—'}；当前步骤：${i.step ?? '（缺失）'}；更新时间：${i.updated ?? '（缺失）'}`);
    }
    if (i.phaseDir) L(`阶段目录：${i.phaseDir}`);
    else if (i.phase) L('阶段目录：（未找到）');
    if (i.roadmapStatus) L(`ROADMAP 阶段状态：${i.roadmapStatus}`);
    L(`结论：${res.ok ? '通过' : res.fatal ? '无法校验' : '未通过'}`);
    if (res.problems.length) {
      L('问题：');
      res.problems.forEach((p) => L(`- ${p}`));
    }
    if (res.warnings.length) {
      L('提醒：');
      res.warnings.forEach((w) => L(`- ${w}`));
    }
  } else if (res.command === 'next') {
    L(`[gsd next] 项目根：${root}`);
    const i = res.info || {};
    if (i.initialized === false) {
      L('状态：尚未初始化（无 .planning/）');
    } else {
      L(`当前阶段：${i.phase ?? '—'}；当前步骤：${i.step ?? '（缺失）'}${i.updated ? `；更新时间：${i.updated}` : ''}`);
      if (i.phaseDir) L(`阶段目录：${i.phaseDir}`);
      if (i.roadmapStatus) L(`ROADMAP 阶段状态：${i.roadmapStatus}`);
      if (i.phaseFiles && i.phaseFiles.length) L(`已有产物：${i.phaseFiles.join(', ')}`);
      if (i.missingForStep && i.missingForStep.length) L(`本步骤缺少：${i.missingForStep.join(', ')}`);
    }
    if (res.problems.length) {
      L('问题：');
      res.problems.forEach((p) => L(`- ${p}`));
    }
    if (res.warnings.length) {
      L('提醒：');
      res.warnings.forEach((w) => L(`- ${w}`));
    }
    L(`建议下一步：${res.suggestion}`);
  }
  return lines.join('\n');
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(`[gsd] ${e.message}`);
    console.error('运行 node <skill目录>/scripts/gsd.mjs --help 查看用法');
    process.exit(2);
  }

  if (args.help) {
    console.log(HELP);
    process.exit(0);
  }
  if (!args.command) {
    console.error(HELP);
    process.exit(2);
  }

  const commands = { 'init-check': cmdInitCheck, 'state-check': cmdStateCheck, next: cmdNext };
  const fn = commands[args.command];
  if (!fn) {
    console.error(`[gsd] 未知命令：${args.command}`);
    console.error('运行 node <skill目录>/scripts/gsd.mjs --help 查看用法');
    process.exit(2);
  }

  const root = resolve(args.root);
  let res;
  try {
    res = fn(root);
  } catch (e) {
    console.error(`[gsd] 内部错误：${e.message}`);
    process.exit(2);
  }
  res.root = root;
  res.planningDir = planningDir(root);

  const code = res.fatal ? 2 : res.ok ? 0 : 1;
  if (args.json) {
    console.log(JSON.stringify({ ...res, exitCode: code }, null, 2));
  } else {
    console.log(formatResult(res, root));
  }
  process.exit(code);
}

main();
