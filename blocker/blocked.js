// Block page. URL: blocked.html?r=<ruleId>&u=<original url, unencoded, always last>
const q = location.search;
const ruleId = Number(new URLSearchParams(q).get('r'));
const url = q.includes('&u=') ? q.slice(q.indexOf('&u=') + 3) : '';
let site = '';
try { site = new URL(url).hostname.replace(/^www\./, ''); } catch {}

document.title = `Blocked: ${site || 'site'}`;
document.getElementById('site').textContent = site || 'This site';
document.getElementById('barSite').textContent = site || 'This site';
document.getElementById('closeTab').onclick = () => chrome.tabs.getCurrent(t => chrome.tabs.remove(t.id));

const UNLOCKS = [
  ['allowMinutes', 'minutes', r => `Allow ${r.minutes} min`],
  ['allowOnce', 'once', () => 'Allow this time'],
  ['allowToday', 'today', () => 'Allow today'],
];

(async () => {
  const [blocker, theme, { 'blocker:allows': allows = {} }] = await Promise.all([
    getBlocker(), chrome.storage.sync.get(DEFAULTS), chrome.storage.local.get('blocker:allows'),
  ]);
  document.documentElement.style.setProperty('--c1', theme.primary);
  const rule = blocker.rules.find(r => r.id === ruleId);

  // Landed here although the site is unblocked right now (the reload raced Chrome lifting the block, or
  // this is a stale tab): go on to the site. Capped per tab so a stuck rule can't cause a redirect loop.
  const unblocked = !blocker.enabled || !rule || allows[ruleId]?.until > Date.now();
  let tries = 0;
  try { tries = +sessionStorage.getItem('forward') || 0; } catch {}
  if (unblocked && url && tries < 3) {
    try { sessionStorage.setItem('forward', tries + 1); } catch {}
    return location.replace(url);
  }
  try { sessionStorage.removeItem('forward'); } catch {}

  // Only the unlock options switched on for this site get a button.
  document.getElementById('unlocks').replaceChildren(...(rule ? UNLOCKS : []).filter(([flag]) => rule[flag]).map(([, kind, label]) => {
    const b = Object.assign(document.createElement('button'), { className: 'accent', textContent: label(rule) });
    b.onclick = () => { b.disabled = true; chrome.runtime.sendMessage({ type: 'blocker:allow', ruleId, kind, url }); };
    return b;
  }));

  // This site's own page if it has one, else the shared custom page, else the built-in default.
  const keys = [rule?.customPage && `page:${ruleId}`, 'page:shared'].filter(Boolean);
  const pages = await chrome.storage.local.get(keys);
  const html = keys.map(k => pages[k]).find(Boolean);
  if (!html) return void (document.getElementById('default').hidden = false);

  const frame = document.getElementById('custom');
  frame.hidden = false;
  // The pasted page runs in a sandboxed frame: its scripts work, but it has no access to the extension.
  frame.onload = () => frame.contentWindow.postMessage({ html, immerse: { site, url } }, '*');
  frame.src = 'sandbox.html';
})();
