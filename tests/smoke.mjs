#!/usr/bin/env node
// tests/smoke.mjs — zero-dependency smoke tests for the three gsd skill tiers.
// Run: node tests/smoke.mjs   (exit 0 all pass / exit 1 any failure)

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(ROOT, 'skill');
const tmpDirs = [];
let passed = 0;
let failed = 0;
const failures = [];
let currentGroup = '';

function group(name, fn) {
  currentGroup = name;
  const before = failed;
  try {
    fn();
  } catch (e) {
    failed++;
    failures.push(`[${name}] 例外：${e && e.stack ? e.stack.split('\n')[0] : e}`);
  }
  console.log(`${failed === before ? '✓' : '✗'} ${name}`);
}

function check(name, cond, detail = '') {
  if (cond) passed++;
  else {
    failed++;
    failures.push(`[${currentGroup}] ${name}${detail ? ' — ' + detail : ''}`);
  }
}

function eq(name, actual, expected) {
  check(name, actual === expected, `实际=${JSON.stringify(actual)} 期望=${JSON.stringify(expected)}`);
}

function mkTemp(prefix = 'gsd-smoke-') {
  const d = mkdtempSync(join(tmpdir(), prefix));
  tmpDirs.push(d);
  return d;
}

function write(p, content) {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content, 'utf8');
}

function listFiles(dir) {
  const out = [];
  (function walk(d, rel) {
    for (const name of readdirSync(d)) {
      const fp = join(d, name);
      const r = rel ? `${rel}/${name}` : name;
      if (statSync(fp).isDirectory()) walk(fp, r);
      else out.push(r);
    }
  })(dir, '');
  return out.sort();
}

function runNode(script, args, cwd = ROOT) {
  const r = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
  return { code: r.status, stdout: r.stdout || '', stderr: r.stderr || '', out: (r.stdout || '') + (r.stderr || '') };
}

function readSkillFrontmatter(tier) {
  const md = readFileSync(join(SKILL, `gsd-${tier}`, 'SKILL.md'), 'utf8');
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(md);
  const fm = {};
  if (m) {
    for (const line of m[1].split(/\r?\n/)) {
      const mm = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
      if (mm) fm[mm[1]] = mm[2].trim().replace(/^"(.*)"$/, '$1');
    }
  }
  return { md, fm };
}

// ---------- fixtures ----------
const PROJECT_MD = '# 项目：演示\n\n## 目标\n演示 GSD full 闭环\n\n## 成功标准\n- 可运行\n';
const REQ_DONE = '# 需求\n\n| 编号 | 需求 | 优先级 | 状态 |\n|---|---|---|---|\n| DEMO-01 | 演示功能 | 高 | 完成 |\n';
const ROADMAP_DONE = '# 路线图\n\n| 阶段 | 名称 | 目标 | 状态 |\n|---|---|---|---|\n| 01 | demo | 演示功能 | 完成 |\n\n## 阶段 01：演示\n- 交付物：功能\n- 验收标准：可用\n';
function stateMd(step = 'done') {
  return `# 状态\n\n- 当前阶段：01\n- 当前步骤：${step}\n- 更新时间：2027-01-01\n\n## 已完成\n- [x] 演示\n\n## 下一步\n- 无\n\n## 关键决策\n- 无\n\n## 未决问题\n- 无\n`;
}
const CONTEXT_MD = '# Phase 01 上下文\n\n## 目标\n演示\n\n## 决策\n- 直接做：小\n\n## 约束\n- 无\n\n## 非目标\n- 无\n';
const PLAN_MD = '# Phase 01 计划\n\n## 任务 1：实现 DEMO-01\n- 依赖：无\n- 文件：`a.txt`\n- 步骤：\n  1. 做\n- 验收：存在\n\n## 执行方式\n- 判定：主会话直接做\n- 子代理：无\n- 理由：单文件\n';
const SUMMARY_MD = '# Phase 01 执行摘要\n\n- 完成时间：2027-01-01\n- 改动文件：`a.txt`\n- 子代理：无\n- 结果：完成\n- 遗留问题：无\n';
const VERIFICATION_MD =
  '# Phase 01 执行核查\n\n- 核查时间：2027-01-01\n\n| 核查项 | 类型 | 方式 | 结果 | 证据 |\n|---|---|---|---|---|\n| DEMO-01 实现 | 需求 | auto | pass | 单测 6/6 |\n| 人工体验确认 | 验收标准 | human | pass | 待用户确认 |\n\n## 缺口清单\n- 无\n';
const UAT_MD = '# Phase 01 验收\n\n- 验收时间：2027-01-01\n- 确认方式：AskUserQuestion（2 条 / 1 轮）\n\n| 验收项 | 结果 | 备注 |\n|---|---|---|\n| 功能可用 | pass | 无 |\n';

function fixtureComplete() {
  const root = mkTemp('gsd-complete-');
  const pd = join(root, '.planning');
  write(join(pd, 'PROJECT.md'), PROJECT_MD);
  write(join(pd, 'REQUIREMENTS.md'), REQ_DONE);
  write(join(pd, 'ROADMAP.md'), ROADMAP_DONE);
  write(join(pd, 'STATE.md'), stateMd('done'));
  const ph = join(pd, 'phases', '01-demo');
  write(join(ph, '01-CONTEXT.md'), CONTEXT_MD);
  write(join(ph, '01-01-PLAN.md'), PLAN_MD);
  write(join(ph, '01-01-SUMMARY.md'), SUMMARY_MD);
  write(join(ph, '01-VERIFICATION.md'), VERIFICATION_MD);
  write(join(ph, '01-UAT.md'), UAT_MD);
  return root;
}

function fixtureGap() {
  const root = mkTemp('gsd-gap-');
  const pd = join(root, '.planning');
  write(join(pd, 'PROJECT.md'), PROJECT_MD);
  write(join(pd, 'REQUIREMENTS.md'), '# 需求\n\n| 编号 | 需求 | 优先级 | 状态 |\n|---|---|---|---|\n| DEMO-01 | 完成但未验证 | 高 | 完成 |\n| DEMO-02 | 进行中 | 中 | 进行中 |\n');
  write(join(pd, 'ROADMAP.md'), ROADMAP_DONE);
  write(join(pd, 'STATE.md'), stateMd('verify'));
  const ph = join(pd, 'phases', '01-demo');
  write(join(ph, '01-CONTEXT.md'), CONTEXT_MD);
  write(join(ph, '01-01-PLAN.md'), PLAN_MD + '\n- 需求：DEMO-01、DEMO-02\n');
  write(join(ph, '01-01-SUMMARY.md'), SUMMARY_MD);
  return root;
}

function skillScript(tier) {
  return join(SKILL, `gsd-${tier}`, 'scripts', 'gsd.mjs');
}

