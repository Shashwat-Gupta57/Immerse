# Development

Clone the repository and use **Load unpacked** on it. After an edit, click ↻ on the extension card, and reload open tabs if you changed page code.

## Tests

You need a recent Node (tested on 24) and, for the browser tests, Chrome on Windows at its default location. They use a throwaway profile, never your own, and some open public websites.

```
node tests/blocker-unit.cjs      # no browser
node tests/agent-unit.cjs        # no browser
node tests/consent-e2e.mjs       # no screenshots without permission
node tests/e2e.mjs               # main switcher
node tests/prewarm-e2e.mjs       # instant open
node tests/rapid-e2e.mjs         # fast key presses
node tests/actions-e2e.mjs       # close and sleep buttons
node tests/ctrln-fade-e2e.mjs    # Ctrl+N option, fade-in
node tests/blocker-e2e.mjs       # site blocker
node tests/agent-e2e.mjs         # parked AI agent
```

The switcher tests load `tab-switcher/`, the blocker tests `site-blocker/`, and the agent tests the combined extension in the top folder.

Run one at a time, since they share a profile folder. They can't press Chrome's real shortcuts, so they call the code behind them. Test Alt+Q by hand too.

GitHub runs the syntax checks and the tests that need no browser.

## Versions

Bump `version` in that extension's `manifest.json` with each change, and update [CHANGELOG.md](../CHANGELOG.md). Chrome doesn't allow leading zeros in `version`.

## Package

```powershell
pwsh tools/package.ps1
```

This creates one zip per extension in `dist/`.
