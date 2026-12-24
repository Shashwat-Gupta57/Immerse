# Publishing

Immerse is two extensions on the Chrome Web Store, because the store wants one clear purpose per extension:

| Extension | Folder | Status |
|---|---|---|
| Immerse - Tab Switcher with Previews | `tab-switcher/` | Published: https://chromewebstore.google.com/detail/fhnjapmkllffdgbdkbogbcldiljnfadg. [Listing text and answers](../tab-switcher/store/LISTING.md) |
| Immerse - Site blocker | `site-blocker/` | Built and tested. Needs listing text and screenshots |

A new publisher account can have two published extensions. Google can raise the limit on request.

## Each release

1. Bump `version` in that extension's `manifest.json` and run its tests.
2. Build the zips: `pwsh tools/package.ps1`
3. In the [dashboard](https://chrome.google.com/webstore/devconsole), open the item → **Package** → **Upload new package** → submit for review. Users get it automatically after approval.

`node tools/store-assets.mjs` re-renders the icons and store images.

New permissions in an update can disable the extension until users accept them, so plan them early. If what the extension does with data changes, update its `PRIVACY.md` and the dashboard's privacy answers in the same release.

## Website

[immerse.talken.in](https://immerse.talken.in) is plain HTML, CSS and JavaScript. Its source is the `web/` folder on the `web` branch, and GitHub Pages serves the `gh-pages` branch, which holds only the contents of that folder. To publish a change, commit it on `web`, then run:

```
git push origin web
git subtree push --prefix web origin gh-pages
```

Before committing a change, run `node tools/site.mjs`. It rebuilds `web/llms.txt`, the plain-text version for AI assistants, from the docs page (`web/docs/index.html`), and stamps the CSS and JS links so Cloudflare doesn't serve old copies.

`web/CNAME` sets the domain. Its DNS record is in Cloudflare.

## Rules that shaped the Tab switcher

- Screenshots and tab addresses count as user data even when they never leave the device, so there's a privacy policy and the welcome page asks before the first screenshot.
- User data saved to disk must be encrypted, so previews are kept in memory (`storage.session`) only.

Sources: [quality guidelines](https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines), [user data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), [publishing](https://developer.chrome.com/docs/webstore/publish).
