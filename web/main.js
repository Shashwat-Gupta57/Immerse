const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const el = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

/* ---------- pictures: six demo pages and the mountains, all drawn in code ---------- */

// Smooth random ridge line; the same seed always gives the same mountains.
function ridge(seed, w, h, top, amp, freq) {
  const rnd = i => { const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return rnd(i) * (1 - u) + rnd(i + 1) * u; };
  let d = `M0 ${h}`;
  for (let x = 0; x <= w; x += w / 240) {
    let y = 0, a = 1, f = freq / w;
    for (let o = 0; o < 6; o++) { y += a * (1 - Math.abs(2 * noise(x * f + o * 17) - 1)); a *= .46; f *= 2.1; }
    d += `L${x.toFixed(1)} ${(top + amp * (1 - y / 1.85)).toFixed(1)}`;
  }
  return d + `L${w} ${h}Z`;
}
const svg = body => `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" font-family="Mona, sans-serif" font-weight="600">${body}</svg>`;
const heading = (t, fill) => `<text x="24" y="42" font-size="19" letter-spacing="-.5" fill="${fill}">${t}</text>`;
const PAGES = {
  trip: { name: 'Weekend in the mountains', dot: '#3b7683', art: svg(`<rect width="320" height="200" fill="#16405a"/><circle cx="236" cy="58" r="17" fill="#eef5f9"/><path d="${ridge(3, 320, 200, 70, 70, 4)}" fill="#2b6274"/><path d="${ridge(8, 320, 200, 105, 60, 5)}" fill="#16394b"/><path d="${ridge(5, 320, 200, 145, 45, 6)}" fill="#0a1620"/>${heading('The mountains', '#fff')}`) },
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

/* ---------- threads: many loose lines, drawn together where the frame is ---------- */

function threads(canvas, focusOf) {
  const g = canvas.getContext('2d'), N = innerWidth < 820 ? 18 : 34;
  let W, H, fx, fy, visible = false, running = false;
  const size = () => {
    const d = Math.min(devicePixelRatio, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    fx = undefined;
    if (!running) draw(4000);
  };
  const draw = now => {
    const t = now / 1000, c = canvas.getBoundingClientRect(), f = focusOf().getBoundingClientRect();
    const tx = f.left + f.width / 2 - c.left, ty = f.top + f.height / 2 - c.top;
    fx = fx === undefined ? tx : fx + (tx - fx) * .06;
    fy = fy === undefined ? ty : fy + (ty - fy) * .06;
    const css = getComputedStyle(root), colors = [css.getPropertyValue('--tint'), css.getPropertyValue('--glow')];
    g.clearRect(0, 0, W, H);
    const wide = Math.max(W * .3, 260), step = W / 70;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), pts = [];
      for (let k = -1; k <= 71; k++) {
        const x = k * step, pull = Math.exp(-(((x - fx) / wide) ** 2));
        const loose = H * (-.12 + 1.24 * u) + Math.sin(x * .0032 + t * .32 + i * .42) * 46 + Math.sin(x * .0071 - t * .21 + i) * 14;
        pts.push([x, loose * (1 - pull) + (fy + (u - .5) * 64) * pull]);
      }
      const line = (a, b) => { g.beginPath(); for (let k = a; k <= b; k++) g.lineTo(...pts[k]); g.stroke(); };
      g.strokeStyle = colors[i % 2]; g.lineCap = 'round';
      g.globalAlpha = .3; g.lineWidth = 1; line(0, 72);
      // a short light runs along each thread toward and past the frame
      const at = Math.floor(((t * (.045 + (i * 7 % 5) * .008) + i * .381) % 1.2) * 72);
      g.globalAlpha = .85; g.lineWidth = 2; if (at < 72) line(Math.max(0, at - 5), Math.min(72, at));
    }
    g.globalAlpha = 1;
  };
  const loop = now => { if (!visible) return void (running = false); draw(now); requestAnimationFrame(loop); };
  new ResizeObserver(size).observe(canvas);
  if (!calm) new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !running) { running = true; requestAnimationFrame(loop); } }).observe(canvas);
}

/* ---------- hero: a working switcher ---------- */

const panel = $('#heroPanel'), altKey = $('#altKey'), qKey = $('#qKey');
let order = ['trip', 'music', 'budget', 'plants', 'recipe', 'notes'], sel = 0, open = false, timer, active = 'hero', altHeld = false;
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
threads($('.hero .threads'), () => (open && panel.children[sel]) || $('#screen'));
threads($('.end .threads'), () => $('#endBtn'));

