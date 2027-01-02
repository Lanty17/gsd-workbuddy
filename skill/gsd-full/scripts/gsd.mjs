#!/usr/bin/env node
// gsd.mjs — GSD full-tier validation helper (zero dependencies, Node 18+).
// Commands: init-check | state-check | next | config-check | coverage | verify-collect | verify-fingerprint | audit | health | milestone-close
// Exit codes: 0 ok / 1 check failed / 2 usage or environment error

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const STEPS = ['discuss', 'plan', 'execute', 'verify', 'ship', 'milestone', 'done'];
const ROOT_FILES = ['PROJECT.md', 'REQUIREMENTS.md', 'ROADMAP.md', 'STATE.md'];
const STATE_FIELDS = ['当前阶段', '当前步骤', '更新时间'];
const STATE_SECTIONS = ['已完成', '下一步', '关键决策', '未决问题'];
const REQ_STATUSES = ['待做', '进行中', '完成', '取消'];

const CONFIG_DEFAULTS = {
  research: 'auto',
  plan_check: true,
  plan_check_rounds: 2,
  subagents: true,
  wave_parallel: true,
  uat_mode: 'coverage-aware',
  commit: 'suggest',
  archive_on_milestone_close: false,
  ui_phase: false,
};

const CONFIG_RULES = {
  research: { type: 'string', values: ['auto', 'off'] },
  plan_check: { type: 'boolean' },
  plan_check_rounds: { type: 'integer', min: 0, max: 5 },
  subagents: { type: 'boolean' },
  wave_parallel: { type: 'boolean' },
  uat_mode: { type: 'string', values: ['coverage-aware', 'all'] },
  commit: { type: 'string', values: ['suggest', 'never'] },
  archive_on_milestone_close: { type: 'boolean' },
  ui_phase: { type: 'boolean' },
};

const HELP = `gsd (full) — GSD full-tier validation helper

用法:
  node <skill目录>/scripts/gsd.mjs <command> [options]

命令:
  init-check       校验 .planning/ 结构：根四件套、目标 / 需求表 / 阶段表、STATE 关键字段；config.json 存在时一并校验
  state-check      校验 STATE.md：必填字段、步骤枚举（含 milestone）、更新时间、当前阶段目录
  next             输出当前阶段 / 步骤 / 已有产物与建议下一步（全量档文案）
  config-check     校验 .planning/config.json（缺失 = 默认值；未知键 warning；类型/枚举/范围错 problem）
  coverage         需求闭环追踪：需求是否被 PLAN（计划）与 VERIFICATION / UAT（验证）引用
  verify-collect   从当前阶段 VERIFICATION.md 收集待用户确认的验收项（config.uat_mode=all 时列出全部；默认 方式=human 或 结果!=pass）
  verify-fingerprint  为当前阶段生成 VERIFICATION 指纹行（默认覆盖全部 XX-NN-SUMMARY.md 与各 SUMMARY「改动文件」所列文件，重算 sha256）；Verifier 结束时把输出整行粘贴进 VERIFICATION.md
  audit            一致性审计：完成阶段产物齐全、UAT/VERIFICATION 无 fail、需求闭环、阶段目录与 ROADMAP 对齐（同时扫 phases/ 与 archive/）；VERIFICATION 指纹重查（无指纹按 SUMMARY mtime 兜底，stale 记 problem）
  health           只读概览：当前状态、各阶段产物矩阵、需求统计、config 摘要、里程碑记录数
  milestone-close  里程碑关闭：校验全部阶段完成、需求闭环、无未决项，向 MILESTONES.md 追加记录；config.archive_on_milestone_close=true 或 --archive 时归档 phases/（哨兵目录排除）

选项:
  --root <dir>     项目根目录（默认当前目录）
  --json           输出机器可读 JSON（含 exitCode）
  --dry-run        仅用于 milestone-close：只报告，不写文件、不移动目录
  --archive        仅用于 milestone-close：把 .planning/phases/* 移到 .planning/archive/milestone-<日期>/
  --version <X.Y|X.Y.Z>  仅用于 milestone-close：归档目录改为 .planning/archive/milestone-v<X.Y|X.Y.Z>/，MILESTONES 记录加「- 版本：v<X.Y|X.Y.Z>」
  --allow-open-items  仅用于 milestone-close：存在未决项（STATE「未决问题」/ SUMMARY「遗留问题」）时降为提醒放行
  -h, --help       显示本帮助

退出码:
  0  通过 / 可用
  1  校验发现问题
  2  用法或环境错误（如缺少 .planning/）
`;

class UsageError extends Error {}

const VERSION_RE = /^\d+\.\d+(\.\d+)?$/;

function parseArgs(argv) {
  const out = { command: null, root: process.cwd(), json: false, help: false, archive: false, dryRun: false, version: null, allowOpenItems: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--archive') out.archive = true;
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '--allow-open-items') out.allowOpenItems = true;
    else if (a === '--version') {
      const v = argv[++i];
      if (!v) throw new UsageError('--version 需要一个版本号参数（形如 1.2 或 1.2.3）');
      if (!VERSION_RE.test(v)) throw new UsageError(`--version 需要形如 X.Y 或 X.Y.Z 的版本号，实际是：${v}`);
      out.version = v;
    } else if (a.startsWith('--version=')) {
      const v = a.slice('--version='.length);
      if (!VERSION_RE.test(v)) throw new UsageError(`--version 需要形如 X.Y 或 X.Y.Z 的版本号，实际是：${v}`);
      out.version = v;
    } else if (a === '-h' || a === '--help') out.help = true;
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
  return { md, phase, step, updated, fields: { 当前阶段: phaseRaw, 当前步骤: stepRaw, 更新时间: updated } };
}

function padPhase(p) {
  if (p == null) return null;
  const s = String(p).trim();
  return /^\d+$/.test(s) ? s.padStart(2, '0') : null;
}

function phaseSearchBases(root) {
  const pd = planningDir(root);
  const bases = [];
  const active = join(pd, 'phases');
  if (isDir(active)) bases.push(active);
  const arch = join(pd, 'archive');
  if (isDir(arch)) {
    let ms = [];
    try {
      ms = readdirSync(arch).sort();
    } catch {
      ms = [];
    }
    for (const m of ms) {
      const mp = join(arch, m);
      if (isDir(mp)) bases.push(mp);
    }
  }
  return bases;
}

function listFilesIn(dirPath) {
  try {
    return readdirSync(dirPath).filter((f) => isFile(join(dirPath, f))).sort();
  } catch {
    return [];
  }
}

function allPhaseDirs(root) {
  const out = [];
  const active = join(planningDir(root), 'phases');
  for (const base of phaseSearchBases(root)) {
    let names = [];
    try {
      names = readdirSync(base);
    } catch {
      continue;
    }
    for (const n of names.filter((d) => isDir(join(base, d))).sort()) {
      out.push({ name: n, path: join(base, n), archived: base !== active });
    }
  }
  return out;
}

function findPhaseDirs(root, phase) {
  const id = padPhase(phase);
  if (!id) return [];
  return allPhaseDirs(root).filter((e) => e.name.startsWith(id + '-'));
}

