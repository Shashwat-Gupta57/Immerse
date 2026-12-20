// Renders both extensions' icons and the Tab switcher's store images, in a throwaway Chrome, from local demo pages.
// Usage: node tools/store-assets.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
process.env.CHROME_ARGS = '--force-device-scale-factor=1'; // exact pixel sizes whatever the display scaling
const { sleep, chrome, session, evalIn, targets, ev } = await import('../tests/harness.mjs');

const root = fileURLToPath(new URL('..', import.meta.url));
const until = async (fn, what) => { const t = Date.now(); while (Date.now() - t < 10000) { const r = await fn(); if (r) return r; await sleep(100); } throw new Error('timed out: ' + what); };
const shot = async (s, opts = {}) => Buffer.from((await s('Page.captureScreenshot', { format: 'png', ...opts })).result.result.data, 'base64');
const size = (s, width, height) => s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

const svg = n => readFileSync(`${root}${n}/store/icon.svg`, 'utf8');
const icon = e => `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><text y="26" font-size="26">${e}</text></svg>`)}">`;
const page = (title, emoji, bg, fg, body) => `<!doctype html><meta charset="utf-8"><title>${title}</title>${icon(emoji)}<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;background:${bg};color:${fg};font:18px/1.55 "Segoe UI",system-ui;padding:56px 80px}h1{font-size:54px;line-height:1.1;margin:0 0 18px;letter-spacing:-.02em}p{max-width:640px;margin:0 0 18px;opacity:.85}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:34px}.c{border-radius:18px;padding:24px;min-height:170px;background:rgba(127,127,127,.16)}.c b{display:block;font-size:22px;margin-bottom:8px}</style>${body}`;
const cards = a => `<div class="g">${a.map(([b, t, c]) => `<div class="c" style="${c ? `background:${c}` : ''}"><b>${b}</b>${t}</div>`).join('')}</div>`;
const PAGES = {
  trip: page('Weekend in the mountains', '⛰️', 'linear-gradient(160deg,#0f2027,#2c5364)', '#f1f7fa', `<h1>Weekend in the mountains</h1><p>Two nights, one lake, and no alarms. Here is the plan.</p>${cards([['Friday', 'Drive up, light the stove, early night.'], ['Saturday', 'Ridge walk before lunch, swim after.'], ['Sunday', 'Slow breakfast and the long way home.']])}`),
  recipe: page('Lemon pasta for two', '🍋', '#fff6d6', '#3a2d05', `<h1>Lemon pasta for two</h1><p>Fifteen minutes, one pan, and the good olive oil.</p>${cards([['You need', 'Spaghetti, 2 lemons, garlic, parmesan.', '#ffe48a'], ['Cook', 'Boil, zest, toss with a ladle of pasta water.', '#ffd9a0'], ['Serve', 'Black pepper and more cheese than seems right.', '#e6eeb0']])}`),
  notes: page('Biology notes: cells', '🔬', '#f3faf6', '#12352a', `<h1>Cells, in one page</h1><p>The short version of chapter four, for revision.</p>${cards([['Nucleus', 'Holds DNA and runs the cell.', '#c9eedd'], ['Mitochondria', 'Turn food into usable energy.', '#d7e6fb'], ['Membrane', 'Decides what gets in and out.', '#f6dcea']])}`),
  music: page('Night drive playlist', '🎧', 'linear-gradient(150deg,#1b1035,#571845)', '#fbeffd', `<h1>Night drive</h1><p>Twelve tracks for an empty road.</p>${cards([['1. Streetlights', '3:42', '#7c3aed'], ['2. Second gear', '4:05', '#be185d'], ['3. Home by two', '5:11', '#1d4ed8']])}`),
  budget: page('Monthly budget', '📊', '#ffffff', '#1b1f2a', `<h1>Monthly budget</h1><p>On track. A little left over for the trip.</p><div style="display:flex;gap:26px;align-items:flex-end;height:300px;margin-top:30px">${[70, 45, 90, 60, 35, 80, 52].map((h, i) => `<div style="flex:1;height:${h}%;border-radius:12px 12px 0 0;background:${i % 2 ? '#22d3ee' : '#8b5cf6'}"></div>`).join('')}</div>`),
  plants: page('Balcony plant guide', '🪴', '#1d2b20', '#eef7ea', `<h1>Balcony plant guide</h1><p>Hard to kill, easy to love.</p>${cards([['Mint', 'Water daily. Keep it in its own pot.', '#2f6b3f'], ['Lavender', 'Full sun, dry feet.', '#5b4b8a'], ['Tomato', 'Give it a stick to lean on.', '#9b3d2e']])}`),
};
const routes = new Map(Object.entries(PAGES).map(([k, v]) => ['/' + k, v]));
const srv = createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(routes.get(q.url) || ''); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const open = async (path, w, h) => {
  const url = path.startsWith('chrome') ? path : base + path;
  await ev(`chrome.tabs.create({ url: '${url}', active: true }).then(() => 1)`);
  const t = await until(async () => (await targets()).find(t => t.type === 'page' && t.url === url), url);
  const s = await session(t.targetId);
  if (w) await size(s, w, h);
  await until(() => evalIn(s, `document.readyState === 'complete' && document.body.innerText.length >= 0`).catch(() => false), 'load ' + path);
  return s;
};

