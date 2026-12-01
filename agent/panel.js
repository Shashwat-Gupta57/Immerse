// Immerse Agent side panel: chat UI, provider setup, and the observe -> ask model -> act loop.
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MAX_STEPS = 25;

let cfg = { provider: 'gemini', mode: 'auto', keys: {}, models: {} };
let running = false, stopRequested = false;
let waiting = null; // { task, steps } while the agent waits for the user's answer to ask_user

const saveCfg = () => chrome.storage.local.set({ 'agent:settings': cfg });
const provider = () => PROVIDERS[cfg.provider];

// ---------- chat log ----------
function add(kind, text, sub) {
  $('log').querySelector('.empty')?.remove();
  const el = document.createElement('div');
  el.className = `msg ${kind}`;
  el.textContent = text;
  if (sub) el.append(Object.assign(document.createElement('small'), { textContent: sub }));
  $('log').append(el);
  el.scrollIntoView({ block: 'end' });
  return el;
}

function showEmpty() {
  const box = document.createElement('div');
  box.className = 'empty';
  box.innerHTML = '<h2>What should I do?</h2><p>I can read the page you\'re on, answer questions about it, or click and type to get things done.</p>';
  const chips = Object.assign(document.createElement('div'), { className: 'chips' });
  for (const t of ['Summarize this page', 'Find the main points and list them', 'Search Google for the best free note-taking apps']) {
    const b = Object.assign(document.createElement('button'), { textContent: t, type: 'button' });
    b.onclick = () => { $('input').value = t; $('composer').requestSubmit(); };
    chips.append(b);
  }
  box.append(chips);
  $('log').replaceChildren(box);
}

function confirmStep(label, why, sensitive) {
  return new Promise(resolve => {
    const card = document.createElement('div');
    card.className = sensitive ? 'confirm sensitive' : 'confirm';
    card.append(Object.assign(document.createElement('p'), { textContent: `Allow this step? ${label}` }), Object.assign(document.createElement('small'), { textContent: why }));
    const row = Object.assign(document.createElement('div'), { className: 'row' });
    const yes = Object.assign(document.createElement('button'), { className: 'accent', textContent: 'Allow', type: 'button' });
    const no = Object.assign(document.createElement('button'), { textContent: 'Don\'t allow', type: 'button' });
    const done = ok => { card.remove(); resolve(ok); };
    yes.onclick = () => done(true);
    no.onclick = () => done(false);
    row.append(yes, no);
    card.append(row);
    $('log').append(card);
    card.scrollIntoView({ block: 'end' });
    yes.focus();
    const stopWatch = setInterval(() => { if (stopRequested) { clearInterval(stopWatch); done(false); } }, 200);
  });
}

function setBusy(on) {
  running = on;
  $('send').textContent = on ? 'Stop' : 'Send';
  $('send').classList.toggle('accent', !on);
}

// ---------- browser side ----------
// The browser window this panel belongs to. ?window=<id> lets it drive another window (used by tests).
const targetWindow = Number(new URLSearchParams(location.search).get('window')) || undefined;
const inWindow = targetWindow ? { windowId: targetWindow } : { currentWindow: true };
const activeTab = async () => (await chrome.tabs.query({ active: true, ...inWindow }))[0];

async function observe(tab) {
  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: immerseObserve });
    return result;
  } catch {
    return { url: tab.url, title: tab.title, unreadable: true };
  }
}

async function waitForLoad(tabId) {
  for (let i = 0; i < 50; i++) {
    const t = await chrome.tabs.get(tabId).catch(() => null);
    if (!t || t.status === 'complete') break;
    await sleep(200);
  }
  await sleep(300);
}

async function perform(a, tab) {
  try {
    switch (a.type) {
      case 'navigate': await chrome.tabs.update(tab.id, { url: a.url }); await sleep(300); await waitForLoad(tab.id); return { ok: true };
      case 'new_tab': { const t = await chrome.tabs.create({ url: a.url, active: true }); await sleep(300); await waitForLoad(t.id); return { ok: true }; }
      case 'switch_tab': await chrome.tabs.update(+a.tabId, { active: true }); return { ok: true };
      case 'wait': await sleep(1500); return { ok: true };
    }
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: immerseAct, args: [a] });
    await sleep(400); // clicks and submits often start a navigation
    await waitForLoad(tab.id);
    return result || { ok: false, error: 'No result from the page.' };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// ---------- the agent loop ----------
async function ask(message) {
  const p = provider();
  let note = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await p.complete(cfg.keys[cfg.provider], cfg.models[cfg.provider] || p.defaultModel, AGENT_SYSTEM_PROMPT, message + note);
    try { return parseAgentReply(text); }
    catch (e) { note = `\n\nYour previous reply was not usable (${e.message}). Reply with only the JSON object.`; }
  }
  throw new Error('The model kept replying in the wrong format. Try again, or pick a different model in settings.');
}

