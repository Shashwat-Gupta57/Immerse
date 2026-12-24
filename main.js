import { sea } from './sea.js?v=7b03f372';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const el = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

/* ---------- pictures: six demo pages, all drawn in code ---------- */

const svg = body => `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" font-family="Figtree, sans-serif" font-weight="700">${body}</svg>`;
const heading = (t, fill) => `<text x="24" y="42" font-size="19" letter-spacing="-.5" fill="${fill}">${t}</text>`;
const PAGES = {
  trip: { name: 'Weekend at the coast', dot: '#f4805f', art: svg(`<rect width="320" height="200" fill="#ffd3a8"/><circle cx="214" cy="104" r="40" fill="#fff1cf"/><path d="M0 112H320V200H0Z" fill="#1d7f82"/><path d="M0 134Q40 126 80 134T160 134T240 134T320 134V200H0Z" fill="#12636b"/><path d="M0 160Q40 150 80 160T160 160T240 160T320 160V200H0Z" fill="#0b4650"/><path d="M150 40V122H96Q128 92 150 40Z" fill="#fff"/><path d="M156 56Q184 88 190 122H156Z" fill="#f4805f"/><path d="M84 128H204Q196 146 178 146H108Q92 146 84 128Z" fill="#06282c"/>${heading('The coast', '#06282c')}`) },
  budget: { name: 'Monthly budget', dot: '#7657f0', art: svg(`<rect width="320" height="200" fill="#fff"/>${heading('Monthly budget', '#15131f')}${[62, 40, 88, 57, 34, 104, 72].map((h, i) => `<rect x="${24 + i * 39.5}" y="${178 - h}" width="31" height="${h}" rx="6" fill="${i === 5 ? '#7657f0' : '#dcd6fa'}"/>`).join('')}`) },
  music: { name: 'Night drive playlist', dot: '#e0447c', art: svg(`<rect width="320" height="200" fill="#3a1038"/><g fill="none" stroke="#f3a7c4">${[86, 74, 62, 50, 38].map((r, i) => `<circle cx="248" cy="122" r="${r}" stroke-opacity="${.22 + i * .12}"/>`).join('')}</g><circle cx="248" cy="122" r="27" fill="#e0447c"/><circle cx="248" cy="122" r="5" fill="#3a1038"/>${heading('Night drive', '#ffe9f1')}<g fill="#ffe9f1">${[120, 88, 104, 70].map((w, i) => `<rect x="24" y="${80 + i * 25}" width="${w}" height="7" rx="3.5" opacity="${i ? .4 : 1}"/>`).join('')}</g>`) },
  recipe: { name: 'Lemon pasta for two', dot: '#efb810', art: svg(`<rect width="320" height="200" fill="#ffe27a"/><g transform="translate(232 128) rotate(14)"><circle r="76" fill="#f4b90b"/><circle r="68" fill="#fff6cf"/>${[...Array(9)].map((_, i) => `<path d="M0-8L15-54Q0-66-15-54Z" fill="#ffd12e" transform="rotate(${i * 40})"/>`).join('')}</g>${heading('Lemon pasta', '#3f2f00')}<g fill="#3f2f00" opacity=".45"><rect x="24" y="62" width="96" height="6" rx="3"/><rect x="24" y="76" width="74" height="6" rx="3"/></g>`) },
  plants: { name: 'Balcony plant guide', dot: '#2c7a4b', art: svg(`<rect width="320" height="200" fill="#dcefdf"/><g transform="translate(236 200)">${[-62, -38, -14, 12, 38, 64].map((r, i) => `<path d="M0 0C-34-50-26-112 0-${150 - Math.abs(r) * .5}C26-112 34-50 0 0Z" fill="${['#2c7a4b', '#3f9560', '#1f5c39'][i % 3]}" transform="rotate(${r})"/>`).join('')}</g>${heading('Balcony plants', '#143a25')}<g fill="#143a25" opacity=".4"><rect x="24" y="62" width="88" height="6" rx="3"/><rect x="24" y="76" width="104" height="6" rx="3"/></g>`) },
  notes: { name: 'Biology notes: cells', dot: '#3c8fd6', art: svg(`<rect width="320" height="200" fill="#e4f1fc"/><path d="M168 118C160 72 206 52 250 62S318 104 300 146 232 196 200 180 172 146 168 118Z" fill="#a9d3f5" stroke="#3c8fd6" stroke-width="3"/><circle cx="232" cy="122" r="27" fill="#3c8fd6"/><circle cx="239" cy="115" r="9" fill="#e4f1fc"/><g fill="#f0719a"><rect x="184" y="98" width="25" height="12" rx="6" transform="rotate(-30 196 104)"/><rect x="262" y="146" width="25" height="12" rx="6" transform="rotate(20 274 152)"/><rect x="258" y="86" width="21" height="11" rx="5.5" transform="rotate(48 268 91)"/></g>${heading('Cells, in one page', '#123a5c')}<g fill="#123a5c" opacity=".35"><rect x="24" y="62" width="110" height="6" rx="3"/><rect x="24" y="76" width="84" height="6" rx="3"/><rect x="24" y="90" width="98" height="6" rx="3"/></g>`) },
};
const cardInner = id => `<span class="name"><i style="background:${PAGES[id].dot}"></i><span>${PAGES[id].name}</span></span><span class="thumb" style="display:block">${PAGES[id].art}</span>`;
for (const e of $$('[data-art]')) e.innerHTML = PAGES[e.dataset.art].art;