// icons: transparent background, drawn at 4x and scaled down by the browser's image filter
for (const n of ['tab-switcher', 'site-blocker']) for (const px of [16, 48, 128]) {
  // small sizes crop the store padding so the artwork stays readable in the toolbar
  const s = svg(n).replace('viewBox="0 0 128 128"', `viewBox="${px === 128 ? '0 0 128 128' : '14 14 100 100'}" width="${px}" height="${px}" style="display:block"`);
  routes.set(`/icon-${n}-${px}`, `<!doctype html><body style="margin:0">${s}`);
  const t = await open(`icon-${n}-${px}`, px, px);
  await t('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  writeFileSync(`${root}${n}/icons/${px}.png`, await shot(t, { clip: { x: 0, y: 0, width: px, height: px, scale: 1 } }));
}

// switcher screenshots: view each demo page so it gets a preview, then open the switcher on the last one
const out = `${root}tab-switcher/store/`;
// Size the real window so a page is exactly 1280x800: the switcher's frame ignores emulated sizes.
const probe = await open('trip');
const [dw, dh] = JSON.parse(await evalIn(probe, 'JSON.stringify([outerWidth - innerWidth, outerHeight - innerHeight])'));
await ev(`chrome.windows.getLastFocused().then(w => chrome.windows.update(w.id, { left: 0, top: 0, width: ${1280 + dw}, height: ${800 + dh} })).then(() => 1)`);
await until(() => evalIn(probe, 'innerWidth === 1280 && innerHeight === 800'), 'a 1280x800 page (screen too small?)');
let last;
for (const p of Object.keys(PAGES)) {
  if (p !== 'trip') last = await open(p);
  await until(() => ev(`chrome.storage.session.getKeys().then(k => k.includes('t:${base}${p}'))`), 'preview ' + p);
}
await ev(`chrome.tabs.query({}).then(ts => chrome.tabs.remove(ts.filter(t => !${JSON.stringify(Object.keys(PAGES).map(p => base + p))}.includes(t.url)).map(t => t.id))).then(() => 1)`);
await last('Emulation.setFocusEmulationEnabled', { enabled: true });
const switcher = async (file, theme, before = '1') => {
  await ev(`chrome.storage.sync.set(${JSON.stringify(theme)}).then(() => ${before}).then(() => chrome.tabs.query({ active: true, lastFocusedWindow: true })).then(([t]) => onShortcut('next', t)).then(() => 1)`);
  const f = await until(async () => {
    const t = (await targets()).find(t => t.type === 'iframe' && t.url.includes('switcher.html'));
    if (!t) return;
    const s = await session(t.targetId);
    return await evalIn(s, `document.documentElement.classList.contains('show') && document.querySelectorAll('.card').length === 6`).catch(() => false) && s;
  }, 'switcher');
  await sleep(500); // fade and preview swap finish
  writeFileSync(out + file, await shot(last));
  await evalIn(f, `dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), 1`);
  await until(async () => !(await evalIn(last, `!!document.getElementById('tsi-frame')`)), 'close');
};
await switcher('screenshot-1-switcher.png', { primary: '#a78bfa', secondary: '#22d3ee', dual: true, panelAlpha: 88 });
await switcher('screenshot-2-sleeping.png', { primary: '#fbbf24', secondary: '#f97316', dual: true, panel: '#16202b', panelAlpha: 90 },
  `chrome.tabs.query({ url: ['${base}trip', '${base}notes'] }).then(ts => Promise.all(ts.map(t => sleepTab(t.id))))`);

// control center and promo tile: composed pages
await ev(`chrome.storage.sync.set({ primary: '#a78bfa', secondary: '#22d3ee', dual: true, panel: '#242426', panelAlpha: 82 }).then(() => 1)`);
const pop = await open(await ev(`chrome.runtime.getURL('popup.html')`), 340, 690);
await evalIn(pop, `document.documentElement.style.overflow = 'hidden', 1`);
await size(pop, 340, await evalIn(pop, 'document.body.offsetHeight'));
await sleep(700);
const popImg = (await shot(pop)).toString('base64');
const css = `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;height:100vh;overflow:hidden;background:radial-gradient(circle at 78% 30%,#3a2a6b,transparent 55%),radial-gradient(circle at 10% 100%,#0f4a57,transparent 50%),#131218;color:#f5f3ff;font-family:"Segoe UI",system-ui}</style>`;
routes.set('/shot3', `${css}<div style="display:flex;align-items:center;gap:110px;height:100%;padding:0 100px"><div style="flex:1"><h1 style="font-size:60px;line-height:1.08;letter-spacing:-.03em;margin:0 0 20px">Make it yours</h1><p style="font-size:24px;line-height:1.5;color:#c9c5da;margin:0">Pick the frame and glow colors, the panel and its transparency, and how the frame moves.</p></div><img src="data:image/png;base64,${popImg}" style="height:690px;border-radius:18px;box-shadow:0 30px 90px #000a,0 0 0 1px #ffffff22"></div>`);
writeFileSync(out + 'screenshot-3-control-center.png', await shot(await open('shot3', 1280, 800)));
const win = (x, y, c, on) => `<div style="position:absolute;left:${x}px;top:${y}px;width:104px;height:66px;border-radius:10px;background:${c};${on ? 'outline:4px solid #a78bfa;outline-offset:5px;box-shadow:0 0 34px #22d3ee' : 'opacity:.75'}"></div>`;
routes.set('/promo', `${css}<div style="position:absolute;left:34px;top:38px;font-size:38px;font-weight:700;letter-spacing:-.03em">Tab switcher</div><div style="position:absolute;left:35px;top:90px;font-size:17px;color:#c9c5da">by Immerse</div>${win(34, 164, 'linear-gradient(135deg,#0f766e,#22d3ee)')}${win(168, 164, 'linear-gradient(135deg,#7c3aed,#db2777)', true)}${win(302, 164, 'linear-gradient(135deg,#f59e0b,#ef4444)')}`);
writeFileSync(out + 'promo-440x280.png', await shot(await open('promo', 440, 280)));
console.log('done');
srv.close(); chrome.kill(); process.exit(0);
