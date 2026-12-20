# Immerse privacy policy

This is for the combined extension. The separate extensions have their own: [Tab switcher](tab-switcher/PRIVACY.md), [Site blocker](site-blocker/PRIVACY.md).

_Last updated: 2026-12-01_

Immerse has no account, analytics, advertising or servers. Its author receives no data from it.

## What is stored, and where

| Data | Where | How long |
|---|---|---|
| **Tab previews**: small screenshots of pages you view, stored with the page address | On your computer, in Chrome's extension storage (unencrypted) | They survive closing Chrome. Previews of pages no longer open are removed the next time you close a tab. Removing Immerse deletes them all. |
| **Custom block pages** you paste | On your computer | Until you remove them |
| **Temporary unlocks** | On your computer | Until they expire |
| **Appearance settings and blocked sites** | Chrome's sync storage | Until you change them. If Chrome sync is on, Google syncs them between your devices. |

Screenshots can show private content, such as messages or email. Anyone who can use your computer account may be able to read them.

Tab titles, addresses and icons are read to show the switcher and to apply site blocking. Immerse doesn't save them, except for the addresses stored with previews.

## When screenshots are taken

- shortly after you open, or switch to, a page;
- when you press Alt or Ctrl on a page that may have changed since its last preview;
- when you open the switcher;
- when you click **Capture missing previews**.

Key presses are used only to notice Alt and Ctrl and to tell that a page changed. They are not recorded.

## Incognito

Chrome keeps extensions out of Incognito unless you allow them. If you allow Immerse there, previews of Incognito pages are also saved to disk. Leave it off if you don't want that.

## Network

Immerse itself sends nothing to a server. A **custom block page you paste** can load anything its HTML asks for, and it is told the address that was blocked. Only paste pages you trust.

The repository also contains an unfinished AI agent (`agent/`). It is switched off and not included in release downloads.

## Permissions

| Permission | Why |
|---|---|
| Access to all sites | Take previews, show the switcher on the page, block sites |
| `tabs` | List, switch, close and sleep tabs |
| `scripting` | Show the switcher; grey the icon of a tab you put to sleep |
| `storage`, `unlimitedStorage` | Save previews and settings |
| `favicon` | Show site icons |
| `declarativeNetRequestWithHostAccess` | Block sites |
| `alarms` | End temporary unlocks on time |

Questions: [open an issue](https://github.com/Shashwat-Gupta57/Immerse/issues). Issues are public, so don't include private information.
