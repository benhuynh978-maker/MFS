// Phản chiếu thật cho máy bay của người chơi, chỉ ở mức Rất cao: chụp cảnh quanh thân thành ảnh sáu mặt, mỗi lần một mặt, rồi lọc thành ảnh môi trường
// để vỏ, động cơ, kính soi đúng mặt sân, nhà ga, bóng của chính nó và trời. Bụng máy bay cũng nhận ánh sáng hắt từ mặt đất thật.
import * as THREE from 'three'; import { ATM, SAMPLE, SKYVIEW, AIR, SUN } from './atmosphere.js';
export const CANH = 256, XA_SOI = 60000;
// Bao nhiêu khung thì chụp một mặt. v: m/s, ra: mét trên mặt đất
export const nhipSoi = (v, ra) => v < .5 ? 24 : ra < 400 ? 3 : ra < 3000 ? 8 : 20;
// Máy quay của ảnh sáu mặt có góc mở âm nên hai trục bị lật
const VS = 'varying vec3 vD; uniform mat3 uM; void main(){ vD=uM*vec3(-position.xy,-1.); gl_Position=vec4(position.xy,uZ,1.); }';
export class Soi {
  constructor(gfx) {
    this.g = gfx; this.rt = new THREE.WebGLCubeRenderTarget(CANH, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); this.cc = new THREE.CubeCamera(.5, XA_SOI, this.rt); this.cc.coordinateSystem = THREE.WebGLCoordinateSystem; this.cc.updateCoordinateSystem(); this.i = 0; this.dem = 0; this.out = null; this.bat = false; this.L = [];
    const u = { ...gfx.atm.u, uM: { value: new THREE.Matrix3() }, uH: { value: 0 }, uOver: gfx.envU.uOver, uOverC: gfx.envU.uOverC, uGround: gfx.envU.uGround }, z = gfx.rev ? '0.' : '1.', fs = b => ATM + SAMPLE + SKYVIEW + AIR + 'varying vec3 vD; uniform float uH, uOver; uniform vec3 uOverC, uGround; void main(){ vec3 d=normalize(vD); ' + b + ' }', mk = (b, o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS.replace('uZ', z), fragmentShader: fs(b), depthWrite: false, ...o });
    // Hai lượt phủ: chỗ chưa vẽ gì là trời, chỗ đã vẽ thì thêm sương theo khoảng cách tới mặt đất
    this.troi = mk('vec3 s=min(skyL(vec3(d.x,max(d.y,.004),d.z)),vec3(60.)); s=mix(s,vec3(dot(s,vec3(.28,.60,.12)))*vec3(1.03,1.,.96),.55); s=mix(s,uOverC*(.6+.4*max(d.y,0.)),uOver); s=mix(uGround,s,smoothstep(-.03,.01,d.y)); gl_FragColor=vec4(s,1.);', { depthFunc: THREE.EqualDepth });
    this.suong = mk(`vec3 L,T; air(d,d.y<-1e-3?min(uH/-d.y,200.):.3,L,T); gl_FragColor=vec4(L*${SUN.toFixed(1)},dot(T,vec3(.3,.5,.2)));`, { depthFunc: THREE.NotEqualDepth, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); this.u = u;
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
  }
  // Vật liệu nào của máy bay soi cảnh thật. Buồng lái và khoang tự tính ánh sáng trong phòng nên chừa ra
  gan(goc, tru, on) {
    if (on === this.bat && goc === this.goc) return; for (const m of this.L) { m.envMap = null; [m.envMapIntensity, m.roughness] = m.userData.soiCu; } this.L = []; this.bat = on; this.goc = goc; if (!on) return;
    const S = new Set(), di = o => { if (tru.includes(o)) return; for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial && !m.envMap) S.add(m); o.children.forEach(di); }; di(goc);
    for (const m of S) { m.userData.soiCu = [m.envMapIntensity, m.roughness]; if (m.metalness < .3 && (m.roughnessMap || m.roughness < .4)) m.roughness *= .42; /* sơn phủ bóng: có cảnh thật để soi thì mới bóng như thật */ m.envMapIntensity = 1; m.envMap = this.out.texture; this.L.push(m); } // trước giờ ánh môi trường của cảnh không nhân hệ số riêng của vật liệu, giữ y như vậy
  }
  mat(i, p, h, an) {
    const r = this.g.r, C = this.cc.children[i], hien = an.filter(o => o?.visible); for (const o of hien) o.visible = false; C.position.copy(p); C.updateMatrixWorld(); this.u.uH.value = h / 1000; this.u.uM.value.setFromMatrix4(C.matrixWorld); const ac = r.autoClear, U = this.g.denPx || {}, px = U.value; U.value = Math.PI / 2 / CANH; /* quầng đèn tính theo điểm ảnh của ảnh này, không phải của màn hình */ r.autoClear = false; r.setRenderTarget(this.rt, i); r.setClearColor(0, 0); r.clear(true, true, false); r.render(this.g.scene, C); for (const m of [this.troi, this.suong]) { this.q.material = m; r.render(this.s, C); } r.autoClear = ac; U.value = px; for (const o of hien) o.visible = true;
  }
  // Gọi sau khi vẽ xong khung chính. o: {x, y, h, v, ra} máy bay, cam: máy quay, goc: nhóm máy bay, tru: buồng lái và khoang, an: những thứ không cần soi
  update(o, cam, goc, tru, an) {
    const p = (this.p ||= new THREE.Vector3()).set(o.x - cam.x, o.h - cam.h + .4, -(o.y - cam.y)), h = Math.max(1, o.ra + 4), chup = i => this.mat(i, p, h, [goc, ...an]), t = this.g.frame; let xong = false;
    // Lần đầu, hoặc bỏ lâu quá rồi mới nhìn lại: chụp đủ sáu mặt một lần
    if (!this.out || t - this.t0 > 90) { for (let i = 0; i < 6; i++) chup(i); this.i = 0; xong = true; } else if (++this.dem >= nhipSoi(o.v, o.ra)) { this.dem = 0; chup(this.i); this.i = (this.i + 1) % 6; xong = this.i === 0; } this.t0 = t;
    if (xong) this.out = this.g.pm.fromCubemap(this.rt.texture, this.out); this.gan(goc, tru, true); this.g.r.setRenderTarget(null);
  }
  tat() { if (this.bat) this.gan(this.goc, [], false); }
  dispose() { this.tat(); this.rt.dispose(); this.out?.dispose(); }
}
