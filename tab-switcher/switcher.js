const params = new URLSearchParams(location.search);
const windowId = Number(params.get('win'));
const boxed = params.get('mode') === 'popup'; // toolbar panel or fallback window instead of in-page overlay
const ratio = Math.min(3, Math.max(0.5, Number(params.get('r')) || 16 / 9)); // page viewport shape = preview shape
const panel = document.getElementById('panel');
const GAP = 16, PAD = 20, TITLE = 28; // must match switcher.html
let tabs = [];
let cards = [];
let sel = 0;
let done = false;

if (boxed) document.documentElement.classList.add('boxed');
else window.parent.postMessage('tsi-ready', '*'); // tells the page the frame wasn't blocked by the site
document.documentElement.style.setProperty('--ratio', ratio);

const thumbKey = tab => 't:' + tab.url;
const favicon = (url, size) => chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=${size}`);

function close() {
  if (done) return;
  done = true;
  chrome.runtime.sendMessage({ type: 'switcherClosed' }).catch(() => {}); // page is uncovered: previews OK again
  if (window.parent !== window) window.parent.postMessage('tsi-close', '*'); // in-page overlay
  // Window mode: Chrome ignores window.close() for windows an extension created, so remove it via the API.
  else chrome.windows.getCurrent().then(w => chrome.windows.remove(w.id)).catch(() => window.close());
}

let queuedMove = 0;
let ready = false, pendingCommit = params.get('commit') === '1', hostId;

// Fade in when both built and visible. In-page overlays are told by the page ('tsi-show'); windows are visible at once.
// Before that, an in-page overlay may be "warm": loaded hidden while Alt/Ctrl is held, maybe never shown.
let built = false, onScreen = boxed, startDir = params.get('dir') === '-1' ? -1 : 1;
const tryShow = () => {
  if (!built || !onScreen) return;
  window.focus(); // only once on screen: a warm frame must not steal focus from what the user is typing in
  document.body.focus();
  requestAnimationFrame(() => document.documentElement.classList.add('show'));
};
const firstSelect = () => select(startDir === -1 ? -1 : Math.min(1, tabs.length - 1));

async function commit() {
  if (!onScreen) return close(); // never switch from a switcher nobody has seen
  if (!ready) return void (pendingCommit = true); // released before the tabs loaded: switch as soon as they do
  const tab = tabs[sel];
  if (!tab || done) return close();
  done = true; // only one switch, even if keyup + blur + focus-change all fire
  await chrome.tabs.update(tab.id, { active: true }).catch(() => null);
  await chrome.windows.update(tab.windowId, { focused: true }).catch(() => null);
  done = false;
  close();
}

const ring = document.createElement('div');
ring.id = 'ring';

// One frame that glides between cards via transform only, so it is GPU-composited and cheap.
function placeRing() {
  const c = cards[sel];
  if (!c) return;
  ring.style.width = c.offsetWidth + 12 + 'px';
  ring.style.height = c.offsetHeight + 12 + 'px';
  ring.style.transform = `translate(${c.offsetLeft - 6}px, ${c.offsetTop - 6}px)`;
}

function select(i) {
  if (!tabs.length) return;
  cards[sel]?.setAttribute('aria-selected', false);
  sel = (i + tabs.length) % tabs.length;
  cards[sel].setAttribute('aria-selected', true);
  placeRing();
}

// Pick the column count that gives the biggest cards while every tab fits on screen (no scrolling).
function layout() {
  const n = cards.length || 1;
  const W = (boxed ? innerWidth : innerWidth * 0.94) - PAD * 2;
  const H = (boxed ? innerHeight : innerHeight * 0.9) - PAD * 2;
  const max = Math.min(560, innerWidth * 0.3); // a few tabs get big previews, like Windows' switcher
  let best = { tw: 0, cols: 1 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const tw = Math.min(max, (W - (cols - 1) * GAP) / cols, ((H - (rows - 1) * GAP) / rows - TITLE) * ratio);
    if (tw >= best.tw) best = { tw, cols }; // ties (cards at max size) go to more columns: wide, not a thin stack
  }
  document.documentElement.style.setProperty('--tw', Math.floor(best.tw) + 'px');
  panel.style.gridTemplateColumns = `repeat(${best.cols}, var(--tw))`;
  placeRing();
}

function setThumb(pic, data) {
  pic.querySelector(':scope > img')?.remove(); // the favicon placeholder; keeps the buttons and badge
  pic.style.backgroundImage = `url("${data}")`;
}

const ICONS = {
  close: '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
  sleep: '<svg viewBox="0 0 16 16"><path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z"/></svg>',
};
function iconButton(kind, label, onClick) {
  const b = Object.assign(document.createElement('button'), { className: 'act ' + kind, title: label, tabIndex: -1, innerHTML: ICONS[kind] });
  b.setAttribute('aria-label', label);
  b.onclick = e => { e.stopPropagation(); onClick(); };
  return b;
}

// Close a tab from the switcher; the switcher stays open with the rest rearranged.
async function closeTab(el) {
  const i = cards.indexOf(el);
  if (i < 0 || done) return;
  await chrome.tabs.remove(tabs[i].id).catch(() => null);
  tabs.splice(i, 1);
  cards.splice(i, 1);
  el.remove();
  if (!tabs.length) return close();
  if (i < sel || sel >= tabs.length) sel = Math.max(0, sel - 1);
  layout();
  select(sel);
}

// "Free up memory": Chrome discards the tab (it stays in the strip and reloads when opened).
async function sleepTab(el) {
  const i = cards.indexOf(el);
  if (i < 0) return;
  el.classList.add('asleep'); // instant feedback; the background greys the tab's icon, then discards it
  const t = await chrome.runtime.sendMessage({ type: 'sleepTab', tabId: tabs[i].id }).catch(() => null);
  if (!t) return el.classList.remove('asleep');
  tabs[cards.indexOf(el)] = t; // older Chrome gives the discarded tab a new id
}

function card(tab, thumb) {
  const el = document.createElement('div');
  el.className = 'card' + (tab.discarded ? ' asleep' : '');
  el.setAttribute('role', 'option');
  el.title = tab.title || tab.url || '';

  const row = document.createElement('div');
  row.className = 'title';
  const icon = Object.assign(document.createElement('img'), { src: favicon(tab.url, 32), alt: '' });
  const text = document.createElement('span');
  text.textContent = tab.title || tab.url || 'Untitled';
  row.append(icon, text);

  const pic = document.createElement('div');
  pic.className = 'thumb';
  if (thumb) setThumb(pic, thumb);
  else pic.append(Object.assign(document.createElement('img'), { src: favicon(tab.url, 64), alt: '' }));

  const badge = Object.assign(document.createElement('span'), { className: 'badge', innerHTML: ICONS.sleep + 'Sleeping' });
  const acts = document.createElement('div');
  acts.className = 'acts';
  // The current tab can't sleep (Chrome refuses), and in the in-page overlay closing it would close the switcher too.
  const current = tab.id === hostId || tab.active;
  if (!current) acts.append(iconButton('sleep', 'Free up memory (tab reloads when opened)', () => sleepTab(el)));
  if (!current || boxed) acts.append(iconButton('close', 'Close tab', () => closeTab(el)));
  pic.append(badge, acts);

  el.append(row, pic);
  el.onclick = () => { sel = cards.indexOf(el); commit(); };
  return el;
}

async function init() {
  const [list, settings] = await Promise.all([chrome.tabs.query({ windowId }), chrome.storage.sync.get(DEFAULTS)]);
  hostId = list.find(t => t.active)?.id; // the tab the switcher was opened from
  tabs = list.sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0)); // most recently used first
  const thumbs = await chrome.storage.session.get(tabs.map(thumbKey));
  applyTheme(document.documentElement, settings);
  cards = tabs.map(t => card(t, /^(https?|file):/.test(t.url) && thumbs[thumbKey(t)])); // only real web pages have previews
  panel.replaceChildren(ring, ...cards);
  layout();
  firstSelect();
  if (queuedMove) select(sel + queuedMove);
  requestAnimationFrame(() => ring.classList.add('live')); // first placement snaps; later moves glide
  built = true;
  tryShow();
  ready = true;
  if (pendingCommit) return commit();

  const myWin = (await chrome.windows.getCurrent()).id;
  chrome.windows.onFocusChanged.addListener(id => { if (id !== myWin && id !== windowId) focusLost(); });
  chrome.tabs.onActivated.addListener(() => { if (!done) close(); });
  // A warm (hidden) switcher whose tab list goes stale just goes away; the next Alt/Ctrl loads a fresh one.
  const stale = () => { if (!onScreen) close(); };
  chrome.tabs.onCreated.addListener(stale);
  chrome.tabs.onRemoved.addListener(stale);}

// Losing focus (Alt+Tab to another app, screenshot tool) switches to the highlighted tab, like Windows.
// But if the user picked a tab another way (clicked the tab strip), respect that and just close.
async function focusLost() {
  if (!onScreen) return close();
  if (done || !ready) return;
  // Blur also fires when focus only moves inside Chrome (into this frame, a page script grabbing it, a
  // spurious focus event), and focus settles a moment later. Only a window that really lost focus counts.
  await new Promise(r => setTimeout(r, 100));
  if (done || (await chrome.windows.getCurrent().catch(() => null))?.focused) return;
  const [active] = await chrome.tabs.query({ active: true, windowId });
  if (active?.id !== hostId) return close();
  commit();
}

addEventListener('resize', layout);
// The current tab's fresh preview finishes after the switcher opens; swap it in when it lands.
chrome.storage.session.onChanged.addListener(changes => {
  // cards[i] can be missing while init is still building them; init reads the saved preview itself then.
  tabs.forEach((t, i) => { const c = changes[thumbKey(t)]; if (c?.newValue && cards[i]) setThumb(cards[i].querySelector('.thumb'), c.newValue); });
});

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type === 'move' && !done && onScreen) { // a hidden warm switcher stays out of it
    if (ready) select(sel + msg.dir);
    else queuedMove += msg.dir; // pressed again while still loading: applied once the cards exist
    reply(true);
  }
});

// Releasing the held modifier switches, like Windows Alt+Tab: Alt for Alt+Q, Ctrl for the Ctrl+Tab bridge.
addEventListener('keyup', e => { if ((e.key === 'Alt' || e.key === 'Control') && !e.altKey && !e.ctrlKey) commit(); });
addEventListener('keydown', e => {
  const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Tab: e.shiftKey ? -1 : 1 };
  if (e.key in moves) select(sel + moves[e.key]);
  else if (e.key === 'Enter') commit();
  else if (e.key === 'Escape') close();
  else if (e.key === 'Delete') cards[sel]?.querySelector('.act.close')?.click(); // like Windows' Alt+Tab
  else return;
  e.preventDefault();
});
addEventListener('blur', focusLost);
// The page underneath forwards Alt/Ctrl release (and leaving the page) when the switcher didn't hear it itself.
addEventListener('message', e => {
  if (e.source !== window.parent) return;
  if (typeof e.data === 'string' && e.data.startsWith('tsi-show')) {
    const d = Number(e.data.split(':')[1]);
    if (onScreen) return;
    onScreen = true;
    if (d && d !== startDir) {
      startDir = d;
      if (built) { ring.classList.remove('live'); firstSelect(); requestAnimationFrame(() => ring.classList.add('live')); } // Shift held: start from the other end
    }
    tryShow();
  }
  else if (e.data === 'tsi-commit') commit();
  else if (e.data === 'tsi-lost') focusLost();
});
document.body.addEventListener('click', e => { if (e.target === document.body) close(); }); // click outside to cancel

init();
