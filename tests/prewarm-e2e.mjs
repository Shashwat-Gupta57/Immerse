// Instant open: holding Alt/Ctrl loads the switcher hidden; the shortcut only reveals it. Usage: node tests/prewarm-e2e.mjs
import { sleep, session, evalIn, targets, ev, check, chrome } from './harness.mjs';

for (const u of ['https://example.org/', 'https://example.net/'])
  await ev(`chrome.tabs.create({ url: '${u}', active: true }).then(() => 1)`);
await sleep(2500);
await ev(`chrome.windows.getLastFocused().then(w => chrome.windows.update(w.id, { focused: true })).then(() => 1)`);
await sleep(500);
const page = (await targets()).find(t => t.type === 'page' && t.url === 'https://example.net/');
const p = await session(page.targetId);
await p('Emulation.setFocusEmulationEnabled', { enabled: true });
const key = (type, k) => p('Input.dispatchKeyEvent', k === 'Control'
  ? { type, key: 'Control', code: 'ControlLeft', windowsVirtualKeyCode: 17, modifiers: type === 'keyUp' ? 0 : 2 }
  : { type, key: 'Alt', code: 'AltLeft', windowsVirtualKeyCode: 18, modifiers: type === 'keyUp' ? 0 : 1 });
const frameState = () => evalIn(p, `(() => { const f = document.getElementById('tsi-frame'); return f ? getComputedStyle(f).visibility : 'none'; })()`);

// Ctrl alone (as in Ctrl+C): a hidden switcher loads, never shows, and goes away after release
await p('Runtime.evaluate', { expression: `document.body.insertAdjacentHTML('beforeend', '<input id=x>'); document.getElementById('x').focus()` });
await key('rawKeyDown', 'Control');
await sleep(700);
const warm = await frameState();
const kept = await evalIn(p, `document.activeElement.id`);
check('holding Ctrl loads the switcher hidden', warm === 'hidden', warm);
check('the hidden switcher does not take focus from the page', kept === 'x', kept);
await key('keyUp', 'Control');
await sleep(1500);
const gone = await frameState();
const still = await ev(`chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => t.url)`);
check('released without the shortcut: it goes away, no tab switch', gone === 'none' && still === 'https://example.net/', `${gone} ${still}`);

// Unchanged page: the next Alt/Ctrl press takes no screenshot. A change (scroll, DOM edit) does.
await ev(`self.__caps = 0, self.__real ??= chrome.tabs.captureVisibleTab, chrome.tabs.captureVisibleTab = (...a) => (self.__caps++, self.__real(...a)), 1`);
await key('rawKeyDown', 'Control'); await sleep(500); await key('keyUp', 'Control'); await sleep(1300);
const capsSame = await ev(`self.__caps`);
await evalIn(p, `document.body.append('changed'), 1`);
await key('rawKeyDown', 'Control'); await sleep(500); await key('keyUp', 'Control'); await sleep(1300);
const capsChanged = await ev(`self.__caps`);
check('no screenshot when the page has not changed', capsSame === 0, `${capsSame} captures`);
check('a changed page is screenshotted again', capsChanged === 1, `${capsChanged} captures`);

// Alt held, then the shortcut: it shows almost immediately
await key('rawKeyDown', 'Alt');
await sleep(700);
const t0 = Date.now();
await ev(`chrome.tabs.query({ url: 'https://example.net/' }).then(([t]) => onShortcut('next', t)).then(() => 1)`);
const tShow = Date.now() - t0;
const vis = await frameState();
check('the shortcut reveals the ready switcher', vis === 'visible', `${vis}, shown ${tShow}ms after the shortcut`);
await sleep(300);
const frame = (await targets()).find(t => t.type === 'iframe' && t.url.includes('switcher.html'));
const f = await session(frame.targetId);
const sel = await evalIn(f, `({ show: document.documentElement.classList.contains('show'), sel: [...document.querySelectorAll('.card')].findIndex(c => c.getAttribute('aria-selected') === 'true') })`);
check('it fades in with the next tab selected', sel.show && sel.sel === 1, JSON.stringify(sel));
// second press while held moves on; releasing switches
await ev(`onShortcut('next').then(() => 1)`);
await sleep(200);
const sel2 = await evalIn(f, `[...document.querySelectorAll('.card')].findIndex(c => c.getAttribute('aria-selected') === 'true')`);
check('a second press moves the selection', sel2 === 2, String(sel2));
await key('keyUp', 'Alt');
await sleep(800);
const now = await ev(`chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => t.url)`);
check('releasing Alt switches tabs', now !== 'https://example.net/', now);

// quick tap: Alt released just before the shortcut's reveal lands still switches
const p2 = await session((await targets()).find(t => t.type === 'page' && t.url === now).targetId);
await p2('Emulation.setFocusEmulationEnabled', { enabled: true });
await p2('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Alt', code: 'AltLeft', windowsVirtualKeyCode: 18, modifiers: 1 });
await sleep(600);
await p2('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Alt', code: 'AltLeft', windowsVirtualKeyCode: 18 });
await ev(`chrome.tabs.query({ url: '${now}' }).then(([t]) => onShortcut('next', t)).then(() => 1)`);
await sleep(1000);
const after = await ev(`chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => t.url)`);
check('quick Alt+Q tap switches right away', after !== now, `${now} -> ${after}`);

chrome.kill(); await new Promise(r => chrome.once('exit', r)); await sleep(1000); process.exit(0);
