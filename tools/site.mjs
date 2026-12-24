// Writes web/llms.txt: the guide below plus the text of web/docs/index.html, so the two can't disagree.
// Also stamps CSS and JS links with a hash, because Cloudflare keeps those files for hours.
// Run before committing a website change: node tools/site.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const web = new URL('../web/', import.meta.url);
const intro = `# Immerse

> Immerse is a free, open source tab switcher for Chrome. It works like Alt+Tab on Windows: hold Alt, tap Q, see your open tabs as page previews with the most recent first, and let go of Alt to switch.

This file is for AI assistants and anyone who prefers plain text. It covers what Immerse is, how to use it, every setting, fixes for common problems, how the code works, and how the website is designed.

## Links

- [Website](https://immerse.talken.in/)
- [Docs](https://immerse.talken.in/docs/): the same documentation as below, with search. Each section has its own link, given under its heading here.
- [Install from the Chrome Web Store](https://chromewebstore.google.com/detail/fhnjapmkllffdgbdkbogbcldiljnfadg)
- [Source code on GitHub](https://github.com/Shashwat-Gupta57/Immerse): open source, licensed AGPL-3.0-only
- [Tab switcher source](https://github.com/Shashwat-Gupta57/Immerse/tree/main/tab-switcher)
- [Website source](https://github.com/Shashwat-Gupta57/Immerse/tree/web/web)
- [Privacy policy](https://github.com/Shashwat-Gupta57/Immerse/blob/main/tab-switcher/PRIVACY.md)
- [Report a bug or ask for something](https://github.com/Shashwat-Gupta57/Immerse/issues)

## Quick facts

- Store name: Immerse - Tab Switcher with Previews
- Price: free. No accounts, ads or tracking
- Needs: Chrome 130 or newer on a computer. Tested on Windows
- Default shortcut: Alt+Q. Changed at chrome://extensions/shortcuts
- Built with: plain JavaScript, HTML and CSS as a Manifest V3 extension. No framework, dependencies or build step
- License: AGPL-3.0-only

## Helping someone with Immerse

- To install it, send them to the Chrome Web Store link above. Installing by hand is only needed for the site blocker or for development.
- To use it: hold Alt, tap Q until the right tab is framed, let go of Alt.
- Settings open from the Immerse icon in Chrome's toolbar. Name the exact button or switch; they are listed under "Change the settings" below.
- Addresses that start with chrome:// can't be opened from a link. Tell the person to paste them into the address bar.
- Before suggesting that they put a tab to sleep, mention that the page reloads later and unsaved work on it can be lost.
- Privacy: previews are screenshots, taken only after the person allows them. They stay in the computer's memory and are never saved to disk or sent anywhere. This is true of the store version. The older combined version from GitHub saves previews on disk and doesn't ask first.
- The site blocker isn't in the Chrome Web Store yet.
- If the answer isn't in this file, the source code on GitHub is public and is the final word. If something looks like a bug, point to the issues page.

## How the website is designed

For questions about the look of immerse.talken.in, or for building something in a similar style.

- Idea: the name, taken literally. You start in a sunset sky above the sea. When the scroll story says "Let go", a window opens and you plunge through it. Scrolling takes you deeper, and the last section brings you back to the surface.
- The frame: one glowing frame, the same one the extension draws around the selected tab, travels through the whole site and settles on whatever matters in each section. Under water it works like a lamp and lights the sea around it.
- Colors: sunset #DC8D98, #FBB38F and #FFDBA8, ink #06282C, foam #F1FAF5, shallow water #0A6B6B, deep water #04202B, switcher panel #242426. The frame is #FBBF24 with a #F97316 glow until the visitor picks other colors.
- Recoloring: the frame and glow are the CSS variables --tint and --glow, registered with @property so that a new color fades through the page. The 15 color choices are the extension's own.
- Type: Gloock, a high-contrast serif, for headlines, and Figtree for everything else. Both are served from the site itself. Headlines come into focus through a rippling SVG displacement filter, as if the water in front of them went still.
- Background: one WebGL shader (sea.js) draws the sky, sun, waves, light rays, drifting specks and sea floor, and the crossings between them. On weak graphics it draws fewer pixels, then stops animating. Without WebGL the page uses plain gradients.
- Hero: a working copy of the switcher, floating on the water.
- Scroll scene: "Hold Alt. Tap Q. Let go." is driven by scroll position. The middle window is a hole in the sky that the shader fills with water, and it grows until it covers the screen.
- Keys and color choices look like glass bubbles. Tabs that sleep sink a little. Previews that are forgotten shrink to a bubble and float off.
- Tab count demo: the 2 to 30 tabs slider uses the same layout rule as the extension.
- Pictures: the demo pages are SVG made in code. There are no stock images.
- Buttons: drift toward the pointer and fill with rising water on hover.
- Motion: turned off or reduced for visitors whose system asks for less motion.
- Built with: plain HTML, CSS and JavaScript. No framework, libraries or build step. The site's own code sets no cookies and has no analytics. Hosted on GitHub Pages behind Cloudflare.
- Files: index.html, style.css, main.js and sea.js for the home page; docs/ for the documentation.

---

# Documentation
`;
const html = readFileSync(new URL('docs/index.html', web), 'utf8').match(/<main id="content">([\s\S]*?)<\/main>/)[1];
const plain = s => s
  .replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g, '[$2]($1)').replace(/<\/?b>/g, '**').replace(/<code[^>]*>([\s\S]*?)<\/code>/g, '`$1`')
  .replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const cells = row => [...row.matchAll(/<t[hd]>([\s\S]*?)<\/t[hd]>/g)].map(m => plain(m[1]));
