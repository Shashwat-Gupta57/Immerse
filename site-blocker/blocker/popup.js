// Toolbar popup. Saving to storage.sync is enough; the background worker
// listens for changes and updates Chrome's blocking rules (and redirects already-open tabs).
const $ = id => document.getElementById(id);
(async () => {
  let b = await getBlocker();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const current = /^https?:/.test(tab?.url || '') ? normalizePattern(new URL(tab.url).hostname) : null;

  async function render() {
    const { 'blocker:allows': allows = {} } = await chrome.storage.local.get('blocker:allows');
    $('blockerOn').checked = b.enabled;
    const btn = $('blockCurrent');
    btn.hidden = !current || b.rules.some(r => r.pattern === current);
    btn.textContent = `Block ${current}`;

    $('rules').replaceChildren(...(b.rules.length ? b.rules.map(r => {
      const li = document.createElement('li');
      const icon = Object.assign(document.createElement('img'), { src: chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent('https://' + r.pattern)}&size=32`), alt: '' });
      const pat = Object.assign(document.createElement('span'), { className: 'pat', textContent: r.pattern, title: r.pattern });
      const a = allows[r.id];
      const status = Object.assign(document.createElement('span'), {
        className: 'status',
        textContent: !a ? '' : a.kind === 'today' ? 'allowed today' : `allowed ${Math.max(1, Math.ceil((a.until - Date.now()) / 60000))} min`,
      });
      const del = Object.assign(document.createElement('button'), { textContent: '✕', title: `Unblock ${r.pattern}` });
      del.setAttribute('aria-label', `Unblock ${r.pattern}`);
      del.onclick = () => { b.rules = b.rules.filter(x => x !== r); save(); };
      li.append(icon, pat, status, del);
      return li;
    }) : [Object.assign(document.createElement('li'), { className: 'empty', textContent: 'Nothing blocked yet.' })]));
  }

  const save = () => { saveBlocker(b); render(); };
  const add = input => {
    const rule = addRule(b, input);
    $('addErr').hidden = !!rule;
    if (rule) save();
    return rule;
  };

  $('blockerOn').onchange = e => { b.enabled = e.target.checked; save(); };
  $('blockCurrent').onclick = () => add(current);
  $('addForm').onsubmit = e => { e.preventDefault(); if (add($('addInput').value)) $('addInput').value = ''; };
  $('openSettings').onclick = () => chrome.runtime.openOptionsPage();
  chrome.storage.onChanged.addListener(async (ch, area) => {
    if (area === 'sync' && ch.blocker) b = await getBlocker();
    if ((area === 'sync' && ch.blocker) || (area === 'local' && ch['blocker:allows'])) render();
  });
  render();
})();
