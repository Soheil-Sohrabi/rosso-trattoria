import { heroScene } from './hero3d.js';
import { menuScene } from './menu3d.js';
import { loadGLB } from './assets3d.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(i); i.src = src; });

/* ---------- menu data ---------- */
const PIZZAS = [
  { id: 'salami', name: 'Salame Piccante', cat: 'Rosse', price: 14, desc: 'San Marzano tomato, fior di latte and a generous layer of spicy Calabrian salami.' },
  { id: 'pepspin', name: 'Salame e Spinaci', cat: 'Rosse', price: 14.5, desc: 'Tomato, mozzarella, mild salami and wilted baby spinach with garlic oil.' },
  { id: 'realistic', name: 'Quattro Formaggi', cat: 'Bianche', price: 13.5, desc: 'Fior di latte, gorgonzola, fontina and aged Parmigiano, baked until golden.' },
  { id: 'board', name: 'Bresaola e Rucola', cat: 'Della casa', price: 16, desc: 'Cured beef, wild rocket and capers over tomato and fior di latte, served on the board.' },
  { id: 'bigboss', name: 'Rosso Speciale', cat: 'Della casa', price: 16.5, desc: 'Our house pie: salami, cooked ham, green chilli and red onion on a tomato base.' },
];
const CATS = ['Rosse', 'Bianche', 'Della casa'];
const gbp = (n) => '£' + n.toFixed(2);

/* ---------- nav ---------- */
const nav = $('#nav'), burger = $('.nav__burger'), drawer = $('#drawer');
const setDrawer = (open) => {
  burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  drawer.hidden = !open; document.body.classList.toggle('no-scroll', open);
};
burger.addEventListener('click', () => setDrawer(drawer.hidden));
drawer.addEventListener('click', (e) => { if (e.target.closest('a')) setDrawer(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) { setDrawer(false); burger.focus(); } });

/* ---------- 3D scenes ---------- */
const hero = $('.hero'), stage = $('.hero__stage'), labels = $$('.labels li');
const flow = $('.flow'), dish = $('.dish'), cats = $('.cats');
let H = null, MENU = null, active = 0, heroOn = true, menuOn = false;

const M = (n) => loadGLB(`/models/${n}.glb`);
const heroAssets = Promise.all([M('margherita'), M('leaves'), M('wineglass'), M('tomato'), M('garlic')]);
const ready = Promise.all([heroAssets.catch(() => null), document.fonts?.ready, new Promise((r) => setTimeout(r, reduce ? 0 : 1400))]);

heroAssets.then(([pizza, leaves, glass, tomato, garlic]) => {
  try { H = heroScene($('.hero__canvas'), { pizza, leaves, glass, tomato, garlic }); }
  catch (err) { document.documentElement.classList.add('no-webgl'); console.warn('3D unavailable', err); return; }
  // the menu pizzas load after the hero is up
  Promise.all(PIZZAS.map((p) => M(p.id))).then((pizzas) => {
    try { MENU = menuScene($('.flow__canvas'), pizzas, { tomato, garlic }, (i) => { go(i); hold(); }); MENU.setActive(active); }
    catch (err) { console.warn('menu 3D unavailable', err); }
  });
}).catch((err) => { document.documentElement.classList.add('no-webgl'); console.warn('models failed', err); });
ready.then(() => { document.body.classList.remove('is-loading'); onScroll(); requestAnimationFrame(loop); });

new IntersectionObserver(([e]) => (heroOn = e.isIntersecting)).observe(hero);
new IntersectionObserver(([e]) => (menuOn = e.isIntersecting)).observe(flow);

function loop(t) {
  if (!document.hidden) {
    if (H && heroOn) { H.frame(t); placeLabels(); }
    if (MENU && menuOn) MENU.frame(t, active);
  }
  requestAnimationFrame(loop);
}

/* ---------- hero: scroll takes the pizza apart ---------- */
let P = { p1: 0, p2: 0, p3: 0 }, smooth = 0;
function heroScroll() {
  const r = hero.getBoundingClientRect(), span = r.height - innerHeight;
  const p = reduce ? 0 : clamp(-r.top / span);
  P = { p: p, p1: ease(range(p, .05, .5)), p2: range(p, .3, .78), p3: ease(range(p, .74, .92)) };
  stage.style.setProperty('--p1', P.p1.toFixed(4));
  stage.style.setProperty('--p3', P.p3.toFixed(4));
}
function placeLabels() {
  // ease the 3D state toward the scroll position, so fast scrolling still looks smooth
  smooth += (P.p1 - smooth) * .12;
  H.state.p1 = smooth; H.state.spin = P.p * 1.4;
  const phone = innerWidth <= 980, pts = H.layerAnchors();
  labels.forEach((li) => {
    const i = +li.dataset.i, a = pts[i];
    li.classList.toggle('on', !reduce && smooth > .6 && P.p2 > (3 - i) / 4 + .02);
    li.classList.toggle('is-left', a.left); li.classList.toggle('is-right', !a.left);
    const lw = phone ? 14 : 56, x = a.left ? a.x - lw - 14 - li.offsetWidth : a.x + lw + 14;
    li.style.setProperty('--lx', `${Math.round(clamp(x, 8, innerWidth - li.offsetWidth - 8))}px`);
    li.style.setProperty('--ly', `${Math.round(a.y - 14)}px`);
    li.style.setProperty('--lw', `${lw}px`);
  });
}

