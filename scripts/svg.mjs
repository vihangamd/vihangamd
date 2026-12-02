// Shared by every generator: the two themes, fonts, motion, and the SVG wrapper.
// Every image is drawn twice, once per theme; the README picks one with <picture>.

export const THEMES = {
  dark: {
    surface: 'rgba(255,255,255,0.028)',
    border: 'rgba(255,255,255,0.10)',
    ink: '#eef1ff',
    muted: '#a3abc6',
    faint: '#69728f',
    dots: 'rgba(255,255,255,0.06)',
    ring: 'rgba(255,255,255,0.13)',
    pill: 'rgba(255,255,255,0.05)',
    pillStroke: 'rgba(255,255,255,0.12)',
    node: '#151d3d',
    tile: 0.16,
    glow: 0.34,
    violet: '#8b7bff',
    teal: '#2fd4b0',
    amber: '#ffb547',
    rose: '#ff6b9a',
    green: '#3ee08f',
  },
  light: {
    surface: 'rgba(16,22,51,0.018)',
    border: 'rgba(16,22,51,0.11)',
    ink: '#101633',
    muted: '#566080',
    faint: '#9aa1b8',
    dots: 'rgba(16,22,51,0.06)',
    ring: 'rgba(16,22,51,0.13)',
    pill: 'rgba(16,22,51,0.035)',
    pillStroke: 'rgba(16,22,51,0.10)',
    node: '#ffffff',
    tile: 0.12,
    glow: 0.2,
    violet: '#5b45f0',
    teal: '#0c9e80',
    amber: '#c27700',
    rose: '#d23c70',
    green: '#0e9a5f',
  },
};

export const FONTS = `
  .sans{font-family:'Segoe UI Variable Display','Segoe UI',-apple-system,BlinkMacSystemFont,'Inter','Helvetica Neue',Arial,sans-serif}
  .mono{font-family:ui-monospace,'SF Mono','Cascadia Mono','JetBrains Mono',Menlo,Consolas,'Liberation Mono',monospace}
  .caps{text-transform:uppercase;letter-spacing:.2em}
`;

/* Every animation ends in its final state, and a viewer who asks for less motion
   gets that final state at once. */
export const MOTION = `
  @keyframes rise{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}
  @keyframes fade{from{opacity:0}to{opacity:1}}
  @keyframes pop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.06);opacity:1}100%{transform:scale(1);opacity:1}}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes spinBack{to{transform:rotate(-360deg)}}
  @keyframes drift{from{transform:translate(0,0)}to{transform:translate(-10px,6px)}}
  @keyframes drift2{from{transform:translate(0,0)}to{transform:translate(6px,-6px)}}
  @keyframes breathe{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.12);opacity:.55}}
  @keyframes flow{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
  @keyframes blink{0%,100%{opacity:1}50%{opacity:.25}}
  @keyframes eq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}
  .rise{animation:rise .7s cubic-bezier(.2,.7,.2,1) both}
  .fade{animation:fade .8s ease-out both}
  .pop{transform-box:fill-box;transform-origin:center;animation:pop .55s cubic-bezier(.3,1.3,.5,1) both}
  .blink{animation:blink 1.6s ease-in-out infinite}
  @media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

export function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** An animation delay, for an element's style. */
export function at(seconds) {
  return `animation-delay:${seconds.toFixed(2)}s`;
}

/* Approximate advance widths (in em) for a UI sans: capitals are much wider than an
   average letter, which is what pushed short capital labels like "CRM" off centre. */
const NARROW = new Set([...'ijlt.,:;\'|!I ']);
const SLIM = new Set([...'frJ()-1']);
const WIDE = new Set([...'mwMW@%']);
function advance(ch) {
  if (NARROW.has(ch)) return 0.28;
  if (SLIM.has(ch)) return 0.38;
  if (WIDE.has(ch)) return 0.86;
  if (/[A-Z]/.test(ch)) return 0.66;
  if (/[0-9]/.test(ch)) return 0.56;
  return 0.53;
}

/** The width of a line of sans text, near enough to size a pill around it. */
export function textWidth(text, size, weight = 400) {
  const em = [...text].reduce((sum, ch) => sum + advance(ch), 0);
  return em * size * (weight >= 600 ? 1.04 : 1);
}

export function svg({ width, height, title, desc, style = '', defs = '', body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<style>${FONTS}${MOTION}${style}</style>
<defs>${defs}</defs>
${body}
</svg>
`;
}

/** A card that blends into any GitHub theme: a see-through tint, a faint dot grid, a hairline edge. */
export function card(t, { width, height, id = 'c' }) {
  return {
    defs: `
  <pattern id="${id}-dots" width="22" height="22" patternUnits="userSpaceOnUse">
    <circle cx="2" cy="2" r="1" fill="${t.dots}"/>
  </pattern>
  <clipPath id="${id}-clip"><rect width="${width}" height="${height}" rx="20"/></clipPath>`,
    back: `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="20" fill="${t.surface}"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="20" fill="url(#${id}-dots)"/>`,
    edge: `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="20" fill="none" stroke="${t.border}"/>`,
    clip: `url(#${id}-clip)`,
  };
}