function phaseFiles(root, phase) {
  const dirs = findPhaseDirs(root, phase);
  const first = dirs.length ? dirs[0] : null;
  return {
    dir: first ? first.name : null,
    path: first ? first.path : null,
    archived: first ? first.archived : false,
    files: first ? listFilesIn(first.path) : [],
  };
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

function readRequirements(root) {
  const md = readText(join(planningDir(root), 'REQUIREMENTS.md'));
  const rows = [];
  if (md) {
    for (const line of md.split(/\r?\n/)) {
      const t = line.trim();
      if (!t.startsWith('|')) continue;
      if (/^\|[\s:|-]+\|$/.test(t)) continue;
      const cells = splitRow(t);
      if (cells.length < 4) continue;
      if (cells[0] === '编号') continue;
      rows.push({ id: cells[0], text: cells[1], priority: cells[2], status: cells[3] });
    }
  }
  return { md, rows };
}

function splitRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((s) => s.trim());
}

function findTable(md, requiredCols) {
  if (!md) return { header: null, colIndex: null, rows: [] };
  const lines = md.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (!l.startsWith('|')) continue;
    const cells = splitRow(l);
    if (!requiredCols.every((c) => cells.includes(c))) continue;
    const colIndex = {};
    for (const c of requiredCols) colIndex[c] = cells.indexOf(c);
    const rows = [];
    for (let j = i + 1; j < lines.length; j++) {
      const l2 = lines[j].trim();
      if (!l2.startsWith('|')) {
        if (rows.length) break;
        // allow separator line directly after header
        continue;
      }
      if (/^\|[\s:|-]+\|$/.test(l2)) continue;
      const c2 = splitRow(l2);
      if (c2.length < 2) continue;
      rows.push(c2);
    }
    return { header: cells, colIndex, rows };
  }
  return { header: null, colIndex: null, rows: [] };
}

function readConfig(root) {
  const p = join(planningDir(root), 'config.json');
  const problems = [];
  const warnings = [];
  const effective = { ...CONFIG_DEFAULTS };
  if (!existsSync(p)) {
    return { exists: false, path: p, raw: null, problems, warnings, effective };
  }
  const raw = readText(p);
  let obj;
  try {
    obj = JSON.parse(raw);
  } catch (e) {
    problems.push(`config.json 不是合法 JSON：${e.message}`);
    return { exists: true, path: p, raw, problems, warnings, effective };
  }
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    problems.push('config.json 顶层必须是一个 JSON 对象');
    return { exists: true, path: p, raw, problems, warnings, effective };
  }
  for (const [k, v] of Object.entries(obj)) {
    const rule = CONFIG_RULES[k];
    if (!rule) {
      warnings.push(`config.json 未知键：${k}（已忽略）`);
      continue;
    }
    if (rule.type === 'boolean') {
      if (typeof v !== 'boolean') {
        problems.push(`config.json 键 ${k} 应为 boolean，实际是 ${JSON.stringify(v)}`);
        continue;
      }
    } else if (rule.type === 'integer') {
      if (typeof v !== 'number' || !Number.isInteger(v)) {
        problems.push(`config.json 键 ${k} 应为整数，实际是 ${JSON.stringify(v)}`);
        continue;
      }
      if (typeof rule.min === 'number' && v < rule.min) {
        problems.push(`config.json 键 ${k} 应在 ${rule.min}–${rule.max} 之间，实际是 ${v}`);
        continue;
      }
      if (typeof rule.max === 'number' && v > rule.max) {
        problems.push(`config.json 键 ${k} 应在 ${rule.min}–${rule.max} 之间，实际是 ${v}`);
        continue;
      }
    } else if (rule.type === 'string') {
      if (typeof v !== 'string') {
        problems.push(`config.json 键 ${k} 应为字符串，实际是 ${JSON.stringify(v)}`);
        continue;
      }
      if (rule.values && !rule.values.includes(v)) {
        problems.push(`config.json 键 ${k} 只能取 ${rule.values.map((x) => JSON.stringify(x)).join(' / ')}，实际是 ${JSON.stringify(v)}`);
        continue;
      }
    }
    effective[k] = v;
  }
  return { exists: true, path: p, raw, problems, warnings, effective };
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normStatus(s) {
  const t = String(s ?? '').trim();
  for (const x of REQ_STATUSES) if (t.startsWith(x)) return x;
  return t;
}

function mentions(text, id) {
  if (!text) return false;
  const re = new RegExp(`(^|[^A-Za-z0-9_-])${escapeRe(id)}([^A-Za-z0-9_-]|$)`);
  return re.test(text);
}

function collectPhaseTexts(root, fileRe) {
  const out = [];
  for (const base of phaseSearchBases(root)) {
    let dirs = [];
    try {
      dirs = readdirSync(base).filter((d) => isDir(join(base, d))).sort();
    } catch {
      continue;
    }
    for (const d of dirs) {
      const dp = join(base, d);
      for (const f of listFilesIn(dp)) {
        if (!fileRe.test(f)) continue;
        const t = readText(join(dp, f));
        if (t) out.push(t);
      }
    }
  }
  return out;
}

function computeCoverage(root) {
  const req = readRequirements(root);
  const planTexts = collectPhaseTexts(root, /-\d+-PLAN\.md$/);
  const verifyTexts = collectPhaseTexts(root, /-(VERIFICATION|UAT)\.md$/);
  const problems = [];
  const warnings = [];
  const items = [];
  for (const r of req.rows) {
    const planned = planTexts.some((t) => mentions(t, r.id));
    const verified = verifyTexts.some((t) => mentions(t, r.id));
    const status = normStatus(r.status);
    items.push({ id: r.id, status, planned, verified });
    if (status === '完成' && !verified) {
      problems.push(`需求 ${r.id} 状态为「完成」，但未在任何 VERIFICATION / UAT 中被引用`);
    }
    if ((status === '待做' || status === '进行中') && !planned) {
      warnings.push(`需求 ${r.id} 状态为「${status}」，尚未在任何 PLAN 中被引用`);
    }
  }
  if (req.md === null) {
    problems.push('缺少 REQUIREMENTS.md');
  } else if (req.rows.length === 0) {
    problems.push('REQUIREMENTS.md 没有可解析的需求行（格式：| 编号 | 需求 | 优先级 | 状态 |）');
  }
  return { req, items, problems, warnings, planTexts: planTexts.length, verifyTexts: verifyTexts.length };
}

function sha256Hex(data) {
  return createHash('sha256').update(data).digest('hex');
}

// 指纹行约定：`- 指纹：sha256=<hex>；覆盖：<相对路径1>、<相对路径2>`
// hex = 按覆盖列表顺序，对每个文件内容取 sha256（hex），逐行拼接后再取一次 sha256；路径相对于项目根
function parseFingerprintLine(md) {
  const m = /^\s*-\s*指纹\s*[:：]\s*sha256=([0-9a-f]{64})\s*[；;]\s*覆盖\s*[:：]\s*(.+?)\s*$/m.exec(md || '');
  if (!m) return null;
  const covers = m[2].split(/[、,，]/).map((s) => s.trim()).filter(Boolean);
  return covers.length ? { hex: m[1].toLowerCase(), covers } : null;
}

function resolveCoverPath(rel, phaseDir, root) {
  const candidates = [join(phaseDir, rel)];
  if (root) candidates.push(join(root, rel));
  for (const p of candidates) {
    if (isFile(p)) return p;
  }
  return null;
}

