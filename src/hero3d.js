import { THREE, makeStand, rng } from './models.js';
import { fit } from './assets3d.js';
import { pizzaLayers } from './layers.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  return r;
}
export function warmEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  return env;
}
export function warmLights(scene) {
  const key = new THREE.SpotLight('#ffd6a0', 42, 30, .5, .6, 1.4);
  key.position.set(-3, 7, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.radius = 6;
  const rim = new THREE.PointLight('#ff7a3a', 18, 12, 1.6); rim.position.set(3.5, 2, -2.5);
  const fill = new THREE.HemisphereLight('#ffe9c9', '#2a1408', .7);
  scene.add(key, key.target, rim, fill);
  return { key, rim };
}

// models: { pizza (a scanned margherita), leaves, glass, tomato, garlic } — loaded scans (see assets3d.js)
export function heroScene(canvas, models) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = warmEnv(renderer); scene.environmentIntensity = .6;
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 100);
  const { key } = warmLights(scene);

  const world = new THREE.Group(); scene.add(world);
  const pizzaRig = new THREE.Group(); world.add(pizzaRig);
  const pizza = new THREE.Group(); pizzaRig.add(pizza);
  // the scan, and the same scan split into dough, tomato, mozzarella and basil
  const P = pizzaLayers(models.pizza, 2.3, { inner: .78, outer: 1.04 });
  const layers = P.layers, whole = P.whole;
  const leaves = () => { const l = fit(models.leaves, 1.05, 'xz'); l.position.set(.05, .12, -.05); l.rotation.y = .6; return l; };
  layers[3].add(leaves()); whole.add(leaves());
  [whole, ...layers].forEach((g) => { g.position.y = .02; pizza.add(g); });
  key.target = pizzaRig;

  const stand = makeStand(); stand.position.y = -.05; pizzaRig.add(stand);

  const glass = fit(models.glass, 1.5, 'y'); world.add(glass);

  // floating cherry tomatoes and garlic (real scans)
  const r = rng(77), floaters = [];
  const spots = [[-2.9, 1.9, -1.2], [1.1, 2.3, -2], [-.4, -1.9, -1], [3.3, .9, -2.2], [-.9, 2.6, -2.6], [-3.6, .1, -2.6], [1.6, -1.6, -1.2]];
  spots.forEach(([x, y, z], i) => {
    const o = i % 3 === 1 ? fit(models.garlic, .34, 'max') : fit(models.tomato, i % 2 ? .3 : .36, 'max');
    o.position.set(x, y, z);
    o.userData = { base: new THREE.Vector3(x, y, z), sp: .5 + r() * .6, ph: r() * 6, rot: new THREE.Vector3(r() - .5, r() - .5, r() - .5) };
    o.rotation.set(r() * 6, r() * 6, r() * 6);
    world.add(o); floaters.push(o);
  });

  const state = { p1: 0, p3: 0, spin: 0, phone: false, w: 1, h: 1 };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    state.w = w; state.h = h; state.phone = w <= 980;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();

  const lerp = (a, b, t) => a + (b - a) * t;
  function frame(t) {
    const { p1, phone } = state;
    const dist = phone ? 9.6 : 7.2;
    const elev = lerp(.62, .36, p1);
    camera.position.set(0, Math.sin(elev) * dist + .3, Math.cos(elev) * dist);
    camera.lookAt(0, lerp(.1, .62, p1), 0);

    const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist * camera.aspect;
    if (phone) pizzaRig.position.set(0, lerp(-1.45, -1.2, p1), 0);
    else pizzaRig.position.set(lerp(halfW * .34, 0, p1), lerp(-.25, -.3, p1), 0);
    pizzaRig.scale.setScalar(phone ? lerp(.8, .7, p1) : 1);

    // lift the layers apart, the basil tipping toward the camera
    const split = p1 > .012, gap = p1 * (phone ? .5 : .46);
    whole.visible = !split; layers.forEach((l) => (l.visible = split));
    layers.forEach((l, i) => { l.position.y = .02 + i * gap; l.rotation.y = (i - 1.5) * p1 * .16; l.rotation.x = i === 3 ? p1 * .45 : 0; });
    pizza.rotation.y = state.spin + t * .00008;
    stand.position.y = -.05 - p1 * 4; stand.visible = p1 < .98;

    glass.visible = !phone;
    glass.position.set(halfW * 1.02, lerp(-1.4, -8, p1), -2.2);
    glass.rotation.y = t * .0002;

    floaters.forEach((o, i) => {
      const u = o.userData, k = t * .001 * u.sp + u.ph;
      o.position.set(u.base.x * (1 + p1 * .5), u.base.y + Math.sin(k) * .12 + p1 * (i % 2 ? 3 : -3), u.base.z);
      o.rotation.x += u.rot.x * .006; o.rotation.y += u.rot.y * .008;
      o.visible = !(phone && i > 3);
    });

    renderer.render(scene, camera);
  }

  // screen position of each layer's right edge, for the labels
  function layerAnchors() {
    return layers.map((l) => {
      const wp = new THREE.Vector3(pizzaRig.position.x + 1.08 * pizzaRig.scale.x, pizzaRig.position.y + (l.position.y + .1) * pizzaRig.scale.y, 0);
      wp.project(camera);
      return { x: (wp.x * .5 + .5) * state.w, y: (-wp.y * .5 + .5) * state.h, left: false };
    });
  }

  return { state, frame, resize, layerAnchors, renderer };
}
