# Immerse Agent (switched off)

AI agent sidebar, parked for now: the code works (see `tests/agent-unit.cjs`, `tests/agent-e2e.mjs`) but it is not wired into the extension.

To switch it back on:
- `manifest.json`: add `"sidePanel"` to `permissions`, `"side_panel": { "default_path": "agent/panel.html" }`, and an `"open-agent"` command.
- `background.js`: in `chrome.commands.onCommand`, `if (command === 'open-agent') return tab && chrome.sidePanel.open({ windowId: tab.windowId });`
- `popup.html` / `popup.js`: a button that calls `chrome.sidePanel.open({ windowId })` then `window.close()`.

`tests/agent-e2e.mjs` opens `agent/panel.html` directly, so it still runs while the feature is off.
