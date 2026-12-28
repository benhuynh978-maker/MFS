// Pipeline HDR: cảnh (MSAA, độ sâu đảo) -> mây -> khí quyển -> bloom -> phơi sáng. Máy quay luôn ở gốc toạ độ.
import * as THREE from 'three'; import { bin } from './bin.js'; import { xetBong } from './bongtinh.js';
// Nhánh đang ẩn thì khỏi tính lại ma trận. Đánh dấu để lúc hiện lại được tính đủ
{ const P = THREE.Object3D.prototype, up = P.updateMatrixWorld; P.updateMatrixWorld = function (force) { if (this.visible === false && this.parent) { this.matrixWorldNeedsUpdate = true; return; } up.call(this, force); }; }
import { Soi } from './soi.js'; import { datBong } from './bongsan.js'; import { Atmosphere, ATM, SAMPLE, SKYVIEW, AIR, SUN, RG } from './atmosphere.js';
export const FAR = 4e5;
export const shared = { eco: 0, uPhong: { value: new THREE.Matrix4() }, uPhongOn: { value: 0 }, uCurve: { value: 1 }, tCloudSh: { value: null }, uCloudSh: { value: new THREE.Vector4(0, 0, 1 / 60000, 0) }, uWet: { value: 0 }, uTime: { value: 0 }, uNight: { value: 0 }, uLamp: { value: 0 }, uCamAbs: { value: new THREE.Vector3() }, uNF: { value: 0 }, uFlB: { value: new THREE.Vector4() }, /* khối cầu bao mọi đèn rọi kèm tầm chiếu: điểm ảnh ở ngoài thì khỏi xét đèn nào */ uFlP: { value: new Float32Array(64) }, uFlD: { value: new Float32Array(64) }, uFlC: { value: new Float32Array(48).fill(1) }, tFl: { value: null }, uFlM: { value: new THREE.Vector4() }, uFlK: { value: new THREE.Vector4() } /* bản đồ đèn pha tính sẵn (denpha.js): góc tây nam và nghịch đảo cỡ; độ sáng, độ cao bóng đèn */ };
// Độ cong Trái Đất cho mọi vật thể, trừ lượt vẽ bóng
const C = THREE.ShaderChunk;
C.project_vertex = C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', `mvPosition = modelViewMatrix * mvPosition;
#ifndef NO_CURVE
#ifndef DEPTH_PACKING
{ vec3 up_ = viewMatrix[1].xyz; float vy_ = dot(mvPosition.xyz, up_), d2_ = dot(mvPosition.xyz, mvPosition.xyz) - vy_*vy_; mvPosition.xyz -= up_ * d2_ * 7.86e-8; }
#endif
#endif`);
// Bóng nhiều tầng đồng tâm: dùng tầng nhỏ nhất chứa điểm ảnh; đèn hướng 0 mang năng lượng
C.lights_pars_begin += `
#ifndef SKIP_CLOUDSH
uniform sampler2D tCloudSh; uniform vec4 uCloudSh; varying vec3 vRelW; uniform int uNF; uniform vec4 uFlB; uniform vec4 uFlP[16], uFlD[16]; uniform vec3 uFlC[16]; uniform mediump sampler2DArray tFl; uniform vec4 uFlM, uFlK;
#endif
`;
const di = C.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), de = C.lights_fragment_begin.search(/#endif\s+#if \( NUM_RECT_AREA_LIGHTS/);
if (di < 0 || de < 0) throw new Error('Chunk đèn hướng của Three đã đổi');
C.lights_fragment_begin = C.lights_fragment_begin.slice(0, di) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight = directionalLights[ 0 ]; getDirectionalLightInfo( directionalLight, directLight ); float shd_ = 1., rem_ = 1.;
	#ifdef CK
	if ( uTrang < .5 ) { rem_ = 0.; directLight.color *= 0.; }
	#endif
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow dls_; vec4 sc4_;
	#ifdef FLAT_SHADED
	vec3 sn_ = inverseTransformDirection( geometryNormal, viewMatrix );
	#else
	vec3 sn_ = inverseTransformDirection( vNormal, viewMatrix );
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		if ( rem_ > .004 && receiveShadow ) { sc4_ = directionalShadowMatrix[ i ] * vec4( vRelW + sn_ * directionalLightShadows[ i ].shadowNormalBias, 1. ); vec3 sc_ = sc4_.xyz; float e_ = max( abs( sc_.x - .5 ), abs( sc_.y - .5 ) ) * 2.; if ( e_ < .976 && sc_.z > 0. && sc_.z < 1. ) { dls_ = directionalLightShadows[ i ]; float k_ = rem_ * smoothstep( .976, .84, e_ ); rem_ -= k_; /* sát mép tầng thì trộn dần sang tầng sau, khỏi thấy vạch cắt bóng */ shd_ -= k_ * ( 1. - getShadow( directionalShadowMap[ i ], dls_.shadowMapSize, dls_.shadowIntensity, dls_.shadowBias, dls_.shadowRadius, sc4_ ) ); } }
	}
	#pragma unroll_loop_end
	#endif
	#ifndef SKIP_CLOUDSH
	{ vec2 cu_ = ( vRelW.xz + uCloudSh.xy ) * uCloudSh.z; vec2 e_ = abs( cu_ ); if ( max( e_.x, e_.y ) < .5 ) shd_ *= mix( 1., textureLod( tCloudSh, cu_ + .5, 0. ).r, uCloudSh.w * smoothstep( .5, .42, max( e_.x, e_.y ) ) ); }
	#endif
	directLight.color *= shd_; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	#if !defined( SKIP_CLOUDSH ) && !defined( NO_FLOOD )
	if ( uNF > 0 && distance( vRelW, uFlB.xyz ) < uFlB.w ) { vec3 nw_ = inverseTransformDirection( geometryNormal, viewMatrix ), ew_ = vec3( 0. ), vw_ = normalize( vRelW );
	#ifdef DAT_SAN
	vec4 mbP_ = vec4( ( uMb * vec4( vRelW, 1. ) ).xyz, 0. ); mbP_.w = uMbOn * smoothstep( 75., 55., length( mbP_.xz ) );
	#endif
	 for ( int i = 0; i < 16; i ++ ) { if ( i >= uNF ) break; vec3 l_ = uFlP[ i ].xyz - vRelW; float d2_ = dot( l_, l_ ), r2_ = d2_ / ( uFlP[ i ].w * 200. + 1. ); if ( r2_ >= 1. ) continue; l_ *= inversesqrt( d2_ ); float a_ = 1.; if ( uFlD[ i ].w > 0. ) a_ = pow( max( dot( -l_, uFlD[ i ].xyz ), 0. ), uFlD[ i ].w ); float e_ = uFlP[ i ].w * a_ / ( d2_ + 1.5 ) * ( 1. - r2_ * r2_ ) * ( 1. - r2_ * r2_ );
	#ifdef DAT_SAN
	if ( mbP_.w > 0. && uFlD[ i ].w < 1. && uFlD[ i ].w > 0. ) e_ *= mix( 1., mbDen( mbP_.xyz, mat3( uMb ) * ( uFlP[ i ].xyz - vRelW ) ), mbP_.w );
	#endif
	 if ( uFlD[ i ].w > 2. ) e_ *= smoothstep( 90., 700., d2_ ); float nl_ = max( dot( nw_, l_ ), 0. ); vec3 h_ = normalize( l_ - vw_ ); float ro_ = max( material.roughness, .12 ), a2_ = ro_ * ro_ * ro_ * ro_, nh_ = max( dot( nw_, h_ ), 0. ), q_ = nh_ * nh_ * ( a2_ - 1. ) + 1.; ew_ += uFlC[ i ] * e_ * nl_ * ( material.diffuseColor * .3183 + .04 * a2_ / ( 3.14 * q_ * q_ + 1e-6 ) * .5 ); } reflectedLight.directDiffuse += ew_; }
	if ( uFlK.x > 0. ) { vec2 fu_ = vec2( vRelW.x - uFlM.x, uFlM.y - vRelW.z ) * uFlM.zw; if ( fu_.x > 0. && fu_.y > 0. && fu_.x < 1. && fu_.y < 1. ) { vec3 nw_ = inverseTransformDirection( geometryNormal, viewMatrix ), n2_ = nw_ * nw_; vec4 a_ = textureLod( tFl, vec3( fu_, 0. ), 0. ); float b_ = textureLod( tFl, vec3( fu_, 1. ), 0. ).r; reflectedLight.directDiffuse += vec3( 1., .88, .70 ) * ( .3183 * uFlK.x * smoothstep( uFlK.y + 2., uFlK.y - 8., vRelW.y ) * ( n2_.y * step( 0., nw_.y ) * a_.r + n2_.x * ( nw_.x > 0. ? a_.g : a_.b ) + n2_.z * ( nw_.z > 0. ? a_.a : b_ ) ) ) * material.diffuseColor; } }
	#endif