// ---------- group 1: structure ----------
const EXPECTED = {
  min: ['SKILL.md'],
  standard: [
    'SKILL.md', 'README.md',
    'references/loop.md', 'references/subagents.md', 'references/state-and-files.md', 'references/recovery.md',
    'references/caveman.md',
    'templates/PROJECT.md', 'templates/REQUIREMENTS.md', 'templates/ROADMAP.md', 'templates/STATE.md',
    'templates/CONTEXT.md', 'templates/RESEARCH.md', 'templates/PLAN.md', 'templates/SUMMARY.md',
    'templates/VERIFICATION.md', 'templates/UAT.md',
    'scripts/gsd.mjs',
  ],
  full: [
    'SKILL.md', 'README.md',
    'references/loop.md', 'references/subagents.md', 'references/state-and-files.md',
    'references/config.md', 'references/components.md', 'references/recovery.md',
    'references/caveman.md',
    'templates/PROJECT.md', 'templates/REQUIREMENTS.md', 'templates/ROADMAP.md', 'templates/STATE.md',
    'templates/CONTEXT.md', 'templates/RESEARCH.md', 'templates/PLAN.md', 'templates/VALIDATION.md',
    'templates/SUMMARY.md', 'templates/VERIFICATION.md', 'templates/UAT.md', 'templates/UI-SPEC.md',
    'templates/config.json', 'templates/MILESTONES.md',
    'scripts/gsd.mjs',
  ],
};
for (const k of Object.keys(EXPECTED)) EXPECTED[k].sort();

group('组 1 结构：三档文件集合与规格一致', () => {
  for (const tier of ['min', 'standard', 'full']) {
    const dir = join(SKILL, `gsd-${tier}`);
    check(`skill/gsd-${tier} 存在`, existsSync(dir));
    if (!existsSync(dir)) continue;
    const actual = listFiles(dir);
    eq(`gsd-${tier} 文件集合`, JSON.stringify(actual), JSON.stringify(EXPECTED[tier]));
  }
  check('skill/gsd 旧目录已不存在', !existsSync(join(SKILL, 'gsd')));
  const dirs = readdirSync(SKILL).filter((n) => statSync(join(SKILL, n)).isDirectory()).sort();
  eq('skill/ 下只有三档目录', JSON.stringify(dirs), JSON.stringify(['gsd-full', 'gsd-min', 'gsd-standard']));
});

// ---------- group 2: frontmatter ----------
group('组 2 frontmatter：必填键 / 版本 / 档位区分', () => {
  const REQUIRED_KEYS = ['name', 'description', 'description_zh', 'description_en', 'version', 'display_name', 'display_name_en', 'visibility'];
  const DISPLAY = { min: 'GSD Min', standard: 'GSD Standard', full: 'GSD Full' };
  for (const tier of ['min', 'standard', 'full']) {
    const { fm } = readSkillFrontmatter(tier);
    eq(`gsd-${tier} name`, fm.name, `gsd-${tier}`);
    eq(`gsd-${tier} version`, fm.version, '1.1.2');
    eq(`gsd-${tier} display_name`, fm.display_name, DISPLAY[tier]);
    for (const k of REQUIRED_KEYS) check(`gsd-${tier} 有 ${k}`, typeof fm[k] === 'string' && fm[k].length > 0);
    check(`gsd-${tier} description_zh 提普通问答不调用`, fm.description_zh.includes('普通问答'));
    check(`gsd-${tier} description_en 含 auto-trigger 否定`, /never auto-trigger/i.test(fm.description_en));
    check(`gsd-${tier} description_zh 含自身档位名`, fm.description_zh.includes(`gsd-${tier}`));
    check(`gsd-${tier} description_zh 含显式触发口径`, fm.description_zh.includes('用户显式 @ 本技能或点选本技能时必须走本 skill') && fm.description_zh.includes('先调用 Skill 工具加载'));
    check(`gsd-${tier} description === description_zh`, fm.description === fm.description_zh);
    check(`gsd-${tier} description_en 含显式触发口径`, fm.description_en.includes('first call the Skill tool to load it'));
  }
  const minFm = readSkillFrontmatter('min').fm;
  const stdFm = readSkillFrontmatter('standard').fm;
  const fullFm = readSkillFrontmatter('full').fm;
  check('min 仅明确要求时使用', minFm.description_zh.includes('仅当') && minFm.description_zh.includes('gsd-min'));
  check('standard 为默认档', stdFm.description_zh.includes('默认用本档'));
  check('full 仅明确要求时使用', fullFm.description_zh.includes('仅') && fullFm.description_zh.includes('gsd-full'));
});

// ---------- group 3: min constraints ----------
group('组 3 gsd-min：单文件约束与内容要点', () => {
  const dir = join(SKILL, 'gsd-min');
  for (const sub of ['scripts', 'references', 'templates']) {
    check(`gsd-min 无 ${sub}/ 子目录`, !existsSync(join(dir, sub)));
  }
  const md = readFileSync(join(dir, 'SKILL.md'), 'utf8');
  const lines = md.split(/\r?\n/).length;
  check('gsd-min 行数 160–230', lines >= 160 && lines <= 230, `实际 ${lines}`);
  for (const kw of ['初始化', 'discuss', 'plan', 'execute', 'verify', '4 条自检', '1 问 = 1 条', 'AskUserQuestion', '恢复', 'gsd-standard', 'gsd-full', 'git commit', '显式触发硬规则']) {
    check(`gsd-min 含关键词「${kw}」`, md.includes(kw));
  }
});

