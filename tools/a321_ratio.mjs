// Đếm đủ / giản lược / chưa làm và độ tin cậy của từng mục trong systems_a321.md. Thêm --ghi để ghi bảng vào cuối tệp.
import fs from 'node:fs';
const F = new URL('../systems_a321.md', import.meta.url), KIND = ['đủ', 'giản lược', 'chưa làm'];
export function parse(text) {
  const rows = []; let sec = '';
  for (const l of text.split('\n')) { const h = l.match(/^## (\d+\. .*)/); if (h) sec = h[1]; if (!/^\| `/.test(l)) continue; const c = l.split('|').slice(1, -1).map(x => x.trim()); if (c.length !== 11) throw new Error(`Hàng ${c[0]} có ${c.length} cột`); rows.push({ sec, id: c[0].replaceAll('`', ''), name: c[1], src: c[7], conf: c[8], goal: c[9], now: c[10] }); }
  return rows;
}
const kind = s => KIND.find(k => s.startsWith(k)) ?? (() => { throw new Error('Trạng thái lạ: ' + s); })();
export function table(rows) {
  const line = (n, r) => { const g = k => r.filter(x => kind(x.goal) === k).length, w = k => r.filter(x => kind(x.now) === k).length; return `| ${n} | ${r.length} | ${KIND.map(g).join(' | ')} | ${KIND.map(w).join(' | ')} | ${r.filter(x => x.conf === 'Thấp').length} |`; };
  return ['| Hệ thống | Số mục | Đích: đủ | Đích: giản lược | Đích: chưa làm | Nay: đủ | Nay: giản lược | Nay: chưa làm | Tin cậy thấp |', '|' + '---|'.repeat(9), ...[...new Set(rows.map(r => r.sec))].map(s => line(s, rows.filter(r => r.sec === s))), line('**Tổng**', rows)].join('\n');
}
if (process.argv[1]?.endsWith('a321_ratio.mjs')) {
  const t = fs.readFileSync(F, 'utf8'), b = table(parse(t)); console.log(b);
  if (process.argv.includes('--ghi')) fs.writeFileSync(F, t.replace(/<!-- tỉ lệ -->[^]*<!-- hết -->/, () => `<!-- tỉ lệ -->\n${b}\n<!-- hết -->`));
}
