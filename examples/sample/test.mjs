// test.mjs — todo CLI 测试（node:test，零依赖）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  loadItems,
  saveItems,
  addItem,
  markDone,
  removeItem,
  listItems,
} from './todo-core.mjs';

const CLI = fileURLToPath(new URL('./todo.mjs', import.meta.url));

function withTempDir(prefix, fn) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function runCli(args, file) {
  return spawnSync(process.execPath, [CLI, ...args], {
    env: { ...process.env, TODO_FILE: file },
    encoding: 'utf8',
  });
}

test('addItem：自增 id、trim、不修改入参、空文本报错', () => {
  let items = [];
  const r1 = addItem(items, '  买牛奶  ');
  assert.equal(r1.item.id, 1);
  assert.equal(r1.item.text, '买牛奶');
  assert.equal(r1.item.done, false);
  assert.equal(items.length, 0); // 原数组未被修改
  items = r1.items;

  const r2 = addItem(items, '写周报');
  assert.equal(r2.item.id, 2);
  assert.equal(items.length, 1);

  assert.throws(() => addItem(items, '   '), /不能为空/);
});

test('markDone / removeItem：正常与非法 id', () => {
  const items = addItem(addItem([], 'a').items, 'b').items;

  const done = markDone(items, '1');
  assert.equal(done[0].done, true);
  assert.equal(done[1].done, false);

  assert.throws(() => markDone(items, '99'), /找不到待办/);
  assert.throws(() => markDone(items, 'abc'), /非法编号/);

  const left = removeItem(items, 2);
  assert.deepEqual(left.map((it) => it.id), [1]);
  assert.throws(() => removeItem(items, 99), /找不到待办/);
  assert.throws(() => removeItem(items, 'x'), /非法编号/);
});

test('listItems：all / open / done 三种过滤，默认 open', () => {
  let items = addItem(addItem(addItem([], 'a').items, 'b').items, 'c').items;
  items = markDone(items, 2);

  assert.deepEqual(listItems(items, 'all').map((it) => it.id), [1, 2, 3]);
  assert.deepEqual(listItems(items, 'open').map((it) => it.id), [1, 3]);
  assert.deepEqual(listItems(items, 'done').map((it) => it.id), [2]);
  assert.deepEqual(listItems(items).map((it) => it.id), [1, 3]); // 默认 open
  assert.throws(() => listItems(items, 'bogus'), /未知过滤条件/);
});

test('持久化 roundtrip：save / load 后数据不变，缺失文件返回 []', () => {
  withTempDir('todo-test-', (dir) => {
    const file = join(dir, 'todos.json');
    assert.deepEqual(loadItems(file), []);

    const { items } = addItem([], '持久化');
    saveItems(file, items);
    assert.deepEqual(loadItems(file), items);
  });
});

test('CLI e2e：add → list → done → list 过滤 → remove', () => {
  withTempDir('todo-cli-', (dir) => {
    const file = join(dir, 'todos.json');

    let r = runCli(['add', '买', '牛奶'], file);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /已添加 #1：买 牛奶/);

    r = runCli(['list'], file);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /#1 \[ \] 买 牛奶/);

    r = runCli(['done', '1'], file);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /已完成 #1/);

    r = runCli(['list', '--open'], file);
    assert.match(r.stdout, /（无待办）/);

    r = runCli(['list', '--done'], file);
    assert.match(r.stdout, /#1 \[x\] 买 牛奶/);

    r = runCli(['remove', '1'], file);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /已删除 #1/);

    r = runCli(['list', '--all'], file);
    assert.match(r.stdout, /（无待办）/);
  });
});

test('CLI e2e：非法输入退出码 1 且 stderr 有提示', () => {
  withTempDir('todo-cli-err-', (dir) => {
    const file = join(dir, 'todos.json');
    const cases = [
      [['add'], /需要待办内容/],
      [['foo'], /未知命令/],
      [['done'], /done 需要编号/],
      [['done', '99'], /找不到待办/],
      [['done', 'abc'], /非法编号/],
      [['remove', '9'], /找不到待办/],
      [['list', '--bogus'], /未知选项/],
    ];
    for (const [args, pattern] of cases) {
      const r = runCli(args, file);
      assert.equal(r.status, 1, `期望退出码 1：${args.join(' ')}`);
      assert.match(r.stderr, pattern, `stderr 不匹配：${args.join(' ')}`);
    }
  });
});
