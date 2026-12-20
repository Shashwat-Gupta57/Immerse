// Shared by the switcher and the control-center popup.
const PRESETS = [
  '#8ab4f8', '#7c9cff', '#a78bfa', '#c084fc', '#f472b6',
  '#fb7185', '#f97316', '#fbbf24', '#a3e635', '#34d399',
  '#2dd4bf', '#22d3ee', '#38bdf8', '#f5d0a9', '#e2e8f0',
];

const DEFAULTS = {
  primary: '#8ab4f8', secondary: '#c084fc', dual: false, anim: 'glide', palette: PRESETS,
  panel: '#242426', panelAlpha: 82, // switcher background color and opacity (%)
  ctrlNTab: false, // Ctrl+N (a new window) becomes a new tab in the current window
};

// All animations move the frame with `transform` only, so they're equally cheap; they differ in timing.
const ANIMS = {
  glide: { label: 'Glide', ms: 150, ease: 'cubic-bezier(.2,.9,.3,1)' },
  spring: { label: 'Spring', ms: 320, ease: 'cubic-bezier(.34,1.56,.64,1)' },
  silk: { label: 'Silk', ms: 260, ease: 'cubic-bezier(.65,0,.35,1)' },
  swift: { label: 'Swift', ms: 90, ease: 'ease-out' },
  instant: { label: 'Instant', ms: 0, ease: 'linear' },
};

function applyTheme(el, s) {
  const a = ANIMS[s.anim] || ANIMS.glide;
  el.style.setProperty('--c1', s.primary);
  el.style.setProperty('--aurora', s.dual ? s.secondary : 'transparent');
  el.style.setProperty('--dur', a.ms + 'ms');
  el.style.setProperty('--ease', a.ease);
  el.style.setProperty('--panel', `color-mix(in srgb, ${s.panel} ${s.panelAlpha}%, transparent)`);
  el.style.setProperty('--panel-solid', s.panel);
  // keep titles readable on light panels
  const [r, g, b] = [1, 3, 5].map(i => parseInt(s.panel.slice(i, i + 2), 16));
  el.style.setProperty('--text', 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1b1b1b' : '#f1f1f1');
}
