// Procedural 3D models: pizza layers, wine glass, stand, tomatoes, garlic, basil, plates.
// Everything is built in code (no downloads), textured with canvas-painted maps.
import * as THREE from 'three';

const TAU = Math.PI * 2;
export function rng(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const grey = (t) => { const g = t.clone(); g.colorSpace = THREE.NoColorSpace; g.needsUpdate = true; return g; };

/* ---------------- textures ---------------- */
function doughTex() {
  // lathe UVs: u = around, v = along the profile (0 = bottom centre, 1 = top centre)
  return canvas(1024, 512, (g, w, h) => {
    const r = rng(7);
    const grd = g.createLinearGradient(0, h, 0, 0);
    grd.addColorStop(0, '#c99358'); grd.addColorStop(.35, '#d9a865'); grd.addColorStop(.55, '#c47b35');
    grd.addColorStop(.7, '#d7964c'); grd.addColorStop(.85, '#e8c38a'); grd.addColorStop(1, '#f1d7a8');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {         // flour + fine grain
      g.fillStyle = `rgba(${r() < .5 ? '255,240,210' : '120,70,30'},${r() * .18})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
    }
    for (let i = 0; i < 220; i++) {          // leopard char spots on the rim
      const x = r() * w, y = h * (.25 + r() * .3), s = 3 + r() * 14;
      const gg = g.createRadialGradient(x, y, 0, x, y, s);
      gg.addColorStop(0, 'rgba(40,20,8,.9)'); gg.addColorStop(.6, 'rgba(90,45,15,.5)'); gg.addColorStop(1, 'rgba(90,45,15,0)');
      g.fillStyle = gg; g.beginPath(); g.ellipse(x, y, s * 1.4, s, 0, 0, TAU); g.fill();
    }
  });
}
function sauceTex() {
  return canvas(1024, 1024, (g, w) => {
    const r = rng(11);
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, '#a8220f'); grd.addColorStop(.85, '#8a170a'); grd.addColorStop(1, '#5e0d05');
    g.fillStyle = grd; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 1400; i++) {
      const x = r() * w, y = r() * w, s = 2 + r() * 9;
      g.fillStyle = r() < .55 ? `rgba(230,90,50,${.15 + r() * .3})` : `rgba(80,8,2,${.15 + r() * .3})`;
      g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
    }
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(40,90,20,.55)'; g.fillRect(r() * w, r() * w, 3, 2); } // oregano
  });
}
function pepperoniTex(seed) {
  return canvas(256, 256, (g) => {
    const r = rng(seed);
    const grd = g.createRadialGradient(118, 112, 8, 128, 128, 128);
    grd.addColorStop(0, '#c63a26'); grd.addColorStop(.75, '#a4261a'); grd.addColorStop(.92, '#6d150b'); grd.addColorStop(1, '#4a0c05');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(245,200,180,${.35 + r() * .35})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 3 + r() * 5, 2 + r() * 4, r() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(70,8,4,.5)'; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 3, 0, TAU); g.fill(); }
  });
}
function basilTex() {
  return canvas(256, 512, (g, w, h) => {
    g.beginPath(); g.moveTo(w / 2, 8); g.bezierCurveTo(w * 1.02, h * .25, w * .92, h * .78, w / 2, h - 8); g.bezierCurveTo(w * .08, h * .78, -w * .02, h * .25, w / 2, 8);
    const grd = g.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, '#1c5e21'); grd.addColorStop(.5, '#3f9b3c'); grd.addColorStop(1, '#215f24');
    g.fillStyle = grd; g.fill();
    g.strokeStyle = 'rgba(200,245,180,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 20); g.lineTo(w / 2, h - 16); g.stroke();
    g.lineWidth = 2.5;
    for (let i = 1; i < 7; i++) { const y = h * i / 7.5; g.beginPath(); g.moveTo(w / 2, y + 30); g.quadraticCurveTo(w * .68, y + 10, w * .86, y - 18); g.moveTo(w / 2, y + 30); g.quadraticCurveTo(w * .32, y + 10, w * .14, y - 18); g.stroke(); }
  });
}

/* ---------------- materials (shared) ---------------- */
let M;
function mats() {
  if (M) return M;
  const dough = doughTex(), sauce = sauceTex(), basil = basilTex();
  M = {
    dough: new THREE.MeshStandardMaterial({ map: dough, bumpMap: grey(dough), bumpScale: 2.5, roughness: .82 }),
    sauce: new THREE.MeshPhysicalMaterial({ map: sauce, bumpMap: grey(sauce), bumpScale: 1.5, roughness: .55, clearcoat: .25, clearcoatRoughness: .5 }),
    sauceSide: new THREE.MeshStandardMaterial({ color: '#8f1a0c', roughness: .5 }),
    pep: [1, 2, 3].map((s) => { const t = pepperoniTex(s * 31); return new THREE.MeshPhysicalMaterial({ map: t, bumpMap: grey(t), bumpScale: 2, roughness: .42, clearcoat: .6, clearcoatRoughness: .3, side: THREE.DoubleSide }); }),
    pepSide: new THREE.MeshStandardMaterial({ color: '#5a0f07', roughness: .6 }),
    basil: new THREE.MeshStandardMaterial({ map: basil, alphaTest: .5, side: THREE.DoubleSide, roughness: .45, bumpMap: grey(basil), bumpScale: 1 }),
    tomato: new THREE.MeshPhysicalMaterial({ color: '#d0261a', roughness: .22, clearcoat: 1, clearcoatRoughness: .1, sheen: .3, sheenColor: '#ff8a6a' }),
    stalk: new THREE.MeshStandardMaterial({ color: '#2f6b22', roughness: .6 }),
    garlic: new THREE.MeshPhysicalMaterial({ color: '#f3ead8', roughness: .55, sheen: .8, sheenColor: '#fff6e6', clearcoat: .2 }),
    garlicStem: new THREE.MeshStandardMaterial({ color: '#b89a6e', roughness: .8 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#fff8ee', metalness: 0, roughness: .02, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.2, clearcoat: 1, specularIntensity: 1 }),
    wine: new THREE.MeshPhysicalMaterial({ color: '#5c0614', roughness: .06, clearcoat: 1, clearcoatRoughness: .05, sheen: .5, sheenColor: '#ff3050' }),
    marble: new THREE.MeshPhysicalMaterial({ color: '#1d1612', roughness: .28, metalness: .1, clearcoat: .7, clearcoatRoughness: .25 }),
    gold: new THREE.MeshStandardMaterial({ color: '#c9a35c', metalness: 1, roughness: .28 }),
    plate: new THREE.MeshPhysicalMaterial({ color: '#f6f2ea', roughness: .18, clearcoat: 1, clearcoatRoughness: .08 }),
  };
  return M;
}

/* ---------------- pizza (5 layers, radius 1) ---------------- */
export function makePizza(cheeseImg) {
  const m = mats(), layers = [];

  // 1. dough with a puffy cornicione
  const prof = [[0, 0], [.86, 0], [.95, .015], [1, .06], [.995, .12], [.965, .165], [.92, .18], [.875, .155], [.85, .1], [.83, .06], [0, .055]].map(([x, y]) => new THREE.Vector2(x, y));
  const dGeo = new THREE.LatheGeometry(prof, 128);
  { // lumpy rim
    const p = dGeo.attributes.position, r = rng(5), bumps = Array.from({ length: 9 }, () => [r() * TAU, .3 + r() * .7]);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i), rad = Math.hypot(x, z);
      if (rad < .82) continue;
      const a = Math.atan2(z, x);
      let k = 0; for (const [b, s] of bumps) k += s * Math.exp(-Math.pow(Math.atan2(Math.sin(a - b), Math.cos(a - b)) * 4, 2));
      const lift = 1 + .22 * k * Math.min(1, y / .1);
      p.setY(i, y * (y > .02 ? lift : 1));
      const out = 1 + .012 * k; p.setX(i, x * out); p.setZ(i, z * out);
    }
    dGeo.computeVertexNormals();
  }
  const dough = new THREE.Mesh(dGeo, m.dough); dough.castShadow = dough.receiveShadow = true;
  layers.push(group(dough));

  // 2. sauce: a thin uneven pool
  const sGeo = new THREE.CylinderGeometry(.85, .86, .025, 128, 1);
  const sauce = new THREE.Mesh(sGeo, [m.sauceSide, m.sauce, m.sauce]);
  uvTopDisc(sGeo); sauce.position.y = .07; sauce.castShadow = sauce.receiveShadow = true;
  layers.push(group(sauce));

  // 3. cheese: the photographed melted top, on a lumpy disc
  const tex = new THREE.Texture(cheeseImg); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
  const cGeo = new THREE.RingGeometry(0, .845, 128, 36);
  { const p = cGeo.attributes.position, uv = cGeo.attributes.uv, r = rng(9), blobs = Array.from({ length: 40 }, () => [(r() - .5) * 1.6, (r() - .5) * 1.6, .1 + r() * .18]);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), rad = Math.hypot(x, y);
      let h = 0; for (const [bx, by, s] of blobs) h += Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (s * s)) * .018;
      p.setZ(i, (Math.min(h, .022) + .01) * Math.min(1, (.845 - rad) / .06 + .15));
      uv.setXY(i, .5 + x / .845 * .425, .5 + y / .845 * .425);       // crop the photo inside its crust
    }
    cGeo.computeVertexNormals(); }
  const cheese = new THREE.Mesh(cGeo, new THREE.MeshPhysicalMaterial({ map: tex, bumpMap: grey(tex), bumpScale: 3, roughness: .42, clearcoat: .35, clearcoatRoughness: .35, sheen: .4, sheenColor: '#fff1c8' }));
  cheese.rotation.x = -Math.PI / 2; cheese.position.y = .085; cheese.castShadow = cheese.receiveShadow = true;
  layers.push(group(cheese));

  // 4. pepperoni: cupped slices
  const pepG = new THREE.Group(), pr = rng(21), pts = [];
  while (pts.length < 13) {
    const a = pr() * TAU, d = Math.sqrt(pr()) * .66, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (pts.every(([u, v]) => Math.hypot(u - x, v - z) > .27)) pts.push([x, z]);
  }
  const cup = new THREE.LatheGeometry([[0, 0], [.08, .004], [.125, .016], [.135, .03], [.128, .034], [.08, .02], [0, .014]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
  { // map top view onto the slice (planar UVs)
    const p = cup.attributes.position, uv = cup.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / .27, .5 + p.getZ(i) / .27);
  }
  pts.forEach(([x, z], i) => {
    const s = new THREE.Mesh(cup, m.pep[i % 3]); s.position.set(x, .128, z);
    s.rotation.set((pr() - .5) * .12, pr() * TAU, (pr() - .5) * .12); s.scale.setScalar(.92 + pr() * .18);
    s.castShadow = s.receiveShadow = true; pepG.add(s);
  });
  layers.push(pepG);

  // 5. basil leaves
  const bG = new THREE.Group(), br = rng(33);
  for (let i = 0; i < 7; i++) {
    const leaf = makeLeaf(.2 + br() * .06);
    const a = br() * TAU, d = .15 + br() * .5;
    leaf.position.set(Math.cos(a) * d, .15, Math.sin(a) * d);
    leaf.rotation.set(-Math.PI / 2 + (br() - .5) * .3, 0, br() * TAU);
    bG.add(leaf);
  }
  layers.push(bG);

  const root = new THREE.Group(); layers.forEach((l) => root.add(l));
  return { root, layers };
}
function group(mesh) { const g = new THREE.Group(); g.add(mesh); return g; }
function uvTopDisc(geo) {
  // CylinderGeometry caps get radial UVs already; nothing to do, kept for clarity
  return geo;
}

export function makeLeaf(len = .24) {
  const geo = new THREE.PlaneGeometry(len * .55, len, 6, 12);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (x * x) * 3.2 - (y * y) * .9 + .02); }
  geo.computeVertexNormals();
  const leaf = new THREE.Mesh(geo, mats().basil); leaf.castShadow = true;
  return leaf;
}

/* ---------------- props ---------------- */
export function makeTomato(s = .16) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(s, 48, 32);
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x); p.setY(i, y * .86); const k = 1 + .025 * Math.sin(a * 5) * (1 - Math.abs(y / s)); p.setX(i, x * k); p.setZ(i, z * k); } geo.computeVertexNormals(); }
  const body = new THREE.Mesh(geo, mats().tomato); body.castShadow = true; g.add(body);
  for (let i = 0; i < 5; i++) {
    const sep = new THREE.Mesh(new THREE.ConeGeometry(s * .14, s * .7, 4), mats().stalk);
    sep.position.y = s * .84; sep.rotation.set(Math.PI / 2 - .25, 0, 0); sep.position.x = 0;
    const holder = new THREE.Group(); holder.rotation.y = i / 5 * TAU; sep.position.z = s * .28; holder.add(sep); g.add(holder);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(s * .05, s * .07, s * .35, 8), mats().stalk); stem.position.y = s; g.add(stem);
  return g;
}
export function makeGarlic(s = .2) {
  const prof = [[0, -1], [.45, -.92], [.85, -.55], [.95, -.1], [.8, .35], [.45, .7], [.15, .95], [.06, 1.25], [0, 1.3]].map(([x, y]) => new THREE.Vector2(x * s, y * s));
  const geo = new THREE.LatheGeometry(prof, 64);
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .07 * Math.abs(Math.sin(a * 4)); p.setX(i, x * k); p.setZ(i, z * k); } geo.computeVertexNormals(); }
  const m = new THREE.Mesh(geo, mats().garlic); m.castShadow = true;
  const g = new THREE.Group(); g.add(m); return g;
}
export function makeWineGlass() {
  const g = new THREE.Group();
  const outline = [[.02, 0], [.42, .005], [.44, .02], [.06, .05], [.035, .1], [.03, .9], [.05, .97], [.2, 1.05], [.36, 1.2], [.43, 1.42], [.42, 1.7], [.38, 1.9]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(outline, 96), mats().glass); g.add(glass);
  const wineProf = [[0, 1.0], [.05, .99], [.19, 1.06], [.34, 1.2], [.405, 1.4], [.41, 1.46], [0, 1.46]].map(([x, y]) => new THREE.Vector2(x * .985, y));
  const wine = new THREE.Mesh(new THREE.LatheGeometry(wineProf, 96), mats().wine); g.add(wine);
  return g;
}
export function makeStand() {
  const g = new THREE.Group(), m = mats();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.18, .08, 96), m.marble); top.receiveShadow = top.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, .012, 12, 128), m.gold); rim.rotation.x = Math.PI / 2; rim.position.y = .04;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.16, .22, 1.4, 48), m.marble); stem.position.y = -.74; stem.castShadow = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .02, 12, 64), m.gold); ring.rotation.x = Math.PI / 2; ring.position.y = -.2;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(.55, .7, .1, 64), m.marble); foot.position.y = -1.44;
  g.add(top, rim, stem, ring, foot);
  return g;
}
export function makePlate() {
  const prof = [[0, 0], [.62, 0], [.66, .02], [.7, .045], [.78, .07], [1, .11], [1.02, .12], [1.0, .135], [.78, .095], [.7, .07], [0, .06]].map(([x, y]) => new THREE.Vector2(x, y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), mats().plate); m.castShadow = m.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.9, .006, 8, 128), mats().gold); rim.rotation.x = Math.PI / 2; rim.position.y = .1;
  const g = new THREE.Group(); g.add(m, rim); return g;
}
export function pizzaOnPlate(img) {
  // a photographed pizza laid on a gently domed disc, so it catches light like the real thing
  const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
  const geo = new THREE.CircleGeometry(.68, 96);
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, bumpMap: grey(tex), bumpScale: 3, transparent: true, alphaTest: .4, roughness: .5, clearcoat: .3, clearcoatRoughness: .4 });
  const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = .075; m.castShadow = true;
  return m;
}
export { THREE };
