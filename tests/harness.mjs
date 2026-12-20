import { writeFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
// Shared test harness: launches a throwaway Chrome profile (never your real one), loads the extension,
// and connects to its service worker. Used by e2e.mjs and blocker-e2e.mjs.
const OUT = process.argv[2] ?? tmpdir() + '\\tsi-e2e', 
  self = process.argv[1].split(/[\\/]/).pop(),
  EXT = process.argv[3] ?? fileURLToPath(new URL(self.startsWith('blocker') ? '../site-blocker' : self.startsWith('agent') ? '..' : '../tab-switcher', import.meta.url));
const sleep = ms => new Promise(r => setTimeout(r, ms));
rmSync(`${OUT}\\profile`, { recursive: true, force: true });
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  `--user-data-dir=${OUT}\\profile`, '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
  '--no-first-run', '--window-size=1280,800', ...(process.env.CHROME_ARGS?.split(' ') ?? []),
  // the test window usually sits behind other windows; without this Chrome stops painting it and captures fail
  '--disable-features=CalculateNativeWinOcclusion', '--disable-backgrounding-occluded-windows', 'https://example.com'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let id = 0, buf = ''; const pending = new Map();
const listeners = []; // CDP events (e.g. Fetch.requestPaused)
const onEvent = fn => listeners.push(fn);
chrome.stdio[4].on('data', d => {
  buf += d; let i;
  while ((i = buf.indexOf('\0')) >= 0) {
    const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
    if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method) for (const fn of listeners) fn(m);
  }
});
// timeout: a target that closes mid-command (switcher window closing itself) never replies
const raw = (method, params = {}, sessionId) => new Promise(r => {
  const i = ++id; pending.set(i, r);
  setTimeout(() => { if (pending.delete(i)) r({ error: { message: `timeout: ${method}` } }); }, 30000);
  chrome.stdio[3].write(JSON.stringify({ id: i, method, params, sessionId }) + '\0');
});
const session = async targetId => { const s = (await raw('Target.attachToTarget', { targetId, flatten: true })).result.sessionId; return (m, p) => raw(m, p, s).then(x => ({ result: x })); };
const evalIn = async (send, expr) => {
  const r = (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.result;
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
await sleep(2000);
const load = await raw('Extensions.loadUnpacked', { path: EXT });
if (!load.result) { console.log('loadUnpacked failed', JSON.stringify(load)); process.exit(1); }
const extId = load.result.id; console.log('loaded extension', extId);
await sleep(1000);
const targets = async () => (await raw('Target.getTargets')).result.targetInfos;
const swInfo = (await targets()).find(t => t.type === 'service_worker' && t.url.startsWith(`chrome-extension://${extId}/`));
const swSend = await session(swInfo.targetId);
const ev = e => evalIn(swSend, e);
// The tab switcher opens its welcome page and takes no screenshots until the user agrees; agree for the other tests.
if (!self.startsWith('consent') && await ev(`typeof previewsOn !== 'undefined'`)) {
  await ev(`chrome.storage.local.set({ previews: true }).then(() => chrome.tabs.query({})).then(ts => chrome.tabs.remove(ts.filter(t => (t.pendingUrl || t.url).endsWith('/welcome.html')).map(t => t.id))).then(() => 1)`);
  await sleep(500);
}
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${extra}`);
export { OUT, sleep, chrome, raw, session, evalIn, targets, ev, check, extId, onEvent };
