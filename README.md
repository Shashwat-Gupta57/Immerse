<div align="center">
  <img src="https://raw.githubusercontent.com/Shashwat-Gupta57/Immerse/main/icons/128.png" width="80" alt="">
  <h1>Immerse</h1>
  <p>A Windows-style Alt+Tab switcher for Chrome tabs, with page previews, plus a site blocker with custom block pages.</p>
  <p>
    <a href="https://immerse.talken.in"><b>Website</b></a> ·
    <a href="https://chromewebstore.google.com/detail/fhnjapmkllffdgbdkbogbcldiljnfadg">Chrome Web Store</a> ·
    <a href="https://github.com/Shashwat-Gupta57/Immerse/releases">Download</a> ·
    <a href="https://github.com/Shashwat-Gupta57/Immerse/blob/main/docs/README.md">Docs</a> ·
    <a href="https://github.com/Shashwat-Gupta57/Immerse/blob/main/PRIVACY.md">Privacy</a> ·
    <a href="https://github.com/Shashwat-Gupta57/Immerse/issues">Report a bug</a>
  </p>
</div>

![The switcher showing six open tabs as cards, one of them sleeping](https://raw.githubusercontent.com/Shashwat-Gupta57/Immerse/main/docs/images/switcher.png)

> **The Tab switcher is on the [Chrome Web Store](https://chromewebstore.google.com/detail/fhnjapmkllffdgbdkbogbcldiljnfadg).** Installing it there is easiest, and it updates itself. See it in action at [immerse.talken.in](https://immerse.talken.in).

> **Immerse is becoming two extensions:** [Tab switcher](https://github.com/Shashwat-Gupta57/Immerse/tree/main/tab-switcher) and [Site blocker](https://github.com/Shashwat-Gupta57/Immerse/tree/main/site-blocker). The combined version described below is the last of its kind; new work happens in the two folders.

## What it does

**Tab switcher**
- Hold **Alt**, tap **Q** to move through your tabs, and release **Alt** to switch. A quick Alt+Q jumps back to the previous tab.
- Previews of the pages you've viewed, most recently used first, sized to fit the screen without scrolling.
- Close a tab or free up its memory from its card.
- Your colors: 15 editable presets, a custom picker, a two-color glow, panel color and transparency, and five animations.
- Optional: Ctrl+N opens a tab instead of a window, and Ctrl+Tab works through a small Windows helper script.

**Site blocker**
- Block a whole site (`youtube.com`) or part of one (`reddit.com/r/all`).
- Choose each site's unlock options: allow for some minutes, allow this time, or allow today. Leave them all off for no unlock buttons.
- Design your own block page in HTML. Use one for all sites, or a different one per site.

**Private.** No account, no analytics, no servers. Previews stay on your computer. See the [privacy policy](https://github.com/Shashwat-Gupta57/Immerse/blob/main/PRIVACY.md).

## Install

You need Chrome 130 or newer.

**Tab switcher:** [add it from the Chrome Web Store](https://chromewebstore.google.com/detail/fhnjapmkllffdgbdkbogbcldiljnfadg).

**Combined version with the Site blocker:** install it by hand. Don't run it together with the store version, because both use Alt+Q.

1. Download `immerse-<version>.zip` from [Releases](https://github.com/Shashwat-Gupta57/Immerse/releases). Don't pick "Source code".
2. Right-click it and choose **Extract All**. Keep the folder somewhere permanent: if you move or delete it, the extension stops working.
3. Open `chrome://extensions` and turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the **Immerse** folder, the one with `manifest.json` directly inside.
5. Click the puzzle icon in the toolbar, pin Immerse, and click its icon for the control center.

**Update:** replace the files in the same folder with the new ones, then click ↻ on Immerse in `chrome://extensions`.

Something not working? See [Installation](https://github.com/Shashwat-Gupta57/Immerse/blob/main/docs/installation.md) and the [FAQ](https://github.com/Shashwat-Gupta57/Immerse/blob/main/docs/faq.md).

## Shortcuts

| Keys | Action |
|---|---|
| Hold Alt, tap Q | Open the switcher / next tab |
| Hold Alt+Shift, tap Q | Previous tab |
| Release Alt, or Enter | Switch to the highlighted tab |
| Arrow keys | Move the highlight |
| Delete | Close the highlighted tab |
| Esc, or click outside | Cancel |

Change the shortcuts at `chrome://extensions/shortcuts`.

## More screenshots

| Control center | Block page | Blocker settings |
|---|---|---|
| ![Control center](https://raw.githubusercontent.com/Shashwat-Gupta57/Immerse/main/docs/images/control-center.png) | ![Block page](https://raw.githubusercontent.com/Shashwat-Gupta57/Immerse/main/docs/images/block-page.png) | ![Blocker settings](https://raw.githubusercontent.com/Shashwat-Gupta57/Immerse/main/docs/images/blocker-settings.png) |

## Development

Plain JavaScript, with no build step and no dependencies. Clone the repo and use **Load unpacked** on it. See [Development](https://github.com/Shashwat-Gupta57/Immerse/blob/main/docs/development.md), [Architecture](https://github.com/Shashwat-Gupta57/Immerse/blob/main/docs/architecture.md) and [Contributing](https://github.com/Shashwat-Gupta57/Immerse/blob/main/CONTRIBUTING.md).

## License

Copyright (C) 2026 Shashwat-Gupta57. Licensed under the [GNU Affero General Public License v3.0](https://github.com/Shashwat-Gupta57/Immerse/blob/main/LICENSE) only (`AGPL-3.0-only`). If you distribute a modified version, or let people use one over a network, you must offer them its source under the same license.
