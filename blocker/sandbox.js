// Sandboxed page (manifest "sandbox"): unique origin, no extension APIs, inline scripts allowed.
// The block page or the settings preview sends it a user-pasted index.html, which replaces this document.
addEventListener('message', function onMsg(e) {
  if (e.source !== window.parent || typeof e.data?.html !== 'string') return;
  removeEventListener('message', onMsg);
  // `<` escaped so a value like "</script>" can't end the data script early.
  const data = JSON.stringify(e.data.immerse || {}).replace(/</g, '\\u003c');
  const script = `<script>window.IMMERSE = ${data};<\/script>`;
  document.open();
  // after the <!doctype>, if any, so the page doesn't drop into quirks mode
  document.write(e.data.html.replace(/^(\s*<!doctype[^>]*>)?/i, m => m + script));
  document.close();
});
