// The real-looking world, for both graphics modes. Surfaces, rocks, ice, wood, stone, worms and clouds were made in Blender (see tex/, shapes.js and shapes-s.js).
// Light uses smaller pictures, lighter shapes and shorter surface sums (LITE). If the files can't be loaded, the simple world stays.
import * as THREE from 'three';
import { look, SPAN } from './trails.js';
// pocket: a phone or tablet. It gets the same world with smaller pictures, a coarser ground and less dust. low: even less, after a phone gave up once
export const gfx = { full: false, pocket: matchMedia('(hover: none) and (pointer: coarse)').matches, low: false, plain: false, get tier() { return gfx.full ? 'full' : 'light'; } }; // plain: only the simple world, after a phone gave up in Light too
export const real = { on: false, tier: '', has: land => !gfx.plain && !!ready[land + key()], hook() { }, man() { } }; // on: the land standing now is the real-looking one
const T = {}, sets = {}, books = {}, ready = {}, key = () => gfx.tier + small(), small = () => gfx.pocket || !gfx.full; const men = {}; let G = null, S = null; const NEED = [['sand', 'rock', 'sky'], ['ice', 'rock', 'sky'], ['ash', 'rock', 'sky'], ['sand', 'rock', 'sky']];
const loader = new THREE.TextureLoader(), pics = {}, pic = (n, id) => new Promise((ok, no) => loader.load(new URL('../tex/' + S.PICS[id], import.meta.url).href, t => { if (n === 'sky') { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; } else { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = gfx.pocket ? 2 : 4; } pics[id] = t; ok(); }, undefined, no));
const asked = {}, idOf = n => small() && n !== 'sky' ? n + '-s' : n, want = n => { const id = idOf(n); return asked[id] ||= pic(n, id).catch(e => { delete asked[id]; throw e; }); };
// Hands every surface the pictures, and every builder the shapes, of the mode that is chosen now
const lively = new Set(), live = m => { lively.add(m); lite(m); return m; }, lite = m => { const on = !gfx.full; if (!!m.defines?.LITE === on) return; m.defines = { ...m.defines }; if (on) m.defines.LITE = 1; else delete m.defines.LITE; m.needsUpdate = true; };
export function settle() { G = sets[gfx.tier]; real.tier = key(); for (const n in T) { const t = pics[idOf(n)]; if (t) T[n].value = t; } lively.forEach(lite); }
export const stale = () => real.tier !== key();
for (const n of ['sand', 'rock', 'ice', 'ash', 'cloth']) for (const k of ['-n', '-c']) T[n + k] = { value: null }; T.sky = { value: null };
export async function loadReal(land) { const tier = gfx.tier, k = land + key(); const B = books[tier] ||= await (tier === 'full' ? import('./shapes.js') : import('./shapes-s.js')); S = B; men[tier] ||= (tier === 'full' ? import('./rider.js') : import('./rider-s.js')).then(D => real.man(D, tier)).catch(() => { delete men[tier]; }); await Promise.all([men[tier], want('cloth-n'), want('cloth-c')].concat(NEED[land].flatMap(n => n === 'sky' ? [want(n)] : [want(n + '-n'), want(n + '-c')]))); sets[tier] ||= unpack(B); ready[k] = true; }
function unpack(S) { const G = {}, raw = atob(S.DATA), b = new Uint8Array(raw.length); for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i); let o = 0; for (const [n, [v, f, size]] of Object.entries(S.SHAPES)) {
    const q = new Int16Array(b.buffer, o, v * 3), P = new Float32Array(v * 3), N = new Int8Array(b.buffer.slice(o + v * 6, o + v * 9)), C = new Uint8Array(v * 3); for (let i = 0; i < v * 3; i++) P[i] = q[i] / 32767 * size; for (let i = 0; i < v; i++) C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = b[o + v * 9 + i]; o += v * 10; o += o % 2;
    const g = G[n] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.buffer.slice(o, o + f * 2)), 1)); o += f * 2; }
  const P = [], N = [], C = []; for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .04 + i * .012, l = .5 + (i * 37 % 10) * .05, t = .25 + (i * 53 % 10) * .06, x = Math.sin(a), z = Math.cos(a), w = .022; P.push(x * r + z * w, 0, z * r - x * w, x * r - z * w, 0, z * r + x * w, x * (r + l * t), l, z * (r + l * t)); for (const k of [.35, .35, 1]) { N.push(x * .4, .9, z * .4); C.push(k, k, k); } }
  const g = G.tuft = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return G; }
