// Low-poly building blocks. Everything is flat-shaded and coloured per vertex,
// then baked into a few big meshes so the graphics card has little to do.
import * as THREE from 'three';
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
export const cone = (r, h, s = 6) => new THREE.ConeGeometry(r, h, s);
export const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
export const dome = (r, w = 10, h = 4) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI / 2);
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const tor = (r, t, a = Math.PI * 2, s = 14) => new THREE.TorusGeometry(r, t, 5, s, a);
export const lathe = (pts, s = 10) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s);

let seed = 7;
export const reseed = s => { seed = s; };
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), Vp = new THREE.Vector3(), Vs = new THREE.Vector3();
const ca = new THREE.Color(), cb = new THREE.Color();
// A part is [geometry, colour or [bottom, top], position, rotation, scale].
export function bake(parts, jitter = .035) {
  let n = 0; const list = [];
  for (const [g0, col, p = [0, 0, 0], r = [0, 0, 0], s = 1] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(), two = Array.isArray(col);
    ca.set(two ? col[0] : col); cb.set(two ? col[1] : col);
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = (g.boundingBox.max.y - y0) || 1;
    const pos = g.attributes.position, c = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i += 3) {
      const j = 1 + (rnd() - .5) * 2 * jitter;
      for (let k = i; k < i + 3; k++) { const t = two ? (pos.getY(k) - y0) / yh : 0; c[k * 3] = lerp(ca.r, cb.r, t) * j; c[k * 3 + 1] = lerp(ca.g, cb.g, t) * j; c[k * 3 + 2] = lerp(ca.b, cb.b, t) * j; }
    }
    Vs.set(...(Array.isArray(s) ? s : [s, s, s]));
    M.compose(Vp.set(...p), Q.setFromEuler(Eu.set(...r)), Vs);
    g.applyMatrix4(M); list.push([pos.array, c]); n += pos.count;
  }
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const [a, c] of list) { P.set(a, o); C.set(c, o); o += a.length; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.computeVertexNormals(); out.computeBoundingSphere(); return out;
}
export const solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
export function mesh(parts, mat = solidMat, shadow = true) { const m = new THREE.Mesh(bake(parts), mat); m.castShadow = m.receiveShadow = shadow; return m; }