// VERIFICATION 时效性（GAP-02）：
// 有指纹行 → 对覆盖文件重算 sha256 比对，不一致或文件缺失即 stale；
// 无指纹行 → 兜底：任一 XX-NN-SUMMARY.md 的 mtime 晚于 VERIFICATION 即 stale。
function verificationFreshness(phaseDir, files, root) {
  const vfName = files.find((f) => /-VERIFICATION\.md$/.test(f)) || null;
  if (!vfName) return null;
  const vfPath = join(phaseDir, vfName);
  const md = readText(vfPath);
  if (md === null) return null;
  const fp = parseFingerprintLine(md);
  if (fp) {
    const digests = [];
    for (const rel of fp.covers) {
      const p = resolveCoverPath(rel, phaseDir, root);
      if (!p) return { stale: true, mode: 'fingerprint', file: vfName, detail: `覆盖文件不存在：${rel}` };
      digests.push(sha256Hex(readFileSync(p)));
    }
    const hex = sha256Hex(digests.join('\n'));
    if (hex !== fp.hex) {
      return { stale: true, mode: 'fingerprint', file: vfName, detail: '覆盖文件重算 sha256 与指纹不匹配' };
    }
    return { stale: false, mode: 'fingerprint', file: vfName, covers: fp.covers };
  }
  let vfMtime;
  try {
    vfMtime = statSync(vfPath).mtimeMs;
  } catch {
    return null;
  }
  for (const f of files) {
    if (!/-\d+-SUMMARY\.md$/.test(f)) continue;
    let mt;
    try {
      mt = statSync(join(phaseDir, f)).mtimeMs;
    } catch {
      continue;
    }
    if (mt > vfMtime) {
      return { stale: true, mode: 'mtime', file: vfName, detail: `${f} 修改时间晚于 ${vfName}（旧报告无指纹，按 mtime 兜底）` };
    }
  }
  return { stale: false, mode: 'mtime', file: vfName };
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
  const cfg = readConfig(root);
  info.configExists = cfg.exists;
  if (cfg.exists) {
    problems.push(...cfg.problems);
    warnings.push(...cfg.warnings);
    info.config = cfg.effective;
  }
  return { command: 'init-check', ok: problems.length === 0, fatal: false, problems, warnings, info };
}

function cmdStateCheck(root) {
  const pd = planningDir(root);
  const problems = [];
  const warnings = [];
  const info = {};
  if (!isDir(pd)) {
    return { command: 'state-check', ok: false, fatal: true, problems: ['缺少 .planning/ 目录'], warnings, info };
  }
  const st = readState(root);
  if (st.md === null) {
    return { command: 'state-check', ok: false, fatal: true, problems: ['缺少 .planning/STATE.md'], warnings, info };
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
      info.phaseDir = dirs[0] ? dirs[0].name : null;
      info.phaseDirArchived = dirs[0] ? !!dirs[0].archived : false;
      if (dirs.length === 0) {
        if (st.step === 'discuss') {
          warnings.push(`阶段 ${id} 目录尚未创建（.planning/phases/${id}-<slug>/），写 CONTEXT.md 时创建`);
        } else if (st.step !== 'done' && st.step !== 'milestone' && st.step !== 'ship') {
          problems.push(`找不到阶段目录 .planning/phases/${id}-<slug>/`);
        }
      } else if (dirs.length > 1) {
        warnings.push(`阶段 ${id} 匹配到多个目录：${dirs.map((d) => d.name).join(', ')}`);
      }
      const roadmap = readRoadmap(root);
      const row = roadmap.phases.find((p) => p.id === id);
      info.roadmapStatus = row ? row.status : null;
      if (roadmap.phases.length && !row) warnings.push(`ROADMAP.md 阶段表没有阶段 ${id} 的行`);
    }
  } else if (st.step && st.step !== 'done' && st.step !== 'milestone') {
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
        '新项目：读项目现状（含可选 .planning/config.json，缺失 = 默认值）→ 用 AskUserQuestion 问 ≤3 个关键问题 → 按 templates 写 PROJECT / REQUIREMENTS / ROADMAP / STATE（见 references/loop.md §0 初始化）',
      info: { initialized: false },
    };
  }
  const st = readState(root);
  const roadmap = readRoadmap(root);
  const cfg = readConfig(root);
  const info = {
    initialized: true,
    phase: st.phase,
    step: st.step,
    updated: st.updated,
    phaseDir: null,
    phaseArchived: false,
    phaseFiles: [],
    roadmapStatus: null,
    missingForStep: [],
    config: cfg.exists ? cfg.effective : { ...CONFIG_DEFAULTS },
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
  const eff = info.config;
  let suggestion = '';
  if (!id) {
    if (step === 'done' || step === 'milestone') {
      suggestion = '全部阶段完成（步骤 done）。可运行 health 看总览，给收尾 / Ship 总结，或开始新里程碑。';
    } else {
      const first = roadmap.phases.find((p) => p.status !== '完成');
      suggestion = first
        ? `当前没有进行中的阶段：从阶段 ${first.id}（${first.name}）的 discuss 开始：写 .planning/phases/${first.id}-<slug>/${first.id}-CONTEXT.md，并把 STATE 当前阶段置 ${first.id}、步骤置 discuss。`
        : '当前没有进行中的阶段：先在 ROADMAP.md 定义阶段，再从阶段 01 的 discuss 开始。';
    }
  } else {
    const pf = phaseFiles(root, st.phase);
    info.phaseDir = pf.dir;
    info.phaseArchived = pf.archived;
    info.phaseFiles = pf.files;
    const row = roadmap.phases.find((p) => p.id === id);
    info.roadmapStatus = row ? row.status : null;
    const has = (re) => pf.files.some((f) => re.test(f));
    const missing = info.missingForStep;
    const dirLabel = pf.dir || `${id}-<slug>`;
    if (step === 'discuss') {
      if (!has(new RegExp(`^${id}-CONTEXT\\.md$`))) missing.push(`${id}-CONTEXT.md`);
      if (eff.ui_phase && !has(new RegExp(`^${id}-UI-SPEC\\.md$`))) missing.push(`${id}-UI-SPEC.md`);
      suggestion = `阶段 ${id} 的 discuss：读 ROADMAP / PROJECT（及 config.json），只问 1～3 个影响实现的决策，写 .planning/phases/${dirLabel}/${id}-CONTEXT.md${eff.ui_phase ? ` 与 ${id}-UI-SPEC.md（config.ui_phase=true）` : ''}，然后把 STATE 步骤置 plan。`;
    } else if (step === 'plan') {
      if (eff.research !== 'off' && !has(new RegExp(`^${id}-RESEARCH\\.md$`))) missing.push(`${id}-RESEARCH.md`);
      if (!has(new RegExp(`^${id}-\\d+-PLAN\\.md$`))) missing.push(`${id}-01-PLAN.md`);
      if (eff.plan_check && !has(new RegExp(`^${id}-VALIDATION\\.md$`))) missing.push(`${id}-VALIDATION.md`);
      suggestion = `阶段 ${id} 的 plan：${eff.research !== 'off' ? `派 Researcher 写 ${id}-RESEARCH.md（事实带来源）；` : 'config.research=off，在 PLAN 注明调研关闭；'}派 Planner 子代理起草 ${id}-01-PLAN.md（含执行方式），过 10 条计划自检；${eff.plan_check ? `派 PlanChecker 复核（最多 ${eff.plan_check_rounds} 轮）写 ${id}-VALIDATION.md；` : 'config.plan_check=false，主会话自检并在 VALIDATION 写「已关闭」；'}然后把 STATE 步骤置 execute。`;
      if (info.roadmapStatus === '完成') {
        warnings.push(`阶段 ${id} 在 ROADMAP.md 已标「完成」：禁止重 plan（确要重做须用户明示放行，并把决定记入 STATE「关键决策」、ROADMAP 状态回退「进行中」，旧产物不删）`);
      }
    } else if (step === 'execute') {
      if (!has(new RegExp(`^${id}-\\d+-SUMMARY\\.md$`))) missing.push(`${id}-01-SUMMARY.md`);
      suggestion = `阶段 ${id} 的 execute：按依赖分 wave ${eff.wave_parallel ? '并行' : '串行'}执行${eff.subagents ? '（默认派 Executor；可并行同波同消息派发）' : '（config.subagents=false，主会话直接做并在 SUMMARY 写例外）'}；写 ${id}-01-SUMMARY.md（每 plan 一份，记 wave 与子代理），然后把 STATE 步骤置 verify。`;
    } else if (step === 'verify') {
      if (!has(new RegExp(`^${id}-VERIFICATION\\.md$`))) missing.push(`${id}-VERIFICATION.md`);
      if (!has(new RegExp(`^${id}-UAT\\.md$`))) missing.push(`${id}-UAT.md`);
      suggestion = `阶段 ${id} 的 verify：派 Verifier 子代理写 ${id}-VERIFICATION.md（表头含 方式 auto|human）；运行 verify-collect 收集待确认项${eff.uat_mode === 'coverage-aware' ? '（config.uat_mode=coverage-aware：只问 human / 非 pass 项）' : '（config.uat_mode=all：全部验收项都问）'}；用 AskUserQuestion 逐条确认（1 问 = 1 条验收项，一次最多 2 条）并写 ${id}-UAT.md；全过后更新 ROADMAP / REQUIREMENTS，进下一阶段（最后阶段则置 ship 或 milestone）。`;
    } else if (step === 'ship') {
      suggestion = `阶段 ${id} 的 ship（可选）：按 references/loop.md「ship」检查 git status / diff 并给提交 / PR 操作指引（不自动执行）；完成后把 STATE 步骤置 milestone。`;
    } else if (step === 'milestone') {
      suggestion = `阶段 ${id} 的 milestone：可派 Auditor 做语义审计；运行 audit（须 exit 0）；运行 milestone-close 写 .planning/MILESTONES.md${eff.archive_on_milestone_close ? '（config.archive_on_milestone_close=true，将自动归档 phases/）' : '（需要归档时加 --archive）'}；然后把 STATE 步骤置 done（或新里程碑 discuss）。`;
    } else if (step === 'done') {
      suggestion = 'STATE 步骤为 done：全部阶段完成。可运行 health 看总览、给收尾 / Ship 总结，或开始新里程碑。';
    }
  }
  if (roadmap.phases.length === 0) warnings.push('ROADMAP.md 没有可解析的阶段行');
  if (id && roadmap.phases.length && !roadmap.phases.some((p) => p.id === id)) {
    warnings.push(`ROADMAP.md 阶段表没有阶段 ${id} 的行`);
  }
  return { command: 'next', ok: problems.length === 0, fatal: false, problems, warnings, suggestion, info };
}

