// Chụp mọi màn hình của Hạc 220 ở vài tình huống, không cần dựng buồng lái. node tools/a321_du.mjs <thư mục ảnh> [tên ảnh]
import { open } from './chrome.mjs';
const out = process.argv[2] || 'shots/du', only = process.argv[3], { p, E, close } = await open('', { out, w: 1940, h: 1300 });
await p.route('**/tests/*.js', r => r.fulfill({ path: '.' + new URL(r.request().url()).pathname, contentType: 'text/javascript' }));
await E(async () => {
  const [D, C, U, T, X] = await Promise.all(['cockpit/displays', 'cockpit/ecam'].map(f => import(`/src/aircraft/a321/${f}.js`)).concat([import('/tests/a321_sim.js'), import('/tests/a321_util.js'), import('/src/aircraft/a321/sim.js')])); await document.fonts.load('20px B612'); await document.fonts.load('700 20px B612'); await document.fonts.load('20px "B612 Mono"');
  document.body.innerHTML = '<div id=g style="position:fixed;inset:0;background:#555;display:grid;grid-template-columns:repeat(3,640px);gap:8px;overflow:auto;z-index:9"></div>'; const g = document.getElementById('g');
  window.ve = fs => { g.innerHTML = ''; for (const f of fs) { const c = document.createElement('canvas'); c.width = c.height = 640; g.append(c); f(c.getContext('2d')); } }; window.M = { D, C, U, T, X };
});
const go = async (name, code) => { if (only && !name.includes(only)) return; const e = await E(c => { try { new Function('M', 've', `const {D,C,U,T,X}=M;${c}`)(window.M, window.ve); } catch (e) { return e.stack; } }, code); if (e) console.log(name, e); await p.screenshot({ path: `${out}/${name}.png` }); console.log(name); };
const six = 've([c=>D.pfd(c,s,0),c=>D.nd(c,s,0),c=>C.ewd(c,s),c=>D.isis(c,s),c=>D.mcdu(c,s.cdu),c=>C.sd(c,s)]);', pages = l => `ve(${JSON.stringify(l)}.map(p=>c=>{s.ac.warn.page=p;C.sd(c,s)}));`;
await go('dat', `const s=U.base();U.run(s,3);s.efis.side[0].ls=true;${six}`); await go('cat', `const s=U.base();U.S(s.ac,{parkBrk:'OFF',flapLever:'2',thr1:35,thr2:35});U.run(s,24);${six}`); await go('bay', `const s=U.auto();U.run(s,20);s.ac.sw.ndModeL='ARC';s.ac.sw.ndRangeL='40';${six}`); await go('nav', `const s=U.auto();U.run(s,5);s.ac.sw.ndModeL='NAV';s.ac.sw.ndRangeL='80';s.efis.side[0].filt='Cstr';${six}`);
await go('ha', `const s=U.air({alt:2500,conf:'FULL',gear:1,ias:150,ph:'APPROACH',x:0,y:0});s.efis.side[0].ls=true;U.act(s,'trk');U.run(s,3);${six}`); await go('lanh', `const s=new X.Sim({wx:{windKt:0,windDir:0,upperKt:0,turb:0,oat:28,qnh:1013}});s.f.place(0,0,90);for(let i=0;i<60;i++)s.tick();U.S(s.ac,{bat1:'AUTO',bat2:'AUTO'});for(let i=0;i<400;i++)s.tick();${six}`);
for (const [n, l] of [['sd1', ['ENG', 'BLEED', 'PRESS', 'ELEC', 'HYD', 'FUEL']], ['sd2', ['APU', 'COND', 'DOOR', 'WHEEL', 'F/CTL', 'CRUISE']]]) { await go(n + '_dat', `const s=U.base();U.run(s,3);${pages(l)}`); await go(n + '_bay', `const s=U.auto();U.run(s,20);s.laws;${pages(l)}`); }
await close();
