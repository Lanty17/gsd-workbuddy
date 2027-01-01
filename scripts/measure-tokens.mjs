#!/usr/bin/env node
// measure-tokens.mjs — 汇总 ~/.workbuddy/projects/ 下会话的 token 用量（零依赖，Node 18+）。
// 只读测量：数据源（projects 目录）只读，绝不写入/修改；唯一输出是 --json 指定的文件。
// Usage: node scripts/measure-tokens.mjs [--root <dir>] [--json <path>] [--help]
// Exit codes: 0 ok / 2 usage or environment error

import { existsSync, readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { homedir } from 'node:os';

const DEFAULT_ROOT = join(homedir(), '.workbuddy', 'projects');

const HELP = `measure-tokens.mjs — token 聚合测量（~/.workbuddy/projects/ 会话用量基线）

用法:
  node scripts/measure-tokens.mjs [--root <dir>] [--json <path>] [-h, --help]

选项:
  --root <dir>   数据目录（默认 ~/.workbuddy/projects，环境无 HOME 时用内置默认兜底）
  --json <path>  把三张表数据写成 JSON 文件（含 generatedAt），供复测对照
  -h, --help     显示本帮助

数据源（只读）:
  <root>/<cwd目录>/<sessionId>.jsonl              主会话
  <root>/<cwd目录>/<sessionId>/subagents/agent-*.jsonl  子代理会话
  逐行 JSON.parse，单行失败跳过不中断；无 providerData.usage 的行不计入。

输出:
  表 1 按会话（totalTokens 降序）、表 2 按 cwd 汇总、表 3 总体（含缓存命中近似比）。

退出码:
  0  正常
  2  用法或环境错误（未知选项 / 缺参数 / 数据目录不存在）
`;

function fail(msg, code) {
  console.error(`[measure-tokens] ${msg}`);
  process.exit(code);
}

class UsageError extends Error {}

function parseArgs(argv) {
  const out = { root: null, json: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') out.help = true;
    else if (a === '--json') {
      const v = argv[++i];
      if (!v) throw new UsageError('--json 需要一个文件路径参数');
      out.json = v;
    } else if (a.startsWith('--json=')) {
      out.json = a.slice('--json='.length);
    } else if (a === '--root') {
      const v = argv[++i];
      if (!v) throw new UsageError('--root 需要一个目录参数');
      out.root = v;
    } else if (a.startsWith('--root=')) {
      out.root = a.slice('--root='.length);
    } else if (a.startsWith('-')) {
      throw new UsageError(`未知选项：${a}`);
    } else {
      throw new UsageError(`多余的参数：${a}`);
    }
  }
  return out;
}

function isDir(p) {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

// 零依赖递归收集 *.jsonl（fs.readdirSync + withFileTypes 自实现，不用 glob 库）
function collectJsonlFiles(dir) {
  const out = [];
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...collectJsonlFiles(p));
    else if (e.isFile() && e.name.endsWith('.jsonl')) out.push(p);
  }
  return out;
}

// 中文按 2 列宽对齐
function dispWidth(s) {
  let w = 0;
  for (const ch of String(s)) w += ch.codePointAt(0) > 0x2e80 ? 2 : 1;
  return w;
}

function pad(s, width, alignRight = false) {
  s = String(s);
  const gap = Math.max(0, width - dispWidth(s));
  return alignRight ? ' '.repeat(gap) + s : s + ' '.repeat(gap);
}

function truncate(s, max) {
  s = String(s);
  if (dispWidth(s) <= max) return s;
  let out = '';
  let w = 0;
  for (const ch of s) {
    const cw = ch.codePointAt(0) > 0x2e80 ? 2 : 1;
    if (w + cw > max - 1) break;
    out += ch;
    w += cw;
  }
  return out + '…';
}

function printTable(headers, rows, rightAlign = []) {
  const widths = headers.map((h, i) =>
    Math.max(dispWidth(h), ...rows.map((r) => dispWidth(r[i])))
  );
  const sep = widths.map((w) => '-'.repeat(w)).join('-+-');
  console.log(headers.map((h, i) => pad(h, widths[i], rightAlign.includes(i))).join(' | '));
  console.log(sep);
  for (const r of rows) {
    console.log(r.map((c, i) => pad(c, widths[i], rightAlign.includes(i))).join(' | '));
  }
}

