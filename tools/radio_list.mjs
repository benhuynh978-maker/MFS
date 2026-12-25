// Liệt kê mọi cụm lời vô tuyến mà trò chơi có thể nói, theo từng đài. In ra JSON {đài: [cụm]}.
import fs from 'node:fs'; import { SCRIPT, GA, spoken } from '../src/game/atc.js'; import { makePlan, WX } from '../src/game/brief.js'; import { parts } from '../src/game/radio.js'; import { FT } from '../src/flight/geo.js';
export function list() {
  const O = {}, add = (who, en) => { for (const t of parts(spoken(en))) (O[who] ||= new Set()).add(t); }, A = JSON.parse(fs.readFileSync(new URL('../data/world/apt.json', import.meta.url))).VVTS, R = [...new Set(A.lines.map(l => l.ref).filter(Boolean))], ME = 'SAO LA 361';
  const run = g => { for (const c of [...SCRIPT, GA]) { if (c.req) add('me', c.req(g).en); const m = c.say(g).en; add(c.f, m); if (c.rb) { add('me', c.rb(g).en); for (const b of c.bad(g)) add('me', b.en); add(c.f, `${ME}, negative, I say again: ${m.replace(ME + ', ', '')}`); } if (c.end) add(c.f, c.end(g).en); add(c.f, `${ME}, how do you read?`); } add('me', `Say again, ${ME}.`); };
  const G = (plan, r, h, cross) => ({ plan, refs: () => r, lastTwy: () => r, route: { cross }, f: { h: h * FT } }), P = () => makePlan({ rnd: Math.random });
  for (let i = 0; i < 24000; i++) run(G(P(), 'the taxiway', 5000, i & 1)); for (const w of Object.keys(WX)) for (const rwy of ['25L', '25R', '07R', '07L']) for (const x of [true, false]) run(G(makePlan({ wx: w, rwy, fixed: true }), 'the taxiway', 5000, x));
  for (const r of R) { run(G(P(), r, 5000)); run(G(P(), 'the taxiway, ' + r, 5000)); } for (let h = 0; h <= 24000; h += 100) run(G(P(), 'the taxiway', h));
  return Object.fromEntries(Object.entries(O).map(([k, s]) => [k, [...s].sort()]));
}
if (process.argv[1]?.endsWith('radio_list.mjs')) { const L = list(); if (process.argv[2] === '-n') for (const k in L) console.log(k, L[k].length, L[k].filter((_, i) => i % Math.ceil(L[k].length / 9) === 0).join(' | ')); else process.stdout.write(JSON.stringify(L)); }