/* ---------- the frame ---------- */

// Same timings as the extension's settings.js.
const MOVES = {
  Glide: [150, 'cubic-bezier(.2,.9,.3,1)'], Spring: [320, 'cubic-bezier(.34,1.56,.64,1)'], Silk: [260, 'cubic-bezier(.65,0,.35,1)'],
  Swift: [90, 'ease-out'], Instant: [0, 'linear'],
};
let move = 'Glide';
const ring = el('div', '');
ring.id = 'ring';
const frame = {
  target: null,
  box(t) { // layout position inside the stage, so the frame scrolls (and tilts) with whatever it surrounds
    const stage = t.closest('[data-stage]'), pad = 7;
    let x = 0, y = 0;
    for (let n = t; n && n !== stage; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    const r = getComputedStyle(t).borderRadius;
    return { left: x - pad + 'px', top: y - pad + 'px', width: t.offsetWidth + pad * 2 + 'px', height: t.offsetHeight + pad * 2 + 'px', borderRadius: r === '50%' ? '999px' : parseFloat(r) + pad + 'px' };
  },
  to(t) {
    if (!t) return this.hide();
    const stage = t.closest('[data-stage]'), was = ring.isConnected && ring.classList.contains('on') && ring.getBoundingClientRect();
    const radius = getComputedStyle(ring).borderRadius, far = ring.parentElement !== stage;
    for (const a of ring.getAnimations()) if (!(a instanceof CSSTransition)) a.cancel();
    if (far) stage.append(ring);
    const end = this.box(t);
    Object.assign(ring.style, end);
    this.target = t;
    ring.classList.add('on');
    const [ms, easing] = MOVES[move];
    if (!was || calm || (!ms && !far)) return;
    const s = stage.getBoundingClientRect();
    ring.animate([{ left: was.left - s.left + 'px', top: was.top - s.top + 'px', width: was.width + 'px', height: was.height + 'px', borderRadius: radius }, end],
      far ? { duration: 850, easing: 'cubic-bezier(.3,.9,.25,1)' } : { duration: ms * 1.5, easing }); // a little slower than the real one, so it can be watched
  },
  snap() { if (this.target?.isConnected) Object.assign(ring.style, this.box(this.target)); },
  hide() { ring.classList.remove('on'); this.target = null; },
};
new ResizeObserver(() => frame.snap()).observe(document.body);

/* ---------- hero: a working switcher ---------- */

const panel = $('#heroPanel'), altKey = $('#altKey'), qKey = $('#qKey');
let order = ['plants', 'trip', 'budget', 'music', 'recipe', 'notes'], sel = 0, open = false, timer, active = 'hero', altHeld = false;
const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
const showPage = () => { $('#page').innerHTML = PAGES[order[0]].art; };
function openPanel() {
  panel.replaceChildren(...order.map((id, i) => {
    const b = el('button', 'card', cardInner(id));
    b.type = 'button';
    b.onclick = () => { sel = i; frame.to(b); later(commit, 260); };
    return b;
  }));
  open = true; sel = 1;
  panel.classList.add('open'); altKey.classList.add('down');
  if (active === 'hero') { frame.hide(); frame.to(panel.children[1]); }
}
function tap() {
  qKey.classList.add('down'); setTimeout(() => qKey.classList.remove('down'), 130);
  if (!open) return openPanel();
  sel = (sel + 1) % order.length;
  if (active === 'hero') frame.to($$('.card', panel)[sel]);
}
function commit() { // the page you pick becomes the most recent one, like in the extension
  if (!open) return;
  open = false;
  order.unshift(...order.splice(sel, 1));
  showPage();
  panel.classList.remove('open'); altKey.classList.remove('down');
  if (active === 'hero') frame.hide();
  if (!calm) later(() => autoplay(), 2400);
}
function autoplay(taps = 2 + Math.floor(Math.random() * 3)) { // shows itself off until someone takes over
  if (active !== 'hero' || document.hidden) return later(() => autoplay(), 1000);
  if (!taps) return commit();
  tap();
  later(() => autoplay(taps - 1), taps === 1 ? 1100 : 750);
}
showPage();
openPanel();
if (!calm) later(() => autoplay(2), 2200);
qKey.onclick = () => { tap(); later(commit, 1500); };
addEventListener('keydown', e => {
  if (active !== 'hero') return;
  if (e.key === 'Alt') { altHeld = true; e.preventDefault(); }
  if (e.altKey && e.code === 'KeyQ') { e.preventDefault(); clearTimeout(timer); tap(); }
});
addEventListener('keyup', e => { if (e.key === 'Alt' && altHeld) { altHeld = false; if (active === 'hero') { e.preventDefault(); commit(); } } });
addEventListener('blur', () => { altHeld = false; });

if (!calm && matchMedia('(hover: hover)').matches) {
  for (const b of $$('.btn')) { // buttons drift toward the pointer
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      b.style.setProperty('--mx', (x / r.width - .5) * 10 + 'px'); b.style.setProperty('--my', (y / r.height - .5) * 8 + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  }
}

/* ---------- hold, tap, let go: driven by scrolling ---------- */

const scene = $('.scene'), stage = $('.stage'), wins = $$('.win'), rim = $('.rim'), steps = $$('.step');
const cam = { hole: [0, 0, 0, 0], radius: 0, under: false, rise: 0, depth: 0 };
let picked = 1;
function playScene() {
  const p = clamp(-scene.getBoundingClientRect().top / (scene.offsetHeight - innerHeight));
  const step = p < .24 ? 0 : p < .54 ? 1 : 2;
  steps.forEach((s, i) => s.classList.toggle('on', i === step));
  $('#sAlt').classList.toggle('down', p > .03 && p < .55);
  $('#sQ').classList.toggle('down', (p > .25 && p < .31) || (p > .39 && p < .45));
  wins.forEach((w, i) => w.style.setProperty('--o', clamp((p - .03 - Math.abs(i - 1) * .02) / .08)));
  const shown = clamp((p - .05) / .08);
  // The middle window is a hole in the sky: the shader draws the water inside it, and it grows until you're under.
  let k = clamp((p - .57) / .27); k = k * k * (3 - 2 * k);
  const w = wins[2], row = w.offsetParent, x = row.offsetLeft + w.offsetLeft, y = row.offsetTop + w.offsetTop, top = stage.getBoundingClientRect().top;
  const mix = (a, b) => a * (1 - k) + b * k, box = [mix(x, 0), mix(y, 0), mix(w.offsetWidth, stage.offsetWidth), mix(w.offsetHeight, stage.offsetHeight)];
  const rise = 1 - shown, open = [box[0] + box[2] * rise / 2, box[1] + box[3] * rise / 2, box[2] * shown, box[3] * shown];
  cam.hole = shown ? [open[0], open[1] + top, open[2], open[3]] : [0, 0, 0, 0];
  cam.radius = Math.min(26 * (1 - k), open[3] / 2);
  cam.under = p >= 1 || k === 1;
  Object.assign(rim.style, { left: open[0] + 'px', top: open[1] + 'px', width: open[2] + 'px', height: open[3] + 'px', borderRadius: cam.radius + 'px', opacity: k < 1 ? shown : 0 });
  stage.style.setProperty('--k', k);
  stage.classList.toggle('zooming', k > .1 && k < .8); // the window's edge is crossing the words
  stage.classList.toggle('lit', k > .5);
  const pick = p < .39 ? 1 : 2;
  if (active === 'scene' && (pick !== picked || !frame.target !== (p < .1 || p > .57))) p < .1 || p > .57 ? frame.hide() : frame.to(wins[pick]);
  picked = pick;
}

/* ---------- sleep ---------- */

const MOON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z"/></svg>';
const sleepers = ['recipe', 'music', 'notes'].map((id, i) => {
  const c = el('div', 'card sleeper', cardInner(id)), b = el('button', 'nap');
  const set = asleep => {
    c.classList.toggle('asleep', asleep);
    b.innerHTML = MOON + (asleep ? 'Wake up' : 'Sleep');
    b.setAttribute('aria-label', `${asleep ? 'Wake up' : 'Put to sleep'}: ${PAGES[id].name}`);
  };
  b.type = 'button';
  b.onclick = () => { set(!c.classList.contains('asleep')); frame.to($('.thumb', c)); };
  set(i === 1);
  c.append(b);
  return c;
});
$('#sleepers').append(...sleepers);
// the moon sits on the preview, not on the title above it
for (const c of sleepers) $('.thumb', c).append($('.nap', c));

/* ---------- fit: the extension's own layout rule ---------- */

const fit = $('#fitPanel'), desk = $('.desk'), count = $('#count'), ids = Object.keys(PAGES);
function layout() {
  const n = +count.value, W = desk.clientWidth * .94 - 36, H = desk.clientHeight * .9 - 36, gap = W < 600 ? 7 : 14, ratio = 1.6, title = 28;
  let best = { tw: 0, cols: 1 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const tw = Math.min(W * .42, (W - (cols - 1) * gap) / cols, ((H - (rows - 1) * gap) / rows - title) * ratio);
    if (tw >= best.tw) best = { tw, cols };
  }
  while (fit.querySelectorAll('.card').length > n) $$('.card', fit).at(-1).remove();
  for (let i = $$('.card', fit).length; i < n; i++) fit.append(el('div', 'card', cardInner(ids[i % 6])));
  fit.style.setProperty('--g', gap + 'px');
  fit.style.gridTemplateColumns = `repeat(${best.cols}, ${Math.floor(best.tw)}px)`;
  $('#countOut').value = n;
  if (active === 'fit') frame.to($$('.card', fit)[1]);
}
count.oninput = layout;
new ResizeObserver(layout).observe(desk);

/* ---------- colors and motion ---------- */

const PRESETS = ['#8ab4f8', '#7c9cff', '#a78bfa', '#c084fc', '#f472b6', '#fb7185', '#f97316', '#fbbf24', '#a3e635', '#34d399', '#2dd4bf', '#22d3ee', '#38bdf8', '#f5d0a9', '#e2e8f0'];
const NAMES = ['Sky', 'Periwinkle', 'Violet', 'Orchid', 'Pink', 'Coral', 'Orange', 'Amber', 'Lime', 'Green', 'Teal', 'Cyan', 'Azure', 'Sand', 'Silver'];
const chosen = { tint: '#fbbf24', glow: '#f97316' };
let role = 'tint';
const swatches = PRESETS.map((c, i) => {
  const b = el('button', 'swatch');
  b.type = 'button'; b.style.setProperty('--c', c); b.style.setProperty('--i', i); b.setAttribute('aria-label', NAMES[i]);
  b.onclick = () => { chosen[role] = c; root.style.setProperty('--' + role, c); mark(); frame.to(b); repaint(); };
  return b;
});
const current = () => swatches[PRESETS.indexOf(chosen[role])];
const mark = () => swatches.forEach(b => b.setAttribute('aria-pressed', b === current()));
$('#swatches').append(...swatches);
mark();
for (const b of $$('.seg button')) b.onclick = () => {
  role = b.dataset.role;
  $$('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b));
  mark(); frame.to(current());
};
const chips = Object.keys(MOVES).map(name => {
  const b = el('button', 'chip', name);
  b.type = 'button';
  b.setAttribute('aria-pressed', name === move);
  b.onclick = () => { move = name; chips.forEach(x => x.setAttribute('aria-pressed', x === b)); frame.to(b); };
  return b;
});
$('#chips').append(...chips);

/* ---------- privacy ---------- */

const shots = $('#shots'), closer = $('#closeChrome');
shots.innerHTML = ['plants', 'budget', 'notes'].map((id, i) => `<div class="shot"><div style="--i:${i}">${PAGES[id].art}</div></div>`).join('');
closer.onclick = () => { $('span', closer).textContent = shots.classList.toggle('gone') ? 'Open Chrome again' : 'Close Chrome'; };

/* ---------- which section has the frame ---------- */

const faqs = $$('details');
for (const d of faqs) d.addEventListener('toggle', () => { if (d.open && active === 'faq') frame.to(d); });
const HOME = {
  hero: () => open && $$('.card', panel)[sel],
  sleep: () => $('.thumb', sleepers[0]),
  fit: () => $$('.card', fit)[1],
  yours: current,
  privacy: () => shots.children[2],
  faq: () => faqs.find(d => d.open),
  end: () => $('#endBtn'),
};
const onMiddle = new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) {
    active = e.target.dataset.section;
    if (active === 'scene') { frame.hide(); picked = 0; playScene(); } else if (active === 'end') { frame.hide(); playEnd(); } else frame.to(HOME[active]());
  }
}, { rootMargin: '-55% 0px -45% 0px' });
$$('[data-section]').forEach(s => onMiddle.observe(s));

