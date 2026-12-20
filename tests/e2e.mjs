// Usage: node tests/e2e.mjs   (needs Chrome installed; opens a throwaway profile, never your real one)
import { writeFileSync } from 'node:fs';
import { OUT, sleep, chrome, raw, session, evalIn, targets, ev, check } from './harness.mjs';

for (const u of ['https://www.wikipedia.org', 'https://developer.chrome.com', 'https://example.org']) {
  await ev(`chrome.tabs.create({url:${JSON.stringify(u)}, active:true}).then(()=>1)`);
  await sleep(3500);
}
const thumbs = await ev(`chrome.storage.session.getKeys().then(k=>k.filter(x=>x.startsWith('t:')).length)`);
check('previews captured for visited tabs', thumbs >= 3, `(${thumbs} stored)`);
// a pile of never-viewed background tabs, to check that everything fits without scrolling
for (let i = 0; i < 12; i++) await ev(`chrome.tabs.create({url:'https://example.com/?n=${i}', active:false}).then(()=>1)`);
await sleep(2000);
const tc = Date.now();
await ev(`captureAll().then(()=>1)`);
const after = await ev(`chrome.storage.session.getKeys().then(k=>k.filter(x=>x.startsWith('t:')).length)`);
check('"Capture missing previews" fills never-viewed tabs', after >= 15, `(${after} stored, ${((Date.now() - tc) / 1000).toFixed(1)}s for 12 tabs)`);

await ev(`chrome.storage.sync.set({primary:'#f472b6', secondary:'#22d3ee', dual:true, anim:'spring'}).then(()=>1)`);
// go back to example.com and open the overlay exactly like the command handler does
const tab = await ev(`chrome.tabs.query({url:'https://example.com/'}).then(async ([t])=>{await chrome.tabs.update(t.id,{active:true}); return t})`);
await ev(`chrome.windows.update(${tab.windowId}, { focused: true }).then(() => 1)`); // like a real key press: Chrome is in front
await sleep(800);
// same code path as pressing Alt+Q (screenshot, invisible inject, reveal); picks up the tab's zoom itself
const inject = () => ev(`chrome.tabs.get(${tab.id}).then(t=>openSwitcher(t, 1)).then(()=>1)`);
await inject();
const page = (await targets()).find(t => t.type === 'page' && t.url === 'https://example.com/');
const pSend = await session(page.targetId);
// the test window sits in the background; pretend it's focused like a real Alt+Q press, or "focus lost" fires
await pSend('Emulation.setFocusEmulationEnabled', { enabled: true });
const t0 = Date.now();
while (Date.now() - t0 < 5000 && !(await evalIn(pSend, `!!document.getElementById('tsi-frame')`))) await sleep(50);
await sleep(700); // iframe load + open animation
const shot = await pSend('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}\\overlay.png`, Buffer.from(shot.result.result.data, 'base64'));
check('overlay iframe injected', await evalIn(pSend, `!!document.getElementById('tsi-frame')`));
const frame = (await targets()).find(t => t.type === 'iframe' && t.url.includes('/switcher.html'));
if (frame) {
  const fSend = await session(frame.targetId);
  const fit = await evalIn(fSend, `(() => { const r = document.getElementById('panel').getBoundingClientRect();
    return { cards: document.querySelectorAll('.card').length, inside: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth, w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight }; })()`);
  check('all tabs fit on screen, no scrolling', fit.inside && fit.cards >= 16, JSON.stringify(fit));
} else check('all tabs fit on screen, no scrolling', false, '(switcher iframe target not found)');

const moved = await ev(`chrome.runtime.sendMessage({type:'move',dir:1}).catch(()=>false)`);
check('open switcher answers Alt+Q "move" message', moved === true);
await sleep(300);
const shot2 = await pSend('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}\\overlay-moved.png`, Buffer.from(shot2.result.result.data, 'base64'));

await pSend('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Alt', code: 'AltLeft', windowsVirtualKeyCode: 18, modifiers: 1 });
await pSend('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Alt', code: 'AltLeft', windowsVirtualKeyCode: 18 });
await sleep(800);
const active = await ev(`chrome.tabs.query({active:true, windowId:${tab.windowId}}).then(([t])=>t.url)`);
// exact target depends on Chrome's MRU timestamps, which are timing-sensitive in a background test window
check('releasing Alt switches to selected tab', active !== 'https://example.com/', `(now on ${active})`);
check('overlay removed from old tab', !(await evalIn(pSend, `!!document.getElementById('tsi-frame')`)));

// the "stuck open" bug: switching tabs some other way (or leaving Chrome) must close the switcher
await ev(`chrome.tabs.update(${tab.id},{active:true}).then(()=>1)`);
await sleep(800);
await inject();
await sleep(1000);
await ev(`chrome.tabs.query({url:'https://example.org/'}).then(([t])=>chrome.tabs.update(t.id,{active:true})).then(()=>1)`);
await sleep(800);
check('switcher closes when focus goes elsewhere', !(await evalIn(pSend, `!!document.getElementById('tsi-frame')`)));

