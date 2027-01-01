#!/usr/bin/env node
// todo.mjs — 迷你待办 CLI 入口（零依赖）
import { resolve } from 'node:path';
import {
  loadItems,
  saveItems,
  addItem,
  markDone,
  removeItem,
  listItems,
} from './todo-core.mjs';

const FILE = process.env.TODO_FILE
  ? resolve(process.env.TODO_FILE)
  : resolve(process.cwd(), 'todos.json');

const USAGE = `todo — 迷你待办 CLI

用法:
  todo add <text>                  添加待办（多词自动拼接）
  todo list [--all|--done|--open]  列出待办（默认 --open，只看未完成）
  todo done <id>                   标记完成
  todo remove <id>                 删除待办

环境变量:
  TODO_FILE   数据文件路径（默认 ./todos.json）
`;

function fail(message) {
  console.error(`todo: ${message}`);
  process.exitCode = 1;
}

function run(argv) {
  const [cmd, ...rest] = argv;

  if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') {
    console.log(USAGE);
    return;
  }

  if (cmd === 'add') {
    const text = rest.join(' ').trim();
    if (!text) {
      fail('add 需要待办内容，例如：todo add 买牛奶');
      return;
    }
    const { items, item } = addItem(loadItems(FILE), text);
    saveItems(FILE, items);
    console.log(`已添加 #${item.id}：${item.text}`);
    return;
  }

  if (cmd === 'list') {
    let filter = 'open';
    for (const arg of rest) {
      if (arg === '--all') filter = 'all';
      else if (arg === '--done') filter = 'done';
      else if (arg === '--open') filter = 'open';
      else {
        fail(`未知选项：${arg}（可用 --all / --done / --open）`);
        return;
      }
    }
    const items = listItems(loadItems(FILE), filter);
    if (items.length === 0) {
      console.log('（无待办）');
      return;
    }
    for (const it of items) {
      console.log(`#${it.id} ${it.done ? '[x]' : '[ ]'} ${it.text}`);
    }
    return;
  }

  if (cmd === 'done') {
    const id = rest[0];
    if (!id) {
      fail('done 需要编号，例如：todo done 1');
      return;
    }
    saveItems(FILE, markDone(loadItems(FILE), id));
    console.log(`已完成 #${Number(id)}`);
    return;
  }

  if (cmd === 'remove') {
    const id = rest[0];
    if (!id) {
      fail('remove 需要编号，例如：todo remove 1');
      return;
    }
    saveItems(FILE, removeItem(loadItems(FILE), id));
    console.log(`已删除 #${Number(id)}`);
    return;
  }

  fail(`未知命令：${cmd}（可用：add / list / done / remove）`);
}

try {
  run(process.argv.slice(2));
} catch (err) {
  fail(err.message);
}