` + C.lights_fragment_begin.slice(de);
// Toạ độ bóng tính ở điểm ảnh từ vRelW, chỉ cho lớp bóng thật sự dùng. Để ở đỉnh thì mỗi đỉnh phải tính và ghi 16 số cho cả bốn lớp, mà trên GPU tích hợp đó là chỗ nghẽn
{ const thay = (k, a, b) => { if (typeof a === 'string' ? !C[k].includes(a) : !a.test(C[k])) throw new Error('Chunk bóng của Three đã đổi: ' + k); C[k] = C[k].replace(a, b); };
  thay('shadowmap_pars_vertex', /#if NUM_DIR_LIGHT_SHADOWS > 0[\s\S]*?uniform DirectionalLightShadow[^;]*;\s*#endif/, ''); thay('shadowmap_vertex', /#if NUM_DIR_LIGHT_SHADOWS > 0[\s\S]*?#pragma unroll_loop_end\s*#endif/, ''); thay('shadowmap_pars_fragment', 'varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];', 'uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];'); }
// Lấy mẫu có đạo hàm nằm trong nhánh thì trình dịch D3D bỏ nhánh, chạy hết mọi lớp. Mọi lần đọc ảnh trong nhánh hoặc vòng lặp phải ghi rõ mức mip
{ const n = C.shadowmap_pars_fragment.split('texture( shadowMap, vec3(').length - 1; if (n < 5) throw new Error('getShadow của Three đã đổi'); C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/texture\( shadowMap, (vec3\( shadowCoord\.xy \+ vogelDiskSample\( \d, 5, phi \) \* radius, shadowCoord\.z \)) \)/g, 'textureLod( shadowMap, $1, 0. )'); if (C.shadowmap_pars_fragment.split('textureLod( shadowMap, vec3(').length !== 6) throw new Error('getShadow của Three đã đổi'); }
C.shadowmap_pars_vertex += '\n#if !defined(DEPTH_PACKING)\nvarying vec3 vRelW;\n#endif\n';
C.shadowmap_vertex += '\n#if !defined(DEPTH_PACKING)\nvRelW = ( modelMatrix * vec4( transformed, 1. ) ).xyz;\n#ifdef USE_INSTANCING\nvRelW = ( modelMatrix * instanceMatrix * vec4( transformed, 1. ) ).xyz;\n#endif\n#endif\n';
// Gắn uniform chung cho mọi vật liệu có chiếu sáng
export function patch(m, fn) { m.onBeforeCompile = s => { s.uniforms.tCloudSh = shared.tCloudSh; s.uniforms.uCloudSh = shared.uCloudSh; for (const k of ['uNF', 'uFlB', 'uFlP', 'uFlD', 'uFlC', 'tFl', 'uFlM', 'uFlK']) s.uniforms[k] = shared[k]; fn?.(s); }; return m; }
const proto = THREE.Material.prototype.onBeforeCompile; THREE.MeshStandardMaterial.prototype.onBeforeCompile = function (s) { s.uniforms.tCloudSh = shared.tCloudSh; s.uniforms.uCloudSh = shared.uCloudSh; for (const k of ['uNF', 'uFlB', 'uFlP', 'uFlD', 'uFlC', 'tFl', 'uFlM', 'uFlK']) s.uniforms[k] = shared[k]; proto?.call(this, s); };

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const RAY = `uniform vec2 uTan; uniform mat3 uCamM; uniform float uCamAlt; vec3 ray(vec2 uv){ return normalize(uCamM*vec3((uv*2.-1.)*uTan,-1.)); }`;
const CLOUD = /* glsl */`
uniform highp sampler3D t3; uniform sampler2D t2; uniform vec4 uL0, uL1; uniform vec3 uOff, uAmbT, uAmbB; uniform float uHaveC;
const float RE=6.36e6;
vec2 shell(float h, float up){ float b=(RE+uCamAlt)*up, c=(uCamAlt-h)*(2.*RE+uCamAlt+h), q=b*b-c; if(q<0.) return vec2(1e9,-1e9); q=sqrt(q); return vec2(-b-q,-b+q); }
float cov(vec2 w, float c, float ch, float lod){ vec4 n=textureLod(t2,w/52000.,lod*.4); vec4 m=textureLod(t2,w/11000.+.31,lod); float v=mix(n.r,n.b,ch)*.62+m.r*.2+m.g*.30; return smoothstep(.91-c*.80,1.10-c*.80,v); }
// Mặt cắt hình vòm: đáy phẳng, đỉnh tròn; nhiễu Worley ba cỡ đắp thành múi
float dens1(vec3 p, float h, vec4 L, float ch, bool hi){ if(L.z<=.01||h<L.x||h>L.y) return 0.; p.xz+=vec2(sin(h*.0021+p.z*.0011),cos(h*.0018+p.x*.0013))*150.; float x=(h-L.x)/(L.y-L.x), c=cov(p.xz,L.z,ch,0.); if(c<=0.) return 0.;
 float tn=textureLod(t2,p.xz/23000.+.73,0.).b, top=mix(.30,1.,smoothstep(.34,.74,tn+(L.z-.4)*.3))*mix(.16,1.,smoothstep(0.,.75,cov(p.xz,L.z,ch,5.5)))*mix(.6,1.,c), y=x/top; if(y>=1.) return 0.; float s=min((1.-pow(1.-c,2.6))*1.10,1.03)-(1.-sqrt(1.-y*y))*.98;
 vec2 a=textureLod(t3,vec3(p.x,h,p.z)/6100.,0.).rg; float d=s+(a.r*.62+a.g*.38)*1.25-1.02; if(d<=0.) return 0.;
 vec2 m=textureLod(t3,vec3(p.x,h,p.z)/2100.+.37,0.).rg; d-=(1.-m.g)*.50; if(d<=0.) return 0.;
 if(hi){ vec3 e3=vec3(p.x,h,p.z); float e=textureLod(t3,e3/520.,0.).g, e2=textureLod(t3,(e3+e*60.)/171.,0.).g; d-=((1.-e)*.62+(1.-e2)*.34)*(1.-clamp(d*1.15,0.,1.)); if(d<=0.) return 0.; }
 return smoothstep(0.,.30,d)*smoothstep(0.,.05,x)*mix(.55,1.,x)*L.w; }
float dens(vec3 p, float h, bool hi){ return dens1(p,h,uL0,0.,hi)+dens1(p,h,uL1,1.,hi); }
`;
const FS = {
  cloud: ATM + SAMPLE + SKYVIEW + RAY + CLOUD + /* glsl */`
