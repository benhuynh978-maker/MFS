// Bóng tiếp đất của máy bay người chơi, tính thẳng bằng công thức trong vật liệu mặt sân nên không tốn lệnh vẽ nào (chỉ ở mức Rất cao):
// thân, động cơ, cánh che bớt ánh trời nên gầm sẫm dần, và chắn đèn pha sân đỗ nên ban đêm có bóng nhiều hướng, càng xa vật càng nhoè.
// Hình dạng rút gọn do máy bay khai ở group.userData.bong, trong toạ độ của nó: x phải, y lên, z về đuôi.
//   than, duoi: [cao trục, z đầu, z cuối, bán kính]   dongco: [x, cao trục, z đầu, z cuối, bán kính]   goc, mut: gốc và mút cánh [x, y, z mép trước, z mép sau]
//   sau: mép sau phần trong cánh   dung: đuôi đứng [y chân, y đỉnh, z mép trước = y + a, z mép sau = b + c·y]
import * as THREE from 'three';
export const bongU = { uMb: { value: new THREE.Matrix4() }, uMbOn: { value: 0 } }; let bat = false, hinh = null; const DAT = new Set();
const f = n => { const t = Number(n).toFixed(3); return n < 0 ? `(${t})` : t; };
export function GL({ than: T, duoi: U, dongco: E, goc: G, mut: M, sau, dung: Z }) { const dx = M[0] - G[0], ky = (M[1] - G[1]) / dx, kl = (M[2] - G[2]) / dx, kh = (M[3] - sau[1]) / (M[0] - sau[0]), y0 = G[1] - ky * G[0], l0 = G[2] - kl * G[0], h0 = M[3] - kh * M[0]; return /* glsl */`
uniform mat4 uMb; uniform float uMbOn;
// Phần trời bị một ống nằm dọc thân che, tính theo cosin
float mbOng(vec3 p, float x, float y, float z0, float z1, float r){ vec2 d=vec2(x-p.x,y-p.y); float D=max(length(d),r), a=(z1-p.z)/D, b=(z0-p.z)/D; return max(d.y,0.)/D*min(r/D,1.)*(a/(1.+a*a)+atan(a)-b/(1.+b*b)-atan(b))*.31831; }
float mbCanhT(vec3 p, float s){ vec3 a=normalize(vec3(s*${f(G[0])},${f(G[1])},${f(G[2])})-p), b=normalize(vec3(s*${f(M[0])},${f(M[1])},${f(M[2])})-p), c=normalize(vec3(s*${f(M[0])},${f(M[1])},${f(M[3])})-p), d=normalize(vec3(s*${f(G[0])},${f(G[1])},${f(G[3])})-p);
 #define MBC(u,v) { vec3 q=cross(u,v); float l=max(length(q),1e-5); r+=q.y/l*acos(clamp(dot(u,v),-1.,1.)); }
 float r=0.; MBC(a,b) MBC(b,c) MBC(c,d) MBC(d,a) return abs(r)*.159155; }
float mbTroi(vec3 p){ if(p.y>-1.||dot(p.xz,p.xz)>2500.) return 0.; return min(mbOng(p,0.,${f(T[0])},${f(T[1])},${f(T[2])},${f(T[3])})+mbOng(p,0.,${f(U[0])},${f(U[1])},${f(U[2])},${f(U[3])})+mbOng(p,${f(E[0])},${f(E[1])},${f(E[2])},${f(E[3])},${f(E[4])})+mbOng(p,${f(-E[0])},${f(E[1])},${f(E[2])},${f(E[3])},${f(E[4])})+mbCanhT(p,1.)+mbCanhT(p,-1.),.94)*.80 /* phần còn lại là ánh sáng sân hắt qua lại dưới gầm */; }
// Đèn cách L mét theo hướng d: 1 là thấy trọn đèn. Mép bóng nhoè theo tỉ lệ quãng đường
float mbNhoe(float t, float L){ return .05+.7*t/max(L-t,1.); }
float mbCap(vec3 p, vec3 d, float L, vec3 a, float z1, float r){ vec3 o=p-a; float b=z1-a.z, k=d.z*b, e=o.z*b, g=dot(d,o), t=(k*e-b*b*g)/max(b*b-k*k,1e-3), s=clamp((e+k*t)/(b*b),0.,1.); t=max(dot(vec3(0.,0.,b*s)-o,d),0.); if(t>L) return 1.; float w=mbNhoe(t,L); return smoothstep(r-w,r+w,length(o+d*t-vec3(0.,0.,b*s))); }
float mbCanh(vec3 p, vec3 d, float L, float s){ p.x*=s; d.x*=s; float t=(${f(y0)}+${f(ky)}*p.x-p.y)/(d.y-${f(ky)}*d.x); if(t<0.||t>L) return 1.; vec3 q=p+d*t; float w=mbNhoe(t,L), l=${f(l0)}+${f(kl)}*q.x, h=max(${f(sau[1])},${f(h0)}+${f(kh)}*q.x); return 1.-smoothstep(${f(G[0] - .9)}-w,${f(G[0] - .9)}+w,q.x)*smoothstep(${f(M[0])}+w,${f(M[0])}-w,q.x)*smoothstep(l-w,l+w,q.z)*smoothstep(h+w,h-w,q.z); }
float mbDen(vec3 p, vec3 l){ float L=length(l); vec3 d=l/L; float s=mbCap(p,d,L,vec3(0.,${f(T[0])},${f(T[1] + 2)}),${f(T[2])},${f(T[3])}); s*=mbCap(p,d,L,vec3(0.,${f(U[0])},${f(U[1])}),${f(U[2])},${f(U[3])}); if(s<.02) return 0.; s*=mbCap(p,d,L,vec3(${f(E[0])},${f(E[1])},${f(E[2] + 1)}),${f(E[3] - 1)},${f(E[4])})*mbCap(p,d,L,vec3(${f(-E[0])},${f(E[1])},${f(E[2] + 1)}),${f(E[3] - 1)},${f(E[4])})*mbCanh(p,d,L,1.)*mbCanh(p,d,L,-1.);
 float t=-p.x/(abs(d.x)<1e-4?1e-4:d.x); if(t>0.&&t<L){ vec3 q=p+d*t; float w=mbNhoe(t,L); s*=1.-smoothstep(${f(Z[0])}-w,${f(Z[0])}+w,q.y)*smoothstep(${f(Z[1])}+w,${f(Z[1])}-w,q.y)*smoothstep(${f(Z[2])}+q.y-w,${f(Z[2])}+q.y+w,q.z)*smoothstep(${f(Z[3])}+${f(Z[4])}*q.y+w,${f(Z[3])}+${f(Z[4])}*q.y-w,q.z); } return s; }
`; }
// Mặt sân, vạch sơn, chữ sơn cùng dùng, để nét sơn không sáng hơn nền
// Mức khác thì không chèn gì, chương trình tô màu y như cũ. khoa: tên chương trình, hai bản tên khác nhau
export const khoa = (m, ten) => { DAT.add(m); m.addEventListener('dispose', () => DAT.delete(m)); m.customProgramCacheKey = () => ten + (bat ? '+' + hinh.ten : ''); };
export function datSan(s) { if (!bat) return; Object.assign(s.uniforms, bongU); s.fragmentShader = '#define DAT_SAN\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + GL(hinh)).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n if ( uMbOn > 0. ) { float o_ = 1. - uMbOn * mbTroi( ( uMb * vec4( vRelW, 1. ) ).xyz ); reflectedLight.indirectDiffuse *= o_; reflectedLight.indirectSpecular *= o_; }'); }
const Q = new THREE.Matrix4();
// goc: nhóm máy bay (toạ độ theo máy quay), ra: mét cách đất
export function datBong(on, goc, ra) { const h = goc?.userData.bong; on = !!(on && h); if (on !== bat || on && h !== hinh) { bat = on; hinh = h; for (const m of DAT) m.needsUpdate = true; } const k = on && goc?.visible ? Math.min(1, Math.max(0, (30 - ra) / 15)) : 0; bongU.uMbOn.value = k; if (k) bongU.uMb.value.copy(Q.copy(goc.matrixWorld).invert()); }
