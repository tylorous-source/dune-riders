// Trails: every worm presses a groove with raised edges into a map of the whole land, and the map slowly
// fades, like wind filling the sand in. The ground reads it to shade the grooves, the ripples and the blowing sand.
import * as THREE from 'three';
import { land } from './world.js';
export const SPAN = 256; const N = 40, rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: false });
const P = new Float32Array(N * 18), V = new Float32Array(N * 12), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(V, 2).setUsage(THREE.DynamicDrawUsage));
const flat = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide };
const press = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...flat, blendEquation: THREE.MaxEquation, vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy*${(2 / SPAN).toFixed(8)},0.,1.);}`, fragmentShader: 'varying vec2 u;void main(){float a=abs(u.x);float dip=1.-smoothstep(.3,.66,a);float lip=smoothstep(.45,.74,a)*(1.-smoothstep(.78,1.,a));gl_FragColor=vec4(dip*(.82+.18*sin(u.y*2.6)),lip,0.,1.);}' }));
const wash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...flat, blendEquation: THREE.ReverseSubtractEquation, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(vec3(1./255.),0.);}' }));
press.frustumCulled = wash.frustumCulled = false; const one = new THREE.Scene(), two = new THREE.Scene(), cam = new THREE.Camera(); one.add(wash); two.add(press);
let fade = 0, was = -1; export const look = { map: { value: rt.texture }, t: { value: 0 }, rip: { value: 1 }, blow: { value: 1 }, dig: { value: 1 }, dustc: { value: new THREE.Color() } };
export function drawTrails(R3, worms, dt) {
  let n = 0; for (const w of worms) { const p = w.p, l = w.mark ||= { x: p.x, z: p.z, d: 0 }; const dx = p.x - l.x, dz = p.z - l.z, d = Math.hypot(dx, dz); if (d < .7) continue; const on = w.mode === 'ground' && !w.pierce && l.on && d < 12; l.on = w.mode === 'ground'; if (on && n < N) { const h = w.r * 1.55, ux = dx / d, uz = dz / d, nx = uz * h, nz = -ux * h, ax = l.x - ux * .5, az = l.z - uz * .5, bx = p.x + ux * .5, bz = p.z + uz * .5; P.set([ax + nx, az + nz, 0, ax - nx, az - nz, 0, bx + nx, bz + nz, 0, bx + nx, bz + nz, 0, ax - nx, az - nz, 0, bx - nx, bz - nz, 0], n * 18); const e = l.d + d; V.set([1, l.d, -1, l.d, 1, e, 1, e, -1, l.d, -1, e], n * 12); n++; } l.d += d; l.x = p.x; l.z = p.z; }
  const old = R3.autoClear, sh = R3.shadowMap.autoUpdate; fade += dt; if (!n && fade < .36 && was === land) return; R3.autoClear = false; R3.shadowMap.autoUpdate = false; R3.setRenderTarget(rt); if (was !== land) { was = land; R3.setClearColor(0, 1); R3.clear(); }
  if (fade >= .36) { fade = 0; R3.render(one, cam); } if (n) { geo.setDrawRange(0, n * 6); geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true; R3.render(two, cam); } R3.setRenderTarget(null); R3.autoClear = old; R3.shadowMap.autoUpdate = sh; }
export const wipe = () => { was = -1; };
// Adds the shading above to a ground material
export function groundLook(m) { m.onBeforeCompile = s => { for (const k in look) s.uniforms['g_' + k] = look[k];
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gw;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngw=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 gw;uniform sampler2D g_map;uniform float g_t,g_rip,g_blow,g_dig;uniform vec3 g_dustc;
float gh(vec2 u){vec2 s=texture2D(g_map,u).rg;return s.g*.8-s.r;}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
vec2 gu=gw.xz/${SPAN.toFixed(1)}+.5;vec2 gs=texture2D(g_map,gu).rg;float gd=distance(cameraPosition,gw);
diffuseColor.rgb*=1.-.42*gs.r*g_dig;diffuseColor.rgb=mix(diffuseColor.rgb,g_dustc,gs.g*.6*g_dig);
{vec2 w=vec2(dot(gw.xz,vec2(.93,.37)),dot(gw.xz,vec2(-.37,.93)));float q=w.x*.2-g_t*1.5;float b=sin(q+1.7*sin(w.y*.23+q*.21))*sin(w.y*.19+1.3*sin(q*.33));diffuseColor.rgb=mix(diffuseColor.rgb,g_dustc,g_blow*.55*smoothstep(.35,1.,b));}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float e=1.2/1024.;vec2 g=vec2(gh(gu+vec2(e,0.))-gh(gu-vec2(e,0.)),gh(gu+vec2(0.,e))-gh(gu-vec2(0.,e)))*2.1*g_dig;
float ph=4.1*dot(gw.xz,vec2(.86,.5))+1.7*sin(gw.z*.36+gw.x*.11)+.9*sin(gw.x*.55-gw.z*.24);
g+=vec2(.86,.5)*cos(ph)*.42*g_rip*(1.-smoothstep(22.,75.,gd))*(1.-gs.r)*(.55+.45*sin(gw.x*.07+gw.z*.09));
normal=normalize(normal+(viewMatrix*vec4(-g.x,0.,-g.y,0.)).xyz);}`); }; return m; }