async function run(task, steps = []) {
  setBusy(true);
  stopRequested = false;
  waiting = null;
  const thinking = add('thinking', 'Thinking');
  try {
    for (let i = steps.length; i < MAX_STEPS; i++) {
      if (stopRequested) return void add('step', 'Stopped.');
      const tab = await activeTab();
      const obs = await observe(tab);
      const tabs = (await chrome.tabs.query(inWindow)).slice(0, 20)
        .map(t => ({ id: t.id, title: (t.title || '').slice(0, 60), url: (t.url || '').slice(0, 100), active: t.active }));
      $('log').append(thinking);
      const reply = await ask(buildStepMessage({ task, steps, tabs, obs }));
      if (stopRequested) return void add('step', 'Stopped.');
      const { action, thought, risky } = reply;

      if (action.type === 'done') return void add('agent', action.answer || 'Done.');
      if (action.type === 'ask_user') {
        waiting = { task, steps };
        return void add('ask', action.question || 'What should I do next?');
      }
      const label = describeAction(action, obs);
      const check = checkAction(action, risky, obs, cfg.mode);
      if (check.confirm) {
        thinking.remove();
        if (!(await confirmStep(label, check.confirm, check.sensitive))) {
          add('step', `${label} (you said no)`);
          steps.push(`${label} -> the user did not allow this step; find another way or ask_user`);
          continue;
        }
      }
      add('step', label, thought);
      const result = await perform(action, tab);
      steps.push(`${label} -> ${result.ok ? 'ok' : 'failed: ' + result.error}`);
    }
    add('error', `Stopped after ${MAX_STEPS} steps. Tell me how to continue, or start a new task.`);
  } catch (e) {
    add('error', e.message);
  } finally {
    thinking.remove();
    setBusy(false);
  }
}

$('composer').onsubmit = e => {
  e.preventDefault();
  if (running) { stopRequested = true; return; }
  const text = $('input').value.trim();
  if (!text) return;
  if (!cfg.keys[cfg.provider]) return openSetup();
  $('input').value = '';
  autosize();
  add('user', text);
  if (waiting) {
    const { task, steps } = waiting;
    steps.push(`Asked the user; the user replied: "${text}"`);
    run(task, steps);
  } else run(text);
};
$('input').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('composer').requestSubmit(); } };
const autosize = () => { const t = $('input'); t.style.height = 'auto'; t.style.height = Math.min(160, t.scrollHeight) + 'px'; };
$('input').oninput = autosize;
$('newChat').onclick = () => { stopRequested = true; waiting = null; showEmpty(); };

// ---------- provider setup ----------
let draft;
function renderSetup() {
  const p = PROVIDERS[draft.provider];
  $('providers').replaceChildren(...Object.entries(PROVIDERS).map(([id, info]) => {
    const radio = Object.assign(document.createElement('input'), { type: 'radio', name: 'provider', value: id, checked: id === draft.provider });
    radio.onchange = () => { draft.provider = id; renderSetup(); };
    const label = document.createElement('label');
    const text = document.createElement('span');
    text.append(info.label, Object.assign(document.createElement('small'), { textContent: info.note }));
    label.append(radio, text);
    return label;
  }));
  $('key').value = draft.keys[draft.provider] || '';
  $('getKey').href = p.keyUrl;
  $('getKey').textContent = `Get a ${p.label} key`;
  fillModels([draft.models[draft.provider] || p.defaultModel]);
  $('setupStatus').textContent = '';
}

function fillModels(list) {
  const current = draft.models[draft.provider] || PROVIDERS[draft.provider].defaultModel;
  const all = [...new Set([current, ...list])];
  $('model').replaceChildren(...all.map(m => Object.assign(document.createElement('option'), { value: m, textContent: m })));
  $('model').value = current;
}

function openSetup() {
  draft = structuredClone(cfg);
  renderSetup();
  $('chat').hidden = $('composer').hidden = $('modebar').hidden = true;
  $('setup').hidden = false;
}
function closeSetup() {
  $('setup').hidden = true;
  $('chat').hidden = $('composer').hidden = $('modebar').hidden = false;
  $('who').textContent = cfg.keys[cfg.provider] ? `${provider().label} · ${cfg.models[cfg.provider] || provider().defaultModel}` : 'Not connected';
}

// ---------- permission mode ----------
function renderMode() {
  $('mode').value = cfg.mode;
  $('modeNote').textContent = MODES[cfg.mode].note;
  document.body.classList.toggle('bypass', cfg.mode === 'bypass');
}
$('mode').replaceChildren(...Object.entries(MODES).map(([k, m]) => Object.assign(document.createElement('option'), { value: k, textContent: m.label })));
$('mode').onchange = () => { cfg.mode = $('mode').value; saveCfg(); renderMode(); };

$('openSetup').onclick = openSetup;
$('cancelSetup').onclick = closeSetup;
$('showKey').onclick = () => { const k = $('key'); k.type = k.type === 'password' ? 'text' : 'password'; $('showKey').textContent = k.type === 'password' ? 'Show' : 'Hide'; };
$('key').oninput = () => { draft.keys[draft.provider] = $('key').value.trim(); };
$('model').onchange = () => { draft.models[draft.provider] = $('model').value; };
$('loadModels').onclick = async () => {
  const key = $('key').value.trim();
  const status = $('setupStatus');
  if (!key) { status.className = 'status bad'; status.textContent = 'Paste a key first.'; return; }
  status.className = 'status'; status.textContent = 'Checking…';
  try {
    const list = await PROVIDERS[draft.provider].models(key);
    fillModels(list);
    status.className = 'status ok'; status.textContent = `Key works. ${list.length} models available.`;
  } catch (e) {
    status.className = 'status bad'; status.textContent = `That didn't work: ${e.message}`;
  }
};
$('saveSetup').onclick = async () => {
  draft.keys[draft.provider] = $('key').value.trim();
  draft.models[draft.provider] = $('model').value;
  cfg = draft;
  await saveCfg();
  closeSetup();
};

(async () => {
  const [{ 'agent:settings': saved }, theme] = await Promise.all([chrome.storage.local.get('agent:settings'), chrome.storage.sync.get(DEFAULTS)]);
  document.documentElement.style.setProperty('--c1', theme.primary);
  if (saved) cfg = { ...cfg, ...saved, keys: { ...saved.keys }, models: { ...saved.models } };
  if (!MODES[cfg.mode]) cfg.mode = 'auto';
  renderMode();
  showEmpty();
  if (cfg.keys[cfg.provider]) closeSetup(); else openSetup();
})();