// ---------- group 4: standard script ----------
group('组 4 gsd-standard 脚本：3 命令 / 退出码 / --json', () => {
  const S = skillScript('standard');
  for (const cmd of ['init-check', 'state-check', 'next']) {
    const r = runNode(S, [cmd, '--root', ROOT]);
    eq(`standard ${cmd} @仓库根`, r.code, 0);
  }
  const fxStd = fixtureComplete();
  for (const cmd of ['init-check', 'state-check', 'next']) {
    const r = runNode(S, [cmd, '--root', fxStd]);
    eq(`standard ${cmd} @完整 fixture`, r.code, 0);
  }
  const empty = mkTemp('gsd-empty-');
  eq('standard state-check @空目录', runNode(S, ['state-check', '--root', empty]).code, 2);
  eq('standard init-check @空目录', runNode(S, ['init-check', '--root', empty]).code, 2);
  eq('standard next @空目录（给初始化建议）', runNode(S, ['next', '--root', empty]).code, 0);
  eq('standard 未知命令', runNode(S, ['foo']).code, 2);
  eq('standard --help', runNode(S, ['--help']).code, 0);
  const j = runNode(S, ['next', '--root', ROOT, '--json']);
  eq('standard next --json 退出码', j.code, 0);
  let parsed = null;
  try {
    parsed = JSON.parse(j.stdout);
  } catch {
    /* 留空 */
  }
  check('standard next --json 可解析且含 exitCode', !!(parsed && typeof parsed.exitCode === 'number' && parsed.exitCode === 0));

  // 本步骤缺产物纳入 state-check warnings（不阻断，向后兼容）
  const scFull = runNode(S, ['state-check', '--root', fxStd, '--json']);
  let scFullJson = null;
  try { scFullJson = JSON.parse(scFull.stdout); } catch { /* 留空 */ }
  eq('standard state-check @完整 fixture --json 退出码', scFull.code, 0);
  check('standard state-check @完整 fixture 无「缺少产物」提醒', !!(scFullJson && scFullJson.exitCode === 0 && !scFullJson.warnings.some((w) => w.includes('缺少产物'))));

  const fxVerifyGap = fixtureComplete();
  const phVerifyGap = join(fxVerifyGap, '.planning', 'phases', '01-demo');
  rmSync(join(phVerifyGap, '01-UAT.md'));
  rmSync(join(phVerifyGap, '01-VERIFICATION.md'));
  write(join(fxVerifyGap, '.planning', 'STATE.md'), stateMd('verify'));
  const scGap = runNode(S, ['state-check', '--root', fxVerifyGap, '--json']);
  let scGapJson = null;
  try { scGapJson = JSON.parse(scGap.stdout); } catch { /* 留空 */ }
  eq('standard state-check 缺 verify 产物退出码', scGap.code, 0);
  check('standard state-check 缺 verify 产物 exitCode/problems', !!(scGapJson && scGapJson.exitCode === 0 && scGapJson.problems.length === 0));
  check('standard state-check 缺 verify 产物 warnings 含两文件名', !!(scGapJson && scGapJson.warnings.some((w) => w.includes('01-VERIFICATION.md') && w.includes('01-UAT.md'))));

  const discussNoDir = mkTemp('gsd-discuss-nodir-');
  write(join(discussNoDir, '.planning', 'STATE.md'), stateMd('discuss'));
  const scDiscuss = runNode(S, ['state-check', '--root', discussNoDir, '--json']);
  let scDiscussJson = null;
  try { scDiscussJson = JSON.parse(scDiscuss.stdout); } catch { /* 留空 */ }
  eq('standard state-check discuss 未建目录退出码', scDiscuss.code, 0);
  check('standard state-check discuss 未建目录 warnings 含目录未建与 01-CONTEXT.md', !!(scDiscussJson && scDiscussJson.exitCode === 0 && scDiscussJson.warnings.some((w) => w.includes('目录尚未创建')) && scDiscussJson.warnings.some((w) => w.includes('01-CONTEXT.md'))));
});