if (!calm && matchMedia('(hover: hover)').matches) {
  const screen = $('#screen');
  $('.hero').addEventListener('pointermove', e => {
    screen.style.transition = 'transform .5s cubic-bezier(.2,.9,.3,1)';
    screen.style.setProperty('--ry', (e.clientX / innerWidth - .5) * 9 + 'deg');
    screen.style.setProperty('--rx', (.5 - e.clientY / innerHeight) * 7 + 'deg');
  });
  for (const b of $$('.btn')) { // buttons lean toward the pointer and light up under it
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      b.style.setProperty('--px', x + 'px'); b.style.setProperty('--py', y + 'px');
      b.style.setProperty('--mx', (x / r.width - .5) * 10 + 'px'); b.style.setProperty('--my', (y / r.height - .5) * 8 + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  }
}

/* ---------- hold, tap, let go: driven by scrolling ---------- */

const scene = $('.scene'), stage = $('.stage'), wins = $$('.win'), night = $('.night'), steps = $$('.step');
$('.ridges').innerHTML = [['#2f6879', 12, 40, 330, 5, 190], ['#1f4f63', 4, 150, 270, 6, 200], ['#143647', 9, 250, 220, 7, 230], ['#0a1620', 21, 370, 150, 8, 260]]
  .map(([c, seed, top, amp, freq, d]) => `<svg viewBox="0 0 1440 600" preserveAspectRatio="${innerWidth < 820 ? 'xMidYMax slice' : 'none'}" style="--d:${d}px"><path d="${ridge(seed, 1440, 600, top, amp, freq)}" fill="${c}"/></svg>`).join('');
$('.stars').innerHTML = `<svg viewBox="0 0 1440 540" preserveAspectRatio="xMidYMid slice" fill="#fff">${[...Array(110)].map((_, i) => { const r = n => { const s = Math.sin(i * n) * 9999; return s - Math.floor(s); }; return `<circle cx="${(r(12.9) * 1440).toFixed()}" cy="${(r(78.2) * 540).toFixed()}" r="${(.4 + r(3.7) * 1.1).toFixed(1)}" opacity="${(.3 + r(5.1) * .7).toFixed(2)}"/>`; }).join('')}</svg>`;
let picked = 1;
function playScene() {
  const p = clamp(-scene.getBoundingClientRect().top / (scene.offsetHeight - innerHeight));
  const step = p < .24 ? 0 : p < .54 ? 1 : 2;
  steps.forEach((s, i) => s.classList.toggle('on', i === step));
  $('#sAlt').classList.toggle('down', p > .03 && p < .55);
  $('#sQ').classList.toggle('down', (p > .25 && p < .31) || (p > .39 && p < .45));
  wins.forEach((w, i) => w.style.setProperty('--o', clamp((p - .03 - Math.abs(i - 1) * .02) / .08)));
  const shown = clamp((p - .05) / .08);
  // the middle window is really this full-screen scene seen through a hole, so it opens without any blur
  let k = clamp((p - .57) / .27); k = k * k * (3 - 2 * k);
  const w = wins[2], row = w.offsetParent, x = row.offsetLeft + w.offsetLeft, y = row.offsetTop + w.offsetTop;
  const cut = [y, stage.offsetWidth - x - w.offsetWidth, stage.offsetHeight - y - w.offsetHeight, x].map(v => v * (1 - k) + 'px').join(' ');
  night.style.clipPath = `inset(${cut} round ${18 * (1 - k)}px)`;
  night.style.opacity = shown;
  night.style.setProperty('--par', clamp((p - .5) / .5));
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
const chosen = { tint: '#a78bfa', glow: '#22d3ee' };
let role = 'tint';
const swatches = PRESETS.map((c, i) => {
  const b = el('button', 'swatch');
  b.type = 'button'; b.style.setProperty('--c', c); b.setAttribute('aria-label', NAMES[i]);
  b.onclick = () => { chosen[role] = c; root.style.setProperty('--' + role, c); mark(); frame.to(b); };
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
    if (active === 'scene') { frame.hide(); picked = 0; playScene(); } else frame.to(HOME[active]());
  }
}, { rootMargin: '-55% 0px -45% 0px' });
$$('[data-section]').forEach(s => onMiddle.observe(s));

if (!calm && innerWidth > 820) {
  const heads = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    heads.unobserve(e.target);
    e.target.classList.add('seen'); e.target.classList.remove('pre');
  }), { threshold: .4 });
  for (const h of $$('.wide')) { h.classList.add('pre'); h.offsetWidth; heads.observe(h); }
}

const nav = $('.nav'), dark = $('.sleep');
let queued = false;
function onScroll() {
  queued = false;
  playScene();
  nav.classList.toggle('stuck', scrollY > 30);
  nav.classList.toggle('dark', dark.getBoundingClientRect().bottom > 90 && (dark.getBoundingClientRect().top < 40 || (stage.classList.contains('lit') && scene.getBoundingClientRect().top < 0)));
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();
