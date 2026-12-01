// Site blocker, background side (loaded into the service worker with importScripts).
// Chrome's declarativeNetRequest does the actual blocking before a page loads; this file keeps its
// rules in step with the user's settings and handles the unlock options on the block page.
//
// Temporary access:
//   minutes / today -> storage.local `blocker:allows` { ruleId: { until, kind } }; the rule is left out
//                      of the active set until then, and an alarm re-blocks when it expires.
//   this time       -> a session "allow" rule limited to that one tab (storage.session `blocker:once`
//                      { tabId: ruleId }); removed when the tab leaves the site or closes.

const ONCE_PRIORITY = 2; // beats the redirect rules (priority 1)

async function blockerState() {
  const [blocker, { 'blocker:allows': allows = {} }, { 'blocker:once': once = {} }] = await Promise.all([
    getBlocker(), chrome.storage.local.get('blocker:allows'), chrome.storage.session.get('blocker:once'),
  ]);
  return { blocker, allows, once };
}

let syncQueue = Promise.resolve();
const syncBlocker = () => (syncQueue = syncQueue.then(doSync, doSync)); // one sync at a time

async function doSync() {
  const { blocker, allows, once } = await blockerState();
  const now = Date.now();
  for (const [id, a] of Object.entries(allows)) if (a.until <= now || !blocker.rules.some(r => r.id === +id)) delete allows[id];
  await chrome.storage.local.set({ 'blocker:allows': allows });

  const active = blocker.enabled ? blocker.rules.filter(r => !allows[r.id]) : [];
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: old.map(r => r.id),
    addRules: active.map(r => ({
      id: r.id,
      priority: 1,
      action: { type: 'redirect', redirect: { regexSubstitution: blockedUrl(r.id, '\\0') } },
      condition: { regexFilter: ruleRegex(r.pattern), resourceTypes: ['main_frame'] },
    })),
  });

  // Toolbar badge + timers for temporary access.
  const timed = Object.values(allows);
  const mins = timed.filter(a => a.kind === 'minutes').map(a => a.until);
  await chrome.action.setBadgeBackgroundColor({ color: '#34d399' });
  await chrome.action.setBadgeText({
    text: mins.length ? `${Math.ceil((Math.min(...mins) - now) / 60000)}m` : timed.length ? 'day' : '',
  });
  if (timed.length) {
    chrome.alarms.create('blocker-expire', { when: Math.min(...timed.map(a => a.until)) });
    if (mins.length) chrome.alarms.create('blocker-tick', { periodInMinutes: 1 }); // keeps the badge counting down
    else chrome.alarms.clear('blocker-tick');
  } else {
    chrome.alarms.clear('blocker-expire');
    chrome.alarms.clear('blocker-tick');
  }

  // Blocking only applies to new page loads, so send tabs already open on a blocked site to the block page
  // (new rule, unlock expired, blocker switched back on). Tabs with "allow this time" are left alone.
  for (const t of await chrome.tabs.query({})) {
    const rule = active.find(r => ruleMatches(r, t.url));
    if (rule && once[t.id] !== rule.id) chrome.tabs.update(t.id, { url: blockedUrl(rule.id, t.url) }).catch(() => {});
  }
}

const nextMidnight = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); };

async function grantAccess(tabId, ruleId, kind, url) {
  const { blocker, allows, once } = await blockerState();
  const rule = blocker.rules.find(r => r.id === ruleId);
  // The block page is ours, but still only grant options the user switched on for this site.
  const allowed = { minutes: rule?.allowMinutes, once: rule?.allowOnce, today: rule?.allowToday }[kind];
  if (!allowed || !ruleMatches(rule, url)) return;

  if (kind === 'once') {
    once[tabId] = ruleId;
    await chrome.storage.session.set({ 'blocker:once': once });
    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [tabId],
      addRules: [{
        id: tabId, priority: ONCE_PRIORITY, action: { type: 'allow' },
        condition: { regexFilter: ruleRegex(rule.pattern), resourceTypes: ['main_frame'], tabIds: [tabId] },
      }],
    });
  } else {
    allows[ruleId] = { kind, until: kind === 'today' ? nextMidnight() : Date.now() + Math.max(1, +rule.minutes || 5) * 60000 };
    await chrome.storage.local.set({ 'blocker:allows': allows });
    await syncBlocker();
  }
  await chrome.tabs.update(tabId, { url });
}

async function endOnce(tabId) {
  const { 'blocker:once': once = {} } = await chrome.storage.session.get('blocker:once');
  if (!(tabId in once)) return;
  delete once[tabId];
  await chrome.storage.session.set({ 'blocker:once': once });
  await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [tabId] });
}

// "Allow this time" ends when the tab goes somewhere else or closes.
chrome.tabs.onUpdated.addListener(async (tabId, { url }) => {
  if (!url) return;
  const [{ 'blocker:once': once = {} }, blocker] = await Promise.all([chrome.storage.session.get('blocker:once'), getBlocker()]);
  const rule = blocker.rules.find(r => r.id === once[tabId]);
  if (tabId in once && !(rule && ruleMatches(rule, url))) endOnce(tabId);
});
chrome.tabs.onRemoved.addListener(tabId => endOnce(tabId));

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === 'blocker:allow' && sender.tab) grantAccess(sender.tab.id, msg.ruleId, msg.kind, msg.url);
});
chrome.storage.onChanged.addListener((changes, area) => { if (area === 'sync' && changes.blocker) syncBlocker(); });
chrome.alarms.onAlarm.addListener(a => { if (a.name.startsWith('blocker-')) syncBlocker(); });
chrome.runtime.onStartup.addListener(syncBlocker);
chrome.runtime.onInstalled.addListener(syncBlocker);
