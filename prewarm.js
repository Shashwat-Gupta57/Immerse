// Holding Alt or Ctrl is the first half of the switcher shortcut. Tell the background now, so it can take the
// page's preview and load the switcher (hidden) before Q / Tab is pressed: then the switcher appears instantly.

// Has the page changed since its last preview? If not, the background skips the screenshot.
let dirty = true; // no preview from this page load yet
const ours = r => r.target.id === 'tsi-frame' || [...r.addedNodes, ...r.removedNodes].some(n => n.id === 'tsi-frame');
// Stops watching at the first real change, so busy pages cost almost nothing.
const mo = new MutationObserver(records => { if (!records.every(ours)) { dirty = true; mo.disconnect(); } });
const mark = () => { dirty = true; };
for (const ev of ['scroll', 'resize', 'input']) addEventListener(ev, mark, { capture: true, passive: true });

addEventListener('keydown', e => {
  if ((e.key !== 'Alt' && e.key !== 'Control') || e.repeat) return;
  // a playing video changes without touching the page's DOM
  const changed = dirty || [...document.getElementsByTagName('video')].some(v => !v.paused && !v.ended);
  dirty = false;
  mo.observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
  try { chrome.runtime.sendMessage({ type: 'prewarm', changed }).catch(() => {}); } catch {} // throws after the extension reloads
}, true);