in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform sampler2D tDepth, tH, tHd; uniform vec2 uDz; uniform float uFrame; uniform mat4 uPrevVP; uniform vec3 uDelta, uSunC; uniform int uSteps; uniform vec2 uRes;
bool bad(vec4 v){ return any(isnan(v))||any(isinf(v)); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec3 d=ray(vUv); float z=uDz.y/(textureLod(tDepth,vUv,0.).r+uDz.x); vec2 q=(vUv*2.-1.)*uTan; float lim=z*sqrt(1.+dot(q,q)); if(lim>3.2e5) lim=1e9; o0=vec4(0.,0.,0.,1.); o1=vec4(1e6); if(uHaveC<.5||lim<4.) return;
 float lo=1e9, hi=0.; if(uL0.z>.01){ lo=uL0.x; hi=uL0.y; } if(uL1.z>.01){ lo=min(lo,uL1.x); hi=max(hi,uL1.y); }
 vec2 a=shell(lo,d.y), b=shell(hi,d.y); float t0,t1; if(uCamAlt<lo){ t0=a.y; t1=b.y; } else if(uCamAlt<hi){ t0=0.; t1=b.y; if(a.x>0.) t1=a.x; } else { if(b.x<0.||b.x>1e8) return; t0=b.x; t1=b.y; if(a.x>0.&&a.x<1e8) t1=a.x; }
 if(uCamAlt<lo){ vec2 g=shell(0.,d.y); if(g.x>0.&&g.x<1e8) return; }
 t1=min(t1,min(lim,t0+70000.)); if(t0>=t1||t0>1.6e5) return; float J=fract(ign(gl_FragCoord.xy)+uFrame*.61803399);
 float n=float(uSteps), base=(t1-t0)/n; base=min(base,mix(300.,950.,clamp(t0/60000.,0.,1.))); float t=t0+base*J, T=1., td=0., tw=0.; vec3 L=vec3(0.); float c=dot(d,uSunDir); vec3 ph=vec3(mix(phM(c),.12,.35), mix(phM(c)*.5+.04,.09,.5), .075);
 for(int i=0;i<uSteps*2;i++){ if(t>t1||T<.015) break; vec3 w=d*t; float h=uCamAlt+w.y+dot(w.xz,w.xz)/(2.*RE); vec3 p=vec3(w.x,0.,w.z)+uOff; float D=dens(p,h,t<32000.)*mix(.10,1.,smoothstep(20.,420.,t)); if(D>0.){ float st=min(base,mix(38.,1e4,clamp(t/60000.,0.,1.))), s=0., q2=34.; for(int k=0;k<6;k++){ vec3 m=p+uSunDir*q2; s+=dens(m,h+uSunDir.y*q2,k<2)*q2*.62; q2*=2.; }
   float k=.036; vec3 bt=vec3(exp(-s*k),exp(-s*k*.42),exp(-s*k*.13)); float lit=dot(ph,bt*vec3(1.,.62,.55))*(1.-.55*exp(-D*st*k*2.2)); float x=clamp((h-lo)/(hi-lo),0.,1.); vec3 S=uSunC*lit*3.3+mix(uAmbB,uAmbT,sqrt(x))*.30*mix(1.,.42,D*exp(-s*.002)); float e=exp(-D*k*st); L+=T*(1.-e)*S; td+=t*T*(1.-e); tw+=T*(1.-e); T*=e; t+=st; } else t+=base*max(1.,t/42000.); }
 if(tw>1e-4){ td/=tw; vec3 A,AT; march(vec3(0.,RG0(uCamAlt),0.),d,0.,td*.001,6,.5,A,AT); L=L*AT+A*${SUN.toFixed(1)}*(1.-T); float f=smoothstep(1.5e5,8e4,td); L*=f; T=mix(1.,T,f); } else td=1e6;
 o0=vec4(L,T); if(bad(o0)) o0=vec4(0.,0.,0.,1.); if(isnan(td)||isinf(td)) td=1e6; o1=vec4(td); float rd=tw>1e-4?td:t0; vec4 pc=uPrevVP*vec4(d*rd+uDelta,1.); vec2 pu=pc.xy/pc.w*.5+.5; if(pc.w>0.&&all(greaterThan(pu,vec2(-.06)))&&all(lessThan(pu,vec2(1.06)))){ vec2 pe=clamp(pu,1.5/uRes,1.-1.5/uRes); float off=length((pu-pe)*uRes); pu=pe; vec4 H=textureLod(tH,pu,0.); bool hb=bad(H); if(hb) H=o0; float hd=textureLod(tHd,pu,0.).r; float w=.93; if(textureLod(tHd,pu,0.).g<lim*.6) w=0.; if(off>.5) w*=.82; w*=clamp(1.-length((pu-vUv)*uRes)*.006,.55,1.); o0=clamp(mix(o0,H,w),vec4(0.),vec4(6e4,6e4,6e4,1.)); }
 o1.g=min(lim,2e9); }`.replace('RG0(uCamAlt)', '(Rg+max(uCamAlt,2.)*.001)'),
  // Khử sáng môi trường: khe núm, chân bảng, gầm máy bay tối dần. Nửa độ phân giải, bán kính theo khoảng cách nên dùng chung cho buồng lái lẫn sân đỗ
  ao: /* glsl */`
varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uDz, uTan, uRes; uniform float uFrame;
float Z(vec2 u){ return uDz.y/(textureLod(tDepth,u,0.).r+uDz.x); } vec3 P(vec2 u){ float z=Z(u); return vec3((u*2.-1.)*uTan*z,-z); }
void main(){ vec3 p=P(vUv); float z=-p.z; if(z>500.){ gl_FragColor=vec4(1.,z,0.,1.); return; } vec2 e=1./uRes; vec3 a=P(vUv+vec2(e.x,0.))-p, b=p-P(vUv-vec2(e.x,0.)), c=P(vUv+vec2(0.,e.y))-p, d=p-P(vUv-vec2(0.,e.y)); vec3 dx=abs(a.z)<abs(b.z)?a:b, dy=abs(c.z)<abs(d.z)?c:d, n=normalize(cross(dx,dy));
 float R=clamp(z*.085,.02,2.2), R2=R*R, s=0., J=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), bias=.0016*z+.0004; vec2 ru=R/(2.*uTan*z);
 for(int i=0;i<14;i++){ float k=(float(i)+J)/14., an=k*31.4159+J*6.2832; vec2 u=vUv+vec2(cos(an),sin(an))*ru*(.06+.94*k*k); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) continue; vec3 v=P(u)-p; float vv=dot(v,v), f=max(1.-vv/R2,0.); s+=f*f*max(dot(v,n)-bias,0.)/sqrt(vv+1e-7); }
 gl_FragColor=vec4(clamp(1.-s*3.6/14.*smoothstep(500.,200.,z),0.,1.),z,0.,1.); }`,
  comp: ATM + SAMPLE + SKYVIEW + AIR + RAY + /* glsl */`
varying vec2 vUv; uniform sampler2D tC, tDepth, tCl, tClD; uniform vec2 uDz, uClRes; uniform vec3 uSunC, uMoon; uniform sampler2D t2; uniform vec3 uOff, uAmbT; uniform sampler2D tAO; uniform vec2 uAoR; uniform float uAo; uniform float uHaveC, uStar, uFogB, uFogTop, uCityGlow, uWetR; uniform vec3 uFogC; 
#ifdef TIA
uniform sampler2D tCloudSh; uniform vec4 uCloudSh; uniform float uTia, uTiaK;
#endif

