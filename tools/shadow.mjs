// Đo bóng cũ kỹ lúc hạ cánh: vẽ các khung liên tiếp như khi chơi, mỗi khung vẽ lại với mọi tầng bóng mới, so hai hình. node tools/shadow.mjs <thư mục> [ext|fly|ck|win ...]
// GIO: giờ trong ngày (nắng từ hướng nào), CAO: độ cao bánh trên mặt băng, m. GOC: thư mục mã khác để so (bản cũ)
import { open } from './chrome.mjs'; const [, , out = 'shadow', ...V] = process.argv, L = V.length ? V : ['ext', 'fly', 'ck'];
// Đặt thẳng máy bay lên đường băng Liên Khương đang chạy 60 m/s, khỏi bay cả chuyến
const o = await open('?fly=line&hour=' + (process.env.GIO || 16.4), { out }), { E } = o;
try {
  const dat = v => E(async ([v, cao]) => { const s = app.sim, f = s.f, R = (await import('/src/avionics/navdata.js')).AIRPORTS.VVDL.runways['09'], a = R.trueBrg * Math.PI / 180, d = 500; s.ac.sw.parkBrake = 'OFF'; s.ac.sw.flapLever = '30'; f.place(R.x + Math.sin(a) * d, R.y + Math.cos(a) * d, R.trueBrg); f.h += cao; f.v = [60 * Math.cos(a), 60 * Math.sin(a), 0]; app.paused = true; app.view.fx = null; app.view.set(v); if (v === 'ck') app.view.preset(1); if (v === 'ext') Object.assign(app.view.orb, { az: 140, el: 16, r: 46 }); }, [v, +(process.env.CAO || 0)]);
  await dat(L[0]); await o.p.waitForTimeout(1500); await o.tiles();
  for (const v of L) {
    await dat(v); await o.p.waitForTimeout(500);
    const r = await E(async () => {
      const { gfx } = app, cv = gfx.r.domElement, c = document.createElement('canvas'), W = c.width = 960, H = c.height = 540, x = c.getContext('2d', { willReadFrequently: true }), grab = () => { x.drawImage(cv, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; }, D = [], raf = requestAnimationFrame; let giu; window.requestAnimationFrame = f => (giu = f, 0); await new Promise(r => setTimeout(r, 60)); app.paused = false;
      for (let i = 0; i < 12; i++) { app.frame(1 / 60); const a = grab().slice(), fr = gfx.frame; for (const k of gfx.casc) k.at = null; gfx.render(app.cam, gfx.sunDir.clone(), 0); const b = grab(); let n = 0; for (let j = 0; j < a.length; j += 4) if (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) > 36) n++; D.push(n); gfx.frame = fr; } app.paused = true; window.requestAnimationFrame = raf; if (giu) raf(giu); return [D, app.sim.f.gs, app.sim.f.crashed]; });
    console.log(v, 'điểm ảnh sai bóng mỗi khung:', r[0].join(' '), '| trung bình', Math.round(r[0].reduce((a, b) => a + b, 0) / r[0].length), '| tốc độ', r[1].toFixed(0), r[2] || ''); await o.shot(v + (process.env.CAO || ''));
  }
} catch (e) { console.log('HỎNG', e.message.slice(0, 400)); } finally { await o.close(); }
