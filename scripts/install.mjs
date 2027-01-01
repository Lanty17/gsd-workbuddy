#!/usr/bin/env node
// install.mjs — install gsd skill tiers into ~/.workbuddy/skills/
// Usage: node scripts/install.mjs [--profile min|standard|full|all] [--dry-run] [--cleanup-legacy] [--help]
// Exit codes: 0 ok / 1 io or missing source / 2 usage error

import { existsSync, statSync, rmSync, cpSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');
const TIERS = ['min', 'standard', 'full'];

const HELP = `install.mjs — 安装 gsd 三档 skill 到 ~/.workbuddy/skills/

用法:
  node scripts/install.mjs [--profile min|standard|full|all] [--dry-run] [--cleanup-legacy] [--help]

选项:
  --profile <tier>  要安装的档位：min / standard / full / all（默认 all）
  --dry-run         只打印将执行的动作，不写文件系统
  --cleanup-legacy  额外删除旧的 ~/.workbuddy/skills/gsd/（旧名，非默认；仅在显式传入时删除）
  -h, --help        显示本帮助

行为:
  - 源：<仓库>/skill/gsd-<tier>；目标：~/.workbuddy/skills/gsd-<tier>
  - 覆盖安装：先清空目标目录，再递归复制（仅限 gsd-min / gsd-standard / gsd-full）
  - 三档独立、可同时安装；不会触碰其他已安装 skill
  - --dry-run 会连 --cleanup-legacy 的删除一起预览，不实际执行

退出码:
  0  成功
  1  IO 失败或源目录缺少 SKILL.md
  2  用法错误（未知档位 / 未知选项等）
`;

function fail(msg, code) {
  console.error(`[install] ${msg}`);
  process.exit(code);
}

function parseArgs(argv) {
  const out = { profile: 'all', dryRun: false, cleanupLegacy: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') out.dryRun = true;
    else if (a === '--cleanup-legacy') out.cleanupLegacy = true;
    else if (a === '-h' || a === '--help') out.help = true;
    else if (a === '--profile') {
      const v = argv[++i];
      if (!v) throw new Error('--profile 需要一个值（min / standard / full / all）');
      out.profile = v;
    } else if (a.startsWith('--profile=')) {
      out.profile = a.slice('--profile='.length);
    } else if (a.startsWith('-')) {
      throw new Error(`未知选项：${a}`);
    } else {
      throw new Error(`多余的参数：${a}`);
    }
  }
  if (!['min', 'standard', 'full', 'all'].includes(out.profile)) {
    throw new Error(`未知档位：${out.profile}（可选：min / standard / full / all）`);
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

  const tiers = args.profile === 'all' ? TIERS : [args.profile];
  const skillsDir = join(homedir(), '.workbuddy', 'skills');
  const plan = tiers.map((t) => ({
    tier: t,
    src: join(REPO_ROOT, 'skill', `gsd-${t}`),
    dest: join(skillsDir, `gsd-${t}`),
  }));

  for (const p of plan) {
    if (!isDir(p.src) || !existsSync(join(p.src, 'SKILL.md'))) {
      fail(`源目录无效或缺少 SKILL.md：${p.src}`, 1);
    }
  }

  const legacy = join(skillsDir, 'gsd');
  const legacyExists = isDir(legacy);

  for (const p of plan) {
    if (args.dryRun) {
      console.log(`[dry-run] 将安装 gsd-${p.tier}：${p.src} -> ${p.dest}${isDir(p.dest) ? '（覆盖：先清空目标目录）' : ''}`);
      continue;
    }
    try {
      mkdirSync(skillsDir, { recursive: true });
      rmSync(p.dest, { recursive: true, force: true });
      cpSync(p.src, p.dest, { recursive: true });
      console.log(`[install] 已安装 gsd-${p.tier} -> ${p.dest}`);
    } catch (e) {
      fail(`安装 gsd-${p.tier} 失败：${e.message}`, 1);
    }
  }

  if (args.cleanupLegacy) {
    if (legacyExists) {
      if (args.dryRun) {
        console.log(`[dry-run] 将删除旧安装：${legacy}`);
      } else {
        try {
          rmSync(legacy, { recursive: true, force: true });
          console.log(`[cleanup] 已删除旧安装：${legacy}`);
        } catch (e) {
          fail(`删除旧安装失败：${e.message}`, 1);
        }
      }
    } else {
      console.log(`[cleanup] 旧安装目录不存在，无需清理：${legacy}`);
    }
  } else if (legacyExists) {
    console.log(`[提示] 检测到旧的 ~/.workbuddy/skills/gsd/（未删除；如需清理请加 --cleanup-legacy）`);
  }

  if (args.dryRun) console.log('[dry-run] 未对文件系统做任何修改。');
  process.exit(0);
}

main();
