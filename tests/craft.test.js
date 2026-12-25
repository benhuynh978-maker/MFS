// Mã chung không được biết tên nút của riêng máy bay nào: mọi thứ riêng phải đi qua hồ sơ trong src/aircraft/<mã>.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { CRAFT } from '../src/aircraft/index.js'; import { CONTROLS as NG } from '../src/aircraft/ng/systems/controls.js'; import { CONTROLS as A321 } from '../src/aircraft/a321/systems/controls.js';
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url))) + '/src/', walk = d => fs.readdirSync(R + d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const chung = ['app', 'game', 'flight', 'world', 'core', 'avionics', 'systems', 'cockpit'].flatMap(walk).filter(f => f.endsWith('.js'));
// Tên trùng với từ thường dùng ở việc khác, không phải nút
const THUONG = new Set(['tiller', 'toga', 'apu', 'xpdr', 'mic', 'park', 'speedbrake', 'beacon', 'rcl']);
test('mã chung không nhắc tên nút của máy bay', () => {
  const ids = new Set([...Object.keys(NG), ...Object.keys(A321)].filter(k => !THUONG.has(k))), bad = [];
  for (const f of chung) { const s = fs.readFileSync(R + f, 'utf8'); for (const m of s.matchAll(/\bsw\.([A-Za-z]\w*)/g)) bad.push(`${f}: sw.${m[1]}`); for (const m of s.matchAll(/'([A-Za-z][\w-]*)'/g)) if (ids.has(m[1])) bad.push(`${f}: '${m[1]}'`); }
  assert.deepEqual([...new Set(bad)], []);
});
test('mã chung chỉ mượn hình máy bay để trang trí bãi đỗ', () => {
  const bad = chung.filter(f => /aircraft\/\w+\//.test(fs.readFileSync(R + f, 'utf8')) && f !== 'world/fleet.js'); assert.deepEqual(bad, []);
});
test('hồ sơ máy bay đủ phần', () => {
  assert.ok(CRAFT.length); for (const c of CRAFT) { assert.ok(c.id && c.ten && !/boeing|airbus|cfm|\b737\b|\ba321\b/i.test(c.ten)); const v = path.posix.join('aircraft', c.id, 'view.js'); assert.ok(fs.existsSync(R + v), v); }
  assert.equal(new Set(CRAFT.map(c => c.id)).size, CRAFT.length);
});