// ---------- group 5: full script ----------
group('组 5 gsd-full 脚本：9 命令 / fixtures / 边界', () => {
  const S = skillScript('full');
  eq('full --help', runNode(S, ['--help']).code, 0);
  eq('full --help 列出 10 命令', ['init-check', 'state-check', 'next', 'config-check', 'coverage', 'verify-collect', 'verify-fingerprint', 'audit', 'health', 'milestone-close'].every((c) => runNode(S, ['--help']).stdout.includes(c)), true);
  const fullHelp = runNode(S, ['--help']).stdout;
  check('full --help 含 --version <X.Y|X.Y.Z>', fullHelp.includes('--version <X.Y|X.Y.Z>'));
  check('full --help 含 --allow-open-items', fullHelp.includes('--allow-open-items'));
  check('full --help 不含旧口径 --version <X.Y>', !fullHelp.includes('--version <X.Y>'));

  for (const cmd of ['init-check', 'state-check', 'next', 'health', 'config-check', 'coverage', 'audit']) {
    eq(`full ${cmd} @仓库根`, runNode(S, [cmd, '--root', ROOT]).code, 0);
  }
  const fxFull = fixtureComplete();
  eq('full state-check @完整 fixture', runNode(S, ['state-check', '--root', fxFull]).code, 0);
  eq('full next @完整 fixture', runNode(S, ['next', '--root', fxFull]).code, 0);

  const empty = mkTemp('gsd-empty-');
  eq('full state-check @空目录', runNode(S, ['state-check', '--root', empty]).code, 2);
  eq('full 未知命令', runNode(S, ['foo']).code, 2);
  const vcMissing = mkTemp('gsd-vc-missing-');
  write(join(vcMissing, '.planning', 'STATE.md'), stateMd('verify'));
  write(join(vcMissing, '.planning', 'phases', '01-demo', '01-CONTEXT.md'), CONTEXT_MD);
  eq('full verify-collect 缺 VERIFICATION → 1（fixture）', runNode(S, ['verify-collect', '--root', vcMissing]).code, 1);

  // complete fixture
  const good = fixtureComplete();
  eq('complete: coverage = 0', runNode(S, ['coverage', '--root', good]).code, 0);
  eq('complete: audit = 0', runNode(S, ['audit', '--root', good]).code, 0);
  eq('complete: health = 0', runNode(S, ['health', '--root', good]).code, 0);

  const vc = runNode(S, ['verify-collect', '--root', good]);
  eq('complete: verify-collect = 0', vc.code, 0);
  check('complete: verify-collect 含 human 项', vc.stdout.includes('人工体验确认'));
  check('complete: verify-collect 不含 auto+pass 项', !vc.stdout.includes('DEMO-01 实现'));
  check('complete: verify-collect 提醒 1 问 = 1 条', vc.stdout.includes('1 问 = 1 条'));

  const mc = runNode(S, ['milestone-close', '--root', good]);
  eq('complete: milestone-close = 0', mc.code, 0);
  const msPath = join(good, '.planning', 'MILESTONES.md');
  check('complete: 生成 MILESTONES.md', existsSync(msPath));
  const ms1 = existsSync(msPath) ? readFileSync(msPath, 'utf8') : '';
  check('complete: MILESTONES 记录含阶段与需求', ms1.includes('01 demo') && ms1.includes('完成 1'));
  const sections1 = (ms1.match(/^##\s+/gm) || []).length;
  eq('complete: 二次 milestone-close = 0', runNode(S, ['milestone-close', '--root', good]).code, 0);
  const ms2 = readFileSync(msPath, 'utf8');
  eq('complete: 二次关闭不重复追加', (ms2.match(/^##\s+/gm) || []).length, sections1);

  const arch = runNode(S, ['milestone-close', '--root', good, '--archive']);
  eq('complete: milestone-close --archive = 0', arch.code, 0);
  check('complete: phases/01-demo 已移入 archive', !existsSync(join(good, '.planning', 'phases', '01-demo')) && existsSync(join(good, '.planning', 'archive')));
  let archiveOk = false;
  try {
    const ad = join(good, '.planning', 'archive');
    archiveOk = readdirSync(ad).some((d) => d.startsWith('milestone-') && existsSync(join(ad, d, '01-demo', '01-UAT.md')));
  } catch {
    archiveOk = false;
  }
  check('complete: archive/milestone-<日期>/01-demo/01-UAT.md 存在', archiveOk);
  let dateDirOk = false;
  try {
    dateDirOk = readdirSync(join(good, '.planning', 'archive')).some((d) => /^milestone-\d{4}-\d{2}-\d{2}$/.test(d));
  } catch {
    dateDirOk = false;
  }
  check('无 --version: 归档目录仍为 milestone-<日期>', dateDirOk);

  // 回归：归档后各命令仍同时扫描 phases/ + archive/（AUDIT-01）
  for (const cmd of ['audit', 'coverage', 'state-check', 'health', 'verify-collect', 'next']) {
    eq(`归档后 ${cmd} = 0`, runNode(S, [cmd, '--root', good]).code, 0);
  }
  const nxArch = runNode(S, ['next', '--root', good]);
  check('归档后 next 识别阶段目录为已归档', nxArch.stdout.includes('01-demo') && nxArch.stdout.includes('已归档'));
  const vcArch = runNode(S, ['verify-collect', '--root', good]);
  check('归档后 verify-collect 仍能读到 VERIFICATION', vcArch.stdout.includes('人工体验确认'));

  // 回归：verify-collect 读取 config.uat_mode（AUDIT-02）
  const uatAll = fixtureComplete();
  write(join(uatAll, '.planning', 'config.json'), '{"uat_mode":"all"}');
  const vcAll = runNode(S, ['verify-collect', '--root', uatAll]);
  eq('uat_mode=all: verify-collect = 0', vcAll.code, 0);
  check('uat_mode=all: 列出全部 2 条核查项', vcAll.stdout.includes('待用户确认 2 条'));
  check('uat_mode=all: 含 auto+pass 项', vcAll.stdout.includes('DEMO-01 实现') && vcAll.stdout.includes('人工体验确认'));

  // 回归：milestone-close 读取 config.archive_on_milestone_close（AUDIT-03）
  const autoArch = fixtureComplete();
  write(join(autoArch, '.planning', 'config.json'), '{"archive_on_milestone_close":true}');
  const ma = runNode(S, ['milestone-close', '--root', autoArch]);
  eq('archive_on_milestone_close: milestone-close = 0', ma.code, 0);
  check('archive_on_milestone_close: 自动归档 phases/01-demo', !existsSync(join(autoArch, '.planning', 'phases', '01-demo')) && existsSync(join(autoArch, '.planning', 'archive')));
  eq('archive_on_milestone_close: 归档后 audit = 0', runNode(S, ['audit', '--root', autoArch]).code, 0);

  // 回归：min 形态（无 VERIFICATION）切 full 不阻断（AUDIT-04）
  const minStyle = fixtureComplete();
  rmSync(join(minStyle, '.planning', 'phases', '01-demo', '01-VERIFICATION.md'), { force: true });
  write(join(minStyle, '.planning', 'phases', '01-demo', '01-UAT.md'), UAT_MD.replace('| 功能可用 | pass | 无 |', '| 功能可用（DEMO-01） | pass | 无 |'));
  const audMin = runNode(S, ['audit', '--root', minStyle]);
  eq('min 形态: audit = 0（VERIFICATION 缺只 warning）', audMin.code, 0);
  check('min 形态: audit 输出提醒含 VERIFICATION', audMin.stdout.includes('提醒') && audMin.stdout.includes('VERIFICATION'));
  eq('min 形态: coverage = 0', runNode(S, ['coverage', '--root', minStyle]).code, 0);

  // 回归：GAP-02 verify-fingerprint 与指纹 stale 重查
  const fpFix = fixtureComplete();
  write(join(fpFix, 'a.txt'), 'demo content\n');
  const vfp = runNode(S, ['verify-fingerprint', '--root', fpFix]);
  eq('fingerprint: verify-fingerprint = 0', vfp.code, 0);
  check('fingerprint: 输出含 sha256=', vfp.stdout.includes('sha256='));
  const fpLine = vfp.stdout.split(/\r?\n/).find((l) => l.startsWith('- 指纹：sha256=')) || '';
  check('fingerprint: 指纹行含覆盖列表（SUMMARY 与改动文件）', fpLine.includes('；覆盖：') && fpLine.includes('01-01-SUMMARY.md') && fpLine.includes('a.txt'));
  const fpVerPath = join(fpFix, '.planning', 'phases', '01-demo', '01-VERIFICATION.md');
  write(fpVerPath, readFileSync(fpVerPath, 'utf8') + fpLine + '\n');
  eq('fingerprint: 粘贴指纹行后 audit = 0', runNode(S, ['audit', '--root', fpFix]).code, 0);
  const fpSumPath = join(fpFix, '.planning', 'phases', '01-demo', '01-01-SUMMARY.md');
  write(fpSumPath, readFileSync(fpSumPath, 'utf8') + '\n<!-- 事后改动 -->\n');
  const audFp = runNode(S, ['audit', '--root', fpFix]);
  eq('fingerprint: 篡改 SUMMARY 后 audit = 1（stale）', audFp.code, 1);
  check('fingerprint: audit 输出含 stale 字样', audFp.out.includes('stale'));
  eq('fingerprint: verify-collect stale = 1', runNode(S, ['verify-collect', '--root', fpFix]).code, 1);
  write(fpSumPath, SUMMARY_MD); // 还原内容 → 指纹重新匹配（指纹模式不看 mtime）
  eq('fingerprint: 还原 SUMMARY 后 audit = 0', runNode(S, ['audit', '--root', fpFix]).code, 0);

  // 回归：GAP-02 无指纹行 → SUMMARY mtime 兜底（双向）
  const mtFix = fixtureComplete();
  const mtVer = join(mtFix, '.planning', 'phases', '01-demo', '01-VERIFICATION.md');
  const mtSum = join(mtFix, '.planning', 'phases', '01-demo', '01-01-SUMMARY.md');
  utimesSync(mtVer, new Date(1000000), new Date(3000000));
  utimesSync(mtSum, new Date(1000000), new Date(2000000));
  eq('mtime 兜底: SUMMARY 早于 VERIFICATION → audit = 0', runNode(S, ['audit', '--root', mtFix]).code, 0);
  utimesSync(mtSum, new Date(1000000), new Date(4000000));
  const audMt = runNode(S, ['audit', '--root', mtFix]);
  eq('mtime 兜底: SUMMARY 晚于 VERIFICATION → audit = 1', audMt.code, 1);
  check('mtime 兜底: audit 输出含 stale 字样', audMt.out.includes('stale'));
  eq('mtime 兜底: verify-collect stale = 1', runNode(S, ['verify-collect', '--root', mtFix]).code, 1);

  // 回归：GAP-03 milestone-close --version
  const verFix = fixtureComplete();
  const mvVer = runNode(S, ['milestone-close', '--root', verFix, '--archive', '--version', '1.2']);
  eq('milestone-close --archive --version 1.2 = 0', mvVer.code, 0);
  check('milestone-v1.2 目录存在且含 01-demo 产物', existsSync(join(verFix, '.planning', 'archive', 'milestone-v1.2', '01-demo', '01-UAT.md')));
  check('MILESTONES 记录含 - 版本：v1.2', readFileSync(join(verFix, '.planning', 'MILESTONES.md'), 'utf8').includes('- 版本：v1.2'));
  eq('milestone-v1.2 归档后 audit = 0', runNode(S, ['audit', '--root', verFix]).code, 0);
  eq('milestone-close --version 格式错 = 2', runNode(S, ['milestone-close', '--root', mkTemp('gsd-ver-bad-'), '--version', '1']).code, 2);
  // 三段式版本号（ROADMAP 验收字面 1.1.0）
  const verFix3 = fixtureComplete();
  const mvVer3 = runNode(S, ['milestone-close', '--root', verFix3, '--archive', '--version', '1.1.0']);
  eq('milestone-close --archive --version 1.1.0 = 0', mvVer3.code, 0);
  check('milestone-v1.1.0 目录存在', existsSync(join(verFix3, '.planning', 'archive', 'milestone-v1.1.0', '01-demo', '01-UAT.md')));
  // 等号形式 --version= 与空格形式保持一致
  const verEq2 = fixtureComplete();
  const mvEq2 = runNode(S, ['milestone-close', '--root', verEq2, '--archive', '--version=1.2']);
  eq('milestone-close --archive --version=1.2 = 0', mvEq2.code, 0);
  check('milestone-v1.2 目录存在（--version=1.2）', existsSync(join(verEq2, '.planning', 'archive', 'milestone-v1.2', '01-demo', '01-UAT.md')));
  check('MILESTONES 记录含 - 版本：v1.2（--version=1.2）', readFileSync(join(verEq2, '.planning', 'MILESTONES.md'), 'utf8').includes('- 版本：v1.2'));
  const verEq3 = fixtureComplete();
  const mvEq3 = runNode(S, ['milestone-close', '--root', verEq3, '--archive', '--version=1.1.0']);
  eq('milestone-close --archive --version=1.1.0 = 0', mvEq3.code, 0);
  check('milestone-v1.1.0 目录存在（--version=1.1.0）', existsSync(join(verEq3, '.planning', 'archive', 'milestone-v1.1.0', '01-demo', '01-UAT.md')));
  check('MILESTONES 记录含 - 版本：v1.1.0（--version=1.1.0）', readFileSync(join(verEq3, '.planning', 'MILESTONES.md'), 'utf8').includes('- 版本：v1.1.0'));
  eq('milestone-close --version=1 = 2', runNode(S, ['milestone-close', '--root', mkTemp('gsd-ver-eq-bad-'), '--version=1']).code, 2);
  eq('milestone-close --version=abc = 2', runNode(S, ['milestone-close', '--root', mkTemp('gsd-ver-eq-bad-'), '--version=abc']).code, 2);

  // 回归：GAP-03 哨兵目录排除（--archive 路径）
  const sentFix = fixtureComplete();
  write(join(sentFix, '.planning', 'phases', '999.scratch', '999-CONTEXT.md'), '# 哨兵\n');
  write(join(sentFix, '.planning', 'phases', '0-inbox', 'note.md'), '# 哨兵\n');
  const mvSent = runNode(S, ['milestone-close', '--root', sentFix, '--archive']);
  eq('哨兵: milestone-close --archive = 0', mvSent.code, 0);
  check('哨兵: 输出 warning 提及 999.scratch', mvSent.out.includes('999.scratch'));
  check('哨兵: 999.scratch 未移动', existsSync(join(sentFix, '.planning', 'phases', '999.scratch')));
  check('哨兵: 0-inbox 未移动', existsSync(join(sentFix, '.planning', 'phases', '0-inbox')));
  check('哨兵: 01-demo 已正常归档', !existsSync(join(sentFix, '.planning', 'phases', '01-demo')) && existsSync(join(sentFix, '.planning', 'archive')));

  // 回归：GAP-03 哨兵目录排除（config 自动归档路径）
  const sentCfg = fixtureComplete();
  write(join(sentCfg, '.planning', 'config.json'), '{"archive_on_milestone_close":true}');
  write(join(sentCfg, '.planning', 'phases', '999.scratch', '999-CONTEXT.md'), '# 哨兵\n');
  const mvSentCfg = runNode(S, ['milestone-close', '--root', sentCfg]);
  eq('哨兵(config 自动归档): milestone-close = 0', mvSentCfg.code, 0);
  check('哨兵(config): 999.scratch 未移动', existsSync(join(sentCfg, '.planning', 'phases', '999.scratch')));
  check('哨兵(config): 01-demo 已正常归档', !existsSync(join(sentCfg, '.planning', 'phases', '01-demo')) && existsSync(join(sentCfg, '.planning', 'archive')));

  // 回归：GAP-03 未决项审计与 --allow-open-items
  const openFix = fixtureComplete();
  write(join(openFix, '.planning', 'STATE.md'), stateMd('done').replace('## 未决问题\n- 无', '## 未决问题\n- 待确认：错误提示文案'));
  const mvOpen = runNode(S, ['milestone-close', '--root', openFix, '--archive']);
  eq('未决项: milestone-close = 1', mvOpen.code, 1);
  check('未决项: 输出列出 STATE 未决条目', mvOpen.out.includes('待确认：错误提示文案'));
  check('未决项: 不写 MILESTONES.md', !existsSync(join(openFix, '.planning', 'MILESTONES.md')));
  check('未决项: 不移动阶段目录', existsSync(join(openFix, '.planning', 'phases', '01-demo')));
  const mvOpenAllow = runNode(S, ['milestone-close', '--root', openFix, '--archive', '--allow-open-items']);
  eq('未决项: --allow-open-items = 0', mvOpenAllow.code, 0);
  check('未决项: 放行时降为提醒', mvOpenAllow.out.includes('提醒') && mvOpenAllow.out.includes('--allow-open-items'));
  check('未决项: 放行后完成归档', existsSync(join(openFix, '.planning', 'archive')) && !existsSync(join(openFix, '.planning', 'phases', '01-demo')));
  const openVerFix = fixtureComplete();
  write(join(openVerFix, '.planning', 'STATE.md'), stateMd('done').replace('## 未决问题\n- 无', '## 未决问题\n- 待确认：错误提示文案'));
  const mvOpenVer = runNode(S, ['milestone-close', '--root', openVerFix, '--archive', '--allow-open-items', '--version=2.0']);
  eq('未决项: --allow-open-items + --version=2.0 = 0', mvOpenVer.code, 0);
  check('未决项: 放行后按 --version=2.0 归档', existsSync(join(openVerFix, '.planning', 'archive', 'milestone-v2.0', '01-demo', '01-UAT.md')));
  check('未决项: 放行后 MILESTONES 记录 - 版本：v2.0', readFileSync(join(openVerFix, '.planning', 'MILESTONES.md'), 'utf8').includes('- 版本：v2.0'));
  const openSum = fixtureComplete();
  write(join(openSum, '.planning', 'phases', '01-demo', '01-01-SUMMARY.md'), SUMMARY_MD.replace('- 遗留问题：无', '- 遗留问题：示例代码待清理'));
  const mvOpenSum = runNode(S, ['milestone-close', '--root', openSum]);
  eq('未决项: SUMMARY 遗留问题 → milestone-close = 1', mvOpenSum.code, 1);
  check('未决项: 输出列出 SUMMARY 遗留条目', mvOpenSum.out.includes('示例代码待清理'));

  // 回归：next 在 milestone 步骤不把 MILESTONES.md 列为缺项
  const msStep = fixtureComplete();
  write(join(msStep, '.planning', 'STATE.md'), stateMd('milestone'));
  const nxMs = runNode(S, ['next', '--root', msStep]);
  eq('next @ milestone = 0', nxMs.code, 0);
  check('next @ milestone 不列 MILESTONES.md 为缺项', !/本步骤缺少[^\n]*MILESTONES\.md/.test(nxMs.stdout));

  // 回归：GAP-07 重 plan 拦截（ROADMAP=完成 + 步骤=plan）
  const replanFix = fixtureComplete();
  write(join(replanFix, '.planning', 'STATE.md'), stateMd('plan'));
  const nxReplan = runNode(S, ['next', '--root', replanFix]);
  eq('重 plan 拦截: next = 0（warning 不阻断）', nxReplan.code, 0);
  check('重 plan 拦截: 输出含「禁止重 plan」拦截字样', nxReplan.out.includes('禁止重 plan'));
  check('重 plan 拦截: warning 提示放行条件', nxReplan.out.includes('关键决策') && nxReplan.out.includes('进行中'));

  // 回归：GAP-07 进行中阶段重 plan 无拦截 warning
  const inprogFix = fixtureComplete();
  write(join(inprogFix, '.planning', 'ROADMAP.md'), ROADMAP_DONE.replace('| 01 | demo | 演示功能 | 完成 |', '| 01 | demo | 演示功能 | 进行中 |'));
  write(join(inprogFix, '.planning', 'STATE.md'), stateMd('plan'));
  const nxInprog = runNode(S, ['next', '--root', inprogFix]);
  eq('进行中阶段重 plan: next = 0', nxInprog.code, 0);
  check('进行中阶段重 plan: 无「禁止重 plan」warning', !nxInprog.out.includes('禁止重 plan'));

  // gap fixture
  const gap = fixtureGap();
  eq('gap: coverage = 1', runNode(S, ['coverage', '--root', gap]).code, 1);
  eq('gap: audit = 1', runNode(S, ['audit', '--root', gap]).code, 1);
  const mg = runNode(S, ['milestone-close', '--root', gap]);
  eq('gap: milestone-close = 1', mg.code, 1);
  check('gap: milestone-close 失败不写 MILESTONES.md', !existsSync(join(gap, '.planning', 'MILESTONES.md')));
  check('gap: milestone-close 失败不建 archive', !existsSync(join(gap, '.planning', 'archive')));
  eq('gap: verify-collect 缺 VERIFICATION = 1', runNode(S, ['verify-collect', '--root', gap]).code, 1);

  // bad header fixture
  const badHeader = mkTemp('gsd-badhdr-');
  write(join(badHeader, '.planning', 'STATE.md'), stateMd('verify'));
  write(join(badHeader, '.planning', 'phases', '01-demo', '01-VERIFICATION.md'), '# 核查\n\n| 核查项 | 结果 |\n|---|---|\n| x | pass |\n');
  eq('bad-header: verify-collect = 1', runNode(S, ['verify-collect', '--root', badHeader]).code, 1);

  // config fixtures
  const cfgBad = mkTemp('gsd-cfg-bad-');
  write(join(cfgBad, '.planning', 'config.json'), '{"plan_check":"yes"}');
  eq('config: 类型错 → 1', runNode(S, ['config-check', '--root', cfgBad]).code, 1);
  const cfgBad2 = mkTemp('gsd-cfg-bad2-');
  write(join(cfgBad2, '.planning', 'config.json'), '{ bad json');
  eq('config: 非法 JSON → 1', runNode(S, ['config-check', '--root', cfgBad2]).code, 1);
  const cfgUnknown = mkTemp('gsd-cfg-unknown-');
  write(join(cfgUnknown, '.planning', 'config.json'), '{"foo":1,"research":"off"}');
  const cu = runNode(S, ['config-check', '--root', cfgUnknown]);
  eq('config: 未知键 → 0', cu.code, 0);
  check('config: 未知键给 warning', cu.out.includes('未知键'));
  const cfgMissing = mkTemp('gsd-cfg-missing-');
  mkdirSync(join(cfgMissing, '.planning'), { recursive: true });
  const cm = runNode(S, ['config-check', '--root', cfgMissing]);
  eq('config: 缺失 → 0', cm.code, 0);
  check('config: 缺失提示默认值', cm.out.includes('默认值'));
  const cfgRange = mkTemp('gsd-cfg-range-');
  write(join(cfgRange, '.planning', 'config.json'), '{"plan_check_rounds": 9}');
  eq('config: 范围错 → 1', runNode(S, ['config-check', '--root', cfgRange]).code, 1);

  // state-check step enum (full)
  const stepFix = mkTemp('gsd-step-');
  const sp = join(stepFix, '.planning');
  write(join(sp, 'PROJECT.md'), PROJECT_MD);
  write(join(sp, 'REQUIREMENTS.md'), REQ_DONE);
  write(join(sp, 'ROADMAP.md'), '# 路线图\n\n| 阶段 | 名称 | 目标 | 状态 |\n|---|---|---|---|\n| 01 | demo | 演示 | 进行中 |\n');
  write(join(sp, 'STATE.md'), stateMd('milestone'));
  mkdirSync(join(sp, 'phases', '01-demo'), { recursive: true });
  eq('full state-check 接受 milestone 步骤', runNode(S, ['state-check', '--root', stepFix]).code, 0);
  write(join(sp, 'STATE.md'), stateMd('bogus'));
  eq('full state-check 拒绝非法步骤', runNode(S, ['state-check', '--root', stepFix]).code, 1);

  // --json
  const jr = runNode(S, ['health', '--root', ROOT, '--json']);
  let pj = null;
  try {
    pj = JSON.parse(jr.stdout);
  } catch {
    /* 留空 */
  }
  check('full health --json 可解析且含 exitCode', !!(pj && typeof pj.exitCode === 'number' && pj.exitCode === 0));
});

// ---------- group 6: install ----------
function snapshotSkills() {
  const base = join(process.env.USERPROFILE || process.env.HOME || '', '.workbuddy', 'skills');
  const d = existsSync(base) ? base : join(homedirSafe(), '.workbuddy', 'skills');
  if (!existsSync(d)) return 'NO_SKILLS_DIR';
  const out = {};
  for (const n of readdirSync(d).sort()) {
    try {
      out[n] = statSync(join(d, n)).mtimeMs;
    } catch {
      out[n] = '?';
    }
  }
  return JSON.stringify(out);
}
function homedirSafe() {
  return process.env.USERPROFILE || process.env.HOME || '';
}

group('组 6 install.mjs：dry-run 不写盘 / 参数校验', () => {
  const INST = join(ROOT, 'scripts', 'install.mjs');
  const before = snapshotSkills();
  const r = runNode(INST, ['--profile', 'all', '--dry-run']);
  eq('install --profile all --dry-run = 0', r.code, 0);
  check('dry-run 输出三档', ['gsd-min', 'gsd-standard', 'gsd-full'].every((x) => r.out.includes(x)));
  const after = snapshotSkills();
  eq('dry-run 不改动 ~/.workbuddy/skills', after, before);
  const r2 = runNode(INST, ['--profile', 'all', '--dry-run', '--cleanup-legacy']);
  eq('install --dry-run --cleanup-legacy = 0', r2.code, 0);
  eq('dry-run cleanup 不改动 skills 目录', snapshotSkills(), before);
  eq('install 未知 profile = 2', runNode(INST, ['--profile', 'nope']).code, 2);
  eq('install 未知选项 = 2', runNode(INST, ['--bogus']).code, 2);
  eq('install --help = 0', runNode(INST, ['--help']).code, 0);
});

// ---------- group 7: explicit trigger chain ----------
group('组 7 显式触发链：硬规则与 done 路由三档一致', () => {
  const COMMON = [
    '显式触发硬规则',
    '第一步必须先调用 `Skill` 工具',
    '不得用 `Read` 读 SKILL.md 代替',
    '不得只凭旧上下文直接回答或只口头分析',
    '纯状态查询',
    '新需求 / 新问题',
    '视作新阶段',
    '`phases/XX-<slug>/` 阶段目录',
    '`ROADMAP.md` 加一行',
    '`REQUIREMENTS.md` 补条目',
    '`STATE.md` 置 `discuss` 并落盘',
    '再进 discuss',
  ];
  for (const tier of ['min', 'standard', 'full']) {
    const md = readFileSync(join(SKILL, `gsd-${tier}`, 'SKILL.md'), 'utf8');
    for (const kw of COMMON) {
      check(`gsd-${tier} 含「${kw}」`, md.includes(kw));
    }
    if (tier === 'min') {
      check('gsd-min 硬规则状态检测口径', md.includes('读 `.planning/STATE.md` 核对现状'));
    } else {
      check(`gsd-${tier} 硬规则状态检测口径`, md.includes('运行 `node <skill目录>/scripts/gsd.mjs next --root <项目根>` 或读 `STATE.md`'));
    }
  }
});

// ---------- group 8: loop continuity ----------
group('组 8 循环连续性：三档纪律逐字一致', () => {
  const COMMON = [
    '连续跑完一个循环',
    '一个阶段循环（discuss → plan → execute → verify）内一路跑到底',
    '不在步骤之间停下问「要不要继续」',
    '只有门禁要用户拍板时才停',
    '初始化路线图确认',
    'discuss 的关键决策',
    'plan 复核轮数用尽 / 阻塞 / 需求冲突',
    'verify 的 UAT',
    'Ship 确认',
    '`AskUserQuestion`',
    '问完接着跑，不结束回合等用户说继续',
    'UAT 全过并更新 `ROADMAP.md` / `STATE.md` 才算循环结束',
    '再停下汇报（可建议 `/clear`）',
  ];
  const ruleLines = {};
  for (const tier of ['min', 'standard', 'full']) {
    const md = readFileSync(join(SKILL, `gsd-${tier}`, 'SKILL.md'), 'utf8');
    for (const kw of COMMON) {
      check(`gsd-${tier} 含「${kw}」`, md.includes(kw));
    }
    ruleLines[tier] = md.split(/\r?\n/).find((l) => l.includes('连续跑完一个循环')) || '';
  }
  const { min, standard, full } = ruleLines;
  check(
    '三档「连续跑完一个循环」条目逐字一致',
    Boolean(min) && Boolean(standard) && Boolean(full) && min === standard && standard === full,
    `min=${min.length}字 standard=${standard.length}字 full=${full.length}字`,
  );
});

// ---------- group 9: parallel speedup (balanced) only in gsd-standard ----------
group('组 9 standard 提速：并行提速口径只落 standard', () => {
  const KW_SKILL = [
    '并行提速（平衡）', '只在真省墙钟且文件不重叠时并行', '不为并行硬拆', '不新增用户往返', '整波并发',
    '单任务 ≤3 文件', '同一依赖层', '一次全部发出', '2~4 个', '≤3 波', '自检并行',
    '核查维度 ≥2 或验收项 ≥3', '验收标准 / CONTEXT 决策 / REQUIREMENTS 覆盖', '2~3 个并行只读 Verifier',
    '同一条消息一次派发', '同一表格结构', '主会话合并去重', '单一维度', '仍派 1 个 Verifier',
    '调研前置', '阶段有外部未知', 'run_in_background: true', '与用户答决策同时进行', '无未知不派',
  ];
  const KW_SUB = [
    '并行提速（平衡）', '文件不重叠', '单任务 ≤3 文件', '不为并行硬拆', '≤3 波', '同一依赖层',
    '同一条消息一次全部发出（整波并发）', '2~4 个', '整波发出后，主会话可并行做上一波收尾', '自检并行',
    '核查维度 ≥2 或验收项 ≥3', '验收标准 / CONTEXT 决策 / REQUIREMENTS 覆盖', '2~3 个并行只读 Verifier',
    '同一条消息一次派发', '只查自己维度', '同一表格结构', '主会话合并去重', '单一维度', '仍派 1 个 Verifier',
    '调研前置', '阶段有外部未知', 'run_in_background: true', '与用户答决策同时进行', '无未知不派',
  ];
  const KW_LOOP = [
    '整波并发', '文件不重叠', '单任务 ≤3 文件', '≤3 波', '不为并行硬拆', '同一依赖层',
    '一次全部发出', '2~4 个', '整波发出后主会话可并行做上一波收尾', '自检并行',
    '核查维度 ≥2 或验收项 ≥3', '验收标准 / CONTEXT 决策 / REQUIREMENTS 覆盖', '2~3 个并行只读 Verifier',
    '同一条消息一次派发', '只查自己维度', '同一表格结构', '主会话合并去重', '单一维度', '仍派 1 个 Verifier',
    '调研前置', '阶段有外部未知', 'run_in_background: true', '与用户答决策同时进行', '无未知不派',
  ];
  const MARKERS = ['并行提速（平衡）', '整波并发', '自检并行', '调研前置', '并行只读 Verifier', '不为并行硬拆'];

  const skillMd = readFileSync(join(SKILL, 'gsd-standard', 'SKILL.md'), 'utf8');
  const subMd = readFileSync(join(SKILL, 'gsd-standard', 'references', 'subagents.md'), 'utf8');
  const loopMd = readFileSync(join(SKILL, 'gsd-standard', 'references', 'loop.md'), 'utf8');

  for (const kw of KW_SKILL) {
    check(`gsd-standard SKILL.md 含「${kw}」`, skillMd.includes(kw));
  }
  for (const kw of KW_SUB) {
    check(`gsd-standard references/subagents.md 含「${kw}」`, subMd.includes(kw));
  }
  for (const kw of KW_LOOP) {
    check(`gsd-standard references/loop.md 含「${kw}」`, loopMd.includes(kw));
  }

  for (const tier of ['min', 'full']) {
    const md = readFileSync(join(SKILL, `gsd-${tier}`, 'SKILL.md'), 'utf8');
    for (const m of MARKERS) {
      check(`gsd-${tier} SKILL.md 不含「${m}」`, !md.includes(m));
    }
  }

  const speedLines = skillMd.split(/\r?\n/).filter((l) => l.includes('并行提速（平衡）'));
  check('gsd-standard SKILL.md 含「并行提速（平衡）」条目行', speedLines.length > 0);
  check(
    'gsd-standard SKILL.md 「并行提速（平衡）」条目行未与「连续跑完一个循环」混行',
    speedLines.length > 0 && speedLines.every((l) => !l.includes('连续跑完一个循环')),
  );
});

// ---------- group 10: subagent stall guardrail ----------
group('组 10 子代理防卡：口径落 standard / full，min 不含', () => {
  const KW_SKILL = [
    '子代理防卡', '显式超时', 'timeout', '≤180000ms', '默认 120000ms', '不无限等',
    'run_in_background: true', 'TaskOutput block: true', '正在确认', '服务 / 常驻进程',
    'TaskOutput block: false', '≤30 秒', 'TaskStop', '问题', '最后一条命令与最后输出',
    '不重试空等', '不改超时再来一轮', '≥3 分钟', '新文件改动 / 新输出', '按 `task_id` 终止',
    '同一卡住任务重派 ≤1 次', '主会话接手', 'SUMMARY', 'STATE',
    '子代理命令守则（防卡住）', '卡住判定与处置（主会话）',
  ];
  const KW_SUB = [
    '子代理命令守则（防卡住）', '命令显式超时', '禁止长等后台任务', '超时即上报',
    '卡住判定与处置（主会话）', '判定', '处置顺序', '不无期限空等', 'timeout', '≤180000ms',
    '默认 120000ms', '不无限等', 'run_in_background: true', 'TaskOutput block: true', '正在确认',
    '服务 / 常驻进程', 'TaskOutput block: false', '≤30 秒', 'TaskStop', '按 `task_id` 终止',
    '问题', '最后一条命令与最后输出', '不重试空等', '不改超时再来一轮', '≥3 分钟',
    '新文件改动 / 新输出', '看子代理最后一条动作', '同一卡住任务重派 ≤1 次', '主会话接手', 'SUMMARY', 'STATE',
  ];
  const KW_LOOP = [
    '卡住判定与处置（主会话）', '子代理命令守则（防卡住）', '正在确认', '≥3 分钟',
    '停后台任务', '收窄重派', '≤1 次', '主会话接手', 'SUMMARY / STATE', '显式超时', '不后台长等',
  ];
  const KW_RECOVERY = [
    '子代理卡住（界面停在「正在确认 `<task_id>` 的状态」）', '子代理命令守则（防卡住）',
    '卡住判定与处置（主会话）', '最后一条动作', '定位卡在哪条命令', '停掉后台任务', 'TaskStop',
    '按 `task_id` 终止', '同一卡住任务重派 ≤1 次', '主会话接手', '`SUMMARY` / `STATE`',
  ];
  const MIN_MARKERS = ['子代理防卡', '子代理命令守则', '卡住判定与处置', '正在确认', 'TaskStop', 'TaskOutput block', '≤180000ms', '≥3 分钟', '同一卡住任务重派'];

  for (const tier of ['standard', 'full']) {
    const md = readFileSync(join(SKILL, `gsd-${tier}`, 'SKILL.md'), 'utf8');
    for (const kw of KW_SKILL) {
      check(`gsd-${tier} SKILL.md 含「${kw}」`, md.includes(kw));
    }
    const stallLines = md.split(/\r?\n/).filter((l) => l.includes('子代理防卡'));
    check(`gsd-${tier} SKILL.md 含「子代理防卡」条目行`, stallLines.length > 0);
    check(
      `gsd-${tier} SKILL.md「子代理防卡」条目行未与「连续跑完一个循环」混行`,
      stallLines.length > 0 && stallLines.every((l) => !l.includes('连续跑完一个循环')),
    );

    const subMd = readFileSync(join(SKILL, `gsd-${tier}`, 'references', 'subagents.md'), 'utf8');
    for (const kw of KW_SUB) {
      check(`gsd-${tier} references/subagents.md 含「${kw}」`, subMd.includes(kw));
    }
    const loopMd = readFileSync(join(SKILL, `gsd-${tier}`, 'references', 'loop.md'), 'utf8');
    for (const kw of KW_LOOP) {
      check(`gsd-${tier} references/loop.md 含「${kw}」`, loopMd.includes(kw));
    }
    const recoveryMd = readFileSync(join(SKILL, `gsd-${tier}`, 'references', 'recovery.md'), 'utf8');
    for (const kw of KW_RECOVERY) {
      check(`gsd-${tier} references/recovery.md 含「${kw}」`, recoveryMd.includes(kw));
    }
  }

  const minMd = readFileSync(join(SKILL, 'gsd-min', 'SKILL.md'), 'utf8');
  for (const m of MIN_MARKERS) {
    check(`gsd-min SKILL.md 不含「${m}」`, !minMd.includes(m));
  }
});

// ---------- cleanup & summary ----------
for (const d of tmpDirs) {
  try {
    rmSync(d, { recursive: true, force: true });
  } catch {
    /* 忽略清理失败 */
  }
}

console.log('');
if (failures.length) {
  console.log('失败项：');
  for (const f of failures) console.log(` - ${f}`);
  console.log('');
}
console.log(`smoke 结果：通过 ${passed}，失败 ${failed}（${failed === 0 ? '全部通过' : '存在失败'}）`);
process.exit(failed === 0 ? 0 : 1);
