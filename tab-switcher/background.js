// Previews: Chrome can only screenshot the *visible* tab, so we snapshot each tab when it becomes visible and
// keep a JPEG keyed by URL. They live in storage.session: memory only, never written to disk, gone when Chrome
// closes. Nothing is captured until the user says yes on welcome.html (`previews` in storage.local).
let previewsOn = chrome.storage.local.get({ previews: false }).then(s => s.previews);
chrome.storage.local.onChanged.addListener(({ previews }) => {
  if (!previews) return;
  previewsOn = Promise.resolve(!!previews.newValue);
  if (!previews.newValue) { shotUrl.clear(); dropPreviews(() => true); }
});
async function dropPreviews(test) {
  const keys = (await chrome.storage.session.getKeys()).filter(k => k.startsWith('t:') && test(k));
  if (keys.length) await chrome.storage.session.remove(keys);
}
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === 'install') chrome.tabs.create({ url: 'welcome.html' }); });

const THUMB_WIDTH = 720;

// Low quality is enough: the image is shrunk to 720px and re-encoded anyway, and it encodes faster.
const grab = async windowId => (await previewsOn) ? chrome.tabs.captureVisibleTab(windowId, { format: 'jpeg', quality: 60 }).catch(() => null) : null;

const previewable = url => /^(https?|file):/.test(url || ''); // chrome://, other extensions, etc. can't be captured

// Tab currently covered by the in-page switcher: its screenshots would show the switcher, so skip them.
// Cleared when the switcher closes or the user moves to another tab.
let overlayTab = null;

async function capture(windowId, tabId, url) {
  if (tabId === overlayTab) return false;
  const shot = await grab(windowId);
  if (shot) { shotUrl.set(tabId, url); await save(tabId, url, shot); }
  return !!shot;
}

async function save(tabId, url, shot) {
  try {
    // The tab may have navigated (New Tab -> typed a site) between reading its URL and the screenshot;
    // then the image shows a different page than `url`, so drop it rather than mislabel it.
    const now = await chrome.tabs.get(tabId).catch(() => null);
    if (!previewable(url) || now?.url !== url) return;
    const bmp = await createImageBitmap(await (await fetch(shot)).blob());
    const h = Math.round(bmp.height * THUMB_WIDTH / bmp.width);
    const canvas = new OffscreenCanvas(THUMB_WIDTH, h);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, THUMB_WIDTH, h);
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 });
    const data = await new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(blob); });
    if (!(await previewsOn)) return; // switched off meanwhile
    const put = () => chrome.storage.session.set({ ['t:' + url]: data });
    await put().catch(() => { shotUrl.clear(); return dropPreviews(() => true).then(put); }); // shortcut: at Chrome's 10 MB memory limit all previews start over; evict the oldest if people hit it
  } catch {
    // chrome:// pages, web store, minimized windows and the 2-captures/sec limit all land here; no preview is fine.
  }
}

async function captureIfStillActive(tabId) {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab?.active || !previewable(tab.url)) return;
  if (!(await capture(tab.windowId, tabId, tab.url))) { // not painted yet, or over Chrome's 2/sec limit: one retry
    await new Promise(r => setTimeout(r, 800));
    if ((await chrome.tabs.get(tabId).catch(() => null))?.active) await capture(tab.windowId, tabId, tab.url);
  }
}

let bulk = false; // captureAll does its own captures; avoid doubling up against Chrome's 2-per-second limit
chrome.tabs.onActivated.addListener(({ tabId }) => {
  if (tabId !== overlayTab) overlayTab = null; // switcher closes when its tab is left
  if (!bulk) setTimeout(() => captureIfStillActive(tabId), 300);
});

// Chrome can only capture the visible tab, so to preview tabs never viewed we briefly show each one.
// Skips discarded (sleeping) tabs, since showing them would reload them.
async function captureAll() {
  if (bulk) return;
  bulk = true;
  try {
    const have = new Set(await chrome.storage.session.getKeys());
    for (const w of await chrome.windows.getAll({ populate: true, windowTypes: ['normal'] })) {
      if (w.state === 'minimized') continue;
      const back = w.tabs.find(t => t.active);
      for (const t of w.tabs) {
        if (t.discarded || have.has('t:' + t.url) || !previewable(t.url)) continue;
        await chrome.tabs.update(t.id, { active: true }).catch(() => null);
        await new Promise(r => setTimeout(r, 600)); // let it paint, and stay under 2 captures/second
        if (!(await capture(w.id, t.id, t.url))) { // not painted yet: one retry
          await new Promise(r => setTimeout(r, 700));
          await capture(w.id, t.id, t.url);
        }
      }
      if (back) await chrome.tabs.update(back.id, { active: true }).catch(() => null);
    }
  } finally {
    bulk = false;
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type === 'captureAll') {
    captureAll().then(() => reply(true));
    return true; // reply asynchronously
  }
});
chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.status === 'complete' && tab.active) captureIfStillActive(tabId);
});

