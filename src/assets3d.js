import { THREE } from './models.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const cache = new Map();

// Load a GLB once; every call returns the same promise.
export function loadGLB(url) {
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url).then((g) => g.scene));
  return cache.get(url);
}

// Centre a scanned model on the origin, sit it on y = 0 and scale it:
// by 'xz' (widest footprint), 'y' (height) or 'max' (largest side).
export function fit(src, size, by = 'xz') {
  const obj = new THREE.Group(); obj.add(src.clone(true));
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj, true), s = new THREE.Vector3(), c = new THREE.Vector3();
  box.getSize(s); box.getCenter(c);
  const ref = by === 'xz' ? Math.max(s.x, s.z) : by === 'y' ? s.y : Math.max(s.x, s.y, s.z);
  const k = size / ref;
  obj.position.set(-c.x, -box.min.y, -c.z);
  const wrap = new THREE.Group(); wrap.add(obj); wrap.scale.setScalar(k);
  obj.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((mt) => { if ('envMapIntensity' in mt) mt.envMapIntensity = 1; });
  });
  return wrap;
}

// Cut a round model into n wedges with clipping planes. Each wedge is its own group,
// so it can be moved; call update() after moving them to keep the cuts in place.
export function sliceModel(model, n) {
  const slices = [];
  for (let k = 0; k < n; k++) {
    const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2;
    const local = [
      new THREE.Plane(new THREE.Vector3(-Math.sin(a0), 0, Math.cos(a0)), 0),
      new THREE.Plane(new THREE.Vector3(Math.sin(a1), 0, -Math.cos(a1)), 0),
    ];
    const world = local.map((p) => p.clone());
    const g = new THREE.Group();
    const part = model.clone(true);
    part.traverse((m) => {
      if (!m.isMesh) return;
      m.material = m.material.clone();
      m.material.clippingPlanes = world;
      m.material.clipShadows = true;
      m.material.side = THREE.DoubleSide;
    });
    g.add(part);
    const mid = (a0 + a1) / 2;
    g.userData = { local, world, dir: new THREE.Vector3(Math.cos(mid), 0, Math.sin(mid)), mid };
    slices.push(g);
  }
  function update() {
    for (const g of slices) {
      g.updateMatrixWorld(true);
      g.userData.local.forEach((p, i) => g.userData.world[i].copy(p).applyMatrix4(g.matrixWorld));
    }
  }
  return { slices, update };
}
