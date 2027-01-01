// todo-core.mjs — todo CLI 核心逻辑（纯函数，零依赖）
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export function loadItems(file) {
  if (!existsSync(file)) return [];
  const raw = readFileSync(file, 'utf8').trim();
  if (raw === '') return [];
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error('数据文件不是 JSON 数组');
  return data;
}

export function saveItems(file, items) {
  writeFileSync(file, JSON.stringify(items, null, 2) + '\n', 'utf8');
}

function parseId(id) {
  const n = Number(id);
  if (!Number.isInteger(n)) throw new Error(`非法编号：${id}`);
  return n;
}

export function addItem(items, text) {
  const t = String(text ?? '').trim();
  if (!t) throw new Error('待办内容不能为空');
  const nextId = items.reduce((max, it) => Math.max(max, Number(it.id) || 0), 0) + 1;
  const item = { id: nextId, text: t, done: false };
  return { items: [...items, item], item };
}

export function markDone(items, id) {
  const n = parseId(id);
  if (!items.some((it) => it.id === n)) throw new Error(`找不到待办 #${id}`);
  return items.map((it) => (it.id === n ? { ...it, done: true } : it));
}

export function removeItem(items, id) {
  const n = parseId(id);
  if (!items.some((it) => it.id === n)) throw new Error(`找不到待办 #${id}`);
  return items.filter((it) => it.id !== n);
}

export function listItems(items, filter = 'open') {
  if (filter === 'all') return items;
  if (filter === 'done') return items.filter((it) => it.done);
  if (filter === 'open') return items.filter((it) => !it.done);
  throw new Error(`未知过滤条件：${filter}`);
}
