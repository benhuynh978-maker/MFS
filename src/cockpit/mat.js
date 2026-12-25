// Vật liệu trong buồng lái: ánh trời chỉ lọt qua sáu ô kính (hệ số dạng đa giác), phản chiếu cũng chỉ thấy trời qua kính.
import * as THREE from 'three'; import { patch } from '../world/gfx.js'; import { canvasTex, V } from '../world/kit.js';
const v3 = (n) => Array.from({ length: n }, () => new THREE.Vector3());
export const CU = { uWin: { value: v3(24) }, uDuP: { value: v3(8) }, uDuC: { value: new THREE.Color(0, 0, 0) }, uCk: { value: new THREE.Matrix4() }, uDome: { value: new THREE.Color(0, 0, 0) }, uDomeP: { value: new THREE.Vector3() }, uFlood: { value: new THREE.Color(0, 0, 0) }, uFloodA: { value: new THREE.Vector3() }, uFloodB: { value: new THREE.Vector3() }, uEm: { value: 1 }, uPanel: { value: new THREE.Vector3() }, tLamp: { value: null }, uBounce: { value: 0.05 } };
const PARS = `
uniform vec3 uWin[24], uDuP[8], uDuC, uDome, uDomeP, uFlood, uFloodA, uFloodB, uPanel; uniform mat4 uCk; uniform float uEm, uBounce; vec3 gCk; float gVis;
vec3 ckEdge(vec3 a, vec3 b){ vec3 x=cross(a,b); float s=length(x); return s<1e-5?vec3(0.):x/s*acos(clamp(dot(a,b),-.99999,.99999)); }
vec3 ckF(vec3 p, vec3 a, vec3 b, vec3 c, vec3 d){ vec3 m=a+b+c+d-4.*p; a=normalize(a-p); b=normalize(b-p); c=normalize(c-p); d=normalize(d-p); vec3 F=(ckEdge(a,b)+ckEdge(b,c)+ckEdge(c,d)+ckEdge(d,a))*.1591549; return dot(F,m)<0.?-F:F; }
float ckH(vec3 F, vec3 n){ float l=length(F); return max((l*l+dot(F,n))/(l+1.),0.); }
float ckN(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec4 h=vec4(0.,57.,113.,170.)+dot(i,vec3(1.,57.,113.)); vec4 a=fract(sin(h)*43758.5453), b=fract(sin(h+1.)*43758.5453); vec4 m=mix(a,b,f.x); vec2 q=mix(m.xz,m.yw,f.y); return mix(q.x,q.y,f.z); }
void ckLight(vec3 P, vec3 N, vec3 R, float ro, out vec3 E, out float vis, out vec3 dir){
 E=vec3(0.); vis=0.; dir=vec3(0.); for(int i=0;i<6;i++){ vec3 a=uWin[i*4], b=uWin[i*4+1], c=uWin[i*4+2], d=uWin[i*4+3]; vec3 F=ckF(P,a,b,c,d); dir+=normalize(F+1e-6)*ckH(F,N);
  vec3 n=normalize(cross(b-a,d-a)); float dn=dot(R,n); if(abs(dn)>1e-3){ float t=dot(a-P,n)/dn; if(t>0.){ vec3 q=P+R*t; float sg=sign(dot(cross(b-a,c-b),n)); float s=min(min(dot(cross(b-a,q-a),n)/length(b-a),dot(cross(c-b,q-b),n)/length(c-b)),min(dot(cross(d-c,q-c),n)/length(d-c),dot(cross(a-d,q-d),n)/length(a-d)))*sg; float w=.006+t*ro*ro*.9; vis=max(vis,smoothstep(-w,w,s)*smoothstep(1.1,.55,ro+.0*w)+0.); } } }
 for(int i=0;i<2;i++) E+=uDuC*ckH(ckF(P,uDuP[i*4],uDuP[i*4+1],uDuP[i*4+2],uDuP[i*4+3]),N);
 vec3 l=uDomeP-P; float d2=dot(l,l); E+=uDome*max(dot(N,l)/sqrt(d2)*.8+.2,0.)/(d2+.3);
 vec3 ab=uFloodB-uFloodA; vec3 q=uFloodA+ab*clamp(dot(P-uFloodA,ab)/dot(ab,ab),0.,1.); l=q-P; d2=dot(l,l); E+=uFlood*max(dot(N,l)/sqrt(d2),0.)/(d2+.02)*.12; }
`;
const MAPS = `#include <lights_fragment_maps>
{ vec3 P_=vRelW, N_=inverseTransformDirection(geometryNormal,viewMatrix), R_=reflect(normalize(P_),N_), E_, D_; ckLight(P_,N_,R_,material.roughness,E_,gVis,D_); float w_=length(D_); vec3 sk_=w_>1e-5?getIBLIrradiance((viewMatrix*vec4(D_/w_,0.)).xyz)*w_:vec3(0.); vec3 up_=getIBLIrradiance((viewMatrix*vec4(0.,1.,0.,0.)).xyz)*uBounce*(.45+.55*smoothstep(0.,1.1,gCk.y)); sk_=mix(sk_,vec3(dot(sk_,vec3(.3,.6,.1)))*vec3(1.04,1.,.93),.55); up_=mix(up_,vec3(dot(up_,vec3(.3,.6,.1)))*vec3(1.08,1.,.88),.8); irradiance=sk_*4.6+up_+E_*3.14159; radiance=radiance*gVis*.8+(up_*.28+sk_*.10+E_*.35); }`;
export function ck(m, { extra, pars = '', color = '', emis = '', rough = '', grain = 1 } = {}) {
  m.defines = { ...m.defines, NO_FLOOD: 1 }; m.customProgramCacheKey = () => 'ck' + pars.length + color + emis + rough + grain; return patch(m, s => {
    Object.assign(s.uniforms, CU, extra); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#define CK 1').replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + PARS + pars).replace('#include <lights_fragment_maps>', MAPS)
      .replace('#include <map_fragment>', `#include <map_fragment>\n gCk=(uCk*vec4(vRelW,1.)).xyz; float gf_=length(fwidth(gCk)); float gr_=mix(.5,ckN(gCk*900.),smoothstep(.0011,.0004,gf_))*.5+mix(.5,ckN(gCk*160.),smoothstep(.006,.002,gf_))*.3+ckN(gCk*21.)*.2; diffuseColor.rgb*=1.+(gr_-.5)*.16*${grain.toFixed(2)}; ${color}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(gr_-.5)*.18*${grain.toFixed(2)},.04,1.); ${rough}`).replace('#include <emissivemap_fragment>', emis || '#include <emissivemap_fragment>');
  });
}
export const std = (color, roughness = .6, metalness = 0, o = {}) => ck(new THREE.MeshStandardMaterial({ color, roughness, metalness, side: o.side ?? THREE.FrontSide, ...o }), o.ck);
// Bảng màu cho đồ nhỏ: [màu, nhám, kim loại]
export const PAL = [['#17181a', .55, 0], ['#d8d6cf', .45, 0], ['#6e6d67', .6, 0], ['#a9abac', .3, 1], ['#b3271a', .42, 0], ['#2c2d30', .5, 0], ['#e8e6df', .5, 0], ['#0d4438', .5, 0], ['#dca046', .45, 0], ['#8c8a82', .55, 0], ['#3c3d40', .62, 0], ['#54565a', .35, .9], ['#c9a35a', .4, .3], ['#1f2a4a', .8, 0], ['#4a4238', .85, 0], ['#f3eee2', .7, 0],
  // Thêm cho Hạc 220: núm xám nhạt, sơn bảng, nhựa xanh đen, đỏ nắp, cao su, đen bóng, nhôm, xanh vạch, bàn cạnh, núm trắng
  ['#a9aeac', .46, 0], ['#5c7080', .55, 0], ['#1d2942', .42, 0], ['#b8231a', .4, 0], ['#0b0c0d', .9, 0], ['#0e0f11', .20, 0], ['#c9ccce', .32, .85], ['#3fae5e', .6, 0], ['#323a42', .62, 0], ['#d2d4cf', .42, 0]];