export const shape = n => G[n], picture = n => T[n];
/* light through haze: thicker and warmer towards the sun */
export const air = { sun: { value: new THREE.Vector3() }, glow: { value: new THREE.Color() }, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, far: { value: 190 } };
const HAZE = `uniform vec3 a_sun,a_glow,a_top,a_mid,a_low;uniform float a_far;
vec3 hazeAt(vec3 v,vec3 c){float s=max(dot(v,a_sun),0.);return mix(c,a_glow,.55*pow(s,7.)+.12*s);}
vec3 skyAt(vec3 v){float h=max(v.y,0.);vec3 c=mix(a_low,a_mid,1.-exp(-h*6.));return mix(c,a_top,smoothstep(.12,.85,h));}`;
const FOG = `float fd=distance(cameraPosition,gw);float ff=1.-exp(-pow(fd/a_far,1.6));gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeAt(normalize(gw-cameraPosition),fogColor),ff);`;
const uni = (s, tex) => { for (const k in air) s.uniforms['a_' + k] = air[k]; for (const k in look) s.uniforms['g_' + k] = look[k]; for (const k in tex) s.uniforms[k] = T[tex[k]]; };
/* the ground */
export function groundReal(land) { const kind = NEED[land][0], m = new THREE.MeshLambertMaterial({ vertexColors: true }); live(m); m.defines = { ...m.defines, ['K_' + kind.toUpperCase()]: 1 }; m.customProgramCacheKey = () => 'ground-' + kind; m.onBeforeCompile = s => { uni(s, { tn: kind + '-n', tc: kind + '-c', rn: 'rock-n', rc: 'rock-c' });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gw,gn;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngw=position;gn=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 gw,gn;uniform sampler2D g_map,tn,tc,rn,rc;uniform float g_t,g_rip,g_blow,g_dig;uniform vec3 g_dustc;${HAZE}
float gh(vec2 u){vec2 s=texture2D(g_map,u).rg;return s.g*.8-s.r;}
vec2 turn(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
vec2 slope(sampler2D t,vec2 u,float a){return turn(texture2D(t,u).rg*2.-1.,-a);}
vec2 G;float wet,snow;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
vec2 gu=gw.xz/${SPAN.toFixed(1)}+.5;vec2 gs=texture2D(g_map,gu).rg*g_dig;float gd=distance(cameraPosition,gw);
vec2 big=texture2D(rc,gw.xz/173.).rb;
#ifdef LITE
vec2 mid2=big.yx;
#else
vec2 mid2=texture2D(rc,turn(gw.xz,1.1)/41.).rb;
#endif
wet=0.;snow=0.;vec3 near;
#ifdef K_SAND
float wob=.25*sin(gw.x*.021+gw.z*.013);vec2 p1=turn(gw.xz,.5+wob*0.),p2=turn(gw.xz,.86);
vec3 c1=texture2D(tc,p1/6.).rgb;
#ifdef LITE
vec3 c2=vec3(.5,.9,.5);
#else
vec3 c2=texture2D(tc,p2/47.).rgb;
#endif
float calm=1.-gs.r;float rp=smoothstep(.42,.95,big.x+.4*mid2.x)*calm*(1.-.65*smoothstep(25.,130.,gd))*(1.-.6*smoothstep(.93,.75,normalize(gn).y));
G=slope(tn,p1/6.,.5)*(.12+.62*rp);
#ifndef LITE
G+=slope(tn,p2/47.,.86)*.16*calm+slope(rn,turn(gw.xz,2.)/7.,2.)*.07;
#endif
diffuseColor.rgb*=mix(1.,.72+.5*c1.r,.35+.5*rp)*mix(1.,c1.g,.7*rp)*(.86+.28*c2.r)*(.84+.32*big.x);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.74,.66),smoothstep(.55,.9,mid2.x)*.45);
#endif
#ifdef K_ICE
vec2 p1=turn(gw.xz,.4);vec3 c1=texture2D(tc,p1/23.).rgb;
#ifdef LITE
vec3 c2=c1.bgr*.5;
#else
vec3 c2=texture2D(tc,turn(gw.xz,1.9)/67.).rgb;
#endif
float up=normalize(gn).y;
snow=clamp(smoothstep(.45,.8,c1.b*.75+big.x*.75)+smoothstep(.97,.86,up)*.75+c2.b*.35,0.,1.)*(1.-.75*gs.r);
vec3 vd=normalize(cameraPosition-gw);vec2 deep=p1-turn(vd.xz/max(vd.y,.25),.4)*1.1;float under=texture2D(tc,deep/23.+.31).r;
vec3 ice=diffuseColor.rgb*(.55+.6*big.x);ice=mix(ice,vec3(.62,.8,.88),under*.35);ice=mix(ice,vec3(.86,.94,.97),c1.r*.85);ice=mix(ice,vec3(.7,.84,.9),c2.r*.4);
diffuseColor.rgb=mix(ice,vec3(.86,.9,.94)*(.8+.25*mid2.x)*mix(1.,c1.g,.6),snow);G=slope(tn,p1/23.,.4)*(.3+.7*snow);wet=1.-snow;
#endif
#ifdef K_ASH
vec2 p1=turn(gw.xz,.7);vec3 c1=texture2D(tc,p1/11.).rgb;G=slope(tn,p1/11.,.7)*.6*(1.-.7*gs.r);
#ifdef LITE
vec3 c2=vec3(.5);
#else
vec3 c2=texture2D(tc,turn(gw.xz,2.1)/37.).rgb;G+=slope(tn,turn(gw.xz,2.1)/37.,2.1)*.35;
#endif
G*=(1.-.5*smoothstep(30.,120.,gd));
diffuseColor.rgb*=(.55+.75*c1.r)*c1.g*(.7+.5*c2.r)*(.75+.5*big.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.19,.185),smoothstep(.5,.95,mid2.x)*.4);
#endif
#ifndef K_SAND
{float st=smoothstep(.86,.66,normalize(gn).y);vec2 q=vec2(atan(gw.x,gw.z)*4.,gw.y/34.);
#ifdef LITE
vec3 r=texture2D(rc,q*1.7).rgb;
#else
vec3 r=texture2D(rc,q).rgb*.6+texture2D(rc,q*3.1).rgb*.4;
#endif
#ifdef K_ICE
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.62,.76)*(.6+.7*r.r)*r.g,st*.85);wet*=1.-st*.5;
#else
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.11,.11)*(.4+1.1*r.r)*r.g,st);
#endif
#ifdef LITE
G=mix(G,slope(rn,q*1.7,0.)*.7,st);}
#else
G=mix(G,slope(rn,q*3.1,0.)*.5+slope(rn,q,0.)*.4,st);}
#endif
#endif
diffuseColor.rgb*=1.-.36*gs.r;diffuseColor.rgb=mix(diffuseColor.rgb,g_dustc,gs.g*.35);
{vec2 w=vec2(dot(gw.xz,vec2(.93,.37)),dot(gw.xz,vec2(-.37,.93)));float q=w.x*.2-g_t*1.7;float b=sin(q+1.7*sin(w.y*.23+q*.21))*sin(w.y*.19+1.3*sin(q*.33));
#ifdef LITE
float wisp=.55+.3*mid2.x;
#else
float wisp=texture2D(rc,vec2(w.x*.02-g_t*.09,w.y*.11)).b;
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,g_dustc,g_blow*.5*smoothstep(.1,1.,b)*smoothstep(.35,.8,wisp));}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float e=1.2/1024.;
#ifdef LITE
float h0=gh(gu);vec2 g=vec2(gh(gu+vec2(e,0.))-h0,gh(gu+vec2(0.,e))-h0)*4.2*g_dig;
#else
vec2 g=vec2(gh(gu+vec2(e,0.))-gh(gu-vec2(e,0.)),gh(gu+vec2(0.,e))-gh(gu-vec2(0.,e)))*2.1*g_dig;
#endif
normal=normalize(normal+(viewMatrix*vec4(G.x-g.x,0.,G.y-g.y,0.)).xyz);}`)
    .replace('#include <opaque_fragment>', `{vec3 v=normalize(gw-cameraPosition);vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz);float lit=clamp(dot(outgoingLight,vec3(.6))/max(dot(diffuseColor.rgb,vec3(.6)),.02),0.,1.);
