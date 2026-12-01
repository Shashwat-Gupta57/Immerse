// Holding the modifier and tapping the key fast must keep the switcher open. Usage: node tests/rapid-e2e.mjs
import { sleep, session, evalIn, targets, ev, check, chrome } from './harness.mjs';

for (const u of ['https://example.com/', 'https://example.org/', 'https://example.net/'])
  await ev(`chrome.tabs.create({ url: '${u}', active: true }).then(() => 1)`);
await sleep(2500);
await ev(`chrome.windows.getLastFocused().then(w => chrome.windows.update(w.id, { focused: true })).then(() => 1)`);
await sleep(500);
const page = (await targets()).find(t => t.type === 'page' && t.url === 'https://example.net/');
const p = await session(page.targetId);
await p('Emulation.setFocusEmulationEnabled', { enabled: true });

// Two quick presses: the second lands while the switcher is still opening (simulated by firing the command handler path).
await ev(`chrome.tabs.query({ url: 'https://example.net/' }).then(([t]) => {
  openSwitcher(t, 1);
  // second press ~30ms later, same as onCommand does
  setTimeout(async () => {
    for (let i = 0; i < 10; i++) {
      if (await chrome.runtime.sendMessage({ type: 'move', dir: 1 }).catch(() => false)) return;
      if (!opening) break;
      await new Promise(r => setTimeout(r, 50));
    }
  }, 30);
  return 1;
})`);
let frame;
for (let i = 0; i < 30 && !frame; i++) { frame = (await targets()).find(t => t.type === 'iframe' && t.url.includes('switcher.html')); if (!frame) await sleep(100); }
const f = await session(frame.targetId);
await sleep(800);
const sel = await evalIn(f, `[...document.querySelectorAll('.card')].findIndex(c => c.getAttribute('aria-selected') === 'true')`);
check('a press during opening still moves the selection', sel === 2, `selected card ${sel}`);

// The page says it lost focus (what happened when focus moved into the frame) while Chrome still has focus.
await evalIn(p, `document.getElementById('tsi-frame').contentWindow.postMessage('tsi-lost', '*'), 1`);
await evalIn(f, `dispatchEvent(new Event('blur')), 1`);
await sleep(600);
const stillOpen = await evalIn(p, `!!document.getElementById('tsi-frame')`);
const activeUrl = await ev(`chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => t.url)`);
check('a stray blur while Chrome is focused keeps it open', stillOpen && activeUrl === 'https://example.net/', JSON.stringify({ stillOpen, activeUrl }));

// Releasing the modifier still switches.
await evalIn(f, `dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt' })), 1`);
await sleep(800);
const after = await ev(`chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => t.url)`);
check('releasing the modifier switches tabs', after !== 'https://example.net/', after);

chrome.kill(); await new Promise(r => chrome.once('exit', r)); await sleep(1000); process.exit(0);