const N = PAL.length; export const pc = (g, i) => { const u = g.attributes.uv, a = u.array; for (let k = 0; k < u.count; k++) { a[k * 2] = (i + .5) / N; a[k * 2 + 1] = .5; } return g; };
export function palMat() { const px = f => { const t = canvasTex(N * 4, 4, c => PAL.forEach((p, i) => { c.fillStyle = f(p); c.fillRect(i * 4, 0, 4, 4); }), { mip: false }); return t; }; const map = px(p => p[0]), rm = px(p => `rgb(0,${Math.round(p[1] * 255)},${Math.round(p[2] * 255)})`); rm.colorSpace = THREE.NoColorSpace; return ck(new THREE.MeshStandardMaterial({ map, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 })); }
// Bảng: nhãn trắng tự phát sáng theo núm PANEL. zone 0 bảng chính, 1 trần, 2 bệ
export const panelMat = (map, zone) => ck(new THREE.MeshStandardMaterial({ map, roughness: .62 }), { emis: `{ float l_=dot(texture2D(map,vMapUv).rgb,vec3(.3,.6,.1)); totalEmissiveRadiance+=vec3(1.,.84,.58)*(clamp((l_-.19)*1.7,0.,1.)+.10*clamp((texture2D(map,vMapUv,3.5).r-.13)*2.2,0.,1.))*uPanel.${'xyz'[zone]}*uEm; }` });
// Đèn báo: mỗi ô có số đèn, độ sáng đọc từ tLamp
export const lampMat = (map, n = 256, dim = '.16') => { const m = ck(new THREE.MeshStandardMaterial({ map, roughness: .28 }), { grain: 0, pars: 'uniform sampler2D tLamp; varying float vLid;', color: `vec3 lc_=diffuseColor.rgb; float lv_=texture2D(tLamp,vec2((vLid+.5)/${n}.,.5)).r; diffuseColor.rgb=lc_*${dim}+.006;`, emis: 'totalEmissiveRadiance+=(lc_*1.25+pow(max(max(lc_.r,lc_.g),lc_.b),3.)*.22)*lv_*uEm;' }); const o = m.onBeforeCompile; m.onBeforeCompile = s => { o(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lid; varying float vLid;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLid=lid;'); }; return m; };
export const screenMat = (map, k = 1) => { const u = { uK: { value: k }, uOn: { value: 1 } }; const m = ck(new THREE.MeshStandardMaterial({ map, roughness: .16, color: 0xffffff }), { grain: 0, extra: u, pars: 'uniform float uK, uOn;', color: 'vec3 lc_=diffuseColor.rgb; diffuseColor.rgb=vec3(.008,.009,.010);', emis: 'totalEmissiveRadiance+=lc_*uK*uOn*uEm;' }); m.userData.u = u; return m; };