bool bad(vec4 v){ return any(isnan(v))||any(isinf(v)); }
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){ vec3 d=ray(vUv); vec4 c=textureLod(tC,vUv,0.); float z=uDz.y/(textureLod(tDepth,vUv,0.).r+uDz.x); vec2 q=(vUv*2.-1.)*uTan; float t=z*sqrt(1.+dot(q,q)); if(bad(c)) c=vec4(0.,0.,0.,1.); vec3 col=clamp(c.rgb,vec3(0.),vec3(6e4)); bool sky=t>3.2e5;
 // Mặt đường ướt soi bóng máy bay, nhà ga, đèn: dò tia trong không gian màn hình. Mặt nạ ướt nằm ở kênh alpha.
 float wm=clamp(c.a-1.,0.,1.); if(uWetR>.05&&wm>.03&&t<900.&&d.y<-.004){ vec3 P=d*t, R=vec3(d.x,-d.y,d.z); mat3 iM=transpose(uCamM); float s=.25+t*.012, hit=0.; vec2 hu=vec2(0.); float n0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); s*=1.+n0*.2;
  for(int i=0;i<30;i++){ vec3 v=iM*(P+R*s); if(v.z>-.1) break; vec2 u=v.xy/-v.z/uTan*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) break; float zs=uDz.y/(textureLod(tDepth,u,0.).r+uDz.x), dz=-v.z-zs; if(dz>.02*s&&dz<.8+s*.30){ hit=1.-smoothstep(.85,1.,max(abs(u.x-.5),abs(u.y-.5))*2.); hu=u; break; } s*=1.2; }
  float F=.12+.86*pow(1.+d.y,3.2); if(hit>0.){ float k=.0025+.012*min(1.,s/40.); vec3 h=vec3(0.); for(int i=-2;i<=2;i++) h+=min(textureLod(tC,clamp(hu+vec2(float(i&1)*.0012,float(i)*k),.001,.999),0.).rgb,vec3(60.)); h*=.2; col=mix(col,h,clamp(F*wm*hit*.92,0.,.9)); } }
 vec3 o=vec3(0.,Rg+max(uCamAlt,2.)*.001,0.);
 if(sky){ vec3 s=skyL(d); float m=dot(d,uSunDir); vec3 tr=transTo(o,d); s+=smoothstep(.999985,.9999895,m)*uSunC*380.; 
  vec3 sd=d*220., id=floor(sd); float r=h3(id); vec3 off=vec3(h3(id+7.),h3(id+13.),h3(id+29.)); float st=smoothstep(.22,.0,length(sd-id-off*.6-.2))*step(.985,r); s+=tr*st*uStar*(r-.984)*45.*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),off.x); 
  float mm=dot(d,uMoon); s+=tr*smoothstep(.99995,.99997,mm)*uStar*1.6*vec3(1.,.96,.88); col+=s; if(d.y>.004&&uCamAlt<9500.){ float H=10500.-uCamAlt, tt=H/(d.y+.035); vec2 w=(uOff.xz+d.xz*tt); w=vec2(w.x*.86+w.y*.5,w.y*.86-w.x*.5); vec4 a=textureLod(t2,w/vec2(210000.,95000.)+.21,0.), e=textureLod(t2,w/vec2(62000.,17000.)+a.rb*.16,0.), g=textureLod(t2,w/vec2(19000.,4200.)+a.bg*.3,0.); float k=smoothstep(.50,.80,a.r)*smoothstep(.36,.80,e.r*.6+g.b*.4); k*=smoothstep(.004,.09,d.y)*.62; float md=dot(d,uSunDir); vec3 cc=uSunC*(phM(md)*.55+.036)*1.5+uAmbT*.16; col=mix(col,cc*mix(tr,vec3(1.),.35+.5*clamp(uSunDir.y*2.5,0.,1.)),k); } }
 if(uAo>0.&&z<500.){ vec2 e=1./uAoR; float s=0., w=1e-5; for(int i=0;i<9;i++){ vec2 q9=textureLod(tAO,vUv+vec2(i%3-1,i/3-1)*e,0.).rg; float k=exp(-abs(q9.g-z)/(z*.012+.002)*1.); s+=q9.r*k; w+=k; } float ao=w>.02?s/w:1.; col*=mix(vec3(1.),pow(vec3(ao),vec3(.92,1.,1.04)),uAo); }
 if(sky){} else if(t>25.){ vec3 L,T; air(d,t*.001,L,T); col=col*T+L*${SUN.toFixed(1)}+glowL(vec3(d.x,max(d.y,.02),d.z))*(1.-T); }

#ifdef TIA
 // Sương dưới mây: chỗ không khí nằm trong bóng mây thì bớt sáng. Đi dọc tia nhìn, tra bản đồ bóng mây. uTia: độ cao đáy mây (m), 0 là tắt
 if(uTia>0.&&uHaveC>.5&&uSunDir.y>.015){ float a=0., b=min(t,42000.), dh=uTia-uCamAlt; if(dh>0.){ if(d.y>1e-4) b=min(b,dh/d.y); } else { if(d.y<-1e-4) a=dh/d.y; else a=1e9; } if(b>a+50.){ vec2 lx=uSunDir.xz/max(uSunDir.y,.12); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s=0.; for(int i=0;i<16;i++){ float x=(float(i)+j)/16., r=a+(b-a)*x*sqrt(x); vec2 w=(d.xz*r-lx*(uCamAlt+d.y*r)+uCloudSh.xy)*uCloudSh.z, e=abs(w); s+=(1.-textureLod(tCloudSh,w+.5,0.).r)*smoothstep(.5,.40,max(e.x,e.y)); }
  vec3 L1,T1,L0=vec3(0.),T0; air(d,b*.001,L1,T1); if(a>0.) air(d,a*.001,L0,T0); vec3 g=(L1-L0)*${SUN.toFixed(1)}*(s/16.)*uTiaK; col=max(col-g,col*.35); } }
#endif
 // Sương và mưa sát đất, tắt dần theo độ cao
 if(uFogB>0.){ float y0=uCamAlt, H=uFogTop, dy=d.y*t, a; float e0=exp(-y0/H); float kx=abs(dy)<1.?t*e0:H/d.y*(e0-exp(-min((y0+dy)/H,60.))); kx=min(kx,sky&&d.y<=0.?1e6:1e6); a=1.-exp(-uFogB*max(kx,0.)); col=mix(col,uFogC,a); }
 vec4 cl=vec4(0.,0.,0.,1.); if(uHaveC>.5&&t>=4.){ vec2 px=vUv*uClRes, b0=floor(px)+.5, e=1./uClRes; float lim=min(t,2e9); if(sky) lim=1e9; vec4 s=vec4(0.); float w=0.; for(int i=0;i<9;i++){ vec2 c9=b0+vec2(i%3-1,i/3-1), dq=c9-px, u=c9*e; float dd=textureLod(tClD,u,0.).g; float k=exp(-dot(dq,dq)*1.15); k*=exp(-min(abs(log(dd/lim))*3.,12.))+1e-5; s+=textureLod(tCl,u,0.)*k; w+=k; } cl=s/w; }
 if(bad(cl)) cl=vec4(0.,0.,0.,1.); col=col*cl.a+cl.rgb; if(bad(vec4(col,1.))) col=vec3(0.); gl_FragColor=vec4(clamp(col,vec3(0.),vec3(6e4)),1.); }`,
  down: `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uFirst; vec3 s(float x,float y){ vec3 c=texture2D(tC,vUv+vec2(x,y)*uPx).rgb; return uFirst>.5?c/(1.+max(c.r,max(c.g,c.b))*.02):c; } void main(){ vec3 a=s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.); vec3 b=s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.); vec3 c=s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.); gl_FragColor=vec4(a*.125+b*.03125+c*.0625+s(0.,0.)*.125,1.); }`,
  up: `varying vec2 vUv; uniform sampler2D tC, tB; uniform vec2 uPx; uniform float uK; vec3 s(float x,float y){ return texture2D(tC,vUv+vec2(x,y)*uPx).rgb; } void main(){ vec3 a=(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)+2.*(s(0.,-1.)+s(-1.,0.)+s(1.,0.)+s(0.,1.))+4.*s(0.,0.))/16.; gl_FragColor=vec4(texture2D(tB,vUv).rgb+a*uK,1.); }`,
  final: /* glsl */`