/* ---------- count-up + reveals ---------- */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in'); io.unobserve(e.target);
    for (const b of $$('[data-count]', e.target)) countUp(b);
  }
}, { threshold: .25 });
for (const el of $$('.story__grid > *, .menu__head, .reserve__copy, .book')) { el.classList.add('reveal'); io.observe(el); }
function countUp(el) {
  const to = +el.dataset.count; if (reduce) return;
  const t0 = performance.now();
  const step = (t) => { const k = ease(clamp((t - t0) / 1600)); el.textContent = Math.round(to * k); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------- menu: 3D carousel of plates ---------- */
CATS.forEach((c) => {
  const b = document.createElement('button');
  b.type = 'button'; b.role = 'tab'; b.textContent = c; b.dataset.cat = c;
  b.addEventListener('click', () => { go(PIZZAS.findIndex((p) => p.cat === c)); hold(); });
  cats.append(b);
});
function showDish(first) {
  const p = PIZZAS[active];
  const fill = () => {
    $('.dish__cat', dish).textContent = p.cat;
    $('.dish__name', dish).textContent = p.name;
    $('.dish__desc', dish).textContent = p.desc;
    $('.dish__price', dish).textContent = gbp(p.price);
    dish.classList.remove('swap');
  };
  $$('button', cats).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.cat === p.cat)));
  if (first || reduce) return fill();
  dish.classList.add('swap'); setTimeout(fill, 260);
}
function go(i) {
  const n = PIZZAS.length, next = ((i % n) + n) % n;
  if (next === active) return;
  active = next;
  MENU?.setActive(active);
  showDish();
}
$('.flow__btn--prev').addEventListener('click', () => { go(active - 1); hold(); });
$('.flow__btn--next').addEventListener('click', () => { go(active + 1); hold(); });
flow.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { go(active + 1); hold(); e.preventDefault(); }
  if (e.key === 'ArrowLeft') { go(active - 1); hold(); e.preventDefault(); }
});

// drag / swipe, or tap a plate
let sx = null, sy = 0;
flow.addEventListener('pointerdown', (e) => { if (e.target.closest('.flow__btn')) return; sx = e.clientX; sy = e.clientY; });
addEventListener('pointerup', (e) => {
  if (sx === null) return;
  const dx = e.clientX - sx; sx = null;
  if (Math.abs(dx) > 40) { go(active + (dx < 0 ? 1 : -1)); hold(); return; }
  if (Math.abs(dx) < 8 && MENU && e.target.closest('.flow')) { const r = flow.getBoundingClientRect(); MENU.pick(e.clientX - r.left, sy - r.top); }
});

// gentle autoplay while the menu is on screen; any touch pauses it for a while
let holdUntil = 0, menuVisible = false;
const hold = () => (holdUntil = Date.now() + 9000);
flow.addEventListener('pointerenter', hold); flow.addEventListener('focusin', hold);
new IntersectionObserver(([e]) => (menuVisible = e.isIntersecting), { threshold: .4 }).observe(flow);
if (!reduce) setInterval(() => { if (menuVisible && Date.now() > holdUntil && !document.hidden) go(active + 1); }, 4500);

/* ---------- reservation form (demo: nothing is sent) ---------- */
const form = $('.book'), msg = $('.book__msg'), dateIn = form.date, timeSel = form.time;
const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
dateIn.min = today.toISOString().slice(0, 10);
for (let m = 12 * 60; m <= 21 * 60 + 30; m += 30) { const o = document.createElement('option'); o.textContent = `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; timeSel.append(o); }
timeSel.value = '19:30';
form.addEventListener('submit', (e) => {
  e.preventDefault();
  let bad = null;
  for (const el of [form.name, dateIn, form.email]) { const ok = el.checkValidity() && el.value.trim(); el.setAttribute('aria-invalid', String(!ok)); if (!ok && !bad) bad = el; }
  if (!bad && new Date(dateIn.value + 'T12:00').getDay() === 1) { dateIn.setAttribute('aria-invalid', 'true'); msg.className = 'book__msg err'; msg.textContent = 'We are closed on Mondays. Please pick another day.'; dateIn.focus(); return; }
  if (bad) { msg.className = 'book__msg err'; msg.textContent = 'Please fill in your name, a date and a valid email.'; bad.focus(); return; }
  const d = new Date(dateIn.value + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  msg.className = 'book__msg';
  msg.textContent = `Grazie, ${form.name.value.trim().split(' ')[0]}! A table for ${form.guests.value} on ${d} at ${timeSel.value} is held. (Demo site: no booking was sent.)`;
  form.reset(); timeSel.value = '19:30';
});

/* ---------- scroll ---------- */
const reserveBg = $('.reserve__bg'), reserve = $('.reserve');
let ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    nav.classList.toggle('is-solid', scrollY > 40);
    heroScroll();
    if (!reduce) {
      const rr = reserve.getBoundingClientRect();
      if (rr.top < innerHeight && rr.bottom > 0) reserveBg.style.setProperty('--rp', ((rr.top + rr.height / 2 - innerHeight / 2) * -.12).toFixed(1));
    }
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { H?.resize(); MENU?.resize(); onScroll(); });

showDish(true);
onScroll();