// Drop previews of pages no longer open.
chrome.tabs.onRemoved.addListener(async () => {
  const open = new Set((await chrome.tabs.query({})).map(t => 't:' + t.url));
  await dropPreviews(k => !open.has(k));
});

// Runs inside the web page: drops the switcher in as a full-screen iframe.
function injectOverlay(url, zoom) {
  if (document.getElementById('tsi-frame')) return;
  const f = document.createElement('iframe');
  f.id = 'tsi-frame';
  f.src = url;
  // !important so site CSS (e.g. `iframe { max-width: ... !important }`) can't shrink it;
  // zoom 1/z undoes the site's Ctrl+/- zoom so the switcher is the same size on every site.
  const css = {
    all: 'initial', position: 'fixed', top: '0', left: '0', border: '0', 'z-index': '2147483647',
    width: `calc(100vw * ${zoom})`, height: `calc(100vh * ${zoom})`, zoom: String(1 / zoom),
    'color-scheme': 'light', display: 'block', opacity: '1',
    visibility: 'hidden', // shown by __tsiReveal once the background has screenshotted the page underneath
  };
  for (const [k, v] of Object.entries(css)) f.style.setProperty(k, v, 'important');

  // The frame may be loaded "warm" when Alt/Ctrl goes down, before anyone asks for the switcher. Until
  // __tsiReveal it stays invisible, never takes focus, and never switches tabs.
  let loaded = false, revealed = false, queued = null, dir = 0, drop = 0;
  const post = msg => f.contentWindow.postMessage(msg, '*');
  const flush = () => {
    if (!loaded || !revealed) return;
    f.focus();
    post('tsi-show:' + dir); // starts the fade-in, with the direction of the key that asked for it
    if (queued) { post(queued); queued = null; }
  };
  window.__tsiReveal = d => {
    if (!f.isConnected) return false;
    if (d) dir = d;
    revealed = true;
    clearTimeout(drop);
    f.style.setProperty('visibility', 'visible', 'important');
    flush();
    return true;
  };

  // The switcher only hears Alt/Ctrl being released once it has focus. Released earlier, or on a page
  // that keeps focus, the page hears it instead, so forward it (held back until the switcher is on screen).
  const tell = msg => { if (loaded && revealed) post(msg); else queued = msg; };
  const isMod = e => e.key === 'Alt' || e.key === 'Control';
  const onKeyDown = e => { if (!revealed && isMod(e)) { queued = null; clearTimeout(drop); } }; // held again: reuse this warm frame
  const onKeyUp = e => {
    if (!isMod(e) || e.altKey || e.ctrlKey) return;
    tell('tsi-commit');
    // Released without asking for the switcher (Ctrl+C...): drop the warm frame. Wait a moment first, since a
    // quick Alt+Q tap's request can still be on its way; if it arrives, the switch happens right away.
    if (!revealed) { clearTimeout(drop); drop = setTimeout(() => { if (!revealed) cleanup(); }, 1000); }
  };
  // Page lost focus (focus moving into the frame doesn't count); the switcher decides whether to switch.
  const onBlur = () => setTimeout(() => { if (!document.hasFocus()) revealed ? tell('tsi-lost') : cleanup(); }, 0);
  // Some sites forbid embedded frames (WhatsApp Web's cross-origin isolation headers, strict CSP): Chrome then
  // shows "refused to connect" in the frame. The switcher says 'tsi-ready' when it really runs; if it doesn't,
  // remove the frame and ask the background to use the window version instead.
  let ready = false;
  const cleanup = () => {
    clearTimeout(drop);
    f.remove();
    removeEventListener('message', onMsg);
    removeEventListener('keydown', onKeyDown, true);
    removeEventListener('keyup', onKeyUp, true);
    removeEventListener('blur', onBlur);
  };
  const failIfNotReady = () => {
    if (ready || !f.isConnected) return;
    cleanup();
    // a warm frame nobody asked for yet only remembers the site; the window opens if the switcher is asked for
    chrome.runtime.sendMessage({ type: 'overlayFailed', open: revealed, released: queued === 'tsi-commit' });
  };
  function onMsg(e) {
    if (e.source !== f.contentWindow) return;
    if (e.data === 'tsi-ready') ready = true;
    else if (e.data === 'tsi-close') cleanup();
  }
  addEventListener('message', onMsg);
  addEventListener('keydown', onKeyDown, true);
  addEventListener('keyup', onKeyUp, true);
  addEventListener('blur', onBlur);
  f.onload = () => {
    loaded = true;
    flush();
    setTimeout(failIfNotReady, 300);
  };
  setTimeout(failIfNotReady, 3000); // never loaded at all
  document.documentElement.appendChild(f);
}

