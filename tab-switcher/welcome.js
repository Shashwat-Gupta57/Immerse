// First-run page: no screenshot is taken until "Allow previews" is clicked (see `previews` in background.js).
const done = document.getElementById('done');
const choose = async (previews, text) => {
  await chrome.storage.local.set({ previews });
  done.textContent = text;
  done.hidden = false;
};
document.getElementById('yes').onclick = () => choose(true, 'Previews are on. A tab gets its preview once you view it. Open a web page and try Alt+Q.');
document.getElementById('no').onclick = () => choose(false, 'Previews are off. The switcher shows site icons. Open a web page and try Alt+Q.');