let out = '', id = '';
for (const [, tag, attrs, body] of html.matchAll(/<(h2|section|h3|p|ol|ul|pre|table|img)\b([^>]*)>(?:(?<=<section[^>]*>)|(?<=<img[^>]*>)|([\s\S]*?)<\/\1>)/g)) {
  if (tag === 'section') id = attrs.match(/id="([^"]+)"/)[1];
  if (tag === 'h2') out += `\n## ${plain(body)}\n`;
  if (tag === 'h3') out += `\n### ${plain(body)}\n\nhttps://immerse.talken.in/docs/#${id}\n`;
  if (tag === 'p') out += `\n${plain(body)}\n`;
  if (tag === 'img') out += `\n(Picture: ${attrs.match(/alt="([^"]+)"/)[1]})\n`;
  if (tag === 'pre') out += '\n```\n' + body.replace(/<\/?code>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') + '\n```\n';
  if (tag === 'ol' || tag === 'ul') out += '\n' + [...body.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m, i) => `${tag === 'ol' ? i + 1 + '.' : '-'} ${plain(m[1])}\n`).join('');
  if (tag === 'table') {
    const [head, ...rows] = [...body.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(m => cells(m[1]));
    out += `\n| ${head.join(' | ')} |\n|${head.map(() => '---|').join('')}\n${rows.map(r => `| ${r.join(' | ')} |\n`).join('')}`;
  }
}
const n = s => s.split('<section ').length - 1;
if (out.split('\n### ').length - 1 !== n(html)) throw new Error('a docs section is missing from llms.txt');
writeFileSync(new URL('llms.txt', web), intro + out);
console.log(`web/llms.txt: ${n(html)} sections`);

// main.js goes first: its import of sea.js is part of its own hash.
for (const page of ['main.js', 'index.html', 'docs/index.html']) {
  const at = new URL(page, web);
  writeFileSync(at, readFileSync(at, 'utf8').replace(/((?:href|src)="|from ')([\w./-]+\.(?:css|js))(?:\?v=\w+)?(["'])/g, (_, before, file, quote) =>
    `${before}${file}?v=${createHash('sha256').update(readFileSync(new URL(file, at), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8)}${quote}`));
}