function sumUsage(rec, u) {
  rec.inputTokens += Number(u.inputTokens) || 0;
  rec.outputTokens += Number(u.outputTokens) || 0;
  rec.totalTokens += Number(u.totalTokens) || 0;
  rec.requests += Number(u.requests) || 0;
  rec.records += 1;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (e) {
    fail(e.message, 2);
  }
  if (args.help) {
    console.log(HELP);
    process.exit(0);
  }

  // 默认目录：HOME 拼接优先，内置默认兜底（不硬编码用户路径）
  const root = resolve(args.root || DEFAULT_ROOT);
  if (!isDir(root)) {
    fail(`数据目录不存在或不是目录：${root}`, 2);
  }

  const files = collectJsonlFiles(root);
  const sessions = new Map(); // key: file path
  let parsedFailLines = 0;

  for (const file of files) {
    const rel = file.slice(root.length + 1);
    const isSub = rel.split(/[\\/]/).includes('subagents');
    const cwdName = rel.split(/[\\/]/)[0] || '(未知)';
    const sessionId = isSub
      ? basename(file).replace(/^agent-/, '').replace(/\.jsonl$/, '')
      : basename(file).replace(/\.jsonl$/, '');

    const rec = {
      sessionId,
      cwd: cwdName,
      type: isSub ? '子' : '主',
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      requests: 0,
      records: 0,
      cachedTokens: 0,
      cacheSeen: false, // 数据源是否出现过缓存命中字段
    };

    let text = null;
    try {
      text = readFileSync(file, 'utf8');
    } catch {
      parsedFailLines += 1;
      continue;
    }

    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let obj;
      try {
        obj = JSON.parse(line);
      } catch {
        parsedFailLines += 1;
        continue;
      }
      const u = obj && obj.providerData && obj.providerData.usage;
      if (!u || typeof u !== 'object') continue;
      sumUsage(rec, u);
      const details = u.inputTokensDetails;
      if (Array.isArray(details)) {
        for (const d of details) {
          if (d && typeof d === 'object' && 'cached_tokens' in d) {
            rec.cachedTokens += Number(d.cached_tokens) || 0;
            rec.cacheSeen = true;
          }
        }
      }
    }

    sessions.set(file, rec);
  }

  const list = [...sessions.values()].sort((a, b) => b.totalTokens - a.totalTokens);
  const anyCacheField = list.some((r) => r.cacheSeen);

  // 表 1：按会话
  const t1Rows = list.map((r) => [
    truncate(r.sessionId, 14),
    truncate(r.cwd, 34),
    r.type,
    r.inputTokens.toLocaleString('en-US'),
    r.outputTokens.toLocaleString('en-US'),
    r.totalTokens.toLocaleString('en-US'),
    r.requests.toLocaleString('en-US'),
    String(r.records),
  ]);

  // 表 2：按 cwd 汇总
  const byCwd = new Map();
  for (const r of list) {
    if (!byCwd.has(r.cwd)) byCwd.set(r.cwd, { cwd: r.cwd, main: 0, sub: 0, totalTokens: 0 });
    const c = byCwd.get(r.cwd);
    if (r.type === '主') c.main += 1;
    else c.sub += 1;
    c.totalTokens += r.totalTokens;
  }
  const cwdList = [...byCwd.values()].sort((a, b) => b.totalTokens - a.totalTokens);
  const t2Rows = cwdList.map((c) => [
    truncate(c.cwd, 44),
    String(c.main),
    String(c.sub),
    c.totalTokens.toLocaleString('en-US'),
  ]);

  // 表 3：总体
  const t = list.reduce(
    (a, r) => ({
      inputTokens: a.inputTokens + r.inputTokens,
      outputTokens: a.outputTokens + r.outputTokens,
      totalTokens: a.totalTokens + r.totalTokens,
      requests: a.requests + r.requests,
      cachedTokens: a.cachedTokens + r.cachedTokens,
    }),
    { inputTokens: 0, outputTokens: 0, totalTokens: 0, requests: 0, cachedTokens: 0 }
  );
  const mainCount = list.filter((r) => r.type === '主').length;
  const subCount = list.length - mainCount;
  const cacheRatio =
    anyCacheField && t.inputTokens > 0 ? ((t.cachedTokens / t.inputTokens) * 100).toFixed(1) + '%' : null;

  console.log(`[measure-tokens] 数据目录：${root}`);
  console.log(`[measure-tokens] 扫描 jsonl：${files.length} 个（主 ${mainCount} / 子 ${subCount}）\n`);

  console.log('表 1｜按会话（totalTokens 降序）');
  printTable(
    ['sessionId', 'cwd', '类型', 'inputTokens', 'outputTokens', 'totalTokens', 'requests', '记录条数'],
    t1Rows,
    [3, 4, 5, 6, 7]
  );

  console.log('\n表 2｜按 cwd 汇总');
  printTable(['cwd', '主会话数', '子会话数', 'totalTokens'], t2Rows, [1, 2, 3]);

  console.log('\n表 3｜总体');
  const t3Rows = [
    ['总 input tokens', t.inputTokens.toLocaleString('en-US')],
    ['总 output tokens', t.outputTokens.toLocaleString('en-US')],
    ['总 total tokens', t.totalTokens.toLocaleString('en-US')],
    ['总 requests', t.requests.toLocaleString('en-US')],
    ['扫描的 jsonl 文件数', String(files.length)],
    ['解析失败行数', String(parsedFailLines)],
    ['缓存命中（cached_tokens / inputTokens）', cacheRatio ?? '数据源无字段，不可算'],
  ];
  printTable(['指标', '值'], t3Rows, [1]);

  if (args.json) {
    const outPath = resolve(args.json);
    const payload = {
      generatedAt: new Date().toISOString(),
      root,
      sessions: list,
      byCwd: cwdList,
      overall: { ...t, fileCount: files.length, parsedFailLines, cacheRatio },
    };
    try {
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
      console.log(`\n[measure-tokens] 已写出 JSON：${outPath}`);
    } catch (e) {
      fail(`写出 JSON 失败：${e.message}`, 2);
    }
  }
  process.exit(0);
}

main();