function cmdConfigCheck(root) {
  const pd = planningDir(root);
  if (!isDir(pd)) {
    return { command: 'config-check', ok: false, fatal: true, problems: ['缺少 .planning/ 目录'], warnings: [], info: {} };
  }
  const cfg = readConfig(root);
  return {
    command: 'config-check',
    ok: cfg.problems.length === 0,
    fatal: false,
    problems: cfg.problems,
    warnings: cfg.warnings,
    info: { exists: cfg.exists, path: cfg.path, config: cfg.effective },
  };
}

function cmdCoverage(root) {
  const pd = planningDir(root);
  if (!isDir(pd)) {
    return { command: 'coverage', ok: false, fatal: true, problems: ['缺少 .planning/ 目录'], warnings: [], info: {} };
  }
  const c = computeCoverage(root);
  const reqMissing = c.req.md === null;
  if (reqMissing) {
    return { command: 'coverage', ok: false, fatal: true, problems: ['缺少 .planning/REQUIREMENTS.md'], warnings: [], info: {} };
  }
  const stats = {
    total: c.items.length,
    planned: c.items.filter((i) => i.planned).length,
    verified: c.items.filter((i) => i.verified).length,
  };
  return { command: 'coverage', ok: c.problems.length === 0, fatal: false, problems: c.problems, warnings: c.warnings, info: { items: c.items, stats } };
}

function cmdVerifyCollect(root) {
  const pd = planningDir(root);
  if (!isDir(pd)) {
    return { command: 'verify-collect', ok: false, fatal: true, problems: ['缺少 .planning/ 目录'], warnings: [], info: {} };
  }
  const st = readState(root);
  if (st.md === null) {
    return { command: 'verify-collect', ok: false, fatal: true, problems: ['缺少 .planning/STATE.md'], warnings: [], info: {} };
  }
  const id = st.phase ? padPhase(st.phase) : null;
  const cp = phaseFiles(root, st.phase);
  const cfg = readConfig(root);
  const uatAll = cfg.effective.uat_mode === 'all';
  const warnings = [];
  if (cfg.problems.length) warnings.push('config.json 有校验问题，已按默认值处理（先运行 config-check）');
  const info = { phase: id, phaseDir: cp.dir, phaseArchived: cp.archived, file: null, total: 0, uatMode: cfg.effective.uat_mode, collect: [] };
  const problems = [];
  if (!id || !cp.dir) {
    return { command: 'verify-collect', ok: false, fatal: false, problems: [`当前阶段未找到阶段目录（phase=${st.phase ?? '—'}）`], warnings, info };
  }
  const fname = `${id}-VERIFICATION.md`;
  if (!cp.files.includes(fname)) {
    return { command: 'verify-collect', ok: false, fatal: false, problems: [`缺少 ${fname}（阶段 ${id} 的 verify 尚未执行或未写核查表）`], warnings, info };
  }
  info.file = fname;
  const md = readText(join(cp.path, fname));
  const fr = verificationFreshness(cp.path, cp.files, root);
  if (fr && fr.stale) {
    return {
      command: 'verify-collect',
      ok: false,
      fatal: false,
      problems: [`${fname} 已过期（stale）：${fr.detail}`],
      warnings,
      info,
    };
  }
  const required = ['核查项', '类型', '方式', '结果', '证据'];
  const tb = findTable(md, required);
  if (!tb.header) {
    return {
      command: 'verify-collect',
      ok: false,
      fatal: false,
      problems: [`${fname} 缺少必需表头（需同时包含列：${required.join(' / ')}）`],
      warnings,
      info,
    };
  }
  const items = [];
  for (const r of tb.rows) {
    const item = r[tb.colIndex['核查项']] ?? '';
    const type = r[tb.colIndex['类型']] ?? '';
    const mode = (r[tb.colIndex['方式']] ?? '').toLowerCase();
    const result = (r[tb.colIndex['结果']] ?? '').toLowerCase();
    const evidence = r[tb.colIndex['证据']] ?? '';
    if (uatAll || mode === 'human' || result !== 'pass') {
      items.push({ item, type, mode: mode || 'unknown', result: result || 'unknown', evidence });
    }
  }
  items.forEach((it, i) => (it.index = i + 1));
  info.total = tb.rows.length;
  info.collect = items;
  if (items.length === 0) {
    info.message = uatAll ? 'VERIFICATION 没有核查项。' : '无需用户确认项：VERIFICATION 全部为 auto 且 pass（config.uat_mode=all 时列出全部）。';
  }
  return { command: 'verify-collect', ok: true, fatal: false, problems, warnings, info };
}

