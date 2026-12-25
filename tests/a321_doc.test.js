// systems_a321.md và bảng nút phải khớp nhau hai chiều; mục "đủ" ở mục 2 tới 11 phải có kiểm thử nêu mã.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { CONTROLS, INDIC, docOf } from '../src/aircraft/a321/systems/controls.js'; import { parse } from '../tools/a321_ratio.mjs';
const rows = parse(fs.readFileSync(new URL('../systems_a321.md', import.meta.url), 'utf8'));
test('mã trong tài liệu và nút trong code khớp hai chiều', () => { const D = new Set(rows.map(r => r.id)), C = new Set([...Object.keys(CONTROLS).map(docOf), ...(Array.isArray(INDIC) ? INDIC : Object.keys(INDIC))]); assert.deepEqual([...D].filter(x => !C.has(x)), []); assert.deepEqual([...C].filter(x => !D.has(x)), []); });
test('mỗi mục ghi "đủ" ở mục 2 tới 11 có ít nhất một kiểm thử', () => {
  const T = new Set(fs.readdirSync(new URL('.', import.meta.url)).filter(f => /^a321_.*\.test\.js$/.test(f)).flatMap(f => [...fs.readFileSync(new URL(f, import.meta.url), 'utf8').matchAll(/test\(['`]\[([^\]]+)\]/g)].flatMap(m => m[1].split(' '))));
  const need = rows.filter(r => { const n = parseInt(r.sec); return n >= 2 && n <= 11 && r.goal.startsWith('đủ'); }).map(r => r.id); assert.ok(need.length > 100); assert.deepEqual(need.filter(x => !T.has(x)), []); assert.deepEqual(rows.filter(r => /^(đủ|giản)/.test(r.now) && r.goal.startsWith('đủ') && !T.has(r.id)).map(r => r.id), [], 'ghi đã làm mà chưa có kiểm thử'); const all = new Set([...rows.map(r => r.id), ...Object.keys(CONTROLS)]); assert.deepEqual([...T].filter(x => !all.has(x)), [], 'mã lạ trong kiểm thử');
});
test('nút có câu giải nghĩa, không có tên hãng', () => { for (const [k, c] of Object.entries(CONTROLS)) assert.ok(c.ten && !/airbus|a32\d|cfm/i.test(c.ten + ' ' + (c.giai || '')), k); });
