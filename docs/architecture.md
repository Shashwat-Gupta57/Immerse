# Architecture

Manifest V3, plain JavaScript, no build step.

This describes the combined extension in the top folder. `tab-switcher/` and `site-blocker/` are the same code separated, with one difference: Tab switcher keeps previews in `storage.session` (memory) instead of `storage.local`, and captures nothing until the user agrees on `welcome.html`.

| File | Role |
|---|---|
| `background.js` | Service worker: shortcuts, previews, opening the switcher, sleeping tabs, Ctrl+N |
| `prewarm.js` | Content script: notices Alt/Ctrl and whether the page changed |
| `switcher.html`, `switcher.js` | The switcher, in an overlay frame or its own window |
| `settings.js` | Defaults, palette, animations, theming |
| `popup.html`, `popup.js` | Control center |
| `options.html`, `options.js` | Site blocker settings |
| `blocker/` | Blocking rules, block page, sandbox for custom pages |
| `agent/` | AI agent, switched off and not packaged |
| `tools/` | Ctrl+Tab helper, packaging script |

## Opening the switcher

1. Alt or Ctrl goes down. `prewarm.js` messages the background, saying whether the page changed.
2. The background screenshots the page if needed and, in parallel, injects `switcher.html` as a hidden frame. A hidden frame doesn't take focus or switch tabs.
3. The shortcut arrives. `__tsiReveal` makes the frame visible. The preview is processed and saved in the background.
4. If no shortcut comes, the frame removes itself one second after release.
5. If the page never saw the key (address bar focused), `openSwitcher` does the same work on demand.
6. If the page can't host the frame, `openWindow` is used.

The screenshot must finish before the reveal, because the overlay is part of the page and would appear in it.

### Messages between page and frame

| Message | Meaning |
|---|---|
| `tsi-ready` | The frame's script ran, so the site didn't block it |
| `tsi-show:<dir>` | On screen now, start the fade |
| `tsi-commit` | Modifier released |
| `tsi-lost` | The page lost focus. The switcher checks whether Chrome itself did |
| `tsi-close` | Remove the frame |

## Previews

`captureVisibleTab` → scaled to a 720px-wide JPEG → `storage.local` under `t:<url>`. The tab's address is checked before saving so an image isn't filed under the wrong page. Chrome allows two captures per second.

## Site blocker

Rules are in `storage.sync` and become `declarativeNetRequest` redirects. "Allow this time" is a session rule limited to one tab. Timed unlocks drop the rule until an alarm restores it. Custom pages run in a manifest sandbox page without extension APIs.