// 为当前阶段生成可粘贴的 VERIFICATION 指纹行（GAP-02）：
// 默认覆盖集 = 全部 XX-NN-SUMMARY.md + 各 SUMMARY「改动文件」行所列文件（路径相对项目根）
function cmdVerifyFingerprint(root) {
  const pd = planningDir(root);
  if (!isDir(pd)) {
    return { command: 'verify-fingerprint', ok: false, fatal: true, problems: ['缺少 .planning/ 目录'], warnings: [], info: {} };
  }
  const st = readState(root);
  if (st.md === null) {
    return { command: 'verify-fingerprint', ok: false, fatal: true, problems: ['缺少 .planning/STATE.md'], warnings: [], info: {} };
  }
  const id = st.phase ? padPhase(st.phase) : null;
  const cp = phaseFiles(root, st.phase);
  const info = { phase: id, phaseDir: cp.dir, covers: [], line: null };
  if (!id || !cp.dir) {
    return { command: 'verify-fingerprint', ok: false, fatal: false, problems: [`当前阶段未找到阶段目录（phase=${st.phase ?? '—'}）`], warnings: [], info };
  }
  const summaries = cp.files.filter((f) => new RegExp(`^${id}-\\d+-SUMMARY\\.md$`).test(f));
  if (summaries.length === 0) {
    return { command: 'verify-fingerprint', ok: false, fatal: false, problems: [`阶段 ${id} 缺少 ${id}-01-SUMMARY.md，无法计算指纹`], warnings: [], info };
  }
  const covers = [];
  const seen = new Set();
  const addCover = (rel) => {
    const k = rel.replace(/\\/g, '/');
    if (!seen.has(k)) {
      seen.add(k);
      covers.push(k);
    }
  };
  for (const f of summaries) {
    const abs = join(cp.path, f);
    addCover(relative(root, abs));
    const md = readText(abs);
    const changed = field(md, '改动文件');
    if (changed) {
      for (const item of changed.split(/[、,，]/)) {
        const p = item.trim().replace(/^`+/, '').replace(/`+$/, '');
        if (p) addCover(p.replace(/\\/g, '/'));
      }
    }
  }
  const missing = covers.filter((rel) => !isFile(join(root, rel)));
  if (missing.length) {
    return { command: 'verify-fingerprint', ok: false, fatal: false, problems: missing.map((m) => `覆盖文件不存在：${m}`), warnings: [], info };
  }
  const digests = covers.map((rel) => sha256Hex(readFileSync(join(root, rel))));
  const hex = sha256Hex(digests.join('\n'));
  info.covers = covers;
  info.line = `- 指纹：sha256=${hex}；覆盖：${covers.join('、')}`;
  return { command: 'verify-fingerprint', ok: true, fatal: false, problems: [], warnings: [], info };
}

function cmdAudit(root) {
  const pd = planningDir(root);
  if (!isDir(pd)) {
    return { command: 'audit', ok: false, fatal: true, problems: ['缺少 .planning/ 目录'], warnings: [], info: {} };
  }
  const problems = [];
  const warnings = [];
  for (const f of ROOT_FILES) {
    if (!existsSync(join(pd, f))) problems.push(`缺少根文件：${f}`);
  }
  const st = readState(root);
  const roadmap = readRoadmap(root);
  const info = { phases: [], requirements: null };

  if (st.md !== null) {
    for (const k of STATE_FIELDS) if (!st.fields[k]) problems.push(`STATE.md 缺少字段：${k}`);
    if (st.step && !STEPS.includes(st.step)) {
      problems.push(`STATE.md 当前步骤「${st.step}」非法，应为：${STEPS.join(' / ')}`);
    }
    for (const s of STATE_SECTIONS) {
      if (!new RegExp(`^##\\s+${s}\\s*$`, 'm').test(st.md)) warnings.push(`STATE.md 缺少小节：## ${s}`);
    }
  }
  if (roadmap.md === null) {
    problems.push('缺少 ROADMAP.md');
  } else if (roadmap.phases.length === 0) {
    problems.push('ROADMAP.md 没有可解析的阶段行（格式：| 01 | 名称 | 目标 | 状态 |）');
  }

  const entries = allPhaseDirs(root);

  for (const p of roadmap.phases) {
    const dirs = entries.filter((e) => e.name.startsWith(p.id + '-'));
    const done = p.status === '完成';
    const art = { CONTEXT: false, RESEARCH: false, PLAN: 0, SUMMARY: 0, VALIDATION: false, VERIFICATION: false, UAT: false, UI_SPEC: false };
    if (dirs.length) {
      const dirPath = dirs[0].path;
      const files = listFilesIn(dirPath);
      art.CONTEXT = files.some((f) => new RegExp(`^${p.id}-CONTEXT\\.md$`).test(f));
      art.RESEARCH = files.some((f) => new RegExp(`^${p.id}-RESEARCH\\.md$`).test(f));
      art.PLAN = files.filter((f) => new RegExp(`^${p.id}-\\d+-PLAN\\.md$`).test(f)).length;
      art.SUMMARY = files.filter((f) => new RegExp(`^${p.id}-\\d+-SUMMARY\\.md$`).test(f)).length;
      art.VALIDATION = files.some((f) => new RegExp(`^${p.id}-VALIDATION\\.md$`).test(f));
      art.VERIFICATION = files.some((f) => new RegExp(`^${p.id}-VERIFICATION\\.md$`).test(f));
      art.UAT = files.some((f) => new RegExp(`^${p.id}-UAT\\.md$`).test(f));
      art.UI_SPEC = files.some((f) => new RegExp(`^${p.id}-UI-SPEC\\.md$`).test(f));

      if (art.UAT) {
        const md = readText(join(dirPath, `${p.id}-UAT.md`));
        const tb = findTable(md, ['验收项', '结果']);
        if (!tb.header) {
          warnings.push(`阶段 ${p.id} 的 ${p.id}-UAT.md 未找到验收表（需含列：验收项 / 结果）`);
        } else {
          for (const r of tb.rows) {
            const res = (r[tb.colIndex['结果']] ?? '').toLowerCase();
            if (res.includes('fail')) problems.push(`阶段 ${p.id} 的 UAT 含未通过项：${r[tb.colIndex['验收项']]}`);
          }
        }
      }
      if (art.VERIFICATION) {
        const md = readText(join(dirPath, `${p.id}-VERIFICATION.md`));
        const tb = findTable(md, ['核查项', '结果']);
        if (!tb.header) {
          warnings.push(`阶段 ${p.id} 的 ${p.id}-VERIFICATION.md 未找到核查表（需含列：核查项 / 结果）`);
        } else {
          for (const r of tb.rows) {
            const res = (r[tb.colIndex['结果']] ?? '').toLowerCase();
            if (res === 'fail') problems.push(`阶段 ${p.id} 的 VERIFICATION 含 fail 项：${r[tb.colIndex['核查项']]}`);
            else if (res === 'gap') warnings.push(`阶段 ${p.id} 的 VERIFICATION 含 gap 项：${r[tb.colIndex['核查项']]}`);
          }
        }
      }
    }
    if (done) {
      if (dirs.length === 0) {
        problems.push(`阶段 ${p.id} 在 ROADMAP 标记为「完成」，但找不到阶段目录（.planning/phases/ 与 .planning/archive/ 均无 ${p.id}-<slug>/）`);
      } else {
        if (!art.CONTEXT) problems.push(`阶段 ${p.id} 标记完成但缺少 ${p.id}-CONTEXT.md`);
        if (art.PLAN === 0) problems.push(`阶段 ${p.id} 标记完成但缺少 ${p.id}-01-PLAN.md`);
        if (art.SUMMARY === 0) problems.push(`阶段 ${p.id} 标记完成但缺少 ${p.id}-01-SUMMARY.md`);
        if (!art.VERIFICATION) warnings.push(`阶段 ${p.id} 标记完成但缺少 ${p.id}-VERIFICATION.md（gsd-min 产物或未写；由 ${p.id}-UAT.md 兜底）`);
        if (!art.UAT) problems.push(`阶段 ${p.id} 标记完成但缺少 ${p.id}-UAT.md`);
        if (art.VERIFICATION) {
          const fr = verificationFreshness(dirs[0].path, listFilesIn(dirs[0].path), root);
          if (fr && fr.stale) problems.push(`阶段 ${p.id} 的 ${fr.file} 已过期（stale）：${fr.detail}`);
        }
      }
    }
    info.phases.push({ id: p.id, name: p.name, status: p.status, dir: dirs[0] ? dirs[0].name : null, archived: dirs[0] ? !!dirs[0].archived : false, artifacts: art });
  }

  for (const e of entries) {
    if (!roadmap.phases.some((p) => e.name.startsWith(p.id + '-'))) {
      warnings.push(`阶段目录 ${e.name} 未在 ROADMAP.md 阶段表中登记`);
    }
  }

  const cov = computeCoverage(root);
  info.requirements = { total: cov.items.length, planned: cov.items.filter((i) => i.planned).length, verified: cov.items.filter((i) => i.verified).length };
  problems.push(...cov.problems);
  warnings.push(...cov.warnings);

  return { command: 'audit', ok: problems.length === 0, fatal: false, problems, warnings, info };
}

