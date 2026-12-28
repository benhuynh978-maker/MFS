// Vật liệu khoang khách: một công thức sáng cho cả khoang. Trần, hai dãy cửa sổ là dải sáng dài nên tính thẳng ra công thức,
// nắng xuyên cửa sổ dò tia qua đúng ô kính, không cần thêm đèn động. Trục trong khoang: x phải, y cao độ mô hình, s mét từ mũi.
import * as THREE from 'three'; import { patch } from '../../../world/gfx.js'; import { NOSE } from '../exterior/form.js';
export const CB = { uCb: { value: new THREE.Matrix4() }, uCbI: { value: new THREE.Matrix3() }, uSunL: { value: new THREE.Vector3(0, 1, 0) }, uCeil: { value: new THREE.Color(1, 1, 1) }, uWash: { value: new THREE.Color(1, 1, 1) }, uFill: { value: new THREE.Color(.3, .3, .3) }, uEmi: { value: new Float32Array(12).fill(0) }, tShade: { value: null }, uDay: { value: 1 }, uDoor: { value: new Float32Array(8) }, uIn: { value: 0 }, uNoi: { value: new THREE.Color(1, 1, 1) }, uOutK: { value: 1 } };
// Kênh phát sáng: 1 trần, 2 dải hắt vách, 3 biển dây an toàn, 4 biển cấm thuốc, 5 biển EXIT, 6 đèn đọc, 7 nút gọi, 8 vệt sàn dạ quang, 9 màn hình và nút bếp, 10 gương, 11 WC có người
export const EM = { tran: 1, hat: 2, day: 3, thuoc: 4, exit: 5, doc: 6, goi: 7, san: 8, bep: 9, den: 10, wc: 11 };
const PARS = /* glsl */`
uniform mat4 uCb; uniform mat3 uCbI; uniform vec3 uSunL, uCeil, uWash, uFill, uNoi; uniform float uEmi[12], uDoor[8], uDay, uOutK; uniform sampler2D tShade; vec3 gC, gN;
varying vec3 vL, vNl; varying vec4 vM;
vec2 cbF(vec2 p, vec2 a, vec2 b){ vec2 u=normalize(a-p), v=normalize(b-p), f=.5*vec2(u.y-v.y,v.x-u.x); return dot(f,a+b-2.*p)<0.?-f:f; }
float cbH(vec2 f, vec3 n){ float l=length(f); return max((l*l+dot(f,n.xy))/(l+1.),0.); }
// Ô kính tại (s, y): 54 ô bước 0,533 kể từ 6,2; bỏ ô ở cửa 2 và 3. g: nới khung ra bao nhiêu
float cbWin(float s, float y, float so, float g){ float i=floor((s-6.2)/.533+.5); if(i<0.||i>53.) return 0.; float s0=6.2+i*.533; if(abs(s0-13.9)<.66||abs(s0-24.85)<.66) return 0.; y-=1.03; vec2 d=abs(vec2(s-s0,y))-vec2(.115+g,.169+g)+(.098+g); float r=length(max(d,0.))+min(max(d.x,d.y),0.)-(.098+g); return smoothstep(so,-so,r); }
float cbShade(float s, float sd, float y, float so){ float i=floor((s-6.2)/.533+.5), c=textureLod(tShade,vec2((i+.5)/54.,sd<0.?.25:.75),0.).r; return smoothstep(-so,so,1.03+.175-c*.36-y); }
float cbDo(float s, float y, float sd){ float v=0.; for(int i=0;i<4;i++){ float o=uDoor[i*2+(sd>0.?1:0)]; if(o>.5){ float c=i==0?5.07:i==1?13.9:i==2?24.85:36.6, w=i==0||i==3?.40:.38, h=i==0||i==3?1.85:1.52; v=max(v,step(abs(s-c),w)*step(.06,y)*step(y,.06+h)); } } return v; }
// Tia từ p theo hướng d có thoát ra ngoài qua ô kính không. so: bán kính nhoè trên mỗi mét
float cbOut(vec3 p, vec3 d, float so){ if(abs(d.x)<.012) return 0.; float sd=sign(d.x), k=p.z>33.?1.-.0036*(p.z-33.)*(p.z-33.):1., t2=(sd*1.895*k-p.x)/d.x; if(t2<0.) return 1.; float t1=max((sd*1.765*k-p.x)/d.x,0.); vec3 a=p+d*t1, b=p+d*t2; float v=cbWin(a.z,a.y,so*t1+.004,.030)*cbWin(b.z,b.y,so*t2+.004,0.)*step(abs(floor((a.z-6.2)/.533+.5)-floor((b.z-6.2)/.533+.5)),.5); /* vào và ra phải cùng một ô: nắng gần song song thân đi xuyên trong lòng vách tới ô khác là sai */ if(v>0.) v*=cbShade(b.z,sd,b.y,so*t2+.003); return max(v,cbDo(b.z,b.y,sd)); }
float cbN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.)))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
// Hoa văn sờ được của từng chất: x là gồ, y là đậm nhạt
vec2 cbTex(float k, vec2 u, float w){ if(k<.5) return vec2(cbN(u*900.),.5)*vec2(smoothstep(.0011,.0004,w)*.12,1.);
 if(k<1.5){ vec2 q=u*520.; float a=sin(q.x)*sin(q.y), b=sin(q.x*.5+q.y*.5), f=smoothstep(.006,.0018,w); return vec2((a*.6+b*.4)*f*.55,.5+.16*a*f+.20*(cbN(u*140.)-.5)+.07*(cbN(u*vec2(24.,31.))-.5)); }
 if(k<2.5){ float a=cbN(u*260.), b=cbN(u*610.+7.), f=smoothstep(.004,.0012,w); return vec2((a*.6+b*.4)*f*.30,.5+.10*(a-.5)*f+.18*(cbN(u*9.)-.5)); }
 if(k<3.5){ float a=cbN(u*420.), b=cbN(u*900.+3.), f=smoothstep(.007,.0016,w); return vec2((a*.5+b*.5)*f*1.1,.5+.5*(a*b-.25)*f+.24*(cbN(u*60.)-.5)+.06*(cbN(u*5.)-.5)); }
 if(k<4.5) return vec2(0.,.5+.10*(cbN(vec2(u.x*14.,u.y*900.))-.5)*smoothstep(.003,.0008,w));
 float a=cbN(u*70.); return vec2(a*.2*smoothstep(.02,.004,w),.5+.05*(a-.5)+.03*(cbN(u*6.)-.5)); }
`;
const VP = 'invariant gl_Position;\n#include <common>\nattribute vec4 aM; varying vec4 vM; varying vec3 vL, vNl;', VB = '#include <begin_vertex>\nvM=aM; vL=position; vNl=normal;';
// Dò ô kính trước, chỗ nào nắng tới được mới tra bản đồ bóng: gần như cả khoang không có nắng nên khỏi tốn. Trong nhánh chỉ được đọc ảnh bằng textureLod, không thì D3D chạy hết mọi nhánh
const SH0 = THREE.ShaderChunk.lights_fragment_begin.replace('float shd_ = 1., rem_ = 1.;', 'float shd_ = 1., na_ = 0.; if(gC.x>=-2.03&&max(directLight.color.r,directLight.color.b)>1e-5&&dot(geometryNormal,directLight.direction)>0.) na_=cbOut(gC,uSunL,.0047);').replace('if ( uTrang < .5 ) { rem_ = 0.; directLight.color *= 0.; }', '').replace('rem_ > .004 && receiveShadow', 'UNROLLED_LOOP_INDEX == 0 && na_ > 0. && receiveShadow').replace('float k_ = rem_ * smoothstep( .976, .84, e_ ); rem_ -= k_;', 'float k_ = smoothstep( .976, .84, e_ );').replace('directLight.color *= shd_;', 'directLight.color *= mix(shd_,1.,smoothstep(1.70,1.75,abs(gC.x)))*na_; /* trong lòng hốc cửa sổ nắng đã dò đúng qua ô kính, bản đồ bóng ở đó chỉ thêm vệt sọc */');
if (!SH0.includes('cbOut') || SH0.includes('rem_')) throw new Error('Chunk đèn đã đổi, khoang khách không lấy được nắng');
// Ngoài khoang (ống lồng, phòng chờ): ánh đèn đã nướng sẵn vào đỉnh, người thì lấy theo hướng mặt
const LIT = /* glsl */`#include <lights_fragment_maps>
if(gC.x<-2.03){ float n_=NGOAI; irradiance=uNoi*n_; vec3 R_=normalize((uCb*vec4(inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),0.)).xyz); radiance=uNoi*mix(.55,1.,min(vM.z,1.))*mix(.22,.80,smoothstep(-.5,.7,R_.y)); } else { vec2 p_=gC.xy; float fl_=.06, ao_=vM.z, x1_=.60, x0_=-.60, yb_=1.70, yc_=2.24; // mép hộc che bớt trần
 if(p_.y<yb_){ float k_=(yc_-p_.y)/(yb_-p_.y); x1_=min(x1_,p_.x+(.90-p_.x)*k_); x0_=max(x0_,p_.x+(-.90-p_.x)*k_); }
 vec3 E_=uCeil*3.1416*(x1_>x0_+.002?cbH(cbF(p_,vec2(x0_,yc_),vec2(x1_,yc_)),gN):0.);
 vec3 qs_[2]; for(int i=0;i<2;i++){ float sd=i==0?-1.:1.; vec2 f_=cbF(vec2(sd*min(sd*p_.x,1.70),p_.y),vec2(sd*1.80,.86),vec2(sd*1.76,1.20)); vec2 d_=f_/max(length(f_),1e-5); d_=normalize(vec2(d_.x,d_.y*2.2)); qs_[i]=getIBLIrradiance((viewMatrix*vec4(uCbI*vec3(d_,0.),0.)).xyz); } // hai bên thân nhận trời chênh nhau: trộn bớt kẻo một dãy hộc xám hẳn
 for(int i=0;i<2;i++){ float sd=i==0?-1.:1.; vec2 f_=cbF(p_,vec2(sd*1.50,1.50),vec2(sd*1.44,1.625)); E_+=uWash*3.1416*cbH(f_,gN)*smoothstep(-.2,1.2,sd*p_.x);
  f_=cbF(vec2(sd*min(sd*p_.x,1.70),p_.y),vec2(sd*1.80,.86),vec2(sd*1.76,1.20)); float l_=length(f_), far_=sd*p_.x>0.?1.:.62, near_=smoothstep(.9,.05,abs(sd*1.78-p_.x)); vec2 d_=f_/max(l_,1e-5); d_=normalize(vec2(d_.x,d_.y*2.2)); float md_=1.+.55*near_*cos((gC.z-6.2)/.533*6.2832), op_=(gC.z>5.7&&gC.z<35.?1.:.35)*(1.-.94*textureLod(tShade,vec2((gC.z-5.934)/28.782,sd<0.?.25:.75),0.).r); vec3 q_=mix(qs_[i],qs_[1-i],.38); q_=mix(q_,vec3(dot(q_,vec3(.3,.6,.1))),.35); E_+=q_*uDay*cbH(f_,gN)*.40*far_*md_*op_; }
 vec3 am_=uFill*mix(vec3(.62,.60,.54),vec3(1.05,1.02,.97),gN.y*.5+.5)*(.42+.58*smoothstep(.0,1.3,gC.y)); E_=E_*mix(ao_,1.,.25)+am_*ao_;
 irradiance=E_; vec3 R_=normalize((uCb*vec4(inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),0.)).xyz); float ro_=material.roughness, tc_=R_.y>.02?(yc_-gC.y)/R_.y:99., xc_=gC.x+R_.x*tc_, wd_=.02+ro_*ro_*tc_*.8, ce_=smoothstep(.62+wd_,.62-wd_,abs(xc_))*step(tc_,30.); vec3 rw_=uFill*.30*mix(.35,1.1,smoothstep(-.4,.7,R_.y)); float ng_=0.; if(ro_<.75) ng_=cbOut(gC,R_,.05+ro_*ro_*.8); radiance=mix(rw_,uCeil*.9,ce_*.9)*ao_+radiance*uOutK*ng_*.9; }`;