const blockedOrigins = new Set(); // sites that refused the overlay this session: go straight to the window

function openWindow(tab, query) {
  return chrome.windows.get(tab.windowId).then(win => {
    const width = Math.round(win.width * 0.92), height = Math.round(win.height * 0.9);
    return chrome.windows.create({
      url: query + '&mode=popup', type: 'popup', focused: true, width, height,
      left: win.left + Math.round((win.width - width) / 2), top: win.top + Math.round((win.height - height) / 2),
    });
  });
}

const switcherQuery = (tab, dir) => `switcher.html?win=${tab.windowId}&dir=${dir}&r=${(tab.width / tab.height || 16 / 9).toFixed(3)}`;

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === 'switcherClosed') overlayTab = null;
  if (msg.type === 'prewarm' && sender.tab && !sender.frameId) prewarm(sender.tab, msg.changed);
  if (msg.type === 'overlayFailed' && sender.tab) {
    try { blockedOrigins.add(new URL(sender.tab.url).origin); } catch {}
    if (!msg.open) return;
    overlayTab = null;
    // Alt already released (quick tap)? The window switches immediately instead of waiting for Enter.
    openWindow(sender.tab, switcherQuery(sender.tab, 1) + (msg.released ? '&commit=1' : ''));
  }
});

// "Ctrl+N opens a tab" (Tab Switcher setting). Chrome doesn't let extensions catch Ctrl+N itself, so when a
// fresh window opens holding only a New Tab, its tab moves into the window used before and the empty window closes.
const NEW_TAB = /^chrome:\/\/(newtab|new-tab-page)\/?$/;
chrome.windows.onFocusChanged.addListener(async id => {
  if (id === chrome.windows.WINDOW_ID_NONE) return;
  const { focusOrder = [] } = await chrome.storage.session.get('focusOrder'); // survives the worker sleeping
  await chrome.storage.session.set({ focusOrder: [id, ...focusOrder.filter(x => x !== id)].slice(0, 10) });
});
chrome.windows.onCreated.addListener(async win => {
  if (win.type !== 'normal' || win.incognito) return;
  if (!(await chrome.storage.sync.get({ ctrlNTab: false })).ctrlNTab) return;
  await new Promise(r => setTimeout(r, 50)); // the window's first tab can arrive just after it
  const tabs = await chrome.tabs.query({ windowId: win.id });
  if (tabs.length !== 1 || !NEW_TAB.test(tabs[0].pendingUrl || tabs[0].url || '')) return; // a dragged-out tab, a link, etc.
  const { focusOrder = [] } = await chrome.storage.session.get('focusOrder');
  const normal = new Map((await chrome.windows.getAll({ windowTypes: ['normal'] })).map(w => [w.id, w]));
  const target = focusOrder.find(id => id !== win.id && normal.has(id) && !normal.get(id).incognito && normal.get(id).state !== 'minimized');
  if (!target) return; // e.g. Chrome just started: this is the only window
  await chrome.tabs.move(tabs[0].id, { windowId: target, index: -1 }); // the now-empty window closes itself
  await chrome.tabs.update(tabs[0].id, { active: true });
  await chrome.windows.update(target, { focused: true });
});

let opening = false;

chrome.commands.onCommand.addListener((command, tab) => onShortcut(command, tab));
async function onShortcut(command, tab) {
  const dir = command.endsWith('prev') ? -1 : 1;
  // Switcher already open? It answers and moves its selection. While it's still opening (a fast second
  // press), keep asking until it's loaded instead of dropping the press.
  for (let i = 0; i < 10; i++) {
    if (await chrome.runtime.sendMessage({ type: 'move', dir }).catch(() => false)) return;
    if (!opening) break;
    await new Promise(r => setTimeout(r, 50));
  }
  if (!tab) return;
  // Fast path: Alt/Ctrl going down already took the preview and loaded the switcher hidden; just show it.
  await warming.get(tab.id);
  const shown = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: d => window.__tsiReveal?.(d) ?? false, args: [dir] })
    .then(([r]) => r.result, () => false);
  if (shown) {
    overlayTab = tab.id;
    opening = true; // a fast second press waits for the switcher to answer instead of opening another
    setTimeout(() => (opening = false), 300);
    return;
  }
  await openSwitcher(tab, dir);
}