function cmdHealth(root) {
  const pd = planningDir(root);
  if (!isDir(pd)) {
    return { command: 'health', ok: false, fatal: true, problems: ['缺少 .planning/ 目录'], warnings: [], info: {} };
  }
  const st = readState(root);
  if (st.md === null) {
    return { command: 'health', ok: false, fatal: true, problems: ['缺少 .planning/STATE.md'], warnings: [], info: {} };
  }
  const roadmap = readRoadmap(root);
  const req = readRequirements(root);
  const cfg = readConfig(root);
  const entries = allPhaseDirs(root);
  const phases = roadmap.phases.map((p) => {
    const hit = entries.find((e) => e.name.startsWith(p.id + '-')) || null;
    const files = hit ? listFilesIn(hit.path) : [];
    const has = (re) => files.some((f) => re.test(f));
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      dir: hit ? hit.name : null,
      archived: hit ? !!hit.archived : false,
      artifacts: {
        CONTEXT: has(new RegExp(`^${p.id}-CONTEXT\\.md$`)),
        RESEARCH: has(new RegExp(`^${p.id}-RESEARCH\\.md$`)),
        PLAN: files.filter((f) => new RegExp(`^${p.id}-\\d+-PLAN\\.md$`).test(f)).length,
        SUMMARY: files.filter((f) => new RegExp(`^${p.id}-\\d+-SUMMARY\\.md$`).test(f)).length,
        VALIDATION: has(new RegExp(`^${p.id}-VALIDATION\\.md$`)),
        VERIFICATION: has(new RegExp(`^${p.id}-VERIFICATION\\.md$`)),
        UAT: has(new RegExp(`^${p.id}-UAT\\.md$`)),
        UI_SPEC: has(new RegExp(`^${p.id}-UI-SPEC\\.md$`)),
      },
    };
  });
  const reqStats = { total: req.rows.length, 完成: 0, 取消: 0, 进行中: 0, 待做: 0, 其他: 0 };
  for (const r of req.rows) {
    const s = normStatus(r.status);
    if (['完成', '取消', '进行中', '待做'].includes(s)) reqStats[s]++;
    else reqStats.其他++;
  }
  const msMd = readText(join(pd, 'MILESTONES.md'));
  const milestones = { exists: msMd !== null, sections: msMd ? (msMd.match(/^##\s+/gm) || []).length : 0 };
  const info = {
    phase: st.phase,
    step: st.step,
    updated: st.updated,
    phases,
    requirements: reqStats,
    config: { exists: cfg.exists, values: cfg.effective },
    milestones,
  };
  return { command: 'health', ok: true, fatal: false, problems: [], warnings: [], info };
}

function todayLocal() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// 未决项审计（GAP-03）：STATE「未决问题」非「无」的行 + 完成阶段 SUMMARY「遗留问题」非「无」的行
function collectOpenItems(root, roadmap) {
  const out = [];
  const noneRe = /^(—|–|-|无)$/;
  const st = readState(root);
  if (st.md) {
    const sec = section(st.md, '未决问题');
    for (const line of sec.split(/\r?\n/)) {
      const t = line.trim();
      if (!t) continue;
      const content = t.replace(/^[-*]\s+/, '').trim();
      if (!content || noneRe.test(content)) continue;
      if (/^\[x\]/i.test(content)) continue;
      out.push(`STATE.md「未决问题」：${content}`);
    }
  }
  for (const p of roadmap.phases) {
    if (p.status !== '完成') continue;
    const dirs = findPhaseDirs(root, p.id);
    if (!dirs.length) continue;
    for (const f of listFilesIn(dirs[0].path)) {
      if (!new RegExp(`^${p.id}-\\d+-SUMMARY\\.md$`).test(f)) continue;
      const md = readText(join(dirs[0].path, f));
      const v = field(md, '遗留问题');
      if (v && !noneRe.test(v.trim())) out.push(`阶段 ${p.id} ${f}「遗留问题」：${v.trim()}`);
    }
  }
  return out;
}

function cmdMilestoneClose(root, args) {
  const pd = planningDir(root);
  if (!isDir(pd)) {
    return { command: 'milestone-close', ok: false, fatal: true, problems: ['缺少 .planning/ 目录'], warnings: [], info: {} };
  }
  const problems = [];
  const warnings = [];
  const roadmap = readRoadmap(root);
  const req = readRequirements(root);
  const cfg = readConfig(root);
  const phasesBase = join(pd, 'phases');
  const date = todayLocal();
  const version = args.version || null;
  const archiveFromConfig = !args.archive && cfg.effective.archive_on_milestone_close === true;
  const doArchive = !!args.archive || archiveFromConfig;
  if (cfg.problems.length) warnings.push('config.json 有校验问题，已按默认值处理（先运行 config-check）');
  const archiveName = version ? `milestone-v${version}` : `milestone-${date}`;
  const info = { date, version, dryRun: !!args.dryRun, archive: doArchive, archiveFromConfig, archiveName, phases: [], requirements: null, milestonesPath: join(pd, 'MILESTONES.md'), written: false, appended: false, archived: [] };

  if (roadmap.md === null) problems.push('缺少 ROADMAP.md');
  else if (roadmap.phases.length === 0) problems.push('ROADMAP.md 没有可解析的阶段行');
  for (const p of roadmap.phases) {
    info.phases.push({ id: p.id, name: p.name, status: p.status });
    if (p.status !== '完成') problems.push(`阶段 ${p.id}「${p.name}」状态为「${p.status}」，不是「完成」`);
  }
  if (req.md === null) problems.push('缺少 REQUIREMENTS.md');
  else if (req.rows.length === 0) problems.push('REQUIREMENTS.md 没有可解析的需求行');
  for (const r of req.rows) {
    const s = normStatus(r.status);
    if (s !== '完成' && s !== '取消') problems.push(`需求 ${r.id} 状态为「${r.status}」，尚未闭环（应为 完成 / 取消）`);
  }
  const stats = { total: req.rows.length, 完成: req.rows.filter((r) => normStatus(r.status) === '完成').length, 取消: req.rows.filter((r) => normStatus(r.status) === '取消').length };
  info.requirements = stats;

  // 未决项审计（GAP-03）：非空即拦截，中断在写 MILESTONES / 移动目录之前
  const openItems = collectOpenItems(root, roadmap);
  info.openItems = openItems;
  if (openItems.length) {
    if (args.allowOpenItems) {
      for (const it of openItems) warnings.push(`未决项放行（--allow-open-items）：${it}`);
    } else {
      problems.push(...openItems);
    }
  }

  if (problems.length) {
    return { command: 'milestone-close', ok: false, fatal: false, problems, warnings, info };
  }

  const phaseList = roadmap.phases.map((p) => `${p.id} ${p.name}`).join('、');
  const blockLines = [`## ${date} 里程碑关闭`, '', `- 阶段：${phaseList}`, `- 需求：共 ${stats.total} 条（完成 ${stats.完成} / 取消 ${stats.取消}）`];
  if (version) blockLines.push(`- 版本：v${version}`);
  const block = blockLines.join('\n');
  info.section = block;

  const msPath = info.milestonesPath;
  const existing = readText(msPath) || '';
  const already = existing.includes(block);
  info.alreadyRecorded = already;

  const archiveSrc = phasesBase;
  const archiveDest = join(pd, 'archive', archiveName);
  const phaseDirs = isDir(phasesBase)
    ? readdirSync(phasesBase)
        .filter((d) => isDir(join(phasesBase, d)))
        .sort()
    : [];
  // 哨兵目录排除（GAP-03）：不移动、保留在 phases/，给 warning
  const SENTINEL_RE = /^(999\.|0-)/;
  for (const d of phaseDirs.filter((x) => SENTINEL_RE.test(x))) {
    warnings.push(`哨兵目录不归档，保留在 phases/：${d}`);
  }
  const moveDirs = phaseDirs.filter((d) => !SENTINEL_RE.test(d));
  info.willArchive = doArchive ? moveDirs : [];

  if (args.dryRun) {
    info.message = `dry-run：将${already ? '跳过追加' : '追加'} MILESTONES.md 记录${doArchive ? `，并归档 ${phaseDirs.length} 个阶段目录${archiveFromConfig ? '（config.archive_on_milestone_close=true）' : ''}` : ''}。`;
    return { command: 'milestone-close', ok: true, fatal: false, problems, warnings, info };
  }

  try {
    if (!already) {
      if (existing) {
        const sep = existing.endsWith('\n\n') ? '' : existing.endsWith('\n') ? '\n' : '\n\n';
        writeFileSync(msPath, existing + sep + block + '\n', 'utf8');
        info.appended = true;
      } else {
        writeFileSync(msPath, `# 里程碑记录\n\n${block}\n`, 'utf8');
        info.appended = true;
      }
      info.written = true;
    } else {
      info.message = 'MILESTONES.md 已存在相同记录，跳过追加。';
    }
    if (doArchive && moveDirs.length) {
      if (!isDir(archiveDest)) mkdirSync(archiveDest, { recursive: true });
      for (const d of moveDirs) {
        const src = join(archiveSrc, d);
        const dst = join(archiveDest, d);
        if (existsSync(dst)) {
          warnings.push(`归档目标已存在，跳过：${d}`);
          continue;
        }
        renameSync(src, dst);
        info.archived.push(d);
      }
    }
  } catch (e) {
    return { command: 'milestone-close', ok: false, fatal: false, problems: [`写入 / 归档失败：${e.message}`], warnings, info };
  }
  return { command: 'milestone-close', ok: true, fatal: false, problems, warnings, info };
}

function formatResult(res, root) {
  const lines = [];
  const L = (s = '') => lines.push(s);
  const printProblems = () => {
    if (res.problems.length) {
      L('问题：');
      res.problems.forEach((p) => L(`- ${p}`));
    }
    if (res.warnings.length) {
      L('提醒：');
      res.warnings.forEach((w) => L(`- ${w}`));
    }
  };
  const cmd = res.command;

  if (cmd === 'init-check') {
    L(`[gsd init-check] 项目根：${root}`);
    L(`结论：${res.ok ? '通过' : res.fatal ? '无法校验' : '未通过'}${res.problems.length ? `（${res.problems.length} 个问题）` : ''}`);
    if (res.info && res.info.configExists) L('config.json：存在，已一并校验');
    printProblems();
  } else if (cmd === 'state-check') {
    L(`[gsd state-check] 项目根：${root}`);
    const i = res.info || {};
    if (i.phase !== undefined) {
      L(`当前阶段：${i.phase ?? '—'}；当前步骤：${i.step ?? '（缺失）'}；更新时间：${i.updated ?? '（缺失）'}`);
    }
    if (i.phaseDir) L(`阶段目录：${i.phaseDir}${i.phaseDirArchived ? '（已归档）' : ''}`);
    else if (i.phase) L('阶段目录：（未找到）');
    if (i.roadmapStatus) L(`ROADMAP 阶段状态：${i.roadmapStatus}`);
    L(`结论：${res.ok ? '通过' : res.fatal ? '无法校验' : '未通过'}`);
    printProblems();
  } else if (cmd === 'next') {
    L(`[gsd next] 项目根：${root}`);
    const i = res.info || {};
    if (i.initialized === false) {
      L('状态：尚未初始化（无 .planning/）');
    } else {
      L(`当前阶段：${i.phase ?? '—'}；当前步骤：${i.step ?? '（缺失）'}${i.updated ? `；更新时间：${i.updated}` : ''}`);
      if (i.phaseDir) L(`阶段目录：${i.phaseDir}${i.phaseArchived ? '（已归档）' : ''}`);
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
  } else if (cmd === 'config-check') {
    L(`[gsd config-check] 项目根：${root}`);
    const i = res.info || {};
    if (i.exists === false) L('config.json：不存在（使用默认值）');
    else if (i.exists) L(`config.json：${i.path}`);
    L(`结论：${res.ok ? '通过' : '未通过'}`);
    printProblems();
    if (i.config) {
      L('生效配置：');
      for (const [k, v] of Object.entries(i.config)) L(`  ${k} = ${JSON.stringify(v)}`);
    }
  } else if (cmd === 'coverage') {
    L(`[gsd coverage] 项目根：${root}`);
    const i = res.info || {};
    if (i.items) {
      L('编号 | 状态 | 计划(PLAN) | 验证(VERIFICATION/UAT)');
      for (const it of i.items) L(`${it.id} | ${it.status} | ${it.planned ? 'yes' : 'no'} | ${it.verified ? 'yes' : 'no'}`);
      const s = i.stats || {};
      L(`统计：需求 ${s.total ?? 0} 条，已计划 ${s.planned ?? 0}，已验证 ${s.verified ?? 0}`);
    }
    L(`结论：${res.ok ? '通过' : res.fatal ? '无法校验' : '未通过'}`);
    printProblems();
  } else if (cmd === 'verify-collect') {
    L(`[gsd verify-collect] 项目根：${root}`);
    const i = res.info || {};
    if (!res.ok) {
      printProblems();
    } else {
      L(`阶段 ${i.phase} / ${i.file}：核查项 ${i.total} 条，待用户确认 ${i.collect.length} 条`);
      if (i.collect.length === 0) {
        L(i.message || '无需用户确认项。');
      } else {
        i.collect.forEach((it) => {
          L(`${it.index}. [${it.mode} / ${it.result}] ${it.item}  —— 证据：${it.evidence}`);
        });
        L('提醒：1 问 = 1 条验收项，一次最多问 2 条，多条分轮；禁止合并成一句「是否通过」。');
      }
      if (res.warnings.length) {
        L('提醒：');
        res.warnings.forEach((w) => L(`- ${w}`));
      }
    }
  } else if (cmd === 'verify-fingerprint') {
    L(`[gsd verify-fingerprint] 项目根：${root}`);
    const i = res.info || {};
    if (!res.ok) {
      printProblems();
    } else {
      L(`阶段 ${i.phase} / ${i.phaseDir}：覆盖 ${i.covers.length} 个文件`);
      L('指纹行（整行粘贴到 VERIFICATION.md）：');
      L(i.line);
    }
  } else if (cmd === 'audit') {
    L(`[gsd audit] 项目根：${root}`);
    const i = res.info || {};
    if (i.phases) {
      for (const p of i.phases) {
        const a = p.artifacts;
        L(`阶段 ${p.id}（${p.status}）：CONTEXT=${a.CONTEXT ? '✓' : '–'} RESEARCH=${a.RESEARCH ? '✓' : '–'} PLAN=${a.PLAN} SUMMARY=${a.SUMMARY} VALIDATION=${a.VALIDATION ? '✓' : '–'} VERIFICATION=${a.VERIFICATION ? '✓' : '–'} UAT=${a.UAT ? '✓' : '–'}`);
      }
    }
    L(`结论：${res.ok ? '通过' : res.fatal ? '无法校验' : '未通过'}${res.problems.length ? `（${res.problems.length} 个问题）` : ''}`);
    printProblems();
  } else if (cmd === 'health') {
    L(`[gsd health] 项目根：${root}`);
    const i = res.info || {};
    if (res.fatal) {
      printProblems();
    } else {
      L(`当前阶段：${i.phase ?? '—'}；当前步骤：${i.step ?? '（缺失）'}；更新时间：${i.updated ?? '（缺失）'}`);
      L('阶段产物：');
      for (const p of i.phases || []) {
        const a = p.artifacts;
        L(`  ${p.id} ${p.name} [${p.status}]${p.archived ? '（归档）' : ''} CONTEXT=${a.CONTEXT ? '✓' : '–'} RESEARCH=${a.RESEARCH ? '✓' : '–'} PLAN=${a.PLAN} SUMMARY=${a.SUMMARY} VALIDATION=${a.VALIDATION ? '✓' : '–'} VERIFICATION=${a.VERIFICATION ? '✓' : '–'} UAT=${a.UAT ? '✓' : '–'} UI=${a.UI_SPEC ? '✓' : '–'}`);
      }
      const r = i.requirements || {};
      L(`需求统计：共 ${r.total ?? 0} 条（完成 ${r.完成 ?? 0} / 进行中 ${r.进行中 ?? 0} / 待做 ${r.待做 ?? 0} / 取消 ${r.取消 ?? 0}）`);
      L(`config.json：${i.config && i.config.exists ? '存在（已自定义）' : '不存在（全部默认值）'}`);
      if (i.config && i.config.values) {
        L(`  生效：research=${i.config.values.research}, plan_check=${i.config.values.plan_check}, plan_check_rounds=${i.config.values.plan_check_rounds}, subagents=${i.config.values.subagents}, wave_parallel=${i.config.values.wave_parallel}, uat_mode=${i.config.values.uat_mode}, commit=${i.config.values.commit}, archive_on_milestone_close=${i.config.values.archive_on_milestone_close}, ui_phase=${i.config.values.ui_phase}`);
      }
      L(`MILESTONES.md：${i.milestones && i.milestones.exists ? `存在，${i.milestones.sections} 条记录` : '不存在'}`);
    }
  } else if (cmd === 'milestone-close') {
    L(`[gsd milestone-close] 项目根：${root}`);
    const i = res.info || {};
    if (res.fatal) {
      printProblems();
    } else if (!res.ok) {
      L(`结论：未通过（${res.problems.length} 个问题）；未修改任何文件`);
      printProblems();
    } else {
      if (i.dryRun) L('模式：dry-run（不写文件、不移动目录）');
      if (i.version) L(`版本：v${i.version}`);
      if (i.alreadyRecorded) L('MILESTONES.md：已存在相同记录，跳过追加');
      else if (i.written) L(`MILESTONES.md：已写入记录（${i.date}）`);
      if (i.archive) {
        if (i.archived && i.archived.length) L(`已归档 ${i.archived.length} 个阶段目录 → .planning/archive/${i.archiveName}/：${i.archived.join(', ')}`);
        else if (i.willArchive && i.willArchive.length) L(`将归档 ${i.willArchive.length} 个阶段目录 → .planning/archive/${i.archiveName}/`);
        else L('归档：没有需要移动的阶段目录');
      }
      if (i.message) L(i.message);
      if (res.warnings.length) {
        L('提醒：');
        res.warnings.forEach((w) => L(`- ${w}`));
      }
      L('结论：通过');
    }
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
  const commands = {
    'init-check': (root) => cmdInitCheck(root),
    'state-check': (root) => cmdStateCheck(root),
    next: (root) => cmdNext(root),
    'config-check': (root) => cmdConfigCheck(root),
    coverage: (root) => cmdCoverage(root),
    'verify-collect': (root) => cmdVerifyCollect(root),
    'verify-fingerprint': (root) => cmdVerifyFingerprint(root),
    audit: (root) => cmdAudit(root),
    health: (root) => cmdHealth(root),
    'milestone-close': (root) => cmdMilestoneClose(root, args),
  };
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
