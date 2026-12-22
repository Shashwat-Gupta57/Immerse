# Store listing: Immerse - Tab Switcher with Previews 1.0.1

Copy each block into the matching field of the [developer dashboard](https://chrome.google.com/webstore/devconsole).

## Before you start

- Verify the contact email: dashboard → **Account**.
- Open the privacy policy link below in a private window. It must load, so push this folder to GitHub first.

## Package

Upload `dist/immerse-tab-switcher-1.0.1.zip`. The name and short description come from its manifest.

## Store listing tab

**Description**

```
A visual tab switcher for Chrome that works like Alt+Tab on Windows. Hold Alt and tap Q to see your open tabs as page previews, most recently used first, then let go of Alt to switch. A quick Alt+Q jumps back to the tab you were just on, so flipping between two tabs takes one keypress.

WHAT YOU GET
• Page previews of your tabs, in the order you last used them
• Every tab of the window on one screen, with no scrolling
• Close a tab, or put it to sleep to free up memory, right from its card
• Sleeping tabs are shown in grey, so you can see what's using memory
• Your own colors, glow, transparency and animation
• Optional: Ctrl+N opens a new tab instead of a new window (off by default)

PRIVATE BY DESIGN
Previews are small screenshots of the pages you view. The extension asks before taking any. They stay in your device's memory, are never saved to disk or sent anywhere, and are gone when you close Chrome. You can switch them off and use site icons instead. There are no accounts, ads or tracking.

GOOD TO KNOW
• A tab gets its preview after you view it once
• On Chrome's own pages and a few sites, the switcher opens as a separate window
• A sleeping tab reloads when you open it, so save your work on that page first
• Chrome reserves Ctrl+Tab, so the default shortcut is Alt+Q. Change it at chrome://extensions/shortcuts

Open source: https://github.com/Shashwat-Gupta57/Immerse
```

| Field | Value |
|---|---|
| Category | Tools |
| Language | English |
| Store icon | `tab-switcher/icons/128.png` |
| Screenshots | `screenshot-1-switcher.png`, `screenshot-2-sleeping.png`, `screenshot-3-control-center.png` |
| Small promo tile (optional) | `promo-440x280.png` |
| Marquee tile, video | Leave empty |
| Official URL | None |
| Homepage URL | `https://github.com/Shashwat-Gupta57/Immerse` |
| Support URL | `https://github.com/Shashwat-Gupta57/Immerse/issues` |
| Mature content | No |

## Privacy tab

**Single purpose**

```
Switch between and manage open tabs using a visual, keyboard-driven tab switcher with page previews.
```

**tabs**

```
Lists the open tabs in the switcher with their titles, addresses and icons in most-recently-used order, switches to the tab the user picks, and closes or sleeps a tab when the user clicks the button on its card.
```

**scripting**

```
Shows the switcher overlay on the page the user is viewing when they press the shortcut. Also changes a tab's icon to grey just before the user puts that tab to sleep. Only code packaged in the extension is run.
```

**storage**

```
Saves the user's settings (colors, animation, preview choice) and keeps tab previews in session storage, which is in memory only and cleared when the browser closes.
```

**favicon**

```
Shows each tab's site icon next to its title, and in place of the preview when there is none.
```

**Host permission (all sites)**

```
The user can press the shortcut on any site, so the switcher overlay must be able to appear on whichever page is open. Previews use chrome.tabs.captureVisibleTab as the user moves between tabs, which needs <all_urls>; activeTab only covers a tab after the user invokes the extension on it. The content script on all sites only notices Alt or Ctrl going down, so the switcher opens without delay, and whether the page changed, so unchanged pages aren't captured again. Screenshots are taken only after the user allows previews on the welcome page. Nothing is sent off the device.
```

**Remote code:** No, I am not using remote code.

**Data usage.** Data kept on the device still has to be declared. Tick:

- **Website content**: the preview screenshots
- **Web history**: addresses and titles of open tabs
- **User activity**: noticing Alt/Ctrl and whether a page was scrolled or changed

Leave the others unticked: the extension doesn't look for personal, health, financial, login, message or location data. If the wording in the dashboard says otherwise, follow the dashboard.

Then tick the certifications. They are true for this extension: data isn't sold or transferred to third parties, isn't used for anything unrelated to the single purpose, and isn't used for credit or lending.

**Privacy policy URL**

```
https://github.com/Shashwat-Gupta57/Immerse/blob/main/tab-switcher/PRIVACY.md
```

## Distribution tab

Free, **Public**, all regions.

## Test instructions tab

```
No account is needed.
1. After installing, the welcome page opens. Click "Allow previews".
2. Open 3 or 4 normal websites and view each tab once.
3. On one of them, hold Alt, tap Q a few times, then release Alt. The highlighted tab opens.
4. Keep Alt held and use the moon or X on a card to put a tab to sleep or close it.
5. Click the toolbar icon for colors, animation and the "Page previews" switch.
If Alt+Q is taken by another extension, set it at chrome://extensions/shortcuts. On chrome:// pages and the Web Store, the switcher opens as a separate window because overlays aren't allowed there.
```

## Submit

Click **Submit for review**. Untick automatic publishing if you want to choose the launch moment; you then have 30 days to publish after approval.

Google says most reviews take a few days and some a few weeks. New developers and access to all sites can make it slower. If it's still pending after three weeks, contact developer support.
