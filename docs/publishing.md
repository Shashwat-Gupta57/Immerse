# Publishing

## GitHub release

1. Bump the version, update the changelog, run the tests.
2. Run `pwsh tools/package.ps1`, extract `dist/immerse-<version>.zip` and load it in a clean Chrome profile.
3. Commit and push, then:

```powershell
gh release create v<version> dist/immerse-<version>.zip README.md --title "Immerse <version>" --notes "..."
```

## Chrome Web Store (planned)

1. Register at the [developer dashboard](https://chrome.google.com/webstore/devconsole) (one-time fee) and verify the contact email.
2. Upload `dist/immerse-store-<version>.zip`.
3. Add the description, screenshots and a link to [PRIVACY.md](../PRIVACY.md).
4. Justify each permission using the table there. Check the dashboard's data-use questions against that policy: screenshots and page addresses are handled on the device, and blocked sites sync through Chrome.
5. Submit. Access to all sites can make the review take longer.

Before submitting: replace the placeholder icons, and settle the single-purpose question. The store expects one clear purpose, and a tab switcher plus a site blocker may need to become separate extensions.

New permissions in a later update can disable the extension until users accept them, so plan them early.
