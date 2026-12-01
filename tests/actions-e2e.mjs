// Close (x) and "free up memory" buttons on switcher cards. Usage: node tests/actions-e2e.mjs
import { sleep, session, evalIn, targets, ev, check, chrome } from './harness.mjs';

for (const u of ['https://example.org/', 'https://example.com/?b', 'https://example.com/?c', 'https://example.net/'])
  await ev(`chrome.tabs.create({ url: '${u}', active: true }).then(() => 1)`);
await sleep(3000);
await ev(`chrome.windows.getLastFocused().then(w => chrome.windows.update(w.id, { focused: true })).then(() => 1)`);
await sleep(500);
const page = (await targets()).find(t => t.type === 'page' && t.url === 'https://example.net/');
const p = await session(page.targetId);
await p('Emulation.setFocusEmulationEnabled', { enabled: true });
await ev(`chrome.tabs.query({ url: 'https://example.net/' }).then(([t]) => onShortcut('next', t)).then(() => 1)`);
await sleep(800);
let f = await session((await targets()).find(t => t.type === 'iframe' && t.url.includes('switcher.html')).targetId);
// DevTools can drop its link to the frame when another tab is discarded; reattach (the switcher itself stays)
const reattach = async () => { const t = (await targets()).find(t => t.type === 'iframe' && t.url.includes('switcher.html')); if (t) f = await session(t.targetId); return !!t; };
const titles = () => evalIn(f, `[...document.querySelectorAll('.card')].map(c => c.title)`);
const tabCount = () => ev(`chrome.tabs.query({ currentWindow: true }).then(t => t.length)`);

const before = await titles(), countBefore = await tabCount();
check('current tab card has no buttons', await evalIn(f, `document.querySelectorAll('.card')[0].querySelectorAll('.act').length === 0`));
check('other cards have sleep + close', await evalIn(f, `document.querySelectorAll('.card')[1].querySelectorAll('.act').length === 2`));

// free up memory on card 2
await evalIn(f, `document.querySelectorAll('.card')[2].querySelector('.act.sleep').click(), 1`);
await sleep(800);
check('switcher still open after freeing memory', await reattach() && await evalIn(p, `!!document.getElementById('tsi-frame')`));
const asleep = await evalIn(f, `document.querySelectorAll('.card')[2].classList.contains('asleep')`);
const t0 = Date.now();
let discarded = 0; // greying the icon, then discarding, takes a moment
while (!discarded && Date.now() - t0 < 5000) { discarded = await ev(`chrome.tabs.query({ discarded: true }).then(t => t.length)`); if (!discarded) await sleep(100); }
check('"free up memory" discards the tab and marks it sleeping', asleep && discarded === 1, `asleep=${asleep} discarded=${discarded} after ${800 + Date.now() - t0}ms`);
const icon = await ev(`chrome.tabs.query({ discarded: true }).then(([t]) => t.favIconUrl || '')`);
check('the sleeping tab keeps a grey icon in the tab strip', icon.startsWith('data:image/png'), icon.slice(0, 40));

// close card 1 (selected): switcher stays open, card gone, selection still valid
await evalIn(f, `document.querySelectorAll('.card')[1].querySelector('.act.close').click(), 1`);
await sleep(800);
const after = await titles(), countAfter = await tabCount();
const open = await evalIn(p, `!!document.getElementById('tsi-frame')`);
const selOk = await evalIn(f, `document.querySelectorAll('.card[aria-selected="true"]').length === 1`);
check('x closes the tab and the switcher stays open', open && countAfter === countBefore - 1 && after.length === before.length - 1 && selOk, JSON.stringify({ countBefore, countAfter, selOk }));

// Delete key closes the highlighted tab
await evalIn(f, `dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete' })), 1`);
await sleep(800);
check('Delete closes the highlighted tab', (await tabCount()) === countAfter - 1);

chrome.kill(); await new Promise(r => chrome.once('exit', r)); await sleep(1000); process.exit(0);