// Headlines come into focus as if the water in front of them went still.
if (!calm) {
  const NS = 'http://www.w3.org/2000/svg', defs = document.body.appendChild(document.createElementNS(NS, 'svg'));
  defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.position = 'absolute'; defs.setAttribute('aria-hidden', true);
  let n = 0;
  const settle = h => {
    const id = 'ripple' + n++, f = document.createElementNS(NS, 'filter');
    f.id = id;
    for (const [k, v] of Object.entries({ x: '-10%', y: '-30%', width: '120%', height: '160%' })) f.setAttribute(k, v);
    f.innerHTML = `<feTurbulence type="fractalNoise" baseFrequency=".008 .035" numOctaves="2" seed="${n}"/><feDisplacementMap in="SourceGraphic" xChannelSelector="R" yChannelSelector="G" scale="90"/>`;
    defs.append(f);
    h.style.filter = `url(#${id})`;
    h.classList.add('seen'); h.classList.remove('pre');
    const map = f.lastChild, t0 = performance.now();
    const step = now => {
      const t = clamp((now - t0) / 1500);
      if (t === 1) { h.style.filter = ''; f.remove(); return; }
      map.setAttribute('scale', 90 * (1 - t) ** 3); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const heads = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { heads.unobserve(e.target); settle(e.target); } }), { threshold: .4 });
  for (const h of $$('.wide')) if (!h.closest('.end')) { h.classList.add('pre'); heads.observe(h); }
}

