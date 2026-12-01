# Site blocker

## Block a site

Click the Immerse icon → **Site Blocker**, then use the button for the current site or type an address.

- `youtube.com` blocks the site and all its subdomains.
- `reddit.com/r/all` blocks only that path and what's under it.

Pages already open on a blocked site are sent to the block page.

## Unlock options

Choose **Open full settings** to set these for each site. Only the ones you switch on appear on the block page.

| Option | Ends |
|---|---|
| Allow for minutes (1–240) | After that time. The toolbar badge counts down |
| Allow this time | When that tab leaves the site or closes |
| Allow today | At midnight |

Set the defaults for new sites on the same page. The blocker helps with habits; it isn't parental control, because anyone can switch it off in the settings.

## Custom block pages

Paste one complete `index.html` (HTML, CSS and JavaScript together) into **Block pages**, check the preview, and save. Turn on **Own block page** for a site to give it a different one.

**Copy AI instructions** copies a prompt you can give to an AI assistant, with your idea added at the end.

Rules for a page:
- Leave the bottom 64px empty for Immerse's bar.
- `window.IMMERSE.site` is the blocked site, and `window.IMMERSE.url` the full address.
- It runs in a sandbox: no extension access, cookies or storage.
- It can load files from the internet, so only paste pages you trust.

```html
<!doctype html>
<title>Focus</title>
<body style="margin:0;height:100vh;display:grid;place-items:center;background:#111;color:#eee;font-family:system-ui">
  <h1>Back to work. <span id="site"></span> can wait.</h1>
  <script>document.getElementById('site').textContent = window.IMMERSE.site;</script>
</body>
```
