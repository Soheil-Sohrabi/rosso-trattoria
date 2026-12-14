import { THREE, makePlate, rng } from './models.js';
import { makeRenderer, warmEnv, warmLights } from './hero3d.js';
import { fit } from './assets3d.js';

// A ring of plates with scanned pizzas; the active one turns to face you, lifts and tilts toward the camera.
// models: array of pizza scenes, props: { tomato, garlic }
export function menuScene(canvas, models, props, onPick) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = warmEnv(renderer); scene.environmentIntensity = .7;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  warmLights(scene);

  const n = models.length, R = 3.1, ring = new THREE.Group(); scene.add(ring);
  const plates = models.map((model, i) => {
    const g = new THREE.Group();
    g.add(makePlate());
    const p = fit(model, 1.42, 'xz'); p.position.y = .055; g.add(p);
    const a = i / n * Math.PI * 2;
    g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    g.userData = { a, i, lift: 0 };
    ring.add(g); return g;
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.6; floor.receiveShadow = true; scene.add(floor);

  // floating tomatoes and garlic, and gold dust
  const r = rng(5), floaters = [];
  [[-3.6, 1.4, 1.2], [3.5, 1.7, 1], [-2.8, -.3, 2.6], [3, -.1, 2.8], [0, 2.4, -1]].forEach(([x, y, z], i) => {
    const o = i % 2 ? fit(props.garlic, .42, 'max') : fit(props.tomato, .4, 'max');
    o.position.set(x, y, z); o.rotation.set(r() * 6, r() * 6, r() * 6);
    o.userData = { y, ph: r() * 6 }; scene.add(o); floaters.push(o);
  });
  const dustGeo = new THREE.BufferGeometry(), N = 160, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (r() - .5) * 12; pos[i * 3 + 1] = r() * 4 - .8; pos[i * 3 + 2] = (r() - .5) * 8; }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#ecd29a', size: .035, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(dust);

  let target = 0, current = 0, w = 1, h = 1, phone = false;
  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return;
    phone = w <= 600;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();
  function setActive(i) {
    const want = -i / n * Math.PI * 2;
    let d = want - target; d = Math.atan2(Math.sin(d), Math.cos(d));
    target += d;
  }
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  function pick(x, y) {
    v2.set(x / w * 2 - 1, -(y / h) * 2 + 1); ray.setFromCamera(v2, camera);
    const hit = ray.intersectObjects(plates, true)[0];
    if (!hit) return;
    let o = hit.object; while (o && o.userData.i === undefined) o = o.parent;
    if (o) onPick(o.userData.i);
  }

  function frame(t, active) {
    current += (target - current) * .07;
    ring.rotation.y = current;
    const dist = phone ? 7.2 : 5.4;
    camera.position.set(0, 1.9, R + dist);
    camera.lookAt(0, .25, R - 1.4);
    plates.forEach((g) => {
      const on = g.userData.i === active;
      g.userData.lift += ((on ? 1 : 0) - g.userData.lift) * .08;
      const L = g.userData.lift;
      g.position.y = L * .55 + Math.sin(t * .001 + g.userData.i) * .03;
      g.rotation.order = 'YXZ'; g.rotation.set(L * .42, -current, 0);
      g.children[1].rotation.y = t * .00015 * L;
      g.scale.setScalar(1 + L * .14);
    });
    floaters.forEach((o, i) => { o.position.y = o.userData.y + Math.sin(t * .0008 + o.userData.ph) * .15; o.rotation.y += .004; o.rotation.x += .002 * (i % 2 ? 1 : -1); });
    dust.rotation.y = t * .00004;
    renderer.render(scene, camera);
  }
  return { frame, resize, setActive, pick };
}
