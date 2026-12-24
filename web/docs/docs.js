const $ = s => document.querySelector(s);
const toc = $('#toc'), side = $('.side'), find = $('#find'), found = $('#found');
const sections = [...document.querySelectorAll('#content section')];

/* contents list, and a link on every heading */
const links = new Map();
for (const e of document.querySelectorAll('#content > h2, #content > section')) {
  const head = e.matches('h2') ? e : e.querySelector('h3');
  const a = Object.assign(document.createElement('a'), { href: '#' + e.id, textContent: head.textContent, className: e.matches('h2') ? 'group' : '' });
  toc.append(a);
  if (e.matches('h2')) continue;
  links.set(e, a);
  const self = Object.assign(document.createElement('a'), { href: '#' + e.id, textContent: head.textContent });
  head.replaceChildren(self);
}
const small = matchMedia('(max-width: 960px)');
const fold = () => { side.open = !small.matches; };
small.addEventListener('change', fold);
fold();
toc.addEventListener('click', () => { if (small.matches) side.open = false; });

/* the frame marks the section you're reading */
const spot = Object.assign(document.createElement('div'), { id: 'spot' });
toc.append(spot);
let now;
function follow() {
  const last = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const s = last ? sections.at(-1) : sections.findLast(s => s.getBoundingClientRect().top < innerHeight * .3) ?? sections[0];
  if (s === now) return;
  links.get(now)?.classList.remove('on');
  now = s;
  const a = links.get(s);
  a.classList.add('on');
  keepInView(a);
  place();
}
const place = () => { const a = links.get(now); spot.style.height = a.offsetHeight + 'px'; spot.style.transform = `translateY(${a.offsetTop}px)`; };
function keepInView(a) { // scrolls only the sidebar, never the page
  const y = a.offsetTop, h = side.clientHeight;
  if (y < side.scrollTop + 60 || y > side.scrollTop + h - 90) side.scrollTo({ top: y - h / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
addEventListener('scroll', follow, { passive: true });
new ResizeObserver(() => { follow(); place(); }).observe(toc);
follow();

/* search */
const FILLER = new Set('a an and can do does for how i in is it my of on or the to what why with'.split(' '));
const pages = sections.map(s => {
  const title = s.querySelector('h3').textContent, text = [...s.querySelectorAll('p, li, td, pre')].map(e => e.textContent).join(' ').replace(/\s+/g, ' ');
  return { s, title, text, t: title.toLowerCase(), words: s.dataset.words ?? '', all: `${title} ${text} ${s.dataset.words ?? ''}`.toLowerCase() };
});
function search(q) {
  const all = q.toLowerCase().match(/[\p{L}\p{N}+#.]+/gu) ?? [];
  const words = all.filter(w => !FILLER.has(w)), use = words.length ? words : all;
  return pages.map(p => {
    let score = 0, hits = 0;
    for (const w of use) if (p.all.includes(w)) { hits++; score += p.t.includes(w) ? 10 : p.words.includes(w) ? 8 : 1 + Math.min(3, p.all.split(w).length - 2) * .5; }
    return { p, hits, score };
  }).filter(r => r.hits && r.hits >= use.length / 2).sort((a, b) => b.hits - a.hits || b.score - a.score).slice(0, 6).map(r => r.p);
}
function show() {
  const q = find.value.trim();
  if (!q) return found.replaceChildren();
  const r = search(q);
  if (!r.length) {
    const p = document.createElement('p');
    p.innerHTML = 'Nothing matches that. Try one word, or <a href="https://github.com/Shashwat-Gupta57/Immerse/issues" style="display:inline;padding:0;text-decoration:underline">ask on GitHub</a>.';
    return found.replaceChildren(p);
  }
  found.replaceChildren(...r.map((p, i) => {
    const a = Object.assign(document.createElement('a'), { href: '#' + p.s.id, className: i ? '' : 'first' });
    a.append(Object.assign(document.createElement('b'), { textContent: p.title }), Object.assign(document.createElement('small'), { textContent: p.text.slice(0, 140) }));
    a.onclick = close;
    return a;
  }));
}
const close = () => { found.replaceChildren(); find.value = ''; };
find.oninput = show;
find.onkeydown = e => {
  if (e.key === 'Enter') found.querySelector('a[href^="#"]')?.click();
  if (e.key === 'Escape') { close(); find.blur(); }
  if (e.key === 'ArrowDown') { e.preventDefault(); found.querySelector('a')?.focus(); }
};
found.onkeydown = e => {
  const to = e.key === 'ArrowDown' ? document.activeElement.nextElementSibling : e.key === 'ArrowUp' ? document.activeElement.previousElementSibling ?? find : null;
  if (to) { e.preventDefault(); to.focus(); }
  if (e.key === 'Escape') { close(); find.focus(); }
};
addEventListener('click', e => { if (!e.target.closest('.find')) found.replaceChildren(); });
addEventListener('keydown', e => {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input')) return;
  e.preventDefault();
  scrollTo({ top: 0 });
  find.focus({ preventScroll: true });
});

/* chrome:// addresses can't be links, so they copy instead */
for (const c of document.querySelectorAll('code.copy')) {
  c.tabIndex = 0;
  c.setAttribute('role', 'button');
  c.setAttribute('aria-label', 'Copy ' + c.textContent);
  const copy = async () => { await navigator.clipboard.writeText(c.textContent); c.classList.add('done'); setTimeout(() => c.classList.remove('done'), 1600); };
  c.onclick = copy;
  c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy(); } };
}
