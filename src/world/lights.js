// Đèn điểm theo cường độ thật (candela): đèn đường băng, đèn đường phố, đèn máy bay. Độ rọi tới mắt = I / d², chia cho góc khối điểm ảnh.
import * as THREE from 'three'; import { bin } from './bin.js'; import { shared } from './gfx.js';
const VS = `
attribute vec4 aD; attribute vec3 aC, aC2; uniform float uPx, uTime, uExt, uK, uMin; uniform vec3 uOrg; varying vec3 vC; varying float vS;
void main(){ vec3 p=position+uOrg; float d2=dot(p,p), d=sqrt(d2); vec3 q=p; q.y-=(p.x*p.x+p.z*p.z)*7.86e-8; vec4 mv=viewMatrix*vec4(q,1.); mv.xyz*=1.-min(.4/d,.02); gl_Position=projectionMatrix*mv; float I=aD.x, b=aD.z; vec3 c=aC; float ty=aD.w; vec2 h=normalize(p.xz+1e-4);
 if(b>0.){ vec2 u=vec2(sin(aD.y),-cos(aD.y)); float f=dot(-h,-u); if(f<0.&&dot(aC2,vec3(1.))>0.){ c=aC2; f=-f; } else if(f<0.) f=0.; I*=pow(f,b)+.012; }
 if(ty>9.5&&ty<19.5){ float a=degrees(atan(-p.y,length(p.xz)))-(3.5-(ty-10.)*.333); c=mix(vec3(1.,.05,.02),vec3(1.,.93,.80),smoothstep(-.04,.04,a)); }
 else if(ty>19.5&&ty<21.5){ float s=fract(uTime*2.)-(1.-aC2.r)*.45; I*=step(0.,s)*step(s,.05)*8.; }
 else if(ty>29.5&&ty<30.5) I*=step(.5,fract(uTime*.8+aC2.r*.5));
 else if(ty>39.5&&ty<40.5){ float s=fract(uTime*.85); I*=step(s,.045)*1.; }
 else if(ty>40.5&&ty<41.5){ float s=fract(uTime*1.05); I*=step(s,.05)+step(.10,s)*step(s,.15); }
 else if(ty>41.5&&ty<42.5){ float s=fract(uTime*.2+aC2.r); I*=pow(max(0.,cos((s-.5)*6.2832)),60.); }
 float E=I/max(d2,4.)*exp(-d*uExt)*uK; float L=E/(uPx*uPx)/5000.; float sz=clamp(1.3+pow(max(L,0.),.3)*.55,1.5,uMin); sz=max(sz*mix(.75,1.,smoothstep(40.,400.,d)),min(.13/(d*uPx),14.)); vS=sz; vC=c*L/(sz*sz*.35); gl_PointSize=sz*2.; if(L<1e-4) gl_Position=vec4(9.,9.,9.,1.); }`;
const FS = `varying vec3 vC; varying float vS; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; float g=exp(-r*3.2)-.04; gl_FragColor=vec4(min(vC*max(g,0.),vec3(600.)),1.); }`;
export const lightU = { uPx: { value: .001 }, uTime: shared.uTime, uExt: { value: 1e-4 }, uK: { value: 1 }, uMin: { value: 6.5 } };
export class LightSet {
  // L: [{p:[x,h,-y] cục bộ, I, hdg(rad), beam, type, c, c2}]
  constructor(scene, org, L) { this.org = org; this.u = { ...lightU, uOrg: { value: new THREE.Vector3() }, uK: { value: 1 } }; const n = L.length, P = new Float32Array(n * 3), D = new Float32Array(n * 4), C = new Float32Array(n * 3), C2 = new Float32Array(n * 3); L.forEach((l, i) => { P.set(l.p, i * 3); D.set([l.I, l.hdg || 0, l.beam || 0, l.type || 0], i * 4); C.set(l.c, i * 3); C2.set(l.c2 || [0, 0, 0], i * 3); }); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.BufferAttribute(D, 4)); g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aC2', new THREE.BufferAttribute(C2, 3)); this.o = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, premultipliedAlpha: true })); this.o.frustumCulled = false; this.o.renderOrder = 20; scene.add(this.o); }
  update(cam) { this.u.uOrg.value.set(this.org.x - cam.x, (this.org.h || 0) - cam.h, -(this.org.y - cam.y)); }
}
// Đèn thành phố đọc từ lights.bin, chia ô 10 km
export class CityLights {
  constructor(scene) { this.scene = scene; this.S = []; }
  async load(base, meta) { if (!meta.lights) return; const A = new Float32Array(await bin(base, 'lights.bin')), C = [[1, .62, .30], [1, .72, .42], [1, .90, .72], [1, .78, .5], [.85, .93, 1], [1, .85, .6]], I = [900, 2600, 120, 90, 130, 160]; for (const [k, s, n] of meta.lights) { const cx = meta.x0 + (k % 64) * meta.lightC, cy = meta.y1 - Math.floor(k / 64) * meta.lightC, P = new Float32Array(n * 3), D = new Float32Array(n * 4), Q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const o = (s + i) * 4, t = A[o + 3]; P[i * 3] = A[o] - cx; P[i * 3 + 1] = A[o + 2]; P[i * 3 + 2] = -(A[o + 1] - cy); D[i * 4] = I[t] * (.6 + (i * 7919 % 100) / 120); Q.set(C[t], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.BufferAttribute(D, 4)); g.setAttribute('aC', new THREE.BufferAttribute(Q, 3)); g.setAttribute('aC2', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const u = { ...lightU, uOrg: { value: new THREE.Vector3() }, uK: { value: 1 } }; this.mat ||= new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); const m = this.mat.clone(); m.uniforms = u; const o = new THREE.Points(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 19; this.scene.add(o); this.S.push({ o, u, cx, cy, r: meta.lightC }); } }
  update(cam, night, fwd) { for (const c of this.S) { const x = c.cx - cam.x, y = c.cy - cam.y, mx = x + c.r / 2, my = y - c.r / 2, d = Math.hypot(mx, my), f = mx * fwd.x - my * fwd.z; c.o.visible = night > .02 && d < 75000 && (d < 9000 || f > d * .2); if (c.o.visible) { c.u.uOrg.value.set(x, -cam.h, -y); c.u.uK.value = night * 30; } } }
}
