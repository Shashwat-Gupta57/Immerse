// Full settings page: Site Blocker rules, unlock options, defaults, and the block-page editor.
const $ = id => document.getElementById(id);
let b;
let lastSaved = '';

const AI_INSTRUCTIONS = `Create a single self-contained index.html file for a browser "site blocked" page.

Requirements:
- Everything in ONE file: all CSS inside <style>, all JavaScript inside <script>. No other files.
- You may load fonts, images or libraries from https:// URLs (for example Google Fonts or cdnjs).
- The page fills the whole browser window and must look good from phone to desktop widths.
- Leave the bottom 64px empty: the blocker draws its own control bar there.
- You can read window.IMMERSE.site (the blocked site, e.g. "youtube.com") and window.IMMERSE.url (the full blocked address) to show them.
- Do not use localStorage, sessionStorage, cookies or IndexedDB (they're unavailable), and don't link to the blocked site.
- Output only the complete HTML file.

The page I want:
[Describe your page here: mood, colors, message, animation, anything else]`;

const save = () => { lastSaved = JSON.stringify(b); return saveBlocker(b); };
const favicon = p => chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent('https://' + p)}&size=32`);

function el(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}

function check(rule, key, label) {
  const box = el('input', { type: 'checkbox', checked: !!rule[key] });
  box.setAttribute('aria-label', `${label} for ${rule.pattern}`);
  box.onchange = () => { rule[key] = box.checked; save(); if (key === 'customPage') renderTargets(box.checked ? rule.id : 'shared'); };
  return box;
}

function minutesInput(obj, onChange) {
  const n = el('input', { type: 'number', min: 1, max: 240, value: obj.minutes || 5 });
  n.onchange = () => { obj.minutes = Math.min(240, Math.max(1, Math.round(+n.value) || 5)); n.value = obj.minutes; onChange(); };
  return n;
}

async function renderRows() {
  const { 'blocker:allows': allows = {} } = await chrome.storage.local.get('blocker:allows');
  $('enabled').checked = b.enabled;
  $('rows').replaceChildren(...(b.rules.length ? b.rules.map(r => {
    const a = allows[r.id];
    const status = !a ? '' : a.kind === 'today' ? 'Allowed today' : `Allowed, ${Math.max(1, Math.ceil((a.until - Date.now()) / 60000))} min left`;
    const mins = minutesInput(r, save);
    mins.setAttribute('aria-label', `Minutes for ${r.pattern}`);
    const edit = el('button', { textContent: 'Edit page', hidden: !r.customPage });
    edit.onclick = () => { renderTargets(r.id); $('pages').scrollIntoView({ behavior: 'smooth' }); };
    const del = el('button', { className: 'danger', textContent: 'Unblock' });
    del.onclick = () => { b.rules = b.rules.filter(x => x !== r); chrome.storage.local.remove(`page:${r.id}`); save(); renderRows(); renderTargets(); };
    return el('tr', {},
      el('td', {}, el('div', { className: 'site' }, el('img', { src: favicon(r.pattern), alt: '' }), r.pattern), el('div', { className: 'status' }, status)),
      el('td', {}, el('label', { className: 'opt' }, check(r, 'allowMinutes', 'Allow for minutes'), mins, 'min')),
      el('td', {}, check(r, 'allowOnce', 'Allow this time')),
      el('td', {}, check(r, 'allowToday', 'Allow today')),
      el('td', {}, el('label', { className: 'opt' }, check(r, 'customPage', 'Own block page'), edit)),
      el('td', {}, del));
  }) : [el('tr', {}, el('td', { className: 'empty', colSpan: 6, textContent: 'Nothing blocked yet. Add a site above.' }))]));
}

function renderDefaults() {
  const d = b.defaults;
  $('dMinutes').checked = d.allowMinutes;
  $('dMinutesN').value = d.minutes;
  $('dOnce').checked = d.allowOnce;
  $('dToday').checked = d.allowToday;
}
$('dMinutes').onchange = e => { b.defaults.allowMinutes = e.target.checked; save(); };
$('dOnce').onchange = e => { b.defaults.allowOnce = e.target.checked; save(); };
$('dToday').onchange = e => { b.defaults.allowToday = e.target.checked; save(); };

$('enabled').onchange = e => { b.enabled = e.target.checked; save(); };
$('addForm').onsubmit = e => {
  e.preventDefault();
  const rule = addRule(b, $('addInput').value);
  $('addErr').hidden = !!rule;
  if (!rule) return;
  $('addInput').value = '';
  save();
  renderRows();
};

// ---- Block page editor ----
let target = 'shared';
const pageKey = () => `page:${target}`;

async function renderTargets(select = target) {
  const own = b.rules.filter(r => r.customPage);
  target = select === 'shared' || own.some(r => r.id === select) ? select : 'shared';
  $('target').replaceChildren(
    el('option', { value: 'shared', textContent: 'Shared page (all sites)' }),
    ...own.map(r => el('option', { value: r.id, textContent: `${r.pattern} only` })));
  $('target').value = String(target);
  const { [pageKey()]: html = '' } = await chrome.storage.local.get(pageKey());
  $('html').value = html;
  $('saved').textContent = '';
  preview();
}
$('target').onchange = e => renderTargets(e.target.value === 'shared' ? 'shared' : Number(e.target.value));

// The sandbox page replaces itself with the pasted HTML, so each preview reloads it fresh.
function preview() {
  const html = $('html').value.trim();
  const f = $('preview');
  if (!html) { f.removeAttribute('src'); f.srcdoc = '<body style="margin:0;display:grid;place-items:center;height:100vh;font:14px system-ui;color:#888;background:#121214">Built-in block page</body>'; return; }
  f.removeAttribute('srcdoc');
  const site = target === 'shared' ? 'example.com' : b.rules.find(r => r.id === target)?.pattern.split('/')[0];
  f.onload = () => f.contentWindow.postMessage({ html, immerse: { site, url: `https://${site}/` } }, '*');
  f.src = 'blocker/sandbox.html?' + Date.now();
}
let previewTimer;
$('html').oninput = () => { $('saved').textContent = 'Unsaved changes'; clearTimeout(previewTimer); previewTimer = setTimeout(preview, 400); };

