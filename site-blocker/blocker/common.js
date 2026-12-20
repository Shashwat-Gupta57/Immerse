// Site blocker: shared by the background worker, popup, settings page and block page.
// Rules live in chrome.storage.sync under `blocker`; custom block pages in storage.local
// (`page:shared`, `page:<ruleId>`) because sync storage caps items at 8 KB.

const BLOCKER_DEFAULTS = {
  enabled: true,
  nextId: 1,
  rules: [], // { id, pattern: 'youtube.com' | 'reddit.com/r/all', allowMinutes, minutes, allowOnce, allowToday, customPage }
  defaults: { allowMinutes: false, minutes: 5, allowOnce: false, allowToday: false },
};

// 'https://www.YouTube.com/feed/?x=1' -> 'youtube.com/feed'. Returns null for things that aren't a site.
function normalizePattern(input) {
  const s = String(input || '').trim().toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '');
  const [hostPort, ...path] = s.split('/');
  const host = hostPort.replace(/^www\./, '').replace(/:\d+$/, '');
  if (!/^(localhost|[a-z0-9-]+(\.[a-z0-9-]+)+)$/.test(host)) return null;
  return [host, ...path].join('/');
}

// Regex for a whole page URL: the site and all its subdomains, any port, and (if given) only under that path.
// Written to be valid in both JS and Chrome's RE2 (used by declarativeNetRequest).
function ruleRegex(pattern) {
  const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const [host, ...path] = pattern.split('/');
  const p = path.length ? '/' + path.join('/') : '';
  return `^https?://([^/?#]*\\.)?${esc(host)}(:[0-9]+)?${esc(p)}([/?#].*)?$`;
}

const ruleMatches = (rule, url) => new RegExp(ruleRegex(rule.pattern), 'i').test(url || '');

const blockedUrl = (ruleId, url) => chrome.runtime.getURL('blocker/blocked.html') + `?r=${ruleId}&u=${url}`;

async function getBlocker() {
  const { blocker } = await chrome.storage.sync.get({ blocker: BLOCKER_DEFAULTS });
  return structuredClone({ ...BLOCKER_DEFAULTS, ...blocker });
}

const saveBlocker = blocker => chrome.storage.sync.set({ blocker });

// Adds a rule (with the user's defaults for unlock options). Returns the rule, or null if the input isn't a site.
function addRule(blocker, input) {
  const pattern = normalizePattern(input);
  if (!pattern) return null;
  const existing = blocker.rules.find(r => r.pattern === pattern);
  if (existing) return existing;
  const rule = { id: blocker.nextId++, pattern, ...blocker.defaults, customPage: false };
  blocker.rules.push(rule);
  return rule;
}

if (typeof module !== 'undefined') module.exports = { normalizePattern, ruleRegex, addRule, BLOCKER_DEFAULTS };