varying vec2 vUv; uniform sampler2D tC, tB, tAO, tDepth; uniform vec2 uDz; uniform float uExp, uBloom, uSat, uCon, uTime, uVig; uniform vec2 uPx;
vec3 agx(vec3 v){ const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); v=A*v; v=clamp((log2(max(v,1e-10))+12.47393)/(4.026069+12.47393),0.,1.); vec3 x2=v*v, x4=x2*x2; return 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232; }
vec3 agxE(vec3 v){ const mat3 A=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return A*v; }
float zz(vec2 o){ return uDz.y/(textureLod(tDepth,vUv+o*uPx,0.).r+uDz.x); } vec3 rh(vec2 o){ vec3 c=textureLod(tC,vUv+o*uPx,0.).rgb; return c/(1.+c*uExp); } const vec3 LW=vec3(.299,.587,.114);
// Khử răng cưa chỉ ở chỗ gãy độ sâu (viền máy bay, khung kính trên nền mây). Chữ trên màn hình không bị đụng tới.
vec3 edge(vec3 c, out float on){ float z0=zz(vec2(0.)), a=zz(vec2(1.,0.)), b=zz(vec2(-1.,0.)), d=zz(vec2(0.,1.)), e=zz(vec2(0.,-1.)); float mx=max(max(max(a,b),max(d,e)),z0), mn=min(min(min(a,b),min(d,e)),z0); on=step(1.6,mx/max(mn,1e-4)); if(on<.5) return c;
 vec3 m=c/(1.+c*uExp), nw=rh(vec2(-1.,1.)), ne=rh(vec2(1.,1.)), sw=rh(vec2(-1.,-1.)), se=rh(vec2(1.,-1.)); float lm=dot(m,LW), l1=dot(nw,LW), l2=dot(ne,LW), l3=dot(sw,LW), l4=dot(se,LW), lo=min(lm,min(min(l1,l2),min(l3,l4))), hi=max(lm,max(max(l1,l2),max(l3,l4))); if(hi-lo<.02*hi) return c;
 vec2 g=vec2((l1+l2)-(l3+l4),(l1+l3)-(l2+l4)); g=-g; float r=max((l1+l2+l3+l4)*.03,.002), k=1./(min(abs(g.x),abs(g.y))+r); g=clamp(g*k,-8.,8.); vec3 A=.5*(rh(g*(1./3.-.5))+rh(g*(2./3.-.5))), B=A*.5+.25*(rh(g*-.5)+rh(g*.5)); float lB=dot(B,LW); vec3 o=lB<lo||lB>hi?A:B; return o/max(1.-o*uExp,vec3(.02)); }
void main(){ vec3 c=textureLod(tC,vUv,0.).rgb; float eon; vec3 ce=edge(c,eon); c=ce; vec3 b=textureLod(tB,vUv,0.).rgb; vec3 n=(textureLod(tC,vUv+vec2(uPx.x,0.),0.).rgb+textureLod(tC,vUv-vec2(uPx.x,0.),0.).rgb+textureLod(tC,vUv+vec2(0.,uPx.y),0.).rgb+textureLod(tC,vUv-vec2(0.,uPx.y),0.).rgb)*.25; vec3 lc=c/(1.+c*uExp), ln=n/(1.+n*uExp); lc=max(lc+(lc-ln)*.22*(1.-eon),0.); c=lc/max(1.-lc*uExp,vec3(.02)); c=mix(c,b,uBloom); vec2 q=vUv-.5; c*=1.-dot(q,q)*uVig; c=agx(c*uExp); float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(uCon)); l=dot(c,vec3(.2126,.7152,.0722)); c=l+(c-l)*uSat; c=agxE(c); float r=fract(52.9829189*fract(dot(gl_FragCoord.xy+uTime,vec2(.06711056,.00583715)))); gl_FragColor=vec4(clamp(c,0.,1.)+(r-.5)/255.,1.); }`,
  // Phóng nét lên cỡ màn hình khi dựng ở độ phân giải thấp: 12 mẫu Lanczos xoay và kéo theo hướng cạnh (theo thuật toán EASU của AMD FidelityFX FSR 1, giấy phép MIT)
  phong: /* glsl */`