$('savePage').onclick = async () => {
  const html = $('html').value.trim();
  if (html) await chrome.storage.local.set({ [pageKey()]: html });
  else await chrome.storage.local.remove(pageKey());
  $('saved').textContent = 'Saved';
};
$('useDefault').onclick = async () => {
  await chrome.storage.local.remove(pageKey());
  $('html').value = '';
  $('saved').textContent = 'Using the built-in page';
  preview();
};
$('copyAi').onclick = async () => {
  await navigator.clipboard.writeText(AI_INSTRUCTIONS);
  $('saved').textContent = 'Instructions copied. Paste them into any AI, then describe your page.';
};

// Keep in sync with changes made elsewhere (popup), without re-rendering on our own saves.
chrome.storage.onChanged.addListener(async (ch, area) => {
  if (area === 'sync' && ch.blocker && JSON.stringify(ch.blocker.newValue) !== lastSaved) {
    b = await getBlocker();
    lastSaved = JSON.stringify(b);
    renderRows(); renderDefaults(); renderTargets();
  }
  if (area === 'local' && ch['blocker:allows']) renderRows();
});

(async () => {
  b = await getBlocker();
  lastSaved = JSON.stringify(b);
  $('dMinutesN').replaceWith(Object.assign(minutesInput(b.defaults, save), { id: 'dMinutesN' }));
  const theme = await chrome.storage.sync.get(DEFAULTS);
  document.documentElement.style.setProperty('--c1', theme.primary);
  renderRows(); renderDefaults(); renderTargets();
  setInterval(() => { if (!$('rows').contains(document.activeElement)) renderRows(); }, 30000); // countdowns
})();
