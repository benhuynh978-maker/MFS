// tu: mức hình đang để máy tự chọn; tuDa: máy đã tự đổi mức ít nhất một lần; tuMax: mức cao nhất chạy nổi
const DEF = { q: 'cao', tu: false, tuDa: false, tuMax: null, vol: 80, radio: 85, voice: true, sens: 100, invert: false, irsReal: false, assist: true, seen: false, fps: false, ac: 'a321', joy: {} };
export const S = { ...DEF, ...JSON.parse(localStorage.getItem('cc.set') || '{}') };
export const save = () => localStorage.setItem('cc.set', JSON.stringify(S));
export const QUAL = { thap: ['Thấp', { msaa: 2, cloud: .4, steps: 22, shadow: 1024, scale: .67, bloom: true, ao: false, eco: 2 }, .55], vua: ['Vừa', { msaa: 2, cloud: .42, steps: 30, shadow: 1536, scale: .92, bloom: true, ao: true, eco: 1 }, .7], cao: ['Cao', { msaa: 4, cloud: .5, steps: 40, shadow: 2048, scale: 1, bloom: true, ao: true, eco: 0 }, 1], ratcao: ['Rất cao', { msaa: 4, cloud: .6, steps: 56, shadow: 3072, scale: 1.2, bloom: true, ao: true, eco: 0 }, 1.2] };
