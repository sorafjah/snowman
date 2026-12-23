// 見た目：もの・雪・空の いろ
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';
import { GRID, HG, TOWN, TRACKZ, PEAK } from './world.js?v=20261223d';
export const U = {
  uT: { value: 0 }, uR: { value: .12 }, uCR: { value: .12 }, uCamP: { value: new THREE.Vector3() }, uBall: { value: new THREE.Vector3() }, uEat: { value: 1 }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) },
  uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uRidge: { value: new THREE.Color() },
};
const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;
export function itemMat(T, stuck) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  const u = { uNeed: { value: T.q }, uSnow: { value: T.sn }, uH: { value: T.h }, uUn: { value: -99 }, uOcc: { value: T.t === 'cat' || T.t === 'dog' ? 0 : 1 } };
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float glow; attribute vec3 aTint; varying float vGlow; varying vec3 vWN, vWP; varying float vCan; varying vec3 vL; uniform float uT,uR,uNeed,uH,uUn,uEat; uniform vec3 uBall;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
      if(glow<-.5) vColor.rgb*=aTint; vGlow=max(0.,glow);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      float is=length(instanceMatrix[0].xyz); vec3 ip=instanceMatrix[3].xyz; vCan=0.;
      ${stuck ? `` : `
      vCan=step(uNeed*is,uR*uEat);
      float dd=distance(ip.xz,uBall.xz)/uR, k=smoothstep(.07,.13,uNeed*is/uR);
      float tt=(uT-uUn-dd*.022)/.55; float hp=tt>0.&&tt<1.?sin(tt*3.1416):0.;
      float wob=vCan*exp(-dd*.35)*sin(uT*9.+ip.x*3.+ip.z*5.);
      transformed*=k; transformed.y*=1.+wob*.05-hp*.0; transformed.xz*=1.-wob*.03; transformed.y+=vCan*hp*uH*.4;
      vCan*=exp(-dd*.09);`}
      vL=(instanceMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(instanceMatrix)*objectNormal);`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vGlow; varying vec3 vWN, vWP; varying float vCan; varying vec3 vL; uniform float uSnow,uNight,uR,uCR,uT,uOcc; uniform vec3 uCamP,uBall;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${stuck ? '' : `{ vec3 ab=uBall-uCamP; float L=dot(ab,ab), t=dot(vWP-uCamP,ab)/L; if(uOcc>.5&&t<.93){ float d=length(vWP-(uCamP+ab*clamp(t,0.,1.))); float rr=mix(uCR*2.2,uR*1.5,clamp(t,0.,1.)); float a=smoothstep(rr*.75,rr*1.5,d); float ig=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))); if(a<ig*.98+.01) discard; } }`}
      float cap=smoothstep(.42,.62,vWN.y+(vn(vWP.xz*3.+vWP.y)-.5)*.3)*uSnow; ${stuck ? `{ vec3 l=vL/uR; float r=length(l)+(vn(l.xy*7.+l.z*3.)-.5)*.34; cap=max(cap*.8,smoothstep(1.13,1.0,r)); }` : ''}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.96,1.),clamp(cap,0.,1.)); float gK=1.-clamp(cap,0.,1.);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float g1=min(vGlow,1.); vec3 gc=vGlow>1.5?vColor:vec3(1.,.70,.30); totalEmissiveRadiance+=gK*gc*g1*(vGlow>1.5?.12+uNight*1.0:uNight*1.15);
      vec3 vv=normalize(uCamP-vWP); float rim=pow(1.-clamp(dot(vv,normalize(vWN)),0.,1.),2.2); totalEmissiveRadiance+=vCan*(rim*vec3(.55,.42,.16)+vec3(.05,.04,.015));`);
  };
  m.customProgramCacheKey = () => stuck ? 'st' : 'it';
  return m;
}
export function ballMat() {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' }), u = { uGold: { value: 0 }, uFlash: { value: 0 } }; m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vWP; varying vec3 vWN;').replace('#include <project_vertex>', '#include <project_vertex>\nvO=position; vWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO,vWP,vWN; uniform vec3 uCamP; uniform float uGold,uFlash,uT;${NOISE}
      float n3(vec3 p){ return (vn(p.xy+p.z*1.7)+vn(p.yz+p.x*1.3+7.)+vn(p.zx+p.y*1.1+3.))/3.; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float a=n3(vO*4.), b=n3(vO*13.); diffuseColor.rgb=mix(vec3(.74,.84,.97),vec3(1.,1.,1.),smoothstep(.25,.6,a*.6+b*.4));`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { vec3 e=vec3(.02,0.,0.); float n0=n3(vO*9.); vec3 g=vec3(n3((vO+e.xyy)*9.)-n0,n3((vO+e.yxy)*9.)-n0,n3((vO+e.yyx)*9.)-n0)/.02; normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.07); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 vv=normalize(uCamP-vWP); float rim=pow(1.-clamp(dot(vv,normalize(vWN)),0.,1.),2.4);
      vec3 q=floor(vO*42.); float gl=step(.975,h21(q.xy+q.z*3.7)); gl*=pow(.5+.5*sin(h21(q.yz)*40.+dot(vv,vec3(9.,7.,11.))*7.),10.); totalEmissiveRadiance+=vec3(gl*.8)+rim*vec3(.10,.15,.24);
      totalEmissiveRadiance+=uGold*(vec3(1.,.62,.1)*(.22+.75*rim)*(.8+.2*sin(uT*14.)))+vec3(uFlash);`);
  };
  return m;
}
export function makeGround() {
  const { x0, z0, c, nx, nz } = GRID, pos = new Float32Array(nx * nz * 3), idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; pos[k * 3] = x0 + i * c; pos[k * 3 + 1] = HG[k]; pos[k * 3 + 2] = z0 + j * c; if (i < nx - 1 && j < nz - 1) idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=transformed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform vec3 uCamP; uniform float uCR,uNight;${NOISE}
      float rd; vec2 gN; `)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=vWP.xz; float dist=length(uCamP-vWP);
      float L=log2(uCR*1.6), f=fract(L), s0=exp2(-floor(L)), s1=s0*.5;
      float fadeN=exp(-dist/(uCR*70.));
      float n0=vn(p*s0), n1=vn(p*s1), nn=mix(n0,n1,f), big=vn(p*.045), hug=vn(p*.012+4.);
      vec3 snow=mix(vec3(.80,.87,.97),vec3(1.,1.,1.),smoothstep(.15,.75,nn*.45*fadeN+big*.35+hug*.3+.12*(1.-fadeN)));
      vec2 e=vec2(.35/s0,0.), e1=e*2.;
      gN=mix(vec2(vn((p+e.xy)*s0)-n0,vn((p+e.yx)*s0)-n0),vec2(vn((p+e1.xy)*s1)-n1,vn((p+e1.yx)*s1)-n1),f)*fadeN;
      rd=0.;
      if(p.x>${TOWN.x0 - 6}.&&p.x<${TOWN.x1 + 6}.&&p.y>${TOWN.z0 - 6}.&&p.y<${TOWN.z1 + 6}.){
        vec2 q=abs(mod(p,48.)-24.); float ed=(vn(p*1.3)-.5)*.9+(vn(p*.3)-.5)*1.2; vec2 w=smoothstep(3.7,3.1,q+ed);
        rd=max(w.x,w.y); vec3 as=mix(vec3(.30,.33,.39),vec3(.42,.46,.53),vn(p*2.7)*.6+vn(p*.4)*.5);
        float cross=w.x*w.y, aa=clamp(dist*.004,.02,.4);
        float dx=smoothstep(.09+aa,.07,q.x)*step(.45,fract(p.y/4.))*(1.-step(q.y,6.5)), dz=smoothstep(.09+aa,.07,q.y)*step(.45,fract(p.x/4.))*(1.-step(q.x,6.5));
        float zx=step(q.x,2.9)*step(3.9,q.y)*step(q.y,6.2)*step(.5,fract(p.x*.9)), zz=step(q.y,2.9)*step(3.9,q.x)*step(q.x,6.2)*step(.5,fract(p.y*.9));
        as=mix(as,vec3(.93,.94,.95),clamp(dx+dz+(zx+zz)*.85,0.,1.)*(1.-cross));
        as=mix(as,vec3(.86,.9,.97),smoothstep(.62,.8,vn(p*.55+9.))*.7);
        vec2 sw=smoothstep(5.2,5.0,q); float side=max(sw.x,sw.y)*(1.-rd); snow=mix(snow,snow*vec3(.88,.90,.95),side*.7);
        snow=mix(snow,as,rd);
      }
      float tz=abs(p.y-(${TRACKZ}.)); if(tz<3.&&abs(p.x)<235.){ float k=smoothstep(3.,2.2,tz+(vn(p)-.5)); snow=mix(snow,vec3(.55,.53,.54),k*.8); snow=mix(snow,vec3(.38,.29,.24),k*step(.5,fract(p.x*.8))*step(tz,1.7)); snow=mix(snow,vec3(.62,.65,.72),step(abs(tz-1.),.1)); rd=max(rd,k); }
      if(p.y<-186.){ float cx=sin((p.y+190.)*.022)*26.; float w=smoothstep(26.,20.,abs(p.x-cx)+(vn(p*.2)-.5)*6.); snow=mix(snow,snow*vec3(.93,.96,1.02)*(.985+.03*step(.5,fract((p.x-cx)*.45))),w*smoothstep(-186.,-200.,p.y)); }
      diffuseColor.rgb*=snow;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      normal=normalize(normal-(viewMatrix*vec4(gN.x,0.,gN.y,0.)).xyz*.42*(1.-rd));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 vv=normalize(uCamP-vWP); float cs=s0*9.; vec2 q=floor(p*cs); float h=h21(q); float gl=step(.986,h)*pow(.5+.5*sin(h21(q+3.)*50.+dot(vv,vec3(13.,9.,17.))*6.),12.); vec2 fq=fract(p*cs)-.5; gl*=smoothstep(.45,.1,length(fq))*exp(-dist/(uCR*22.)); totalEmissiveRadiance+=vec3(gl)*(1.-rd); }`);
  };
  const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.frustumCulled = false; return me;
}
export function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uTop,uHor,uSunC,uSun,uRidge; uniform float uT,uNight;${NOISE}
      float rg(float a,float s){ return vn(vec2(a*s,1.7))*.55+vn(vec2(a*s*2.3,5.))*.28+vn(vec2(a*s*5.7,9.))*.12+vn(vec2(a*s*13.,3.))*.05; }
      void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=mix(uHor,uTop,pow(clamp(y*1.25,0.,1.),.62));
        float sd=clamp(dot(d,normalize(uSun)),0.,1.); c+=uSunC*(pow(sd,900.)*1.6+pow(sd,60.)*.28+pow(sd,7.)*.17);
        if(y>.02){ vec2 q=d.xz/(y+.16)*1.25+uT*.006; float f=vn(q*1.2)*.55+vn(q*2.7+3.)*.3+vn(q*6.)*.15; float k=smoothstep(.5,.78,f)*smoothstep(.02,.2,y)*(1.-uNight*.65); c=mix(c,mix(mix(vec3(1.),uSunC,.3),mix(uHor,uTop,.35)*1.12,uNight),k*.75); }
        if(uNight>.2&&y>0.){ vec2 q=vec2(atan(d.x,d.z)*34.,y*60.); vec2 i=floor(q); float h=h21(i); vec2 f=fract(q)-.5; float s=step(.93,h)*smoothstep(.16,.0,length(f+vec2(h21(i+2.)-.5,h21(i+5.)-.5)*.6)); c+=s*(uNight-.2)*1.2*(.7+.3*sin(uT*3.+h*90.)); }
        float a=atan(d.x,d.z); float wrap=smoothstep(3.1416,2.7,abs(a)); float r2=.05+.15*rg(a+4.,3.1)*wrap+.02, r1=.012+.105*rg(a+11.,4.7)*wrap;
        vec3 sc=mix(vec3(1.),uHor,.24)*mix(1.,.5,uNight*uNight), sh=mix(uRidge,sc,.35), hz=mix(uHor,sc,.35);
        if(y<r2){ float e=r2-y; float q=vn(vec2(a*16.+y*22.,y*26.-a*7.)); float sn=smoothstep(.25,.7,q+.25-e*2.); c=mix(mix(sh,sc,sn*.8),hz,clamp(.42+e*3.,0.,.9)); }
        if(y<r1){ float e=r1-y; float q=vn(vec2(a*25.+y*30.,y*34.-a*9.)); float sn=smoothstep(.25,.7,q+.3-e*3.); c=mix(mix(sh,sc,sn*.85),hz,clamp(.15+e*4.5,0.,.88)); }
        c=mix(c,mix(uHor,vec3(.82,.84,.98)*mix(1.,.45,uNight*uNight),.5),smoothstep(.02,-.12,y)); gl_FragColor=vec4(c,1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
// 時間の いろ：あさ→ひる→ゆうがた→たそがれ→よる
const P = (top, hor, sun, si, hs, hg, hi, el, az, night, ridge) => ({ top: new THREE.Color(top), hor: new THREE.Color(hor), sun: new THREE.Color(sun), si, hs: new THREE.Color(hs), hg: new THREE.Color(hg), hi, el, az, night, ridge: new THREE.Color(ridge) });
export const PAL = [
  P('#5fa9e6', '#ffe2c4', '#ffe0b4', 2.5, '#c4dcff', '#efe6e2', 1.95, .50, 2.2, 0, '#8fa9cc'),
  P('#3f95e6', '#cfeaff', '#fff3dc', 2.5, '#c0dcff', '#e6ecf4', 1.72, .85, 1.6, 0, '#7f9fc8'),
  P('#5a8fd2', '#ffd9a0', '#ffcb82', 2.6, '#bccdf8', '#f0dccd', 1.75, .42, .95, .12, '#8a94bd'),
  P('#5860b8', '#ffb394', '#ff9a5c', 2.1, '#989ee6', '#cfa3b8', 1.6, .2, .75, .72, '#5d5d98'),
  P('#141d4c', '#4a5fa8', '#9db4ff', 1.0, '#6478c8', '#5a6296', 1.25, .7, .5, 1, '#2f3d78'),
];
export function applyPal(p, L, scene) {
  const i = Math.min(PAL.length - 2, Math.floor(p)), f = Math.min(1, p - i), a = PAL[i], b = PAL[i + 1], mx = (x, y) => x + (y - x) * f;
  U.uTop.value.lerpColors(a.top, b.top, f); U.uHor.value.lerpColors(a.hor, b.hor, f); U.uSunC.value.lerpColors(a.sun, b.sun, f); U.uRidge.value.lerpColors(a.ridge, b.ridge, f); U.uNight.value = mx(a.night, b.night);
  L.sun.color.copy(U.uSunC.value); L.sun.intensity = mx(a.si, b.si); L.hemi.color.lerpColors(a.hs, b.hs, f); L.hemi.groundColor.lerpColors(a.hg, b.hg, f); L.hemi.intensity = mx(a.hi, b.hi);
  const el = mx(a.el, b.el), az = mx(a.az, b.az); U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  scene.fog.color.copy(U.uHor.value);
}