/* ---------- coming back up ---------- */

const end = $('.end'), shore = $('.shore');
function playEnd() {
  const p = clamp(-end.getBoundingClientRect().top / (end.offsetHeight - innerHeight));
  cam.rise = clamp((p - .05) / .75);
  shore.style.clipPath = `inset(-20px 0 ${100 - clamp(cam.rise * 1.14 - .08) * 100}% 0)`;
  shore.inert = cam.rise < .8;
  if (active === 'end' && !frame.target === cam.rise > .85) cam.rise > .85 ? frame.to($('#endBtn')) : frame.hide();
}

const nav = $('.nav'), probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
const css = getComputedStyle(root);
const rgb = name => { probe.fillStyle = css.getPropertyValue(name); probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); };
const lamp = [innerWidth / 2, innerHeight / 2];
let glow = 0;
const repaint = sea($('#sea'), calm, () => {
  const r = ring.getBoundingClientRect(), on = frame.target && r.width, ease = calm ? 1 : .08;
  if (on) { lamp[0] += (r.left + r.width / 2 - lamp[0]) * ease; lamp[1] += (r.top + r.height / 2 - lamp[1]) * ease; }
  glow += ((on ? 1 : 0) - glow) * ease;
  return { ...cam, scroll: scrollY / innerHeight, lamp, glow, tint: rgb('--tint'), halo: rgb('--glow') };
});
let queued = false;
function onScroll() {
  queued = false;
  playScene(); playEnd();
  const from = scene.offsetTop + scene.offsetHeight - innerHeight;
  cam.depth = clamp((scrollY - from) / (end.offsetTop - from));
  const under = stage.classList.contains('lit') && cam.rise < .12;
  nav.classList.toggle('stuck', scrollY > 30);
  nav.classList.toggle('dark', under);
  root.classList.toggle('under', cam.under && !cam.rise);
  repaint();
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();
if (calm) root.addEventListener('transitionend', repaint);
