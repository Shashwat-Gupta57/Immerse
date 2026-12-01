// Site blocker in a real Chrome. Usage: node tests/blocker-e2e.mjs   (throwaway profile, never your real one)
import { writeFileSync } from 'node:fs';
import { OUT, sleep, chrome, session, evalIn, targets, ev, check } from './harness.mjs';

const BLOCKED = await ev(`chrome.runtime.getURL('blocker/blocked.html')`);
const tabUrl = id => ev(`chrome.tabs.get(${id}).then(t => t.pendingUrl || t.url)`);
const go = (id, url) => ev(`chrome.tabs.update(${id}, { url: ${JSON.stringify(url)} }).then(() => 1)`);
const newTab = url => ev(`chrome.tabs.create({ url: ${JSON.stringify(url)}, active: true }).then(t => t.id)`);
// `match` ending in '$' must match the end of the URL exactly (several block pages can share a prefix)
const pageTarget = async (match) => {
  const hit = url => match.endsWith('$') ? url.endsWith(match.slice(0, -1)) : url.includes(match);
  for (let i = 0; i < 20; i++) {
    const t = (await targets()).find(t => t.type === 'page' && hit(t.url));
    if (t) return session(t.targetId);
    await sleep(250);
  }
};
// polls until the tab reaches `want` (up to 5s); returns [url, ms]
const arrives = async (id, want) => {
  const t0 = Date.now();
  let url;
  while (Date.now() - t0 < 5000) { url = await tabUrl(id); if (url === want) break; await sleep(100); }
  return [url, Date.now() - t0];
};
const edit = js => ev(`getBlocker().then(b => { ${js}; return saveBlocker(b); }).then(() => 1)`);

// 1. a tab already open on the site gets redirected when the rule is added
const early = await newTab('https://example.org/early');
await sleep(2000);
await edit(`const r = addRule(b, 'example.org'); Object.assign(r, { allowMinutes: true, minutes: 1, allowOnce: true, allowToday: true })`);
await sleep(1500);
check('rule is active in Chrome', (await ev(`chrome.declarativeNetRequest.getDynamicRules().then(r => r.length)`)) === 1);
check('tab already on the site is sent to the block page', (await tabUrl(early)).startsWith(BLOCKED), await tabUrl(early));

// 2. new visits (subdomain too) are blocked before loading, keeping the original address
const t1 = await newTab('https://www.example.org/some/page?x=1');
await sleep(1500);
check('new visit lands on the block page with the original address', (await tabUrl(t1)) === `${BLOCKED}?r=1&u=https://www.example.org/some/page?x=1`, await tabUrl(t1));
check('other sites are not blocked', !(await tabUrl(await newTab('https://example.com/'))).startsWith(BLOCKED));
await sleep(800);

