# Installation

Immerse needs Chrome 130 or newer.

**Tab switcher:** [add it from the Chrome Web Store](https://chromewebstore.google.com/detail/fhnjapmkllffdgbdkbogbcldiljnfadg). It updates itself, so you can skip the install and update steps below.

## Install the combined version by hand

This is the version that includes the Site blocker. Don't run it together with the store version, because both use Alt+Q.

1. Download `immerse-<version>.zip` from [Releases](https://github.com/Shashwat-Gupta57/Immerse/releases).
2. Extract it to a permanent folder. Chrome loads the extension from there.
3. Open `chrome://extensions` and turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder that has `manifest.json` directly inside.
5. Pin Immerse from the puzzle icon.

Chrome may remind you that you use developer mode extensions. That's expected.

## Update

Replace the files in the same folder, then click ↻ on Immerse in `chrome://extensions`. Keep the folder where it is: Chrome treats a different folder as a different extension with its own settings.

## Remove

Click **Remove** on Immerse in `chrome://extensions`, then delete the folder. This also deletes saved previews.

## Ctrl+Tab on Windows

This is optional. Chrome doesn't let extensions use Ctrl+Tab, but a helper script can pass it on:

1. Install [AutoHotkey v2](https://www.autohotkey.com/).
2. Double-click `tools/ctrl-tab.ahk` in the Immerse folder.
3. To start it with Windows, put a shortcut to it in the folder that opens with Win+R → `shell:startup`.

While Chrome is in front, the script turns Ctrl+Tab into Immerse's Ctrl+Period shortcut. Exit it from its tray icon to get Chrome's own Ctrl+Tab back. Immerse must have Ctrl+Period and Ctrl+Shift+Period assigned at `chrome://extensions/shortcuts`.