#ifdef K_ICE
float fr=.04+.75*pow(1.-max(dot(-v,n),0.),4.);vec3 rf=reflect(v,n);outgoingLight=mix(outgoingLight,skyAt(rf),fr*wet)+a_glow*wet*lit*(4.*pow(max(dot(rf,a_sun),0.),420.)+.35*pow(max(dot(rf,a_sun),0.),24.));
#else
vec3 rf=reflect(v,n);outgoingLight+=a_glow*diffuseColor.rgb*lit*.5*pow(max(dot(rf,a_sun),0.),5.);
#endif
}
#include <opaque_fragment>`).replace('#include <fog_fragment>', FOG); }; return m; }
/* rocks, ice, wood, stone and leaves of grass */
const KIND = { rock: ['rock', [.2, .2, .2], 1, .75], block: ['rock', [.13, .13, .13], .8, .45], bone: ['rock', [.55, .55, .55], .5, .25], rib: ['rock', [.17, .17, .17], .3, .35], wood: ['rock', [1.1, 1.1, .09], .9, .3], deck: ['rock', [.9, .9, .07], .35, .05], bark: ['rock', [1.2, .14, 1.2], .9, 0], cloth: ['rock', [.5, .06, .5], .35, 0], ice: ['ice', [.11, .11, .11], .55, .5], lavarock: ['rock', [.23, .23, .23], 1, .22], far: ['rock', [.022, .022, .022], .9, .35], grass: ['rock', [.3, .3, .3], 0, 0] }, mats = {};
function stoneReal(kind) { if (mats[kind]) return mats[kind]; const [tex, sc, bump, dust] = KIND[kind], m = mats[kind] = new THREE.MeshLambertMaterial({ vertexColors: true, side: kind === 'cloth' || kind === 'grass' ? THREE.DoubleSide : THREE.FrontSide }); live(m); if (kind === 'ice') m.defines = { ...m.defines, ICE: 1 }; m.customProgramCacheKey = () => 'stone-' + (kind === 'ice'); m.onBeforeCompile = s => { uni(s, { tn: tex + '-n', tc: tex + '-c' }); s.uniforms.sc = { value: new THREE.Vector3(...sc) }; s.uniforms.k = { value: new THREE.Vector2(bump, dust) };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gw,gp,go,gn;').replace('#include <begin_vertex>', `#include <begin_vertex>
{mat3 q=mat3(instanceMatrix);vec3 z=vec3(length(q[0]),length(q[1]),length(q[2]));gp=position*z+instanceMatrix[3].xyz*.37;go=normal;gn=normalize(q*(normal/(z*z)));gw=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;}`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 gw,gp,go,gn;uniform sampler2D tn,tc;uniform vec3 sc,g_dustc;uniform vec2 k;${HAZE}
vec3 bump;`).replace('#include <color_fragment>', `#include <color_fragment>
{vec3 p=gp*sc;
#ifdef LITE
vec3 w=abs(go);w=w.x>w.y&&w.x>w.z?vec3(1.,0.,0.):w.y>w.z?vec3(0.,1.,0.):vec3(0.,0.,1.);vec3 px=dFdx(p),py=dFdy(p);vec2 u=w.x>.5?p.zy:w.y>.5?p.xz:p.xy,ux=w.x>.5?px.zy:w.y>.5?px.xz:px.xy,uy=w.x>.5?py.zy:w.y>.5?py.xz:py.xy;vec3 c=textureGrad(tc,u,ux,uy).rgb;vec2 nx=textureGrad(tn,u,ux,uy).rg*2.-1.,ny=nx,nz=nx;
#else
vec3 w=pow(abs(go),vec3(4.));w/=w.x+w.y+w.z;vec3 c=texture2D(tc,p.zy).rgb*w.x+texture2D(tc,p.xz).rgb*w.y+texture2D(tc,p.xy).rgb*w.z;vec2 nx=texture2D(tn,p.zy).rg*2.-1.,ny=texture2D(tn,p.xz).rg*2.-1.,nz=texture2D(tn,p.xy).rg*2.-1.;
#endif
bump=(vec3(0.,nx.y,nx.x)*w.x+vec3(ny.x,0.,ny.y)*w.y+vec3(nz.x,nz.y,0.)*w.z)*k.x;float up=normalize(gn).y;
#ifdef ICE
diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.25*c.g),vec3(.8,.92,.97),c.r*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.95),smoothstep(.45,.85,up+c.b*.25)*.8);
#else
float a=vColor.r;diffuseColor.rgb*=mix(1.,(.5+.85*c.r)*c.g,min(1.,k.x*1.6));diffuseColor.rgb=mix(diffuseColor.rgb,g_dustc*.92,k.y*smoothstep(.5,.92,up+(c.b-.5)*.5));
#endif
}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=normalize(normal+(viewMatrix*vec4(bump,0.)).xyz*faceDirection);`)
    .replace('#include <opaque_fragment>', `
#ifdef ICE
{vec3 v=normalize(gw-cameraPosition);vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz);float fr=.05+.7*pow(1.-max(dot(-v,n),0.),3.);vec3 rf=reflect(v,n);outgoingLight+=vec3(.05,.2,.27)*(a_mid+a_low)*vColor.r*(.35+.9*pow(max(dot(v,a_sun),0.),3.));outgoingLight=mix(outgoingLight,skyAt(vec3(rf.x,abs(rf.y),rf.z)),fr*.7)+a_glow*2.5*pow(max(dot(rf,a_sun),0.),160.);}
#endif
#include <opaque_fragment>`).replace('#include <fog_fragment>', FOG); }; return m; }
// In Full detail the pearls lie on the sand as heaps of fine spice powder, with a sparkle to find them by
export const SPICE = [0x7c4f30, 0xa8301c, 0x3a6c90, 0x5a8450, 0xc08a34].map(c => new THREE.Color(c));
export function spiceReal(n) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); m.onBeforeCompile = s => { uni(s, { tn: 'rock-n', tc: 'sand-c' });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gw;varying float thick;').replace('#include <begin_vertex>', '#include <begin_vertex>\nthick=color.r;gw=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;').replace('#include <color_vertex>', 'vColor=vec4(1.);\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb*=instanceColor.rgb;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 gw;varying float thick;uniform sampler2D tn,tc;uniform float g_t;${HAZE}
float hs(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}`).replace('#include <color_fragment>', `#include <color_fragment>
{vec3 a=texture2D(tc,gw.xz/1.9).rgb,b=texture2D(tc,gw.zx/7.3+.3).rgb;float gr=a.b*.6+a.r*.4;diffuseColor.rgb*=(.62+.75*gr)*(.8+.4*b.r);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.5,1.35,1.1),smoothstep(.62,.9,a.b)*.6);diffuseColor.a=smoothstep(.12,.62,thick*1.25+(gr-.5)*.9);}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec2 g=(texture2D(tn,gw.xz/2.3).rg*2.-1.)*.35;normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);}`)
      .replace('#include <opaque_fragment>', `{vec3 cell=floor(gw*22.);float k=hs(cell),near=1.-smoothstep(8.,45.,distance(cameraPosition,gw));vec3 v=normalize(cameraPosition-gw);float tw=pow(.5+.5*sin(k*900.+dot(v,vec3(31.,17.,43.))*3.+g_t*1.3),18.);outgoingLight+=diffuseColor.rgb*.16+(diffuseColor.rgb*3.+a_glow*.7)*step(.93,k)*tw*near*smoothstep(.5,.2,length(fract(gw*22.)-.5));}
