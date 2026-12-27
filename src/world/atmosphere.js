// Khí quyển theo LUT (truyền qua, tán xạ nhiều lần, vòm trời). Đơn vị km, năng lượng mặt trời SUN.
import * as THREE from 'three';
export const SUN = 20, RG = 6360, RT = 6460;
export const ATM = /* glsl */`
#define PI 3.14159265
const float Rg=6360., Rt=6460.; const vec3 bR=vec3(5.802,13.558,33.1)*1e-3; const vec3 bO=vec3(.650,1.881,.085)*1e-3;
uniform float uMie, uMieH; uniform vec3 uMieTint;
vec2 sph(vec3 o, vec3 d, float r){ float b=dot(o,d), c=dot(o,o)-r*r, q=b*b-c; if(q<0.) return vec2(1e9,-1e9); q=sqrt(q); return vec2(-b-q,-b+q); }
void medium(float h, out vec3 sR, out vec3 sM, out vec3 ext){ float r=exp(-h/8.), m=exp(-h/uMieH); sR=bR*r; sM=uMie*.92*m*uMieTint; ext=sR+vec3(uMie*m)+bO*max(0.,1.-abs(h-25.)/15.); }
float phR(float c){ return 3./(16.*PI)*(1.+c*c); }
float phM(float c){ float g=.78, a=(1.-g*g)/pow(max(1.+g*g-2.*g*c,1e-4),1.5), g2=-.2, b=(1.-g2*g2)/pow(1.+g2*g2-2.*g2*c,1.5); return (a*.72+b*.28)/(4.*PI); }
vec2 tUv(float r, float mu){ float H=sqrt(Rt*Rt-Rg*Rg), rho=sqrt(max(0.,r*r-Rg*Rg)), d=max(0.,-r*mu+sqrt(max(0.,r*r*(mu*mu-1.)+Rt*Rt))), a=Rt-r, b=rho+H; return vec2((d-a)/(b-a), rho/H); }
`;
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const SAMPLE = /* glsl */`
uniform sampler2D tTrans, tMulti; uniform vec3 uSunDir;
vec3 transTo(vec3 p, vec3 l){ float r=clamp(length(p),Rg+.001,Rt); float mu=dot(p,l)/r; vec3 t=textureLod(tTrans,tUv(r,mu),0.).rgb; float hz=-sqrt(max(0.,1.-(Rg/r)*(Rg/r))); return t*smoothstep(-.012,.008,mu-hz); }
vec3 multi(vec3 p, vec3 l){ float r=length(p), mu=dot(p,l)/r; return textureLod(tMulti,vec2(mu*.5+.5,clamp((r-Rg)/(Rt-Rg),0.,1.)),0.).rgb; }
// Tán xạ dọc tia: L trả về, T độ truyền
void march(vec3 o, vec3 d, float t0, float t1, int n, float jit, out vec3 L, out vec3 T){ L=vec3(0.); T=vec3(1.); float c=dot(d,uSunDir), pr=phR(c), pm=phM(c), prev=t0; for(int i=0;i<n;i++){ float x=(float(i)+1.)/float(n), t=t0+(t1-t0)*x*x, dt=t-prev; vec3 p=o+d*(prev+dt*jit); prev=t; float h=max(0.,length(p)-Rg); vec3 sR,sM,e; medium(h,sR,sM,e); vec3 S=transTo(p,uSunDir)*(sR*pr+sM*pm)+multi(p,uSunDir)*(sR+sM); vec3 a=exp(-e*dt); L+=T*(S-S*a)/max(e,1e-7); T*=a; } }
`;
export const SKYVIEW = /* glsl */`
uniform sampler2D tSky; uniform float uCamR;
vec2 skyUv(vec3 d){ float hz=acos(clamp(sqrt(max(0.,1.-(Rg/uCamR)*(Rg/uCamR))),0.,1.))+PI*.0; float be=PI*.5+ (PI*.5-hz); float th=acos(clamp(d.y,-1.,1.)); float v; if(th<be){ v=.5*(1.-sqrt(max(0.,1.-th/be))); } else { v=.5+.5*sqrt(clamp((th-be)/(PI-be),0.,1.)); }
 vec2 a=normalize(d.xz+vec2(1e-6)), b=normalize(uSunDir.xz+vec2(1e-6)); float c=clamp(dot(a,b),-1.,1.); return vec2(sqrt(max(0.,.5-.5*c)), clamp(v,.003,.997)); }
uniform vec4 uGlow; uniform vec2 uGlowD; vec3 glowL(vec3 d){ vec2 h=normalize(d.xz+1e-5); float q=max(dot(h,uGlowD),0.); return uGlow.w*(uGlow.rgb*(exp(-max(d.y,0.)*5.)*(.30+.70*q*q)+.05)+vec3(.0016,.0022,.0040)); }
vec3 skyL(vec3 d){ return textureLod(tSky,skyUv(d),0.).rgb+glowL(d); }
`;
// Bảng khí quyển giữa mắt và vật: ngang là phương vị so với mặt trời, dọc là độ cao tia, 32 lát theo khoảng cách (xếp cạnh nhau trong một ảnh).
// Lưu độ dày quang học và màu nguồn sáng trung bình thay cho T và L: hai số này gần như phẳng theo khoảng cách nên nội suy đúng cả khi sương dày.
const AZ = 32, EL = 64, LAT = 32, XA = 320;
export const AIR = /* glsl */`
uniform sampler2D tAirG, tAirD; float airT(float k){ k/=${(LAT - 1).toFixed(1)}; return ${XA.toFixed(1)}*k*k*k; }
void air(vec3 d, float t, out vec3 L, out vec3 T){ vec2 a=normalize(d.xz+vec2(1e-6)), b=normalize(uSunDir.xz+vec2(1e-6)); vec2 uv=vec2(sqrt(max(0.,.5-.5*clamp(dot(a,b),-1.,1.)))*${((AZ - 1) / AZ).toFixed(6)}+${(.5 / AZ).toFixed(6)},.5+.5*sign(d.y)*sqrt(abs(d.y))*${((EL - 1) / EL).toFixed(6)});
 float k=min(floor(pow(clamp(t/${XA.toFixed(1)},0.,1.),1./3.)*${(LAT - 1).toFixed(1)}),${(LAT - 2).toFixed(1)}), t0=airT(k), f=clamp((t-t0)/(airT(k+1.)-t0),0.,1.); vec2 p=vec2((k+uv.x)/${LAT.toFixed(1)},uv.y), q=vec2(p.x+${(1 / LAT).toFixed(6)},p.y);
 T=exp(-mix(textureLod(tAirD,p,0.).rgb,textureLod(tAirD,q,0.).rgb,f)); L=mix(textureLod(tAirG,p,0.).rgb,textureLod(tAirG,q,0.).rgb,f)*(1.-T); }
`;
export class Atmosphere {
  constructor(r) {
    this.r = r; this.u = { uMie: { value: 0.12 }, uMieH: { value: 1.2 }, uMieTint: { value: new THREE.Vector3(1, 1, 1) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uCamR: { value: RG + 0.01 }, tTrans: { value: null }, tMulti: { value: null }, tSky: { value: null }, uAirR: { value: RG + .002 }, tAirG: { value: null }, tAirD: { value: null }, uGlow: { value: new THREE.Vector4() }, uGlowD: { value: new THREE.Vector2(0, 1) } };
    const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.trans = rt(256, 64); this.mult = rt(32, 32); this.sky = rt(256, 192); this.air = new THREE.WebGLRenderTarget(AZ * LAT, EL, { type: THREE.HalfFloatType, depthBuffer: false, count: 2, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); for (const t of this.air.textures) t.minFilter = t.magFilter = THREE.LinearFilter; [this.u.tAirG.value, this.u.tAirD.value] = this.air.textures;
    this.u.tTrans.value = this.trans.texture; this.u.tMulti.value = this.mult.texture; this.u.tSky.value = this.sky.texture;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.scene.add(this.quad);
    const mk = fs => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false });
    this.mT = mk(ATM + `varying vec2 vUv; void main(){ float H=sqrt(Rt*Rt-Rg*Rg), rho=H*vUv.y, r=sqrt(rho*rho+Rg*Rg), a=Rt-r, b=rho+H, d=a+vUv.x*(b-a), mu=d<1e-4?1.:clamp((H*H-rho*rho-d*d)/(2.*r*d),-1.,1.); vec3 o=vec3(0.,r,0.), v=vec3(sqrt(1.-mu*mu),mu,0.); float L=sph(o,v,Rt).y, dt=L/48.; vec3 s=vec3(0.); for(int i=0;i<48;i++){ vec3 p=o+v*(float(i)+.5)*dt, x,y,e; medium(max(0.,length(p)-Rg),x,y,e); s+=e*dt; } gl_FragColor=vec4(exp(-s),1.); }`);
    this.mM = mk(ATM + SAMPLE + `varying vec2 vUv; void main(){ float mu=vUv.x*2.-1., r=Rg+.01+vUv.y*(Rt-Rg-.02); vec3 o=vec3(0.,r,0.), l=vec3(sqrt(max(0.,1.-mu*mu)),mu,0.), Ls=vec3(0.), F=vec3(0.); const int N=8; for(int i=0;i<N;i++) for(int j=0;j<N;j++){ float th=2.*PI*(float(i)+.5)/float(N), c=1.-2.*(float(j)+.5)/float(N), s=sqrt(1.-c*c); vec3 d=vec3(s*cos(th),c,s*sin(th)); vec2 g=sph(o,d,Rg); bool hit=g.x>0.&&g.x<1e8; float tm=hit?g.x:sph(o,d,Rt).y, dt=tm/20.; vec3 T=vec3(1.); for(int k=0;k<20;k++){ vec3 p=o+d*(float(k)+.5)*dt; vec3 sR,sM,e; medium(max(0.,length(p)-Rg),sR,sM,e); vec3 a=exp(-e*dt), S=(sR+sM), q=T*(S-S*a)/max(e,1e-7); F+=q/float(N*N); Ls+=q*transTo(p,l)/(4.*PI)/float(N*N); T*=a; } if(hit){ vec3 p=o+d*tm; Ls+=T*transTo(p,l)*max(0.,dot(normalize(p),l))*.18/PI/float(N*N); } } gl_FragColor=vec4(Ls/(1.-min(F,vec3(.96))),1.); }`);
    this.mS = mk(ATM + SAMPLE + `uniform float uCamR; varying vec2 vUv; void main(){ float hz=acos(clamp(sqrt(max(0.,1.-(Rg/uCamR)*(Rg/uCamR))),0.,1.)), be=PI-hz, th; if(vUv.y<.5){ float q=1.-2.*vUv.y; th=be*(1.-q*q); } else { float q=2.*vUv.y-1.; th=be+(PI-be)*q*q; } float ca=1.-2.*vUv.x*vUv.x, sa=sqrt(max(0.,1.-ca*ca)); vec2 b=normalize(uSunDir.xz+vec2(1e-6)), a=b*ca+vec2(-b.y,b.x)*sa; vec3 d=vec3(sin(th)*a.x,cos(th),sin(th)*a.y), o=vec3(0.,uCamR,0.); vec2 g=sph(o,d,Rg), t=sph(o,d,Rt); float tm=(vUv.y>.5&&g.x>0.&&g.x<1e8)?g.x:t.y; vec3 L,T; march(o,d,0.,tm,40,.5,L,T); gl_FragColor=vec4(L*${SUN.toFixed(1)},1.); }`);
    this.mA = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: ATM + SAMPLE + AIR.replace(/void air[\s\S]*/, '') + `uniform float uAirR; varying vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ float s=floor(vUv.x*${LAT.toFixed(1)}), u=clamp((fract(vUv.x*${LAT.toFixed(1)})-${(.5 / AZ).toFixed(6)})*${(AZ / (AZ - 1)).toFixed(6)},0.,1.), v=clamp((vUv.y*2.-1.)*${(EL / (EL - 1)).toFixed(6)},-1.,1.), y=sign(v)*v*v, h=sqrt(max(0.,1.-y*y)), ca=1.-2.*u*u, sa=sqrt(max(0.,1.-ca*ca)); vec2 b=normalize(uSunDir.xz+vec2(1e-6)), a=b*ca+vec2(-b.y,b.x)*sa; vec3 L,T; march(vec3(0.,uAirR,0.),vec3(a.x*h,y,a.y*h),0.,max(airT(s),1e-3),16,.5,L,T); vec3 q=1.-T; o0=vec4(L/max(q,vec3(1e-7)),1.); o1=vec4(-log(max(T,vec3(1e-30))),1.); }` });
    this.dirty = true;
  }
  draw(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  setHaze(visKm, h = 1.2) { const m = 3.912 / visKm; if (Math.abs(m - this.u.uMie.value) > 1e-4 || h !== this.u.uMieH.value) { this.u.uMie.value = m; this.u.uMieH.value = h; this.dirty = true; } }
  // Vòm trời và bảng không khí chỉ tính lại khi sương đổi, mặt trời nhích quá 0,02 độ theo chiều cao, hoặc máy quay đổi cao quá 1%. Phương vị mặt trời lấy trực tiếp trong shader nên không cần tính lại
  update(sunDir, altM) {
    this.u.uSunDir.value.copy(sunDir); const c = this.cu, moi = this.dirty; if (!moi && c && Math.abs(c.y - sunDir.y) < 3.5e-4 && Math.abs(c.h - altM) < Math.max(1, altM * .01)) return; this.cu = { y: sunDir.y, h: altM }; const p = this.r.getRenderTarget(); this.u.uCamR.value = RG + Math.max(0.005, altM / 1000); this.u.uAirR.value = RG + Math.max(.002, altM / 1000);
    if (moi) { this.draw(this.mT, this.trans); this.draw(this.mM, this.mult); this.dirty = false; } this.draw(this.mS, this.sky); this.draw(this.mA, this.air); this.r.setRenderTarget(p);
  }
  // Màu nắng trực tiếp tại độ cao cho trước, tính trên CPU
  sunColor(dirY, altM, out = new THREE.Color()) {
    const r0 = RG + Math.max(0.01, altM / 1000), b = r0 * dirY, q = b * b - r0 * r0 + RT * RT, L = -b + Math.sqrt(q), hz = -Math.sqrt(1 - (RG / r0) ** 2); const t = [0, 0, 0]; let prev = 0; for (let i = 1; i <= 40; i++) { const s = L * (i / 40) ** 2, dt = s - prev, m = prev + dt / 2; prev = s; const h = Math.max(0, Math.sqrt(r0 * r0 + m * m + 2 * r0 * m * dirY) - RG), R = Math.exp(-h / 8), M = this.u.uMie.value * Math.exp(-h / this.u.uMieH.value), O = Math.max(0, 1 - Math.abs(h - 25) / 15); [5.802, 13.558, 33.1].forEach((x, k) => t[k] += (x * 1e-3 * R + M + [0.65, 1.881, 0.085][k] * 1e-3 * O) * dt); }
    const v = Math.min(1, Math.max(0, (dirY - hz + 0.008) / 0.012)); return out.setRGB(...t.map(x => Math.exp(-x) * v * SUN));
  }
}