let seq = 0;
export function cab(m, { col = '', emi = '', cut = '', ngoai = 'vM.z*3.1416' } = {}) {
  m.vertexColors = true; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.defines = { ...m.defines, NO_FLOOD: 1 }; m.roughness = m.metalness = 1; const id = 'cab' + (col || emi || cut ? ++seq : '') + (m.map ? 'm' : ''); m.customProgramCacheKey = () => id;
  return patch(m, s => {
    Object.assign(s.uniforms, CB); s.vertexShader = s.vertexShader.replace('#include <common>', VP).replace('#include <begin_vertex>', VB);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + PARS).replace('#include <lights_fragment_begin>', SH0).replace('#include <lights_fragment_maps>', LIT.replace('NGOAI', ngoai))
      .replace('#include <color_fragment>', `#include <color_fragment>\n gC=(uCb*vec4(vRelW,1.)).xyz; gC.z+=${NOSE.toFixed(2)}; ${cut} vec3 an_=abs(vNl); vec2 tu_=an_.y>an_.x&&an_.y>an_.z?vL.xz:an_.x>an_.z?vL.zy:vL.xy; float tw_=length(fwidth(tu_)); float ki_=floor(vM.y+.01); vec2 tx_=cbTex(ki_,tu_,tw_); diffuseColor.rgb*=.5+tx_.y; ${col}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=ki_==4.?.9:0.;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { vec3 dx_=dFdx(-vViewPosition), dy_=dFdy(-vViewPosition), r1_=cross(dy_,normal), r2_=cross(normal,dx_); float de_=dot(dx_,r1_); vec2 dh_=vec2(dFdx(tx_.x),dFdy(tx_.x))*.0011; if(abs(de_)>1e-12) normal=normalize(normal-clamp((dh_.x*r1_+dh_.y*r2_)/de_,-.6,.6)); } gN=normalize((uCb*vec4(inverseTransformDirection(normal,viewMatrix),0.)).xyz);`)
      .replace('#include <emissivemap_fragment>', `{ int ch_=int(vM.w+.5); if(ch_>0){ vec3 c_=diffuseColor.rgb; float e_=uEmi[ch_]; if(ch_==1){ totalEmissiveRadiance+=uCeil*(.17+.16*smoothstep(.0,.40,abs(gC.x))+.80*smoothstep(.44,.585,abs(gC.x))); diffuseColor.rgb*=.4; } else if(ch_==2) totalEmissiveRadiance+=uWash*1.6; else { totalEmissiveRadiance+=c_*e_; } } } ${emi}`);
  });
}
// Nhuộm hình: màu, nhám, chất (0 nhựa, 1 vải, 2 da, 3 thảm, 4 kim loại, 5 sơn nhám), kênh phát sáng
const K_ = new THREE.Color();
export const T = (g, c, r = .55, k = 0, e = 0) => { const q = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); if (!q.attributes.normal) q.computeVertexNormals(); q.groups = []; const n = q.attributes.position.count, C = new Float32Array(n * 3), M = new Float32Array(n * 4); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); K_.set(c); for (let i = 0; i < n; i++) { C[i * 3] = K_.r; C[i * 3 + 1] = K_.g; C[i * 3 + 2] = K_.b; M[i * 4] = r; M[i * 4 + 1] = k; M[i * 4 + 2] = 1; M[i * 4 + 3] = e; } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.setAttribute('aM', new THREE.BufferAttribute(M, 4)); return q; };