#include <opaque_fragment>`).replace('#include <fog_fragment>', FOG); }; return ['spice0', 'spice1', 'spice2'].map(k => { const o = new THREE.InstancedMesh(G[k], m, n); o.receiveShadow = true; o.frustumCulled = false; o.renderOrder = 1; o.setColorAt(0, SPICE[0]); return o; }); }
// Cloth, leather and skin: a weave with creases on the clothes, sand dust towards the feet
export function clothReal(flat) { const m = new THREE.MeshLambertMaterial({ vertexColors: !flat, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'cloth' + !!flat; m.onBeforeCompile = s => { uni(s, { tn: 'cloth-n', tc: 'cloth-c' }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 bp,bn,gw;varying float fe;${flat ? '' : 'attribute float feel;'}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${flat ? 'bp=vec3(uv*vec2(.7,2.4),0.);bn=vec3(0.,0.,1.);fe=1.;' : 'bp=position;bn=normal;fe=feel;'}`).replace('#include <project_vertex>', '#include <project_vertex>\ngw=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 bp,bn,gw;varying float fe;uniform sampler2D tn,tc;uniform vec3 g_dustc;float ch;${HAZE}`).replace('#include <color_fragment>', `#include <color_fragment>
{vec3 w=pow(abs(bn),vec3(3.));w/=w.x+w.y+w.z;vec3 p=bp*${flat ? '2.4' : '4.4'};vec3 a=texture2D(tc,p.zy).rgb*w.x+texture2D(tc,p.xz).rgb*w.y+texture2D(tc,p.xy).rgb*w.z;ch=texture2D(tn,p.zy).b*w.x+texture2D(tn,p.xz).b*w.y+texture2D(tn,p.xy).b*w.z;diffuseColor.rgb*=mix(1.,(.84+.3*a.r)*mix(1.,a.g,.6),fe);diffuseColor.rgb=mix(diffuseColor.rgb,g_dustc*.8,fe*(${flat ? '.12' : 'smoothstep(.75,.0,bp.y)*.5+.1'})*smoothstep(.0,.9,a.r+.2*a.b));}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 q=-vViewPosition,sx=dFdx(q),sy=dFdy(q);float hx=dFdx(ch),hy=dFdy(ch);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2);normal=normalize(abs(dt)*normal-g*${flat ? '.014' : '.006'}*fe);}`)
      .replace('#include <opaque_fragment>', `{vec3 v=normalize(cameraPosition-gw),n=normalize((vec4(normal,0.)*viewMatrix).xyz);outgoingLight+=diffuseColor.rgb*a_mid*.5*pow(1.-max(dot(v,n),0.),3.);${flat ? '' : 'float sk=1.-smoothstep(.0,.2,fe);outgoingLight+=a_glow*sk*(.05*pow(max(dot(reflect(-v,n),a_sun),0.),14.)+.35*pow(max(dot(reflect(-v,n),a_sun),0.),220.)*step(.6,dot(diffuseColor.rgb,vec3(1.))));'}}
#include <opaque_fragment>`).replace('#include <fog_fragment>', FOG); }; return m; }
// The sparkle: a small star over each heap that winks now and then
export const glintReal = () => [new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: look.t }, vertexShader: 'varying vec2 u;varying vec3 c;varying float a;uniform float t;void main(){u=position.xy*2.;c=instanceColor;float s=instanceMatrix[0][0];vec3 p=instanceMatrix[3].xyz;float k=fract(sin(dot(floor(p.xz),vec2(12.9898,78.233)))*43758.5);a=pow(.5+.5*sin(t*2.2+k*40.),10.)*.9+.1;vec4 m=modelViewMatrix*vec4(p+vec3(sin(k*50.),0.,cos(k*50.))*s*.3,1.);a*=1.-smoothstep(70.,150.,-m.z);m.xy+=position.xy*s*(.6+.5*a)*(1.+max(0.,-m.z-14.)*.03);gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 u;varying vec3 c;varying float a;void main(){vec2 q=abs(u);float r=length(u);if(r>1.)discard;float s=exp(-r*r*46.)+.75*exp(-q.x*30.)*exp(-q.y*5.)+.75*exp(-q.y*30.)*exp(-q.x*5.);gl_FragColor=vec4(mix(c*2.,vec3(1.,.93,.8),.6),s*a*(1.-r));\n#include <colorspace_fragment>\n}` })];
let set = {}; const c0 = new THREE.Color(), O = new THREE.Object3D(); O.rotation.order = 'YXZ';
// Stand a shape somewhere: name, surface, place, turn, size, colour, lean
export function stand(name, kind, x, y, z, yaw = 0, s = 1, tint = 0xffffff, lean = [0, 0]) { const quiet = kind === 'far' || kind === 'grass' || name.startsWith('pebble'); (set[`${name}|${kind}|${quiet ? '' : (x > 0) + '' + (z > 0)}`] ||= []).push([x, y, z, yaw, s, tint, lean]); }
export function build(ground, far) { for (const id in set) { const [name, kind] = id.split('|'), L = set[id], m = new THREE.InstancedMesh(G[name], stoneReal(kind), L.length); L.forEach(([x, y, z, yaw, s, tint, lean], i) => { O.position.set(x, y, z); O.rotation.set(lean[0], yaw, lean[1]); Array.isArray(s) ? O.scale.set(...s) : O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, c0.set(tint)); }); m.receiveShadow = kind !== 'far'; m.castShadow = kind !== 'far' && kind !== 'grass' && !/pebble|steps|bay/.test(name); m.userData.keep = true; if (kind === 'far') m.frustumCulled = false; (kind === 'far' ? far : ground).add(m); } set = {}; }
// The same place always gives the same number, without touching the dice that both sides of an online battle share
export const at = (x, z, k = 0) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
/* the sky */
export const skyPic = () => T.sky.value, rockPic = () => T['rock-c'].value, skyLite = m => live(m);
export const SKY = `varying vec3 d;uniform vec3 top,mid,low,sun,fogc,beam;uniform float t,night,aur,cloud,soot;uniform sampler2D clouds;
float hs2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs2(i),hs2(i+vec2(1.,0.)),f.x),mix(hs2(i+vec2(0.,1.)),hs2(i+1.),f.x),f.y);}

#if defined(LITE)
#define OCT 2
#else
#define OCT ${gfx.pocket ? 3 : 5}
#endif
float fb(vec2 p){float r=0.,a=.5;for(int i=0;i<OCT;i++){r+=vn(p)*a;p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return r;}
void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(low,mid,1.-exp(-h*6.));c=mix(c,top,smoothstep(.12,.85,h));float s=max(dot(n,sun),0.);
vec2 q=n.xz/(h+.16);float ci=0.;
#ifndef LITE
ci=fb(vec2(q.x*.55+t*.004,q.y*2.1)+fb(q*.7)*1.3);ci=smoothstep(.5,.95,ci)*smoothstep(.02,.25,h)*.5*(1.-.7*night);
#endif
vec3 sp=n*150.;float st=fract(sin(dot(floor(sp),vec3(12.9898,78.233,37.719)))*43758.5453);c+=night*smoothstep(.05,.3,h)*step(.988,st)*smoothstep(.45,.05,length(fract(sp)-.5))*(.5+.5*sin(t*1.5+st*900.))*vec3(.8,.9,1.)*(st*90.-88.7);c+=night*vec3(.05,.06,.1)*fb(vec2(n.x*3.+n.y*2.,n.z*6.))*smoothstep(.55,.05,abs(n.x*.6+n.z*.5-n.y*.55));
c=mix(c,mix(mid,beam,.55)*1.15+beam*.5*pow(s,12.),ci*(1.-soot));
c+=beam*(1.-.85*night)*(.12*pow(s,5.)+.3*pow(s,32.)+1.1*pow(s,420.));c+=beam*mix(24.,2.4,night)*smoothstep(mix(.99965,.9994,night),mix(.99985,.99955,night),s);
if(aur>0.){float a=atan(n.x,n.z);float f=0.;for(int i=0;i<3;i++){float k=float(i);float y=.16+k*.13+.06*sin(a*3.+t*.1+k*2.)+.03*sin(a*7.-t*.15+k)+.03*vn(vec2(a*9.,t*.2+k));f+=smoothstep(.0,.03,h-y)*exp(-max(h-y,0.)*9.)*(.25+.75*vn(vec2(a*46.+k*9.,t*.35)))*vn(vec2(a*4.+k*5.,t*.08));}c+=aur*f*mix(vec3(.05,.55,.3),vec3(.3,.12,.5),smoothstep(.25,.6,h));}
vec4 k=texture2D(clouds,vec2(atan(n.x,n.z)/6.28318+t*.00035,asin(clamp(h,0.,1.))/1.570796));float ka=smoothstep(.02,.75,k.r)*cloud;vec3 kc=mix(mix(mid,top,.35)*.8+low*.12,beam*.95+mid*.12,k.g)+beam*pow(s,9.)*(1.-k.r)*.9;kc=mix(kc,vec3(.05,.035,.03)+low*.25*(1.-k.g),soot);c=mix(c,kc,ka);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
{float g=.55*pow(s,7.)+.12*s;vec4 b=linearToOutputTexel(vec4(beam,1.));gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogc,b.rgb,g),exp(-max(n.y,0.)*16.)*.92);}
}`;