varying vec2 vUv; uniform sampler2D tC; uniform vec2 uR; vec3 F(ivec2 p){ return texelFetch(tC,clamp(p,ivec2(0),ivec2(uR)-1),0).rgb; } float lu(vec3 c){ return c.r*.5+c.g+c.b*.5; }
void huong(inout vec2 d, inout float n, float w, float a, float b, float c, float r, float e){ float x=r-b, y=e-a, q=clamp(abs(x)/max(max(abs(r-c),abs(c-b)),1e-5),0.,1.), k=clamp(abs(y)/max(max(abs(e-c),abs(c-a)),1e-5),0.,1.); d+=vec2(x,y)*w; n+=(q*q+k*k)*w; }
void mau(inout vec4 s, vec2 o, vec2 d, vec2 l, float lob, float cat, vec3 c){ vec2 v=vec2(dot(o,d),dot(o,vec2(-d.y,d.x)))*l; float q=min(dot(v,v),cat), b=.4*q-1., a=lob*q-1.; b*=b; a*=a; b=1.5625*b-.5625; s+=vec4(c,1.)*(b*a); }
void main(){ vec2 p=vUv*uR-.5, f=floor(p); p-=f; ivec2 i=ivec2(f); vec3 g0=F(i),g=F(i+ivec2(1,0)),j=F(i+ivec2(0,1)),k=F(i+ivec2(1,1)),ch_=max(max(g0,g),max(j,k))-min(min(g0,g),min(j,k));
 if(max(ch_.r,max(ch_.g,ch_.b))<.024){ gl_FragColor=vec4(mix(mix(g0,g,p.x),mix(j,k,p.x),p.y),1.); return; } /* vùng phẳng (trời, sân, vách): bốn điểm gần như một màu thì nội suy thẳng, khỏi lấy thêm tám điểm */
 vec3 b=F(i+ivec2(0,-1)),c=F(i+ivec2(1,-1)),e=F(i+ivec2(-1,0)),h=F(i+ivec2(2,0)),k0=F(i+ivec2(-1,1)),l=F(i+ivec2(2,1)),n=F(i+ivec2(0,2)),o=F(i+ivec2(1,2));
 float lb=lu(b),lc=lu(c),le=lu(e),lf=lu(g0),lg=lu(g),lh=lu(h),li=lu(k0),lj=lu(j),lk=lu(k),ll=lu(l),ln=lu(n),lo=lu(o); vec2 d=vec2(0.); float m=0.;
 huong(d,m,(1.-p.x)*(1.-p.y),lb,le,lf,lg,lj); huong(d,m,p.x*(1.-p.y),lc,lf,lg,lh,lk); huong(d,m,(1.-p.x)*p.y,lf,li,lj,lk,ln); huong(d,m,p.x*p.y,lg,lj,lk,ll,lo);
 float q=dot(d,d); d=q<3e-5?vec2(1.,0.):d*inversesqrt(q); m*=.5; m*=m; float st=1./max(abs(d.x),abs(d.y)); vec2 L=vec2(1.+(st-1.)*m,1.-.5*m); float lob=.5-.29*m, cat=1./lob; vec4 s=vec4(0.);
 mau(s,vec2(0.,-1.)-p,d,L,lob,cat,b); mau(s,vec2(1.,-1.)-p,d,L,lob,cat,c); mau(s,vec2(-1.,1.)-p,d,L,lob,cat,k0); mau(s,vec2(0.,1.)-p,d,L,lob,cat,j); mau(s,-p,d,L,lob,cat,g0); mau(s,vec2(-1.,0.)-p,d,L,lob,cat,e); mau(s,vec2(1.,1.)-p,d,L,lob,cat,k); mau(s,vec2(2.,1.)-p,d,L,lob,cat,l); mau(s,vec2(2.,0.)-p,d,L,lob,cat,h); mau(s,vec2(1.,0.)-p,d,L,lob,cat,g); mau(s,vec2(1.,2.)-p,d,L,lob,cat,o); mau(s,vec2(0.,2.)-p,d,L,lob,cat,n);
 gl_FragColor=vec4(clamp(s.rgb/s.a,min(min(g0,g),min(j,k)),max(max(g0,g),max(j,k))),1.); }`,
  shadow: 'uniform float uCamAlt;' + CLOUD + `varying vec2 vUv; uniform vec3 uSunDir; uniform vec2 uC; void main(){ vec2 r=(vUv-.5)*60000.+uC; float s=0.; vec3 l=uSunDir/max(uSunDir.y,.12); for(int j=0;j<2;j++){ vec4 L=j==0?uL0:uL1; if(L.z<=.01) continue; float st=(L.y-L.x)/7.; for(int i=0;i<7;i++){ float h=L.x+st*(float(i)+.5); vec3 p=vec3(r.x,0.,r.y)+l*h; s+=dens1(vec3(p.x,0.,p.z)+vec3(uOff.x,0.,uOff.z),h,L,float(j),false)*st*length(l); } } gl_FragColor=vec4(vec3(mix(.06,1.,exp(-s*.03))),1.); }`,
};
export class Gfx {
  constructor(canvas, q = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', reversedDepthBuffer: true, stencil: false, alpha: false }); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = true; r.info.autoReset = false;
    const gl = r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); { const x = gl.getExtension('WEBGL_provoking_vertex'); x?.provokingVertexWEBGL(x.FIRST_VERTEX_CONVENTION_WEBGL); } /* biến flat theo đỉnh đầu, như Direct3D: khỏi phải chèn geometry shader. Mọi biến flat trong game giống nhau ở cả ba đỉnh nên hình không đổi */ this.gpu = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; this.rev = r.capabilities.reversedDepthBuffer;
    this.q = { msaa: 4, cloud: 0.5, steps: 40, shadow: 2048, scale: 1, bloom: true, ao: true, ...q }; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(60, 1, 0.05, FAR); this.atm = new Atmosphere(r); this.fs = this.atm.scene; this.quad = this.atm.quad;
    this.exposure = 1; this.sunDir = new THREE.Vector3(0.5, 0.5, 0.5); this.sunC = new THREE.Color(); this.frame = 0; this.prevVP = new THREE.Matrix4(); this.prevCam = null; this.cam = { x: 0, y: 0, h: 100 }; this.layers = []; this.deckV = []; this.hull = [];
    this.casc = [3.2, 34, 260, 2600].map((rad, i) => { const l = new THREE.DirectionalLight(0xffffff, i ? 0 : 1); l.castShadow = true; l.shadow.mapSize.set(this.q.shadow, this.q.shadow); l.shadow.bias = [-.0008, -.0005, -.0005, -.00025][i]; l.shadow.normalBias = [.004, .03, .22, 2.2][i]; l.shadow.radius = 1.6; const c = l.shadow.camera; c.left = c.bottom = -rad; c.right = c.top = rad; c.near = 1; const D = rad * 4 + 60; c.far = D * 2; c.updateProjectionMatrix(); this.scene.add(l, l.target); return { l, rad, D, every: [1, 1, 3, 12][i] }; });
    // Nội thất buồng lái chỉ đổ bóng ở lớp gần nhất. Các lớp xa bỏ qua nó để bớt khoảng 200 lệnh vẽ mỗi khung
    this.casc.forEach((c, i) => { const s = c.l.shadow, up = s.updateMatrices.bind(s); s.updateMatrices = l => { for (const [d, v] of this.deckV) d.visible = i === 0 && v; for (const o of this.hull) o.visible = i > 0; up(l); }; });
    for (const c of this.casc) c.l.intensity = 1; this.pm = new THREE.PMREMGenerator(r); this.envScene = new THREE.Scene(); this.envU = { ...this.atm.u, uGround: { value: new THREE.Color() }, uOver: { value: 0 }, uOverC: { value: new THREE.Color() } };
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: this.envU, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: ATM + SAMPLE + SKYVIEW + 'varying vec3 vD; uniform vec3 uGround,uOverC; uniform float uOver; void main(){ vec3 d=normalize(vD); vec3 s=min(skyL(vec3(d.x,max(d.y,.004),d.z)),vec3(60.)); s=mix(s,vec3(dot(s,vec3(.28,.60,.12)))*vec3(1.03,1.,.96),.55); s=mix(s,uOverC*(.6+.4*max(d.y,0.)),uOver); s=mix(uGround,s,smoothstep(-.03,.01,d.y)); gl_FragColor=vec4(s,1.); }' })));
    const T = v => ({ value: v }), at = this.atm.u, cu = this.cu = { ...at, t3: T(null), t2: T(null), uL0: T(new THREE.Vector4()), uL1: T(new THREE.Vector4()), uOff: T(new THREE.Vector3()), uAmbT: T(new THREE.Color()), uAmbB: T(new THREE.Color()), uHaveC: T(0), uTan: T(new THREE.Vector2()), uCamM: T(new THREE.Matrix3()), uCamAlt: T(0), uDz: T(new THREE.Vector2()), uSunC: T(this.sunC), uC: T(new THREE.Vector2()) };
    const mk = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
    this.mCloud = mk(FS.cloud.replace('in vec2 vUv;', 'varying vec2 vUv;'), { ...cu, tDepth: T(null), tH: T(null), tHd: T(null), uFrame: T(0), uPrevVP: T(this.prevVP), uDelta: T(new THREE.Vector3()), uSteps: T(this.q.steps), uRes: T(new THREE.Vector2()) }, { glslVersion: THREE.GLSL3 });
    this.mComp = mk(FS.comp, { ...cu, tC: T(null), tDepth: T(null), tCl: T(null), tClD: T(null), uClRes: T(new THREE.Vector2()), uMoon: T(new THREE.Vector3(0.3, 0.6, -0.5).normalize()), uStar: T(0), uFogB: T(0), uFogTop: T(300), uFogC: T(new THREE.Color()), uWetR: shared.uWet, tCloudSh: shared.tCloudSh, uCloudSh: shared.uCloudSh, uTia: T(0), uTiaK: T(0) });
    this.mAO = mk(FS.ao, { tDepth: T(null), uDz: cu.uDz, uTan: cu.uTan, uRes: T(new THREE.Vector2()), uFrame: T(0) }); Object.assign(this.mComp.uniforms, { tAO: T(null), uAoR: T(new THREE.Vector2()), uAo: T(0) });
    this.mDown = mk(FS.down, { tC: T(null), uPx: T(new THREE.Vector2()), uFirst: T(0) }); this.mUp = mk(FS.up, { tC: T(null), tB: T(null), uPx: T(new THREE.Vector2()), uK: T(1) }); this.mFinal = mk(FS.final, { tDepth: T(null), uDz: cu.uDz, tC: T(null), tB: T(null), uExp: T(1), uBloom: T(0.045), uSat: T(1.28), uCon: T(1.16), uTime: T(0), uVig: T(0.35), uPx: T(new THREE.Vector2()) });
    this.mPhong = mk(FS.phong, { tC: T(null), uR: T(new THREE.Vector2()) }); this.tl = 1; for (const c of this.casc) c.l.shadow._frustum.bong = 1;
    this.xq = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.doGpu = !!this.xq; this.gpuMs = null; this.qs = [];
    this.mShadow = mk(FS.shadow, cu, { glslVersion: THREE.GLSL3, fragmentShader: FS.shadow.replace('varying vec2 vUv;', 'varying vec2 vUv; out vec4 oC;').replace('gl_FragColor', 'oC') }); this.csh = new THREE.WebGLRenderTarget(384, 384, { depthBuffer: false }); shared.tCloudSh.value = this.csh.texture; this.resize();
  }
  async load(base) { const g = async f => new Uint8Array(await bin(base, f)), [a, b] = await Promise.all([g('cloud3d.bin'), g('cloud2d.bin')]); const t = new THREE.Data3DTexture(a, 96, 96, 96); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; const u = new THREE.DataTexture(b, 512, 512, THREE.RGBAFormat); u.wrapS = u.wrapT = THREE.RepeatWrapping; u.minFilter = THREE.LinearMipmapLinearFilter; u.magFilter = THREE.LinearFilter; u.generateMipmaps = true; u.needsUpdate = true; this.cu.t3.value = t; this.cu.t2.value = u; }
  // q.scale: cỡ dựng hình của mức đang chọn. tl: hệ số do bộ điều phối (app/nhip.js) hạ thêm khi máy đuối. Ảnh ra màn hình không bao giờ nhỏ hơn cỡ cửa sổ
  resize() {
    const c = this.r.domElement, cw0 = c.clientWidth || innerWidth, ch0 = c.clientHeight || innerHeight, co = (n, k) => Math.max(16, Math.round(n * k)), sc = this.q.scale * this.tl, so = Math.max(1, this.q.scale), w = co(cw0, sc), h = co(ch0, sc), W = co(cw0, so), H = co(ch0, so); if (this.w === w && this.h === h && this.W === W && this.H === H && this.mq === JSON.stringify(this.q)) return; this.w = w; this.h = h; this.mq = JSON.stringify(this.q); if (this.W !== W || this.H !== H) { this.r.setPixelRatio(1); this.r.setSize(W, H, false); } this.W = W; this.H = H; this.camera.aspect = W / H; this.ldr?.dispose(); this.ldr = w < W || h < H ? new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }) : null; this.mPhong.uniforms.uR.value.set(w, h); this.camera.updateProjectionMatrix();
    for (const t of [this.rt, this.hdr, this.aoT, this.ca, this.cb, ...(this.bl || [])]) { t?.depthTexture?.dispose(); t?.dispose(); } const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const dt = new THREE.DepthTexture(w, h, THREE.FloatType); this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: this.q.msaa, depthTexture: dt }); this.hdr = new THREE.WebGLRenderTarget(w, h, o); const cw = Math.ceil(w * this.q.cloud), ch = Math.ceil(h * this.q.cloud); this.ca = new THREE.WebGLRenderTarget(cw, ch, { ...o, count: 2 }); this.cb = new THREE.WebGLRenderTarget(cw, ch, { ...o, count: 2 }); for (const t of [this.ca, this.cb]) { t.textures[1].type = THREE.FloatType; t.textures[1].minFilter = t.textures[1].magFilter = THREE.NearestFilter; }
    { const aw = Math.ceil(w / 2), ah = Math.ceil(h / 2); this.aoT = new THREE.WebGLRenderTarget(aw, ah, { ...o, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.mAO.uniforms.uRes.value.set(aw, ah); this.mComp.uniforms.uAoR.value.set(aw, ah); }
    this.bl = []; let bw = w, bh = h; for (let i = 0; i < 6; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); this.bl.push(new THREE.WebGLRenderTarget(bw, bh, o)); this.bl.push(new THREE.WebGLRenderTarget(bw, bh, o)); } this.mCloud.uniforms.uRes.value.set(cw, ch); this.mCloud.uniforms.uSteps.value = this.q.steps; this.mComp.uniforms.uClRes.value.set(cw, ch); this.hist = false;
  }
  // Lớp mây: [{base, top, cover, dens}]
  setClouds(L) { const f = l => l ? new THREE.Vector4(l.base, l.top, l.cover, l.dens ?? 1) : new THREE.Vector4(0, 1, 0, 0); this.cu.uL0.value.copy(f(L[0])); this.cu.uL1.value.copy(f(L[1])); this.cu.uHaveC.value = L.length ? 1 : 0; shared.uCloudSh.value.w = L.length ? 1 : 0; this.layers = L; }
  envUpdate() { const p = this.r.getRenderTarget(), n = this.pm.fromScene(this.envScene, 0, 0.1, 100); this.scene.environment = n.texture; this.envRT?.dispose(); this.envRT = n; this.r.setRenderTarget(p); }
  // Biên dịch shader và nạp hình trước cho một nhóm chưa hiện, để lúc hiện ra không khựng
  nap(g) { const r = this.r, v = g.visible, p = r.getRenderTarget(); g.visible = true; r.setRenderTarget(this.rt); r.compileAsync(g, this.camera, this.scene).catch(() => {}); g.traverse(o => { for (const k of ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'emissiveMap']) if (o.material?.[k]) r.initTexture(o.material[k]); }); r.setRenderTarget(p); g.visible = v; }
  // cam: vị trí tuyệt đối x đông, y bắc, h mét. Máy quay chỉ xoay.
  render(cam, sunDir, dt) {
    const r = this.r, C = this.camera, u = this.cu; r.info.reset(); this.frame++; xetBong(); const dg = this.doGpu && this.frame % 4 === 0 && this.qs.length < 6; if (dg) { const gl = r.getContext(), q = gl.createQuery(); gl.beginQuery(this.xq.TIME_ELAPSED_EXT, q); this.qs.push(q); } this.cam = cam; this.sunDir.copy(sunDir); C.updateMatrixWorld(); const alt = Math.max(2, cam.h); this.atm.update(sunDir, alt); this.atm.sunColor(sunDir.y, alt, this.sunC);
    const key = Math.round(sunDir.y * 400) + '|' + Math.round(Math.sqrt(alt) / 6) + '|' + this.atm.u.uMie.value.toFixed(3) + '|' + this.envU.uOver.value.toFixed(1) + '|' + (this.atm.u.uGlow.value.w * 9 | 0) + (this.atm.u.uGlow.value.x * 500 | 0); if (key !== this.ek && (this.frame % 30 === 1 || !this.ek)) { this.ek = key; this.envUpdate(); }
    const wind = this.drift ||= { x: 0, z: 0 }; u.uOff.value.set(cam.x + wind.x, 0, -cam.y + wind.z); u.uCamAlt.value = alt; const th = Math.tan(C.fov * Math.PI / 360) / C.zoom; u.uTan.value.set(th * C.aspect, th); u.uCamM.value.setFromMatrix4(C.matrixWorld); const n = C.near, f = C.far; u.uDz.value.set(n / (f - n), f * n / (f - n));
    // Bóng mây trên mặt đất, tâm bám theo lưới
    if (this.layers.length && this.frame % 4 === 1) { const cx = Math.round(cam.x / 160) * 160, cy = Math.round(cam.y / 160) * 160; this.shC = { x: cx, y: cy }; u.uC.value.set(cx - cam.x, -(cy - cam.y)); this.pass(this.mShadow, this.csh); } if (this.shC) shared.uCloudSh.value.set(cam.x - this.shC.x, -(cam.y - this.shC.y), 1 / 60000, shared.uCloudSh.value.w);
    datBong(this.q.dep, this.soiGoc, this.own?.ra ?? 1e9); this.shadows(cam, sunDir); const pr = this.preScene; pr?.(); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(true, true, false); const D = this.decks || []; this.deckV = D.map(d => [d, d.visible]); this.hull = this.bongTrong && D[0]?.parent ? D[0].parent.children.filter(o => !D.includes(o) && o.visible) : []; r.render(this.scene, C); for (const [d, v] of this.deckV) d.visible = v; for (const o of this.hull) o.visible = true;
    if (this.q.dep && this.soiGoc?.visible) { if (this.own && !this.khongSoi) (this.soi ||= new Soi(this)).update(this.own, cam, this.soiGoc, this.decks || [], this.soiAn || []); } else this.soi?.tat();
    // Mây
    const vp = new THREE.Matrix4().multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); if (u.uHaveC.value) { const m = this.mCloud.uniforms; m.tDepth.value = this.rt.depthTexture; m.tH.value = this.cb.textures[0]; m.tHd.value = this.cb.textures[1]; m.uFrame.value = this.frame % 64; if (this.prevCam) m.uDelta.value.set(cam.x - this.prevCam.x, cam.h - this.prevCam.h, -(cam.y - this.prevCam.y)); this.pass(this.mCloud, this.ca); } else if (this.hist !== 0) { r.setRenderTarget(this.ca); r.setClearColor(0, 1); r.clear(); this.hist = 0; }
    const c = this.mComp.uniforms; if (!!this.mComp.defines.TIA !== !!this.q.dep) { if (this.q.dep) this.mComp.defines.TIA = 1; else delete this.mComp.defines.TIA; this.mComp.needsUpdate = true; } c.uTiaK.value = .62 * (1 - .75 * THREE.MathUtils.smoothstep(Math.max(0, ...this.layers.map(l => l.cover)), .6, .9)); /* mây kín thì bản thân mây toả sáng xuống, sương không tối đi mấy */ c.uTia.value = this.layers.length ? Math.min(...this.layers.map(l => l.base)) + 150 : 0; const aoK = this.q.ao ? this.aoK ?? .9 : 0; c.uAo.value = aoK; if (aoK) { this.mAO.uniforms.tDepth.value = this.rt.depthTexture; this.pass(this.mAO, this.aoT); c.tAO.value = this.aoT.texture; } c.tC.value = this.rt.texture; c.tDepth.value = this.rt.depthTexture; c.tCl.value = this.ca.textures[0]; c.tClD.value = this.ca.textures[1]; this.pass(this.mComp, this.hdr); this.overlay?.(this.hdr); this.prevVP.copy(vp); this.prevCam = { ...cam };[this.ca, this.cb] = [this.cb, this.ca];
    // Bloom
    let s = this.hdr, B = this.bl; for (let i = 0; i < 6; i++) { const d = this.mDown.uniforms; d.tC.value = s.texture; d.uPx.value.set(1 / s.width, 1 / s.height); d.uFirst.value = i === 0 ? 1 : 0; this.pass(this.mDown, B[i * 2]); s = B[i * 2]; } for (let i = 4; i >= 0; i--) { const d = this.mUp.uniforms; d.tC.value = s.texture; d.tB.value = B[i * 2].texture; d.uPx.value.set(1 / s.width, 1 / s.height); d.uK.value = 0.9; this.pass(this.mUp, B[i * 2 + 1]); s = B[i * 2 + 1]; }
    const F = this.mFinal.uniforms; F.tDepth.value = this.rt.depthTexture; F.tC.value = this.hdr.texture; F.tB.value = s.texture; F.uBloom.value = 0.012; F.uExp.value = this.exposure; F.uTime.value = this.frame % 97; F.uPx.value.set(1 / this.w, 1 / this.h); this.pass(this.mFinal, this.ldr); if (this.ldr) { this.mPhong.uniforms.tC.value = this.ldr.texture; this.pass(this.mPhong, null); }
    if (dg) r.getContext().endQuery(this.xq.TIME_ELAPSED_EXT);
  }
  // Thời gian GPU của một khung đã xong (ms), null nếu chưa có số mới
  docGpu() { const gl = this.r.getContext(); let v = null; while (this.qs.length && gl.getQueryParameter(this.qs[0], gl.QUERY_RESULT_AVAILABLE)) { const q = this.qs.shift(); if (!gl.getParameter(this.xq.GPU_DISJOINT_EXT)) v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); } return v; }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.fs, this.atm.cam); }
  shadows(cam, sun) {
    const moon = sun.y < -0.06, L0 = moon ? this.mComp.uniforms.uMoon.value : sun;
    // Mặt trời nhích từng chút mỗi khung làm lưới bóng trôi vài mét (toạ độ tuyệt đối cỡ 90 km), mép bóng sôi lên. Giữ hướng sáng cho bóng, chỉ đổi khi lệch đủ 0,08 độ
    if (!this.shL || this.shL.distanceTo(L0) > .0014) this.shL = L0.clone(); const L = this.shL, up = Math.abs(L.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), col = moon ? new THREE.Color(0.050, 0.062, 0.088) : this.sunC; const x = new THREE.Vector3().crossVectors(up, L).normalize(), y = new THREE.Vector3().crossVectors(L, x), fw = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    // own: máy bay của người chơi. Nó và bóng của nó trên mặt đất có cùng toạ độ khi nhìn dọc tia nắng, nên tầng 1 đặt giữa máy bay và vẽ lại mỗi khung thì bóng không bao giờ trễ
    const O = this.own, fast = O && O.v > 4 && O.ra < 700, near = O && Math.hypot(O.x - cam.x, O.y - cam.y, O.h - cam.h) < 1200 && (!this.inside || fast && !(this.q.eco > 1)); /* mức Thấp: ngồi trong máy bay thì không thấy bóng của chính nó */
    this.casc.forEach((c, i) => {
      const l = c.l; l.color.copy(col); l.visible = true; const ec = this.q.eco || 0, ev = this.inside ? [[1, 3, 3, 12], [2, 4, 6, 24], [3, 6, 9, 36]][ec][i] : i < 2 && ec > 1 ? 3 : c.every * (i > 1 ? 1 + ec : 1), dung = O && O.v < .5, evN = i === 1 && near ? (dung && ec ? 1 + ec * 2 : 1) /* máy bay đứng yên thì chỉ có người và xe nhúc nhích */ : i === 2 && fast && O.ra > 45 && !this.inside ? 1 : ev; /* lớp gần nhất bám theo buồng lái, các lớp xa bám theo mặt đất */ if (i === 0) this.trang = moon; const go = !c.at || c.in !== this.inside || !(moon && ec > 1 && this.inside && i === 0 && this.frame % 12) /* bóng trăng trong buồng lái gần như không thấy */ && this.frame % evN === (this.inside ? [0, 1, 2, 5][i] % evN : 0) || c.sun?.distanceTo(L) > 1e-9 && (i < 3 || this.frame % 4 === 0); l.shadow.autoUpdate = false;
      if (go) { const px = 2 * c.rad / l.shadow.mapSize.x, a = i === 1 && near ? new THREE.Vector3(O.x - cam.x, O.h - cam.h, -(O.y - cam.y)) : new THREE.Vector3(fw.x * c.rad * (i ? 0.55 : 0.3), i > 1 ? 0 : fw.y * c.rad * 0.3, fw.z * c.rad * (i ? 0.55 : 0.3)); const abs = [cam.x + a.x, cam.h + a.y, -cam.y + a.z], sx = abs[0] * x.x + abs[1] * x.y + abs[2] * x.z, sy = abs[0] * y.x + abs[1] * y.y + abs[2] * y.z, dx = Math.round(sx / px) * px - sx, dy = Math.round(sy / px) * px - sy; a.addScaledVector(x, dx).addScaledVector(y, dy); l.target.position.copy(a); l.position.copy(a).addScaledVector(L, c.D); l.target.updateMatrixWorld(); l.updateMatrixWorld(); l.shadow.needsUpdate = true; c.at = { ...cam }; c.in = this.inside; c.sun = L.clone(); c.m = null; }
      else if (i || !this.inside) { c.m ||= l.shadow.matrix.clone(); l.shadow.matrix.copy(c.m).multiply(new THREE.Matrix4().makeTranslation(cam.x - c.at.x, cam.h - c.at.h, -(cam.y - c.at.y))); }
    });
  }
}