// Alt/Ctrl went down on a page: screenshot it (still clean) and load the switcher invisibly, in parallel.
// The switcher only waits for the capture itself; shrinking and saving the preview happen after it's shown.
// Unchanged page with a preview already taken this session: no screenshot at all.
const warming = new Map(); // tabId -> promise, done when that page's warm switcher is ready to show
const shotUrl = new Map(); // tabId -> url of its last preview
function prewarm(tab, changed = true) {
  if (warming.has(tab.id) || opening || tab.id === overlayTab) return;
  let origin = '';
  try { origin = new URL(tab.url).origin; } catch {}
  const fresh = !changed && shotUrl.get(tab.id) === tab.url;
  const p = Promise.all([
    fresh ? null : grab(tab.windowId).then(s => { if (s) { shotUrl.set(tab.id, tab.url); save(tab.id, tab.url, s); } }),
    blockedOrigins.has(origin) ? null : chrome.tabs.getZoom(tab.id).catch(() => 1).then(zoom => chrome.scripting.executeScript({
      target: { tabId: tab.id }, func: injectOverlay, args: [chrome.runtime.getURL(switcherQuery(tab, 1)), zoom],
    })).catch(() => null),
  ]).finally(() => warming.delete(tab.id));
  warming.set(tab.id, p);
}

// "Free up memory" from the switcher. Chrome only draws its own "inactive" ring for tabs it discards itself, so
// first swap the page's icon for a grey, faded copy: a discarded tab keeps its last icon, so it shows grey
// in the tab strip until it's opened again (then the page loads with its real icon).
async function greyIcon(pageUrl) {
  const res = await fetch(chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(pageUrl)}&size=32`));
  const bmp = await createImageBitmap(await res.blob());
  const canvas = new OffscreenCanvas(32, 32);
  const ctx = canvas.getContext('2d');
  ctx.filter = 'grayscale(1)';
  ctx.globalAlpha = 0.45;
  ctx.drawImage(bmp, 0, 0, 32, 32);
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  return new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(blob); });
}
async function sleepTab(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    const icon = await greyIcon(tab.url);
    await chrome.scripting.executeScript({ target: { tabId }, args: [icon], func: href => {
      document.querySelectorAll('link[rel~="icon"]').forEach(l => l.remove());
      document.head.append(Object.assign(document.createElement('link'), { rel: 'icon', href }));
    } });
    // wait until Chrome has picked up the new icon (slow PCs), but don't hold up sleeping for long
    for (let i = 0; i < 20 && (await chrome.tabs.get(tabId)).favIconUrl !== icon; i++) await new Promise(r => setTimeout(r, 100));
  } catch {} // chrome:// pages etc. can't be scripted: they just sleep without the grey icon
  return chrome.tabs.discard(tabId).catch(() => null);
}
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type !== 'sleepTab') return;
  sleepTab(msg.tabId).then(reply);
  return true; // replies later
});

// Pages already open when Immerse is installed or reloaded don't have the Alt/Ctrl listener yet.
chrome.runtime.onInstalled.addListener(async () => {
  for (const t of await chrome.tabs.query({ url: ['http://*/*', 'https://*/*', 'file:///*'] }))
    chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['prewarm.js'] }).catch(() => {});
});

async function openSwitcher(tab, dir) {
  if (opening) return;
  opening = true;
  try {
    // Screenshot the page we're leaving while, in parallel, the overlay goes in *invisibly* (so it already
    // hears a quick Alt release). It's revealed only after the screenshot, so the preview never shows the switcher.
    const shot = grab(tab.windowId);
    shot.then(s => { if (s) { shotUrl.set(tab.id, tab.url); save(tab.id, tab.url, s); } });
    overlayTab = tab.id;
    const zoom = await chrome.tabs.getZoom(tab.id).catch(() => 1);
    const query = switcherQuery(tab, dir);
    let origin = '';
    try { origin = new URL(tab.url).origin; } catch {}
    try {
      if (blockedOrigins.has(origin)) throw new Error('site blocks the overlay');
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: injectOverlay, args: [chrome.runtime.getURL(query), zoom] });
      await shot;
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => window.__tsiReveal?.() });
    } catch {
      overlayTab = null;
      // Pages extensions can't draw on (chrome://, other extensions' new-tab pages, web store): a large window
      // over the browser. Windows gives it a title bar; fullscreen would avoid that but Chrome then shows
      // a "press Esc to exit full screen" banner, and the toolbar panel is capped at 800x600 and can't get focus.
      await openWindow(tab, query);
    }
  } finally {
    setTimeout(() => (opening = false), 300);
  }
}
