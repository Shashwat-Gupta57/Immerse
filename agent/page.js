// Functions injected into the active tab with chrome.scripting.executeScript. Each must be self-contained.

// Reads the page: numbered interactive elements (tagged with data-immerse-id so actions can find them),
// plus visible text. Password values and payment fields are never read.
function immerseObserve() {
  const SEL = 'a[href],button,input:not([type=hidden]),textarea,select,summary,[role=button],[role=link],[role=checkbox],'
    + '[role=radio],[role=tab],[role=menuitem],[role=option],[role=switch],[role=combobox],[contenteditable="true"],[contenteditable=""]';
  document.querySelectorAll('[data-immerse-id]').forEach(e => e.removeAttribute('data-immerse-id'));
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
  const elements = [];
  let n = 0;
  for (const el of document.querySelectorAll(SEL)) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight * 1.5 || r.right < 0 || r.left > innerWidth) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || el.disabled) continue;
    el.setAttribute('data-immerse-id', ++n);
    const type = (el.getAttribute('type') || '').toLowerCase();
    const sensitive = type === 'password' || /^cc-|one-time-code/.test(el.getAttribute('autocomplete') || '');
    const label = clean(el.getAttribute('aria-label') || el.getAttribute('title') || el.labels?.[0]?.innerText
      || el.innerText || el.getAttribute('placeholder') || el.getAttribute('alt') || el.getAttribute('name')).slice(0, 80);
    elements.push({
      id: n,
      tag: el.tagName.toLowerCase(),
      role: el.getAttribute('role') || undefined,
      type: type || undefined,
      label,
      placeholder: clean(el.getAttribute('placeholder')).slice(0, 60) || undefined,
      value: !sensitive && 'value' in el && el.tagName !== 'BUTTON' ? clean(el.value).slice(0, 60) || undefined : undefined,
      href: el.tagName === 'A' ? el.getAttribute('href')?.slice(0, 120) : undefined,
      sensitive: sensitive || undefined,
    });
    if (n >= 150) break;
  }
  return {
    url: location.href,
    title: document.title,
    scrollY: Math.round(scrollY),
    scrollMax: Math.max(0, document.documentElement.scrollHeight - innerHeight),
    elements,
    text: (document.body?.innerText || '').replace(/\n\s*\n+/g, '\n').slice(0, 6000),
  };
}

// Performs one action on the page. Returns { ok, error? }.
function immerseAct(a) {
  const el = a.id != null ? document.querySelector(`[data-immerse-id="${a.id}"]`) : null;
  if (a.id != null && !el) return { ok: false, error: `No element [${a.id}] on the page now; it may have changed.` };
  if (el) {
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const prev = el.style.outline;
    el.style.outline = '3px solid #8ab4f8';
    setTimeout(() => { el.style.outline = prev; }, 900);
  }
  switch (a.type) {
    case 'click':
      el.focus?.();
      el.click();
      return { ok: true };
    case 'type': {
      el.focus();
      const text = String(a.text ?? '');
      if (el.isContentEditable) {
        document.execCommand('selectAll');
        document.execCommand('insertText', false, text);
      } else {
        // the native setter, so frameworks like React notice the change
        const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, text);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (a.submit) {
        if (el.form) el.form.requestSubmit();
        else for (const type of ['keydown', 'keypress', 'keyup']) el.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
      }
      return { ok: true };
    }
    case 'select': {
      const want = String(a.value ?? '').toLowerCase();
      const opt = [...(el.options || [])].find(o => o.value.toLowerCase() === want || o.text.trim().toLowerCase() === want);
      if (!opt) return { ok: false, error: `No option "${a.value}" in [${a.id}].` };
      el.value = opt.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true };
    }
    case 'scroll':
      scrollBy({ top: (a.direction === 'up' ? -1 : 1) * innerHeight * 0.8, behavior: 'instant' });
      return { ok: true };
    case 'back':
      history.back();
      return { ok: true };
  }
  return { ok: false, error: `Unknown action ${a.type}` };
}