// 3. block page shows exactly the unlock buttons switched on
await ev(`chrome.tabs.update(${t1}, { active: true }).then(() => 1)`);
let bp = await pageTarget('blocked.html?r=1&u=https://www.example.org/some');
await sleep(500);
const labels = await evalIn(bp, `[...document.querySelectorAll('#unlocks button')].map(b => b.textContent)`);
check('block page shows the 3 unlock buttons', JSON.stringify(labels) === '["Allow 1 min","Allow this time","Allow today"]', JSON.stringify(labels));
const shotB = await bp('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}\\blocked-default.png`, Buffer.from(shotB.result.result.data, 'base64'));

// 4. "Allow this time": only this tab gets through, and only until it leaves the site
await evalIn(bp, `document.querySelectorAll('#unlocks button')[1].click(), 1`);
await sleep(1500);
check('"Allow this time" opens the site in this tab', (await tabUrl(t1)) === 'https://www.example.org/some/page?x=1', await tabUrl(t1));
const t2 = await newTab('https://example.org/');
await sleep(1200);
check('...while other tabs stay blocked', (await tabUrl(t2)).startsWith(BLOCKED));
await go(t1, 'https://example.com/');
await sleep(1200);
await go(t1, 'https://example.org/again');
await sleep(1200);
check('...and it ends once the tab leaves the site', (await tabUrl(t1)).startsWith(BLOCKED), await tabUrl(t1));

// 5. "Allow N min": site opens, badge counts down, and it re-blocks (incl. open tabs) on expiry
await ev(`chrome.tabs.update(${t2}, { active: true }).then(() => 1)`);
bp = await pageTarget('blocked.html?r=1&u=https://example.org/$');
await evalIn(bp, `document.querySelectorAll('#unlocks button')[0].click(), 1`);
const [u5, ms5] = await arrives(t2, 'https://example.org/');
check('"Allow 1 min" opens the site', u5 === 'https://example.org/', `${u5} after ${ms5}ms`);
if (u5 !== 'https://example.org/') console.log('      debug:', await ev(`Promise.all([chrome.storage.local.get('blocker:allows'), chrome.declarativeNetRequest.getDynamicRules(), chrome.declarativeNetRequest.getSessionRules(), chrome.storage.session.get('blocker:once')]).then(r => JSON.stringify(r))`));
check('...and the toolbar badge shows the time left', (await ev(`chrome.action.getBadgeText({})`)) === '1m');
await ev(`chrome.storage.local.get('blocker:allows').then(o => { o['blocker:allows'][1].until = Date.now() - 1; return chrome.storage.local.set(o); }).then(() => syncBlocker()).then(() => 1)`);
await sleep(1200);
check('...then blocks again when time is up, including the open tab', (await tabUrl(t2)).startsWith(BLOCKED) && (await ev(`chrome.action.getBadgeText({})`)) === '', await tabUrl(t2));

// 6. "Allow today" lasts until midnight
bp = await pageTarget('blocked.html?r=1&u=https://example.org/$');
await evalIn(bp, `document.querySelectorAll('#unlocks button')[2].click(), 1`);
const [u6, ms6] = await arrives(t2, 'https://example.org/');
console.log(`      (allow today arrived after ${ms6}ms)`);
const until = await ev(`chrome.storage.local.get('blocker:allows').then(o => o['blocker:allows'][1]?.until)`);
const midnight = new Date(); midnight.setHours(24, 0, 0, 0);
check('"Allow today" opens the site until midnight', (await tabUrl(t2)) === 'https://example.org/' && until === midnight.getTime(), `${await tabUrl(t2)} until ${new Date(until)}`);
await ev(`chrome.storage.local.set({ 'blocker:allows': {} }).then(() => syncBlocker()).then(() => 1)`);
await sleep(1200);

// 7. custom pages run their own JS (sandboxed), shared page by default and per-site override
const custom = who => `<!doctype html><html><head><title>x</title></head><body><h1 id="h"></h1><script>document.title = '${who}:' + IMMERSE.site; document.getElementById('h').textContent = IMMERSE.site + ' is off limits';</script></body></html>`;
await ev(`chrome.storage.local.set({ 'page:shared': ${JSON.stringify(custom('shared'))}, 'page:1': ${JSON.stringify(custom('own'))} }).then(() => 1)`);
const frameTitle = async () => {
  for (let i = 0; i < 20; i++) {
    for (const f of (await targets()).filter(t => t.type === 'iframe' && t.url.includes('sandbox.html'))) {
      const title = await evalIn(await session(f.targetId), 'document.title').catch(() => '');
      if (title && title !== 'Block page') return title;
    }
    await sleep(250);
  }
  return '';
};
await ev(`chrome.tabs.remove([${early}, ${t1}, ${t2}]).then(() => 1)`); // only the new tab's block page below
let t3 = await newTab('https://example.org/');
await sleep(1500);
check('shared custom page runs its JS (with the blocked site)', (await frameTitle()) === 'shared:example.org');
bp = await pageTarget('blocked.html?r=1&u=https://example.org/$');
const shotC = await bp('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}\\blocked-custom.png`, Buffer.from(shotC.result.result.data, 'base64'));
check('custom page is sandboxed (no extension access)', (await (async () => {
  const f = (await targets()).find(t => t.type === 'iframe' && t.url.includes('sandbox.html'));
  return evalIn(await session(f.targetId), `typeof chrome === 'undefined' || !chrome.storage`);
})()) === true);
await ev(`chrome.tabs.remove(${t3})`);
await edit(`b.rules[0].customPage = true`);
await sleep(1000);
t3 = await newTab('https://example.org/');
await sleep(1500);
check('a site with its own page uses it instead', (await frameTitle()) === 'own:example.org');

// 8. master switch off: nothing blocked
await edit(`b.enabled = false`);
await sleep(1200);
const t4 = await newTab('https://example.org/');
await sleep(1200);
check('switching the blocker off unblocks everything', (await tabUrl(t4)) === 'https://example.org/' && (await ev(`chrome.declarativeNetRequest.getDynamicRules().then(r => r.length)`)) === 0);
await edit(`b.enabled = true`);
await sleep(1000);

// 9. settings page and popup render
await newTab(await ev(`chrome.runtime.getURL('options.html')`));
const op = await pageTarget('/options.html');
await sleep(1200);
check('settings page lists the blocked site', (await evalIn(op, `document.querySelectorAll('#rows tr').length`)) === 1);
await op('Emulation.setDeviceMetricsOverride', { width: 1100, height: 1300, deviceScaleFactor: 1, mobile: false });
await sleep(400);
const shotO = await op('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}\\options.png`, Buffer.from(shotO.result.result.data, 'base64'));
await newTab(await ev(`chrome.runtime.getURL('popup.html')`));
const pp = await pageTarget('/popup.html');
await sleep(800);
await evalIn(pp, `document.getElementById('tab-blocker').click(), 1`);
await sleep(400);
check('popup Site Blocker tab lists the blocked site', (await evalIn(pp, `document.querySelectorAll('#rules li .pat').length`)) === 1);
await pp('Emulation.setDeviceMetricsOverride', { width: 368, height: 520, deviceScaleFactor: 1, mobile: false });
const shotP = await pp('Page.captureScreenshot', { format: 'png' });
writeFileSync(`${OUT}\\popup-blocker.png`, Buffer.from(shotP.result.result.data, 'base64'));

chrome.kill(); await new Promise(r => chrome.once('exit', r)); await sleep(1000); process.exit(0);
