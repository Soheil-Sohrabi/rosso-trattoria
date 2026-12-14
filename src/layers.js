import { THREE } from './models.js';

// Bake a scanned model into plain meshes in its own space: centred, sitting on y = 0,
// widest side = size. The geometry then carries real positions, which the layer shader reads.
export function bake(src, size) {
  const root = src.clone(true);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root, true), s = new THREE.Vector3(), c = new THREE.Vector3();
  box.getSize(s); box.getCenter(c);
  const k = size / Math.max(s.x, s.z);
  const m = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
  const parts = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone();
    // quantized attributes -> floats, then move into pizza space
    for (const key of Object.keys(g.attributes)) {
      const a = g.attributes[key];
      if (a.normalized || !(a.array instanceof Float32Array)) {
        const f = new Float32Array(a.count * a.itemSize);
        for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j);
        g.setAttribute(key, new THREE.BufferAttribute(f, a.itemSize));
      }
    }
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(m, o.matrixWorld));
    g.computeBoundingSphere(); g.computeBoundingBox();
    parts.push({ geometry: g, map: o.material.map });
  });
  return parts;
}

// Layer modes: 0 dough, 1 tomato sauce, 2 mozzarella, 3 basil, 4 the whole pizza as scanned.
const SHADER = /* glsl */`
uniform float uMode, uCut, uInner, uOuter;
varying vec3 vP;
vec3 hsv(vec3 c){
  vec4 K = vec4(0., -1./3., 2./3., -1.);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6. * d + 1e-6)), d / (q.x + 1e-6), q.x);
}
`;
const FRAG = /* glsl */`
#include <map_fragment>
{
  if (vP.y < uCut) discard;
  vec3 sc = pow(max(diffuseColor.rgb, 0.), vec3(1. / 2.2));
  vec3 h = hsv(sc);
  float lum = dot(sc, vec3(.3, .59, .11));
  float r = length(vP.xz);
  bool inside = r < uInner;
  bool green = h.x > .15 && h.x < .5 && h.y > .15;
  bool red = (h.x < .035 || h.x > .93) && h.y > .55 && h.z > .35;
  bool cheese = !green && !red && h.x < .13 && h.z > .68;
  // the paper disc the pizza was scanned on: pale and outside the crust
  if (r > uOuter || (r > uInner * 1.1 && h.y < .52 && h.z > .28)) discard;
  if (uMode < .5) {
    if (inside) { vec3 d = mix(vec3(.96, .84, .62), sc, .18) * (.62 + lum * .45); diffuseColor.rgb = pow(d, vec3(2.2)); }
  } else if (uMode < 1.5) {
    if (!inside) discard;
    if (r > uInner * .95) discard;
    if (!red) { vec3 d = vec3(.74, .12, .06) * (.5 + lum * .75); diffuseColor.rgb = pow(d, vec3(2.2)); }
  } else if (uMode < 2.5) {
    if (r > uInner * .9 || !cheese) discard;
    vec3 d = mix(sc, vec3(.99, .95, .84), .5) * (.75 + lum * .3); diffuseColor.rgb = pow(d, vec3(2.2));
  } else if (uMode < 3.5) {
    if (!green) discard;
  }
}
`;

export function layerMaterial(map, mode, opts) {
  const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
  mat.userData.u = { uMode: { value: mode }, uCut: { value: opts.cut }, uInner: { value: opts.inner }, uOuter: { value: opts.outer || 9 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, mat.userData.u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SHADER)
      .replace('#include <map_fragment>', FRAG);
  };
  mat.customProgramCacheKey = () => 'pizzaLayer';
  return mat;
}

// Build the four layers (and the intact pizza) from a scanned margherita.
export function pizzaLayers(src, size, opts) {
  const parts = bake(src, size);
  const make = (mode) => {
    const g = new THREE.Group();
    parts.forEach((p) => {
      const mesh = new THREE.Mesh(p.geometry, layerMaterial(p.map, mode, opts));
      mesh.castShadow = true; g.add(mesh);
    });
    return g;
  };
  // the scan is open underneath (it lay on paper), so give the dough a baked underside
  const under = () => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(opts.outer * .86, 96), new THREE.MeshBasicMaterial({ color: '#5a3518', side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.y = opts.base || .03; return m;
  };
  const layers = [0, 1, 2, 3].map(make), whole = make(4);
  layers[0].add(under()); whole.add(under());
  return { layers, whole };
}