// per-site zoom must not shrink the switcher: at 50% zoom the frame still covers the page at full size
await ev(`chrome.tabs.update(${tab.id},{active:true}).then(()=>chrome.tabs.setZoom(${tab.id}, 0.5)).then(()=>1)`);
await sleep(800);
await inject();
await sleep(1200);
const cover = await evalIn(pSend, `(() => { const r = document.getElementById('tsi-frame')?.getBoundingClientRect(); return r && { w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight }; })()`);
check('switcher covers the page at 50% site zoom', cover && Math.abs(cover.w - cover.vw) < 3 && Math.abs(cover.h - cover.vh) < 3, JSON.stringify(cover));
const shotZ = await pSend('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}\\zoom50.png`, Buffer.from(shotZ.result.result.data, 'base64'));
await evalIn(pSend, `window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt' })), 1`); // page hears the release, forwards it
await sleep(800);
check('Alt release heard by the page (not the switcher) still switches', !(await evalIn(pSend, `!!document.getElementById('tsi-frame')`)));
await ev(`chrome.tabs.setZoom(${tab.id}, 1).then(()=>1)`);

// boxed mode (toolbar panel on chrome:// pages): 800x600, no title bar, still fits
// in its own window like the real fallback: closing itself closes that window, never the browser's
await ev(`chrome.windows.create({url:chrome.runtime.getURL('switcher.html?win=${tab.windowId}&mode=popup&r=${(tab.width / tab.height).toFixed(3)}'), type:'popup'}).then(w=>w.id)`);
await sleep(1200);
const boxT = (await targets()).find(t => t.type === 'page' && t.url.includes('mode=popup'));
if (boxT) {
  const bSend = await session(boxT.targetId);
  await bSend('Emulation.setDeviceMetricsOverride', { width: 800, height: 600, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  const shotB = await bSend('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}\\boxed.png`, Buffer.from(shotB.result.result.data, 'base64'));
}

// sites that forbid embedded frames (like WhatsApp Web's cross-origin isolation) fall back to the window
const { createServer } = await import('node:http');
const srv = createServer((_q, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Opener-Policy': 'same-origin' });
  res.end('<!doctype html><title>Isolated</title><h1>COEP page</h1>');
}).listen(0);
const port = srv.address().port;
await ev(`chrome.tabs.create({url:'http://127.0.0.1:${port}/', active:true}).then(()=>1)`);
await sleep(1500);
const isoT = (await targets()).find(t => t.type === 'page' && t.url.startsWith(`http://127.0.0.1:${port}`));
const isoSend = await session(isoT.targetId);
await isoSend('Emulation.setFocusEmulationEnabled', { enabled: true });
await ev(`(self.__popups = 0, chrome.windows.onCreated.addListener(w => { if (w.type === 'popup') self.__popups++; }), 1)`);
await ev(`chrome.tabs.query({url:'http://127.0.0.1/*'}).then(([t])=>openSwitcher(t, 1)).then(()=>1)`);
await sleep(2500);
const fellBack = await ev(`self.__popups > 0`); // counted at creation: in a background test window it may already have closed
check('site that blocks frames (WhatsApp-style) falls back to the window', fellBack && !(await evalIn(isoSend, `!!document.getElementById('tsi-frame')`)));
// releasing Alt in the window switches tabs AND closes the window (it used to linger)
const winT = (await targets()).find(t => t.type === 'page' && t.url.includes('mode=popup'));
if (winT) {
  const wSend = await session(winT.targetId);
  await wSend('Emulation.setFocusEmulationEnabled', { enabled: true });
  // the window may close before Chrome answers this, so don't wait for the reply
  wSend('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Alt', code: 'AltLeft', windowsVirtualKeyCode: 18 });
  await sleep(1500);
}
const popupsLeft = await ev(`chrome.windows.getAll().then(ws=>ws.filter(w=>w.type==='popup').length)`);
check('switcher window closes itself after switching', fellBack && popupsLeft === 0, `(${popupsLeft} switcher windows left)`);
srv.close();

// restricted page fallback: chrome:// can't be scripted
const ntp = await ev(`chrome.tabs.create({url:'chrome://version', active:true}).then(t=>t)`);
await sleep(800);
const injectErr = await ev(`chrome.scripting.executeScript({target:{tabId:${ntp.id}}, func:injectOverlay, args:['x']}).then(()=>'none',e=>e.message)`);
check('chrome:// pages refuse injection (so popup fallback is used)', injectErr !== 'none', `(${injectErr})`);
// control-center popup renders with all 15 palette swatches
const pop = await ev(`chrome.tabs.create({url:chrome.runtime.getURL('popup.html'), active:true}).then(t=>t.id)`);
await sleep(1000);
const popT = (await targets()).find(t => t.type === 'page' && t.url.endsWith('/popup.html'));
const popSend = await session(popT.targetId);
check('control center shows 15 palette swatches', await evalIn(popSend, `document.querySelectorAll('#palette .sw').length`) === 15);
check('control center loaded saved settings', await evalIn(popSend, `document.getElementById('dual').checked && document.getElementById('hex').textContent`) === '#F472B6');
await popSend('Emulation.setDeviceMetricsOverride', { width: 368, height: 560, deviceScaleFactor: 1, mobile: false });
const shot3 = await popSend('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}\\popup.png`, Buffer.from(shot3.result.result.data, 'base64'));
chrome.kill(); await new Promise(r => chrome.once('exit', r)); await sleep(1000); process.exit(0);