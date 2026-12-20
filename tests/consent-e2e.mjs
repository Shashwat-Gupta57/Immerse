// No screenshot before the user allows previews, none on disk, all gone when switched off.
// Usage: node tests/consent-e2e.mjs
import { sleep, chrome, session, evalIn, targets, ev, check } from './harness.mjs';

const count = () => ev(`chrome.storage.session.getKeys().then(k => k.filter(x => x.startsWith('t:')).length)`);
const until = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(100); } return false; };
const pageAt = async end => { let t; await until(async () => (t = (await targets()).find(t => t.type === 'page' && t.url.endsWith(end)))); return session(t.targetId); };
const visit = url => ev(`chrome.tabs.create({ url: '${url}', active: true }).then(() => 1)`);

const w = await pageAt('/welcome.html');
check('the welcome page opens on install', !!w);
await ev(`self.__caps = 0, self.__real = chrome.tabs.captureVisibleTab, chrome.tabs.captureVisibleTab = (...a) => (self.__caps++, self.__real(...a)), 1`);
await visit('https://example.org/');
await sleep(2500); // a capture would have happened by now
await ev(`chrome.tabs.query({ url: 'https://example.org/' }).then(([t]) => onShortcut('next', t)).then(() => 1)`);
const opened = await until(async () => (await targets()).some(t => t.type === 'iframe' && t.url.includes('switcher.html')));
check('the switcher works without previews', opened);
check('no screenshot is taken before the user agrees', (await ev(`self.__caps`)) === 0 && (await count()) === 0);

await evalIn(w, `document.getElementById('yes').click(), 1`);
await until(() => ev(`previewsOn`));
await visit('https://example.net/');
check('after "Allow previews" a viewed page gets one', await until(async () => (await count()) > 0));
check('previews are not written to disk storage', (await ev(`chrome.storage.local.getKeys().then(k => k.join())`)) === 'previews');
check('the switcher frame can read previews from memory', await (async () => {
  await ev(`chrome.tabs.query({ url: 'https://example.net/' }).then(([t]) => onShortcut('next', t)).then(() => 1)`);
  return until(async () => {
    for (const t of (await targets()).filter(t => t.type === 'iframe' && t.url.includes('switcher.html')))
      if (await evalIn(await session(t.targetId), `[...document.querySelectorAll('.thumb')].some(t => t.style.backgroundImage.includes('data:image/jpeg'))`).catch(() => false)) return true;
    return false;
  });
})());

await visit(await ev(`chrome.runtime.getURL('popup.html')`));
const pop = await pageAt('/popup.html');
await until(() => evalIn(pop, `!!document.getElementById('previews')?.checked`));
await evalIn(pop, `document.getElementById('previews').click(), 1`);
check('switching previews off deletes them all', await until(async () => (await count()) === 0));
await ev(`self.__caps = 0`);
await visit('https://example.com/?off');
await sleep(2000);
check('...and stops taking screenshots', (await ev(`self.__caps`)) === 0);

chrome.kill(); await new Promise(r => chrome.once('exit', r)); process.exit(0);
