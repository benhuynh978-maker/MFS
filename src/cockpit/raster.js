// Luồng phụ: phát lại lệnh vẽ của các màn hình, trả mảng điểm ảnh. Luồng chính không phải chờ tô hình.
const cv = new Map(), ready = Promise.all([['B612', 'B612-Regular', 400], ['B612', 'B612-Bold', 700], ['B612 Mono', 'B612Mono-Regular', 400], ['B612 Mono', 'B612Mono-Bold', 700]].map(async ([n, f, w]) => { const x = new FontFace(n, `url(/web/fonts/${f}.ttf)`, { weight: w }); self.fonts.add(await x.load()); }));
onmessage = async ({ data: { id, w, h, ops } }) => { if (!ops) return;
  await ready; let c = cv.get(id); if (!c) { const o = new OffscreenCanvas(w, h); cv.set(id, c = o.getContext('2d', { willReadFrequently: true })); }
  c.reset?.(); for (let i = 0; i < ops.length;) { const k = ops[i++], n = ops[i++]; if (n < 0) c[k] = ops[i++]; else { switch (n) { case 0: c[k](); break; case 1: c[k](ops[i]); break; case 2: c[k](ops[i], ops[i + 1]); break; case 3: c[k](ops[i], ops[i + 1], ops[i + 2]); break; case 4: c[k](ops[i], ops[i + 1], ops[i + 2], ops[i + 3]); break; default: c[k](...ops.slice(i, i + n)); } i += n; } }
  const b = c.getImageData(0, 0, w, h).data.buffer; postMessage({ id, b }, [b]);
};
