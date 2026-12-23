// The opening flight: orbit, dawn fog over Dubai, spiral up the Burj Khalifa.
import * as THREE from 'three';
import {EffectComposer} from './vendor/jsm/postprocessing/EffectComposer.js';
import {UnrealBloomPass} from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from './vendor/jsm/postprocessing/ShaderPass.js';
import {LOGO} from './logo.js';

THREE.ColorManagement.enabled = false;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
FBM2
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn3(p);p=p*2.03+3.7;a*=.5;}return s;}`.replace('FBM2','uniform sampler2D uN;float fbm(vec2 p){return texture2D(uN,p*.125).r;}');
const SKY = `
const vec3 SUN=vec3(.402,.128,-.907);
vec3 sky(vec3 d){float h=max(d.y,0.);
vec3 c=mix(vec3(.99,.83,.66),vec3(.62,.74,.66),smoothstep(0.,.2,h));
c=mix(c,vec3(.20,.42,.38),smoothstep(.12,.52,h));c=mix(c,vec3(.05,.17,.15),smoothstep(.45,1.,h));
float s=max(dot(d,SUN),0.);c=mix(c,vec3(1.,.90,.74),pow(s,6.)*.62);c=mix(c,vec3(1.,.95,.85),pow(s,70.)*.7);
return c;}`;

export async function start({canvas, onReady, reduced}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'});
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const budget = () => Math.min(devicePixelRatio || 1, 1.5, Math.max(.9, Math.sqrt(2.1e6 / (innerWidth * innerHeight)))); let dpr = budget();
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 9000);
  const U = {uT: {value: 0}, uCity: {value: 0}, uCam: {value: V(0, 0, 0)}, uReveal: {value: 0}, uLed: {value: null}, uDawn: {value: 0}, uFlash: {value: 0}};
  const shader = (o) => new THREE.ShaderMaterial({...o, uniforms: {...U, ...(o.uniforms || {})}});
  /* Heavy noise is drawn once into textures here, so each frame only has to look it up */
  const PN = NOISE.replace(/uniform sampler2D uN;float fbm[^}]*}/, `float pv(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,w),b=mod(i+1.,w);return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y);}
  float pf(vec2 p,float w){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*pv(p,w);p=p*2.+vec2(3.,5.);w*=2.;a*=.5;}return s;}`);
  const baker = new THREE.Scene(), bakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); baker.add(quad);
  const bake = (size, type, body, uniforms = {}) => {
    const t = new THREE.WebGLRenderTarget(size, size, {type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false}); 
    quad.material = new THREE.ShaderMaterial({uniforms, depthTest: false, vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `varying vec2 vU;${PN}${body}`});
    renderer.setRenderTarget(t); renderer.render(baker, bakeCam); renderer.setRenderTarget(null); quad.material.dispose(); return t.texture;
  };
  U.uN = {value: bake(1024, THREE.HalfFloatType, `void main(){gl_FragColor=vec4(pf(vU*8.,8.));}`)};
  U.uFog = {value: bake(1024, THREE.HalfFloatType, `float H(vec2 u){vec2 q=u*8.;float w=pf(q,8.);float a=pf(q+w*1.7,8.);float b=1.-abs(2.*pv(u*30.+w*2.,30.)-1.);return a*150.+b*24.*a+pf(u*72.+w,72.)*12.;}void main(){float e=7./3600.;float h=H(vU);gl_FragColor=vec4(h,h-H(vU+vec2(e,0.)),h-H(vU+vec2(0.,e)),1.);}`)};
  const EC = V(6, -65.5, -34), eN = EC.clone().negate().add(V(0, .5, 1)).normalize(), eT = V(1, 0, 0).cross(eN).normalize(), eB = eN.clone().cross(eT);
  const earthMap = bake(2048, THREE.UnsignedByteType, `uniform vec3 A,B,C;void main(){vec2 k=(vU*2.-1.)*.72;vec3 q=normalize(B*k.x+C*k.y+A*sqrt(max(0.,1.-dot(k,k))));
    float land=smoothstep(.50,.53,fbm3(q*4.2+vec3(5.1,2.3,8.8))+(fbm3(q*26.)-.5)*.16);float cl=smoothstep(.47,.75,fbm3(q*9.+vec3(fbm3(q*5.)*1.6)));
    gl_FragColor=vec4(land,cl,pow(vn3(q*130.),7.)*smoothstep(.45,.7,fbm3(q*22.)),fbm3(q*30.));}`, {A: {value: eN}, B: {value: eT}, C: {value: eB}});
  const space = new THREE.Group(), city = new THREE.Group();
  scene.add(space, city);

  /* ---------- orbit ---------- */
  const WV = `varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
  {
    const n = 2600, p = new Float32Array(n * 3), s = new Float32Array(n);
    let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const z = R() * 2 - 1, a = R() * 6.283, r = Math.sqrt(1 - z * z); p.set([r * Math.cos(a) * 900, r * Math.sin(a) * 900, z * 900], i * 3); s[i] = Math.pow(R(), 5) * 3.6 + 1.3; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    space.add(new THREE.Points(g, shader({transparent: true, depthWrite: false, uniforms: {uPx: {value: dpr}},
      vertexShader: `attribute float s;varying float vS;uniform float uT,uPx;void main(){vS=.45+.55*sin(uT*(.6+s*.3)+position.x);vS*=min(1.,s*.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s*uPx*1.3;}`,
      fragmentShader: `varying float vS;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.93,1.,.95,smoothstep(.5,.1,d)*vS);}`})));
  }
  const ER = 60, earthPos = V(6, -65.5, -34);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(ER, 160, 120), shader({vertexShader: WV, uniforms: {uC: {value: earthPos}, uE: {value: earthMap}, B: {value: eT}, C: {value: eB}},
    fragmentShader: `varying vec3 vW,vN;uniform float uT;uniform vec3 uC;${NOISE}
    uniform sampler2D uE;uniform vec3 B,C;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);vec2 k=vec2(dot(n,B),dot(n,C))/1.44+.5;vec4 m=texture2D(uE,k);float land=m.r,cl=texture2D(uE,k+vec2(uT*.0005,0.)).g;
    float sun=smoothstep(-.35,.75,dot(n,normalize(vec3(-.5,.62,-.45))));
    vec3 c=mix(vec3(.012,.055,.05),mix(vec3(.05,.085,.045),vec3(.17,.16,.10),m.a),land);c=mix(c,vec3(.80,.90,.82),cl*.8);c*=.10+1.0*sun;
    float city=m.b*land*(1.-sun)*(1.-cl);c+=vec3(1.,.78,.42)*city*3.;
    float f=pow(clamp(1.-max(dot(n,v),0.),0.,1.),3.2);c+=vec3(.08,.48,.36)*f*(.3+.95*sun);gl_FragColor=vec4(c,1.);}`}));
  earth.position.copy(earthPos); space.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.055, 128, 96), shader({vertexShader: WV, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    fragmentShader: `varying vec3 vW,vN;void main(){vec3 v=normalize(cameraPosition-vW);float d=max(dot(normalize(vN),-v),0.);float sun=.3+.9*smoothstep(-.4,.8,dot(normalize(vN),normalize(vec3(-.35,.75,-.3))));
    float g=pow(smoothstep(0.,.33,d),2.6);gl_FragColor=vec4((vec3(.05,.44,.33)*g+vec3(.55,.92,.78)*pow(g,8.)*.42)*sun,1.);}`}));
  atm.position.copy(earthPos); space.add(atm);

  /* ---------- dawn sky and sea of fog ---------- */
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7000, 48, 32), shader({side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vD;uniform float uT;${NOISE}${SKY}void main(){vec3 d=normalize(vD);vec3 c=sky(d);
    float sd=dot(d,SUN);c=mix(c,vec3(1.08,1.02,.92),smoothstep(.9990,.9995,sd)*.8);
    vec2 q=d.xz/(max(d.y,0.)+.12)*vec2(1.1,3.);float ci=smoothstep(.5,.95,fbm(q+uT*.004))*smoothstep(.03,.16,d.y)*(1.-smoothstep(.3,.75,d.y));
    c=mix(c,vec3(1.,.87,.75),ci*.42);
    gl_FragColor=vec4(c,1.);}`}));
  dome.renderOrder = 5; city.add(dome);
  const FOGH = `uniform sampler2D uFog;vec4 fog(vec2 p){return texture2D(uFog,p/3600.+vec2(uT*.0009,uT*.0003));}`;
  {
    const seg = 280, rings = 170, pos = [], idx = [];
    for (let r = 0; r <= rings; r++) { const R = 6400 * Math.pow(r / rings, 2.3) + r * 2; for (let s = 0; s <= seg; s++) { const a = s / seg * Math.PI * 2; pos.push(Math.cos(a) * R, 0, Math.sin(a) * R); } }
    for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { const a = r * (seg + 1) + s, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, shader({side: THREE.DoubleSide,
      vertexShader: `varying vec3 vW;uniform float uT;${NOISE}${FOGH}void main(){vec3 p=position;p.y=30.+fog(p.xz).r;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 vW;uniform float uT;${NOISE}${SKY}${FOGH}
      void main(){vec4 f=fog(vW.xz);float h=f.r;vec3 n=normalize(vec3(f.g,10.5,f.b));
      vec3 v=vW-cameraPosition;float d=length(v);v/=d;float l=dot(n,normalize(vec3(.42,.42,-.8)));
      float hh=smoothstep(30.,125.,h);vec3 c=mix(vec3(.43,.57,.51),vec3(.86,.83,.74),hh);c=mix(c,vec3(1.,.93,.82),smoothstep(-.1,.95,l)*(.45+.55*hh));
      c+=vec3(.5,.28,.12)*pow(max(dot(v,SUN),0.),5.)*(.25+.5*hh);c=mix(c,sky(normalize(vec3(v.x,.015,v.z))),1.-exp(-d*d*.00000016));gl_FragColor=vec4(c,1.);}`}));
    m.frustumCulled = false; m.renderOrder = 4; city.add(m);
  }

  /* ---------- the tower ---------- */
  const pos = [], nor = [], uv = [], kind = [];
  const tri = (a, b, c, n, ua, ub, uc, k) => { for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) { pos.push(...p); uv.push(...u); kind.push(k); } n.forEach(q => nor.push(...q)); };
  function prism(pts, y0, y1, k = 0, taper = 1, cx = 0, cz = 0) {
    const N = pts.length; let u = 0; const T = p => [cx + (p[0] - cx) * taper, cz + (p[1] - cz) * taper];
    const en = pts.map((p, i) => { const q = pts[(i + 1) % N], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l, l]; });
    for (let i = 0; i < N; i++) {
      const p = pts[i], q = pts[(i + 1) % N], e = en[i], f = en[(i - 1 + N) % N], g = en[(i + 1) % N];
      const sm = (a, b) => { const d = a[0] * b[0] + a[1] * b[1]; if (d < .7) return [a[0], 0, a[1]]; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, 0, (a[1] + b[1]) / l]; };
      const n0 = sm(e, f), n1 = sm(e, g), P = T(p), Q = T(q), a = [p[0], y0, p[1]], b = [q[0], y0, q[1]], c = [Q[0], y1, Q[1]], d = [P[0], y1, P[1]], u1 = u + e[2];
      tri(a, d, c, [n0, n0, n1], [u, y0], [u, y1], [u1, y1], k); tri(a, c, b, [n0, n1, n1], [u, y0], [u1, y1], [u1, y0], k); u = u1;
      const up = [0, 1, 0], C = [cx, y1, cz]; tri(C, c, d, [up, up, up], [0, y1], [0, y1], [0, y1], k + .5);
    }
  }
  const wing = (R, w, ang) => { // rounded finger, wound so normals face out
    const o = [], r = w / 2, L = R - r, c = Math.cos(ang), s = Math.sin(ang), P = (x, y) => o.push([x * c - y * s, x * s + y * c]);
    P(0, -r); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + Math.PI * i / 10; P(L + r * Math.cos(a), r * Math.sin(a)); } P(0, r); return o;
  };
  const circle = (r, n = 20, cx = 0, cz = 0) => Array.from({length: n}, (_, i) => { const a = i / n * Math.PI * 2; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
  const Rad = y => 64 - 50 * Math.min(1, Math.max(0, (y - 90) / 520));
  for (let j = 0; j < 9; j++) for (let w = 0; w < 3; w++) {
    const t = (j * 3 + w) / 26, h = 95 + 515 * Math.pow(t, .94), R = 64 - 49 * t, a = [Math.PI / 6, Math.PI * 5 / 6, -Math.PI / 2][w];
    prism(wing(R - 5, 25 - t * 6, a), 0, h - 7); prism(wing(R, 14 - t * 2.5, a), 0, h);
  }
  prism(circle(13, 6), 0, 632); prism(circle(9.5, 18), 600, 668, 0, .92); prism(circle(6.8, 18), 660, 712, 0, .9); prism(circle(4.4, 14), 705, 752, 0, .8); prism(circle(2.4, 12), 750, 828, 0, .22);
  { // neighbours that break through the fog
    let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 120; i++) {
      const a = R() * 6.283, d = 210 + Math.pow(R(), .8) * 2100, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (z > 60 && Math.abs(x) < 150 + z * .12) continue;
      const near = Math.exp(-d / 900), h = 120 + R() * 110 + R() * R() * 190 * (near + .35), w = 13 + R() * 13, dd = 13 + R() * 13, r = R() * 1.5, c = Math.cos(r), s = Math.sin(r);
      const q = [[-w, -dd], [w, -dd], [w, dd], [-w, dd]].map(([m, n]) => [x + m * c - n * s, z + m * s + n * c]);
      prism(q, 0, h, 2, 1, x, z); const f = R();
      const sc = (k) => q.map(p => [x + (p[0] - x) * k, z + (p[1] - z) * k]);
      if (f < .3) prism(q, h, h + 45, 2, .04, x, z); else if (f < .65) { prism(sc(.66), h, h + 22, 2, 1, x, z); prism(sc(.12), h + 22, h + 60, 2, .3, x, z); }
    }
  }
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('k', new THREE.Float32BufferAttribute(kind, 1));
    city.add(new THREE.Mesh(g, shader({side: THREE.DoubleSide,
      vertexShader: `attribute float k;varying vec3 vW,vN;varying vec2 vU;varying float vK;void main(){vW=position;vN=normal;vU=uv;vK=k;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 vW,vN;varying vec2 vU;varying float vK;uniform float uT,uReveal,uFlash;uniform sampler2D uLed;${NOISE}${SKY}
      float line(float x,float w){float f=fwidth(x);float a=abs(fract(x-.5)-.5);return mix(1.-smoothstep(w,w+f,a),w*2.,smoothstep(.25,.7,f));}
      void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float dist=length(cameraPosition-vW);bool main_=vK<1.;
      vec3 r=reflect(-v,n);r.y=abs(r.y)*.8+.04;float fr=pow(clamp(1.-max(dot(n,v),0.),0.,1.),3.);
      vec3 c=mix(vec3(.055,.125,.115),sky(normalize(r)),.26+.55*fr);
      float fin=line(vU.x/2.1,.11),fl=line(vW.y/4.1,.13);c=mix(c,c*.5,fl*.6);c+=vec3(.62,.70,.64)*fin*(.16+.34*fr);
      float rim=pow(max(dot(n,normalize(vec3(.8,.1,-.5))),0.),1.5);c+=vec3(1.,.66,.38)*rim*(.34+.3*fin);
      if(main_){float b=abs(fract((vW.y+18.)/104.)-.5)*104.;c*=mix(.38,1.,smoothstep(3.5,5.,b));c*=.62+.38*smoothstep(8.,44.,length(vW.xz)+max(vW.y-420.,0.)*.2);}
      vec2 cell=floor(vec2(vU.x/2.1,vW.y/4.1));float win=step(main_?.9:.84,h21(cell+floor(vK)*7.));c+=vec3(1.,.72,.38)*win*(1.-fl)*(1.-fin)*(main_?.42:.5);
      if(fract(vK)>.25)c=mix(vec3(.18,.27,.24),vec3(.95,.8,.62),.25);
      if(main_&&fract(vK)<.25){ // facade screen
        float cs=2.05;vec2 p=vW.xy;vec2 g=(floor(p/cs)+.5)*cs;float fw=fwidth(p.y)/cs;
        float dt=length((p-g)/cs);float dotm=mix(smoothstep(.5,.3,dt),.52,smoothstep(.25,.8,fw));
        vec2 tuv=vec2(g.x/80.+.5,(g.y-150.)/380.);float ink=0.;if(tuv.x>0.&&tuv.x<1.&&tuv.y>0.&&tuv.y<1.)ink=texture2D(uLed,tuv).a;
        float face=smoothstep(.02,.22,n.z);float on=smoothstep(uReveal+6.,uReveal-14.,vW.y);float edge=exp(-abs(vW.y-uReveal)*.055)*step(1.,uReveal)*step(uReveal,760.);
        float wave=pow(.5+.5*sin(g.y*.055-uT*1.6+fbm(g*.02)*7.),6.);
        vec3 led=vec3(.12,.62,.36)*wave*.42*(1.-ink)+vec3(.86,1.,.88)*ink*1.75;
        c=mix(c,c*.42,on*face*.8);c+=led*dotm*face*on;c+=vec3(.55,1.,.74)*edge*(.35+.9*dotm);c+=vec3(.6,1.,.75)*uFlash*dotm*.8*face;}
      float fogT=smoothstep(215.,95.,vW.y+(vn(vW.xz*.03+uT*.05)-.5)*50.);vec3 fc=vec3(.90,.85,.75);c=mix(c,fc,fogT*(main_?.85:.94));
      vec3 vd=-v;c=mix(c,sky(normalize(vec3(vd.x,.03,vd.z))),(1.-exp(-dist*dist*.00000022))*(main_?.6:1.));
      gl_FragColor=vec4(c,1.);}`})));
  }
  // facade texture: the Mints wordmark by default, or the visitor's own name
  const led = document.createElement('canvas'); led.width = 256; led.height = 1216; const lx = led.getContext('2d');
  const ledTex = U.uLed.value = new THREE.CanvasTexture(led); ledTex.minFilter = THREE.LinearFilter; ledTex.generateMipmaps = false;
  const glyph = (i, cx, cy, h, maxw) => { const b = LOGO.box[i], s = Math.min(h / (b[3] - b[1]), maxw / (b[2] - b[0])); lx.save(); lx.translate(cx, cy); lx.scale(s, s); lx.translate(-(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2); const p = new Path2D(LOGO.subs[i]); lx.fill(p); lx.lineWidth = 16; lx.stroke(p); lx.restore(); };
  let flash = 0;
  function setName(t) {
    t = (t || '').trim().slice(0, 14); lx.clearRect(0, 0, 256, 1216); lx.fillStyle = lx.strokeStyle = '#fff'; lx.lineJoin = 'round';
    if (!t) [2, 3, 4, 5, 1].forEach((g, i) => glyph(g, 128, 110 + i * 212, 158, 126 + i * 13));
    else {
      const rot = /[\u0590-\u08ff]/.test(t) || t.length > 9; lx.textAlign = 'center'; lx.textBaseline = 'middle';
      if (rot) { let s = 170; do { s -= 4; lx.font = `700 ${s}px "Host Grotesk",sans-serif`; } while (lx.measureText(t).width > 1130 && s > 40); lx.save(); lx.translate(128, 620); lx.rotate(-Math.PI / 2); lx.fillText(t, 0, 0); lx.restore(); }
      else { const ch = [...t.toUpperCase()], st = Math.min(212, 1130 / ch.length); ch.forEach((c, i) => { lx.font = `700 ${Math.min(st * 1.12, 205)}px "Host Grotesk",sans-serif`; const y = 610 + (i - (ch.length - 1) / 2) * st, mw = 130 + 60 * y / 1216; lx.fillText(c, 128, y + st * .04, mw); }); }
    }
    ledTex.needsUpdate = true; flash = 1;
  }
  setName(''); flash = 0;

  /* ---------- astronaut ---------- */
  const {ASTRONAUT} = await import('./astronaut.js'), buf = Uint8Array.from(atob(ASTRONAUT.replace(/\s/g, '')), c => c.charCodeAt(0)).buffer;
  const hl = new Uint32Array(buf, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), base = 4 + hl, geo = {};
  for (const k in head) {
    const r = head[k]; let o = base + r.o; const g = new THREE.BufferGeometry();
    const q = new Uint16Array(buf, o, r.n * 4), p = new Float32Array(r.n * 3); o += r.n * 8;
    for (let i = 0; i < r.n; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = r.min[j] + q[i * 4 + j] / 65535 * r.s;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf, o, r.n * 4), 4), 3, 0, true)); o += r.n * 4;
    g.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Uint8Array(buf, o, r.n * 4), 4), 3, 0, true)); o += r.n * 4;
    g.setIndex(new THREE.BufferAttribute(r.b === 2 ? new Uint16Array(buf, o, r.t) : new Uint32Array(buf, o, r.t), 1)); geo[k] = g;
  }
  const LIGHT = `uniform float uCity;
  vec3 lit(vec3 n,vec3 v,vec3 a,float gl){vec3 K=normalize(mix(vec3(-.55,.62,.62),vec3(-.35,.75,.75),uCity));
  vec3 kc=mix(vec3(1.02,1.02,.95),vec3(.66,.68,.62),uCity);float d=max(dot(n,K)*.82+.18,0.);
  vec3 sk=mix(vec3(.03,.06,.055),vec3(.36,.47,.44),uCity),gr=mix(vec3(.02,.24,.17),vec3(.66,.56,.45),uCity);
  vec3 c=a*(kc*d+mix(gr,sk,n.y*.5+.5));vec3 S=normalize(mix(vec3(.75,.15,-.75),vec3(.62,.22,-.75),uCity));
  float f=pow(clamp(1.-max(dot(n,v),0.),0.,1.),2.6);c+=mix(vec3(.10,.95,.62),vec3(1.05,.66,.36),uCity)*(f*(.25+.9*max(dot(n,S)+.35,0.)))*(.4+a*.6);
  c+=kc*pow(max(dot(n,normalize(K+v)),0.),44.)*gl;return c;}`;
  const AV = `varying vec3 vW,vN,vC;varying vec2 vU;attribute vec3 color;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=color;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const suit = shader({side: THREE.DoubleSide, vertexShader: AV.replace('vU=uv;', 'vU=vec2(0.);'), fragmentShader: `varying vec3 vW,vN,vC;${LIGHT}void main(){vec3 a=vC*vC;a=mix(a,pow(a,vec3(.8)),.5);float glow=step(.62,vC.g-vC.r*.35)*step(vC.r+.12,vC.g);vec3 n=normalize(vN);vec3 c=lit(n,normalize(cameraPosition-vW),a,.16);c+=vec3(.3,.95,.6)*glow*.9;gl_FragColor=vec4(c,1.);}`});
  const visorM = shader({side: THREE.DoubleSide, vertexShader: AV.replace('vU=uv;', 'vU=vec2(0.);'), fragmentShader: `varying vec3 vW,vN,vC;uniform float uT;${NOISE}${SKY}${LIGHT}
    void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW),r=reflect(-v,n);float f=pow(clamp(1.-max(dot(n,v),0.),0.,1.),3.);
    float y=r.y+.05*sin(r.x*3.);vec3 sp=vec3(.006,.022,.018);float limb=y+.16-.12*r.x*r.x;sp+=vec3(.12,.85,.58)*exp(-abs(limb)*(limb>0.?9.:26.));sp+=vec3(.55,1.,.8)*exp(-abs(limb)*60.)*.8;
    sp+=mix(vec3(.02,.12,.09),vec3(.30,.50,.42),smoothstep(.45,.7,fbm(r.xz*5.)))*smoothstep(0.,-.12,limb)*.9;sp+=step(.985,h21(floor(r.xy*46.)))*step(0.,limb)*.6;
    vec3 ct=sky(normalize(vec3(r.x,max(r.y,0.),r.z)));ct=mix(ct,vec3(.93,.87,.77),smoothstep(.03,-.05,r.y));float az=abs(atan(r.x,-r.z)+.0);ct=mix(ct,vec3(.04,.12,.10),smoothstep(.02,0.,az-.10*(1.-r.y*1.15))*step(-.03,r.y));
    vec3 c=mix(sp,ct*vec3(.62,.80,.66),uCity);vec3 K=normalize(vec3(-.5,.62,.62));c+=vec3(1.,1.,.94)*smoothstep(.955,.975,dot(r,K));c+=vec3(.8,1.,.9)*smoothstep(.985,.99,dot(r,normalize(vec3(-.16,.66,.72))))*.6;
    c+=mix(vec3(.1,.7,.48),vec3(.7,.5,.32),uCity)*f*.8;gl_FragColor=vec4(c,1.);}`});
  const markC = document.createElement('canvas'); markC.width = 512; markC.height = 240; { const x = markC.getContext('2d'), b = LOGO.box[6], s = 470 / (b[2] - b[0]); x.fillStyle = '#fff'; x.translate(24, 14); x.scale(s, s); x.fill(new Path2D(LOGO.subs[6])); x.fill(new Path2D(LOGO.subs[0])); }
  const markT = new THREE.CanvasTexture(markC); markT.anisotropy = 8;
  const decalM = shader({transparent: true, side: THREE.DoubleSide, uniforms: {uM: {value: markT}}, vertexShader: AV.replace('attribute vec3 color;', '').replace('vC=color', 'vC=vec3(0.)'), fragmentShader: `varying vec3 vW,vN;varying vec2 vU;uniform sampler2D uM;${LIGHT}void main(){float a=texture2D(uM,vU).a;if(a<.02)discard;gl_FragColor=vec4(lit(normalize(vN),normalize(cameraPosition-vW),vec3(.10,.24,.07),.1),a);}`});
  const M = (k, m = suit) => new THREE.Mesh(geo[k], m), G = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const astro = new THREE.Group(), rig = G(astro, 0, -1.2, 0); scene.add(astro);
  rig.add(M('body'), M('chest'), M('pack'));
  const hd = G(rig, 0, 1.55, 0); for (const m of [M('helm'), M('visor', visorM)]) { m.position.y = -1.55; hd.add(m); }
  const limb = (sx, x, y, a, b, len) => { const m = G(rig, sx * x, y, 0); m.scale.x = sx; const j = G(m, 0, 0, 0); j.rotation.order = 'ZXY'; j.add(M(a)); const e = G(j, 0, -len, 0); e.add(M(b)); return [j, e]; };
  const [sR, eR] = limb(-1, .27, 1.395, 'uarm', 'farm', .27), [sL, eL] = limb(1, .27, 1.395, 'uarm', 'farm', .27), [hR, kR] = limb(-1, .108, .84, 'thigh', 'shin', .37), [hL, kL] = limb(1, .108, .84, 'thigh', 'shin', .37);
  { const back = new THREE.Mesh(new THREE.PlaneGeometry(.25, .117), decalM); back.position.set(0, 1.33, -.3745); back.rotation.y = Math.PI; const fr = new THREE.Mesh(new THREE.PlaneGeometry(.135, .063), decalM); fr.position.set(0, 1.375, .203); fr.rotation.x = -.42; rig.add(back, fr); }
  // the diamond: the dot from the Mints mark, carried from orbit to the spire
  const dmat = shader({transparent: false, vertexShader: WV, fragmentShader: `varying vec3 vW,vN;uniform float uT;void main(){vec3 v=normalize(cameraPosition-vW);float d=abs(dot(normalize(vN),v));gl_FragColor=vec4(mix(vec3(.45,1.35,.85),vec3(1.5,1.6,1.4),d),1.);}`});
  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), dmat); spark.scale.set(.06, .075, .06); scene.add(spark);
  const glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(210,255,225,1)'); g.addColorStop(.18, 'rgba(110,240,170,.42)'); g.addColorStop(.5, 'rgba(60,200,130,.1)'); g.addColorStop(1, 'rgba(40,180,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const glowM = () => new THREE.SpriteMaterial({map: glowT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true});
  const glow = new THREE.Sprite(glowM()); scene.add(glow);
  const jets = [-1, 1].map(s => { const j = new THREE.Mesh(new THREE.ConeGeometry(.055, 1, 20, 1, true), shader({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {uJ: {value: 1}}, vertexShader: `varying float y;void main(){y=position.y+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying float y;uniform float uJ,uT;void main(){float a=pow(1.-y,1.6)*(.8+.2*sin(uT*50.+y*30.))*uJ;gl_FragColor=vec4(mix(vec3(.2,.9,.55),vec3(1.,1.,.9),pow(1.-y,3.))*a,a);}`})); j.rotation.x = Math.PI; j.position.set(s * .12, .45, -.28); rig.add(j); return j; });

  /* ---------- silk: rebuilt on the CPU each frame so the folds shade smoothly ---------- */
  function silk(curve, n, K, width, up, local) {
    const pts = curve.getSpacedPoints(n), O = [], C = [], id = [], N = (n + 1) * (K + 1), p = new Float32Array(N * 3), nn = new Float32Array(N * 3), a = new Float32Array(N), sd = new Float32Array(N), side = V(.31, .2, .93);
    for (let i = 0; i <= n; i++) { const t = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); O.push(up(pts[i], t).normalize()); C.push(O[i].clone().cross(side).normalize()); }
    for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) { const q = i * (K + 1) + k, w = q + K + 1; id.push(q, q + 1, w, w, q + 1, w + 1); }
    for (let i = 0; i < N; i++) sd[i] = (i % (K + 1)) / K * 2 - 1;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 1)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 1)); g.setIndex(id);
    const m = new THREE.Mesh(g, shader({side: THREE.DoubleSide, transparent: true,
      vertexShader: `attribute float a,sd;varying vec3 vW,vN;varying float vS,vD;void main(){vec4 W=modelMatrix*vec4(position,1.);vW=W.xyz;vN=mat3(modelMatrix)*normal;vS=a;vD=sd;gl_Position=projectionMatrix*viewMatrix*W;}`,
      fragmentShader: `varying vec3 vW,vN;varying float vS,vD;uniform float uT;${LIGHT}void main(){if(vS<0.)discard;vec3 n=length(vN)>1e-5?normalize(vN):vec3(0.,1.,0.),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;float f=clamp(1.-abs(dot(n,v)),0.,1.);
      float sheen=pow(max(1.-abs(dot(n,normalize(v+vec3(-.5,.8,.4)))),0.),2.);vec3 c=lit(n,v,mix(vec3(.10,.23,.07),vec3(.38,.56,.29),clamp(f*.75+.42*pow(.5+.5*sin(vD*7.+sin(vS*38.)*2.2),2.)-.08,0.,1.)),.5)+vec3(.26,.46,.24)*sheen*.35;
      float al=smoothstep(1.,.9,abs(vD));${local ? 'al*=smoothstep(1.,.7,vS);' : 'al*=smoothstep(30.,85.,length(cameraPosition-vW));'}gl_FragColor=vec4(c,al);}`}));
    m.frustumCulled = false;
    const update = (T, head = 1, amp = 1) => {
      let j = 0;
      for (let i = 0; i <= n; i++) {
        const s = i / n, al = local ? s : head - s, o = O[i], c = C[i], P = pts[i];
        if (al < 0) { for (let k = 0; k <= K; k++, j++) { p[j * 3] = P.x; p[j * 3 + 1] = P.y; p[j * 3 + 2] = P.z; a[j] = -1; } continue; }
        const w = width * (local ? (1 - s * .5) * ss(0, .05, s) : ss(0, .035, al)), ph = local ? s * 10 - T * 1.9 : s * 95 - T * 1.5, A = width * amp * (local ? s * 1.7 : .55 * ss(0, .05, al));
        const wv = Math.sin(ph) + .35 * Math.sin(ph * 2.3 + 1), tw = Math.sin(ph * .55) * (local ? 1.1 : .7), ct = Math.cos(tw), st = Math.sin(tw);
        for (let k = 0; k <= K; k++, j++) {
          const d = sd[j], x = d * w * ct, y = d * w * st + wv * A + Math.sin(d * 3.6 + ph * 1.6) * w * .24, z = Math.cos(ph * .63) * A * .6;
          p[j * 3] = P.x + o.x * (x + z) + c.x * y; p[j * 3 + 1] = P.y + o.y * (x + z) + c.y * y; p[j * 3 + 2] = P.z + o.z * (x + z) + c.z * y; a[j] = al;
        }
      }
      g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; g.computeVertexNormals();
    };
    return {m, update};
  }
  const tail = silk(new THREE.CatmullRomCurve3([V(0, 1.42, -.34), V(.25, 1.15, -.75), V(.05, .5, -1.25), V(-.75, -.25, -1.1), V(-1.9, -.55, -1.5), V(-3.1, -.2, -2.3), V(-4.6, -.6, -2.9)]), 170, 8, .27, (p, t) => V(.25, 1, .35), true);
  rig.add(tail.m);
  const pathPts = [V(-70, 380, 1420), V(20, 345, 1130), V(62, 300, 840), V(84, 262, 540), V(118, 236, 270)];
  const T0 = .42, TURN = 1.62;
  for (let i = 0; i <= 40; i++) { const t = i / 40, y = 232 + 545 * t, a = T0 + t * TURN * Math.PI * 2, r = (Rad(y) + 34 - 12 * t); pathPts.push(V(Math.cos(a) * r, y, Math.sin(a) * r)); }
  pathPts.push(V(9, 836, 17), V(5, 872, 13));
  const path = new THREE.CatmullRomCurve3(pathPts, false, 'centripetal'); path.arcLengthDivisions = 1600;
  const trail = silk(path, 560, 5, 6.4, (p, t) => { const r = V(p.x, 0, p.z).normalize(), k = ss(420, 200, Math.hypot(p.x, p.z)); return t.clone().cross(V(0, 1, 0)).normalize().lerp(r.cross(t).negate(), k); }, false);
  city.add(trail.m);

  /* ---------- poses ---------- */
  const P = {
    float: [-.75, .62, -.95, -.15, .95, -.65, -.62, .85, -.12, .5, -.06, .22],
    fly: [-2.95, .10, -.10, .32, .22, -.22, .08, .12, -.02, .42, -.62, 0],
    land: [-.2, 2.6, -.42, .05, .5, -.5, -.75, 1.15, .02, .12, .05, 0]
  };
  const pose = (a, b, t, T, amp) => {
    const q = P[a].map((x, i) => mix(x, P[b][i], t) + Math.sin(T * (.7 + i * .06) + i * 1.7) * .035 * amp);
    sR.rotation.set(q[0], 0, q[1]); eR.rotation.x = q[2]; sL.rotation.set(q[3], 0, q[4]); eL.rotation.x = q[5]; hR.rotation.set(q[6], 0, .07); kR.rotation.x = q[7]; hL.rotation.set(q[8], 0, .07); kL.rotation.x = q[9]; hd.rotation.set(q[10], q[11], 0);
  };
  const mtx = new THREE.Matrix4(), basis = (y, z) => { y = y.clone().normalize(); const x = y.clone().cross(z).normalize(), zz = x.clone().cross(y); return new THREE.Quaternion().setFromRotationMatrix(mtx.makeBasis(x, y, zz)); };

  /* ---------- lens ---------- */
  // edges are smoothed once, in the lens pass, which costs far less than multisampling the scene
  const rt = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType}), flat = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, depthBuffer: false});
  const comp = new EffectComposer(renderer, flat);
  comp.addPass(new ShaderPass(new THREE.ShaderMaterial({uniforms: {tScene: {value: rt.texture}}, vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, // one bad pixel would otherwise spread through the bloom
    fragmentShader: `varying vec2 vU;uniform sampler2D tScene;void main(){vec3 c=texture2D(tScene,vU).rgb;if(any(isnan(c))||any(isinf(c)))c=vec3(.5);gl_FragColor=vec4(clamp(c,0.,6.),1.);}`})));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .5, .62, .92); comp.addPass(bloom);
  const lens = new ShaderPass(new THREE.ShaderMaterial({uniforms: {tDiffuse: {value: null}, uN: U.uN, uT: U.uT, uCloud: {value: 0}, uZ: {value: 0}, uAsp: {value: 1}, uIn: {value: 0}, uPx: {value: new THREE.Vector2(1, 1)}, uCity: U.uCity},
    vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vU;uniform sampler2D tDiffuse;uniform float uT,uCloud,uZ,uAsp,uIn,uCity;uniform vec2 uPx;${NOISE}
    float lu(vec3 c){return dot(min(c,vec3(1.)),vec3(.299,.587,.114));}
    vec3 smoothEdge(vec2 u){vec3 m=texture2D(tDiffuse,u).rgb,a=texture2D(tDiffuse,u+uPx*vec2(-.5,-.5)).rgb,b=texture2D(tDiffuse,u+uPx*vec2(.5,-.5)).rgb,d=texture2D(tDiffuse,u+uPx*vec2(-.5,.5)).rgb,e=texture2D(tDiffuse,u+uPx*vec2(.5,.5)).rgb;
      float M=lu(m),A=lu(a),B=lu(b),D=lu(d),E=lu(e),lo=min(M,min(min(A,B),min(D,E))),hi=max(M,max(max(A,B),max(D,E)));if(hi-lo<max(.03,hi*.10))return m;
      vec2 g=vec2(-((A+B)-(D+E)),(A+D)-(B+E));g=clamp(g/(min(abs(g.x),abs(g.y))+max((A+B+D+E)*.03,.008)),-6.,6.)*uPx;
      vec3 p=.5*(texture2D(tDiffuse,u+g*(-1./6.)).rgb+texture2D(tDiffuse,u+g*(1./6.)).rgb),q=p*.5+.25*(texture2D(tDiffuse,u-g*.5).rgb+texture2D(tDiffuse,u+g*.5).rgb);float Q=lu(q);return Q<lo||Q>hi?p:q;}
    void main(){vec3 c=smoothEdge(vU);c=c/(1.+max(max(max(c.r,c.g),c.b)-1.,0.)*.8);
    if(uCloud>.001){vec2 p=(vU-.5)*vec2(uAsp,1.);float r=length(p);float s=0.;for(int i=0;i<3;i++){float z=fract(uZ+float(i)/3.);float k=mix(5.5,.7,z);s+=fbm(p*k+float(i)*9.7)*sin(z*3.1416);}
      s/=1.9;float a=smoothstep(1.-uCloud*1.35,1.35-uCloud*1.35,s+.38+r*.12);vec3 cc=mix(vec3(.60,.72,.65),vec3(.99,.95,.87),smoothstep(.25,.62,s)*.7+uCloud*.3);c=mix(c,cc,clamp(a,0.,1.));}
    vec2 q=vU-.5;c*=1.-dot(q,q)*.5*(1.-uCity*.75);c+=(h21(vU*917.+fract(uT))-.5)*.014;gl_FragColor=vec4(c*uIn,1.);}`}));
  comp.addPass(lens);

  let W = 0, H = 0, port = 0;
  function resize(force) {
    const r = canvas.parentElement.getBoundingClientRect(); if (!force && Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return; W = Math.max(2, r.width); H = Math.max(2, r.height); port = ss(1.25, .7, W / H);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); comp.setPixelRatio(dpr); comp.setSize(W, H); rt.setSize(Math.round(W * dpr), Math.round(H * dpr)); bloom.setSize(W * dpr / 2, H * dpr / 2); cam.aspect = W / H; lens.uniforms.uAsp.value = W / H; lens.uniforms.uPx.value.set(1 / (W * dpr), 1 / (H * dpr));
  }
  addEventListener('resize', () => resize()); resize(true);

  /* ---------- the flight ---------- */
  const mouse = {x: 0, y: 0, sx: 0, sy: 0};
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, {passive: true});
  // u along the path where the approach hands over to the climb
  let uClimb = .4; { let best = 1e9; for (let i = 0; i <= 600; i++) { const q = path.getPointAt(i / 600); if (q.y < 420 && Math.abs(q.y - 236) < 8) { const d = Math.abs(Math.hypot(q.x, q.z) - 120); if (d < best) { best = d; uClimb = i / 600; } } } }
  const tAt = V(0, 0, 0), camP = V(0, 0, 0), camL = V(0, 0, 0), tmp = V(0, 0, 0), handW = V(0, 0, 0), Yup = V(0, 1, 0);
  const A = V(0, 0, 0), B = V(0, 0, 0);
  const uOf = p => p < .575 ? mix(.04, uClimb, Math.pow(Math.max(0, (p - .36) / .215), .96)) : mix(uClimb, 1, Math.min(1, (p - .575) / .295));
  function shot(p, at, tan) { // chase from behind, orbit the front of the tower, close on the spire, then reveal
    const near = ss(.53, .63, p), top = ss(.80, .875, p), out = ss(.90, .965, p);
    camP.copy(at).addScaledVector(tan, -74 - port * 50).add(tmp.set(-46, 40, 6)); camL.copy(at).addScaledVector(tan, 42); camL.x = mix(camL.x, -40, .24 * (1 - port)); camL.y += mix(15, -6, port); let f = 42;
    const a = Math.PI / 2 - .62 + ss(.56, .84, p) * 1.15, d = mix(222, 178, ss(.6, .8, p)); A.set(Math.cos(a) * d, at.y - 30, Math.sin(a) * d); B.set(at.x * .38, at.y + 8, at.z * .38); const sh = 30 * (1 - port) * near; B.x -= Math.sin(a) * sh; B.z += Math.cos(a) * sh; camP.lerp(A, near); camL.lerp(B, near); f = mix(f, 47, near);
    A.set(26, 868, 104); B.set(2, 868, 0); camP.lerp(A, top); camL.lerp(B, top); f = mix(f, 38, top);
    A.set(-60, 500, 1010); B.set(-150, 556, 0); camP.lerp(A, out); camL.lerp(B, out); return mix(f, 45, out);
  }
  let flashV = 0;
  function frame(p, T) {
    U.uT.value = T; mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
    const inCity = p > .372; space.visible = !inCity; city.visible = inCity; U.uCity.value = inCity ? 1 : 0;
    const L = lens.uniforms; L.uCloud.value = Math.max(0, ss(.30, .362, p) * (1 - ss(.375, .45, p))); L.uZ.value = p * 9;
    flashV = Math.max(flash, flashV * .94); flash = 0; U.uFlash.value = flashV;
    tail.m.visible = !inCity;
    if (!inCity) {
      bloom.strength = .42; const d = ss(.13, .345, p), d2 = ss(.2, .36, p), e = ss(0, .16, p), bob = Math.sin(T * .55) * .06;
      const x0 = mix(1.2, .12, port), y0 = mix(-.02, .52, port);
      astro.scale.setScalar(1); astro.position.set(mix(x0, .5, d), y0 + bob + e * .12 - Math.pow(d, 1.5) * (3.6 + y0), -Math.pow(d, 1.6) * 16);
      const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(.12 + Math.sin(T * .4) * .05 + mouse.sy * .2, -.42 + Math.sin(T * .31) * .09 + mouse.sx * .5, .24 + Math.sin(T * .37) * .05));
      const q1 = basis(V(-.42, -.40, -.82), V(-.1, -.9, .4)); astro.quaternion.copy(q0).slerp(q1, ss(.12, .27, p));
      pose('float', 'fly', ss(.13, .27, p), T, 1);
      tail.update(T, 1, mix(1, .7, d));
      cam.fov = mix(33, 46, d2); camP.set(mouse.sx * .35, -mouse.sy * .25 + d * 1.6, mix(5.5, 8.4, port) - d2 * 9.5); camL.set(mix(0, .4, d), mix(0, -4.2, d), mix(0, -16, d));
      const j = ss(.14, .24, p); jets.forEach(m => { m.material.uniforms.uJ.value = j; m.scale.set(1, .3 + j * 1.1, 1); m.position.y = .95 - (.3 + j * 1.1) / 2; });
    } else {
      bloom.strength = .34; const u = Math.min(1, uOf(p)), arr = ss(.835, .885, p), end = ss(.905, .965, p);
      path.getPointAt(u, astro.position); const t = path.getTangentAt(Math.min(.999, u)), pos_ = astro.position, r = Math.hypot(pos_.x, pos_.z);
      const inward = V(-pos_.x, 0, -pos_.z).normalize(), chest = V(0, -1, 0).lerp(inward, ss(300, 150, r)), qf = basis(t, chest), qe = basis(V(.05, 1, 0), V(.25 + mouse.sx * .6, 0, 1));
      const roll = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.sin(T * .8) * .12); astro.quaternion.copy(qf).multiply(roll).slerp(qe, arr);
      astro.scale.setScalar(mix(mix(15, 17, ss(.5, .62, p)), 27, end)); pos_.y += Math.sin(T * .9) * 1.2 * (1 + end) + end * 9;
      if (arr > 0) pos_.x += end * 8;
      pose('fly', 'land', arr, T, 1 + arr * 1.6); if (arr > .5) eR.rotation.x += Math.sin(T * 3.2) * .22 * arr;
      const j = 1 - arr * .55; jets.forEach(m => { m.material.uniforms.uJ.value = j; m.scale.set(1, .3 + j * 1.1, 1); m.position.y = .95 - (.3 + j * 1.1) / 2; });
      trail.update(T, u); U.uReveal.value = p < .6 ? 0 : Math.max(astro.position.y - 25, 150) + ss(.8, .87, p) * 60;
      cam.fov = shot(p, tAt.copy(pos_), t); const pk = port * ss(.9, .965, p); camL.x = mix(camL.x, 0, pk); camP.x = mix(camP.x, -20, pk); camL.y = mix(camL.y, 712, pk);
      cam.fov *= 1 + port * mix(.38, .32, end); camP.x += mouse.sx * 22; camP.y -= mouse.sy * 14;
      if (end > 0) { const a = Math.sin(T * .12) * .05 * end, c = Math.cos(a), s = Math.sin(a), x = camP.x, z = camP.z; camP.x = x * c + z * s; camP.z = z * c - x * s; }
    }
    cam.position.copy(camP); cam.lookAt(camL); cam.near = inCity ? 4 : .1; cam.updateProjectionMatrix(); astro.updateMatrixWorld(true);
    // carry the diamond, then set it on the spire
    const k = astro.scale.x; handW.set(-.05, -.56, .03); eR.localToWorld(handW); const set = inCity ? ss(.905, .945, p) : 0; tmp.set(0, 838, 0); spark.position.copy(handW).lerp(tmp, set); if (set > 0 && set < 1) spark.position.y += Math.sin(set * Math.PI) * 10;
    const sz = mix(k * .062, 7.5, set); spark.scale.set(sz * .8, sz, sz * .8); spark.rotation.y = T * 1.1; glow.position.copy(spark.position); const pulse = 1 + .12 * Math.sin(T * 2.4); glow.scale.setScalar(sz * mix(9, 12, set) * pulse); glow.material.opacity = mix(.75, .9, set);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); comp.render();
  }
  const api = {frame,  setName, resize, lens, setIn: v => lens.uniforms.uIn.value = v, get dpr() { return dpr; }, set dpr(v) { dpr = v; resize(true); }};
  // build every shader and upload every texture now, so nothing stalls mid-scroll
  space.visible = city.visible = true; try { await renderer.compileAsync(scene, cam); } catch {} for (const q of [.5, .62, .4, .3, 0]) { frame(q, 0); await new Promise(f => setTimeout(f)); }
  onReady && onReady(api); return api;
}
