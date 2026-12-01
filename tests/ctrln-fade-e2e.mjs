// "Ctrl+N opens a tab" and the switcher fade-in, in a real Chrome. Usage: node tests/ctrln-fade-e2e.mjs
import { sleep, chrome, session, evalIn, targets, ev, check } from './harness.mjs';

const normalWindows = () => ev(`chrome.windows.getAll({ windowTypes: ['normal'] }).then(ws => ws.length)`);
await ev(`chrome.windows.getLastFocused().then(w => chrome.windows.update(w.id, { focused: true })).then(() => 1)`);
await sleep(500);
const before = await normalWindows();

// off by default: a new window stays a window
await ev(`chrome.windows.create({ url: 'chrome://newtab/' }).then(() => 1)`);
await sleep(1200);
check('off by default: new windows stay windows', (await normalWindows()) === before + 1);
await ev(`chrome.windows.getAll({ populate: true, windowTypes: ['normal'] }).then(ws => chrome.windows.remove(ws.at(-1).id)).then(() => 1)`);
await sleep(800);

// on: a new window with just a New Tab (what Ctrl+N makes) folds into the previous window as a tab
await ev(`chrome.storage.sync.set({ ctrlNTab: true }).then(() => 1)`);
await ev(`chrome.windows.getAll({ windowTypes: ['normal'] }).then(([w]) => chrome.windows.update(w.id, { focused: true })).then(() => 1)`);
await sleep(500);
const tabsBefore = await ev(`chrome.tabs.query({}).then(t => t.length)`);
await ev(`chrome.windows.create({ url: 'chrome://newtab/' }).then(() => 1)`);
await sleep(1500);
const [wins, tabsAfter, activeUrl] = await Promise.all([normalWindows(), ev(`chrome.tabs.query({}).then(t => t.length)`), ev(`chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => t.pendingUrl || t.url)`)]);
check('on: the new window becomes a tab in the existing window', wins === before && tabsAfter === tabsBefore + 1 && /newtab/.test(activeUrl), JSON.stringify({ wins, before, tabsAfter, activeUrl }));

// a window opened with a real page (dragged-out tab, "open link in new window") is left alone
await ev(`chrome.windows.create({ url: 'https://example.org/' }).then(() => 1)`);
await sleep(1500);
check('windows opened with a page are left alone', (await normalWindows()) === before + 1);
await ev(`chrome.windows.getAll({ populate: true, windowTypes: ['normal'] }).then(ws => chrome.windows.remove(ws.at(-1).id)).then(() => 1)`);
await ev(`chrome.storage.sync.set({ ctrlNTab: false }).then(() => 1)`);
await sleep(800);

// fade-in: the switcher stays transparent until it's on screen, then fades in
await ev(`chrome.tabs.create({ url: 'https://example.com/?fade', active: true }).then(() => 1)`);
await sleep(2000);
const page = (await targets()).find(t => t.type === 'page' && t.url === 'https://example.com/?fade');
const p = await session(page.targetId);
await p('Emulation.setFocusEmulationEnabled', { enabled: true });
await ev(`chrome.tabs.query({ url: 'https://example.com/?fade' }).then(([t]) => openSwitcher(t, 1)).then(() => 1)`);
let frame;
for (let i = 0; i < 20 && !frame; i++) { frame = (await targets()).find(t => t.type === 'iframe' && t.url.includes('switcher.html')); if (!frame) await sleep(100); }
const f = await session(frame.targetId);
await sleep(600);
const state = await evalIn(f, `({ show: document.documentElement.classList.contains('show'), opacity: getComputedStyle(document.documentElement).opacity, cards: document.querySelectorAll('.card').length })`);
check('switcher fades in once visible', state.show && state.opacity === '1' && state.cards > 0, JSON.stringify(state));
check('the frame is visible on the page', await evalIn(p, `getComputedStyle(document.getElementById('tsi-frame')).visibility === 'visible'`));

chrome.kill(); await new Promise(r => chrome.once('exit', r)); await sleep(1000); process.exit(0);
