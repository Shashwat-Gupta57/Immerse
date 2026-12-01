const $ = id => document.getElementById(id);
let s;

// Feature tabs; the last one used is remembered (per-browser convenience only).
function showTab(name) {
  for (const t of ['switcher', 'blocker']) {
    $('tab-' + t).setAttribute('aria-selected', t === name);
    $('panel-' + t).hidden = t !== name;
  }
  $('hint').hidden = name !== 'switcher';
  try { localStorage.setItem('tab', name); } catch {}
}
$('tab-switcher').onclick = () => showTab('switcher');
$('tab-blocker').onclick = () => showTab('blocker');
let lastTab = 'switcher';
try { lastTab = localStorage.getItem('tab') || 'switcher'; } catch {}
showTab(lastTab);
let target = 'primary';
let editing = false;

// storage.sync allows ~120 writes/min, so color drags preview on `input` and save on `change`.
const persist = () => chrome.storage.sync.set(s);

function paint() {
  applyTheme(document.documentElement, s);
  $('custom').value = s[target];
  $('hex').textContent = s[target].toUpperCase();
  $('d-primary').style.background = s.primary;
  $('d-secondary').style.background = s.secondary;
  $('t-primary').setAttribute('aria-pressed', target === 'primary');
  $('t-secondary').setAttribute('aria-pressed', target === 'secondary');
  $('t-secondary').disabled = !s.dual;
  $('t-secondary').title = s.dual ? '' : 'Turn on dual tone to use a secondary color';
  $('dual').checked = s.dual;
  $('ctrlNTab').checked = s.ctrlNTab;
  $('panel').value = s.panel;
  $('panelHex').textContent = s.panel.toUpperCase();
  $('alpha').value = 100 - s.panelAlpha;
  $('alphaVal').textContent = 100 - s.panelAlpha + '%';
  $('edit').setAttribute('aria-pressed', editing);
  $('edit').textContent = editing ? 'Done' : 'Edit palette';
  $('reset').hidden = !editing;
  for (const b of $('anims').children) b.setAttribute('aria-pressed', b.dataset.k === s.anim);
  if (!editing) for (const b of $('palette').children) b.setAttribute('aria-pressed', b.dataset.c === s[target]);
}

function renderPalette() {
  $('palette').replaceChildren(...s.palette.map((c, i) => {
    if (editing) {
      const inp = Object.assign(document.createElement('input'), { type: 'color', value: c, className: 'sw' });
      inp.setAttribute('aria-label', `Edit palette color ${i + 1}`);
      inp.oninput = () => { s.palette[i] = inp.value; };
      inp.onchange = persist;
      return inp;
    }
    const b = Object.assign(document.createElement('button'), { className: 'sw', title: c });
    b.dataset.c = c;
    b.style.background = c;
    b.setAttribute('aria-label', `Use ${c}`);
    b.onclick = () => { s[target] = c; persist(); paint(); };
    return b;
  }));
  paint();
}

function pickTarget(t) { target = t; paint(); }
$('t-primary').onclick = () => pickTarget('primary');
$('t-secondary').onclick = () => pickTarget('secondary');
$('custom').oninput = e => { s[target] = e.target.value; paint(); };
$('custom').onchange = persist;
$('edit').onclick = () => { editing = !editing; renderPalette(); };
$('reset').onclick = () => { s.palette = [...PRESETS]; persist(); renderPalette(); };
$('dual').onchange = e => {
  s.dual = e.target.checked;
  if (!s.dual) target = 'primary';
  persist();
  paint();
};
$('ctrlNTab').onchange = e => { s.ctrlNTab = e.target.checked; persist(); };
$('panel').oninput = e => { s.panel = e.target.value; paint(); };
$('panel').onchange = persist;
$('alpha').oninput = e => { s.panelAlpha = 100 - Number(e.target.value); paint(); };
$('alpha').onchange = persist;
$('panelReset').onclick = () => { s.panel = DEFAULTS.panel; s.panelAlpha = DEFAULTS.panelAlpha; persist(); paint(); };
$('captureAll').onclick = async () => {
  const btn = $('captureAll');
  btn.disabled = true;
  btn.textContent = 'Capturing… (flipping through tabs)';
  await chrome.runtime.sendMessage({ type: 'captureAll' }).catch(() => null); // popup may close mid-way; capture continues
  btn.textContent = 'Done';
};
$('shortcuts').onclick = () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });

$('anims').replaceChildren(...Object.entries(ANIMS).map(([k, a]) => {
  const b = Object.assign(document.createElement('button'), { textContent: a.label });
  b.dataset.k = k;
  b.onclick = () => { s.anim = k; persist(); paint(); step(); };
  return b;
}));

// Preview: the frame hops between the mini cards so the chosen animation is visible.
const minis = [...document.querySelectorAll('.mini')];
let at = 0;
function step() {
  at = (at + 1) % minis.length;
  const m = minis[at], ring = $('pring');
  ring.style.width = m.offsetWidth + 'px';
  ring.style.height = m.offsetHeight + 'px';
  ring.style.transform = `translate(${m.offsetLeft}px, ${m.offsetTop}px)`;
}

chrome.storage.sync.get(DEFAULTS).then(v => {
  s = { ...v, palette: [...v.palette] };
  renderPalette();
  $('pring').style.transition = 'none';
  step();
  $('pring').offsetWidth; // apply the first position before transitions turn on
  $('pring').style.transition = '';
  setInterval(step, 1100);
});
