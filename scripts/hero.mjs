// The hero: name and one line on the left; on the right, a core with the domains I build
// for around it, light flowing in. The two figures are live — a GitHub Action redraws
// this every night from the public contribution calendar.
//   node scripts/hero.mjs [login]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { calendar, figures } from './calendar.mjs';
import { THEMES, at, esc, svg, textWidth } from './svg.mjs';

const W = 880;
const H = 344;
const CORE = [666, 172];

/* Placed by hand so nothing ever overlaps: the core is the centre, these sit around it. */
const NODES = [
  { label: 'Hotels', at: [666, 58], hue: 'amber' },
  { label: 'Restaurants', at: [786, 104], hue: 'rose' },
  { label: 'Events', at: [812, 214], hue: 'violet' },
  { label: 'Payroll', at: [734, 290], hue: 'teal' },
  { label: 'CRM', at: [598, 292], hue: 'amber' },
  { label: 'Voice AI', at: [526, 222], hue: 'rose' },
  { label: 'Banking', at: [542, 110], hue: 'violet' },
];

const LINES = ['I build software for hotels, restaurants', 'and businesses, from the database up.'];
const STACK = 'TypeScript · NestJS · Next.js · React · PostgreSQL · AWS';

/* No background and no frame: the hero sits straight on GitHub's page, whatever theme the
   viewer uses. Every glow is sized to fade to nothing before it reaches an edge, and the
   dot grid fades out around the core, so there is never a visible rectangle. */
export function drawHero(t, f) {
  const [cx, cy] = CORE;

  const blob = (id, colour, opacity) => `
  <radialGradient id="${id}">
    <stop offset="0" stop-color="${colour}" stop-opacity="${opacity}"/>
    <stop offset="1" stop-color="${colour}" stop-opacity="0"/>
  </radialGradient>`;

  const defs = `
  ${blob('ga', t.violet, t.glow)}${blob('gb', t.teal, t.glow * 0.8)}${blob('gc', t.teal, t.glow * 0.35)}${blob('halo', t.violet, 0.55)}
  <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${t.dots}"/></pattern>
  <radialGradient id="dotsFade" cx="${cx}" cy="${cy}" r="190" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>
  <mask id="dotsMask"><rect width="${W}" height="${H}" fill="url(#dotsFade)"/></mask>
  <linearGradient id="name" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${t.ink}"/><stop offset=".5" stop-color="${t.violet}"/><stop offset="1" stop-color="${t.teal}"/>
  </linearGradient>
  <linearGradient id="core" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${t.violet}"/><stop offset="1" stop-color="${t.teal}"/>
  </linearGradient>`;

  const style = `
  .a{animation:drift 14s ease-in-out infinite alternate}
  .b{animation:drift2 17s ease-in-out infinite alternate}
  .ring1{transform-box:fill-box;transform-origin:center;animation:spin 90s linear infinite}
  .ring2{transform-box:fill-box;transform-origin:center;animation:spinBack 130s linear infinite}
  .halo{transform-box:fill-box;transform-origin:center;animation:breathe 4s ease-in-out infinite}
  .flow{stroke-dasharray:7 93;animation:flow 2.8s linear infinite}`;

  const spokes = NODES.map(
    (n, i) => `<path d="M${n.at[0]} ${n.at[1]} L${cx} ${cy}" pathLength="100" stroke="${t.ring}" stroke-width="1" fill="none"/>
  <path d="M${n.at[0]} ${n.at[1]} L${cx} ${cy}" pathLength="100" stroke="${t[n.hue]}" stroke-width="2.2" stroke-linecap="round" fill="none" class="flow" style="${at(1.2 + i * 0.4)}"/>`,
  ).join('\n  ');

  /* The label is centred in the room right of the dot, so any error in the width
     estimate splits evenly between both sides instead of crowding the right edge. */
  const nodes = NODES.map((n, i) => {
    const w = Math.round(textWidth(n.label, 12, 600) + 40);
    const x = n.at[0] - w / 2;
    const y = n.at[1] - 13;
    const textMid = (x + 26 + (x + w - 14)) / 2;
    return `<g class="pop" style="${at(0.55 + i * 0.08)}">
    <rect x="${x}" y="${y}" width="${w}" height="26" rx="13" fill="${t.node}" stroke="${t.pillStroke}"/>
    <circle cx="${x + 15}" cy="${n.at[1]}" r="4" fill="${t[n.hue]}"/>
    <text x="${textMid}" y="${n.at[1] + 4.2}" text-anchor="middle" class="sans" font-size="12" font-weight="600" fill="${t.ink}">${esc(n.label)}</text>
  </g>`;
  }).join('\n  ');

  const live = `${f.total.toLocaleString('en-US')} contributions in the last year`;

  const body = `
<circle cx="${cx}" cy="${cy}" r="158" fill="url(#ga)" class="a"/>
<circle cx="790" cy="246" r="84" fill="url(#gb)" class="b"/>
<circle cx="170" cy="112" r="100" fill="url(#gc)" class="b"/>
<rect width="${W}" height="${H}" fill="url(#dots)" mask="url(#dotsMask)"/>

<text x="48" y="62" class="sans caps fade" font-size="12" font-weight="700" fill="${t.teal}">Software engineer</text>
<text x="44" y="140" class="sans rise" style="${at(0.1)}" font-size="86" font-weight="800" letter-spacing="-1" fill="url(#name)">VMD</text>
<text x="48" y="182" class="sans rise" style="${at(0.2)}" font-size="19" font-weight="600" fill="${t.ink}">${esc(LINES[0])}</text>
<text x="48" y="208" class="sans rise" style="${at(0.3)}" font-size="19" font-weight="600" fill="${t.muted}">${esc(LINES[1])}</text>

<g class="rise" style="${at(0.45)}">
  <circle cx="53" cy="243" r="4.5" fill="${t.green}" class="blink"/>
  <text x="66" y="247.5" class="sans" font-size="13.5" font-weight="500" fill="${t.ink}">${esc(live)}</text>
</g>
<text x="48" y="290" class="mono fade" style="${at(0.6)}" font-size="12" fill="${t.muted}">${esc(STACK)}</text>

<circle cx="${cx}" cy="${cy}" r="76" fill="none" stroke="${t.ring}" stroke-dasharray="2 7" class="ring1"/>
<circle cx="${cx}" cy="${cy}" r="128" fill="none" stroke="${t.ring}" stroke-dasharray="2 9" class="ring2"/>
<g class="fade" style="${at(0.9)}">
  ${spokes}
</g>
<circle cx="${cx}" cy="${cy}" r="66" fill="url(#halo)" class="halo"/>
<g class="pop" style="${at(0.3)}">
  <circle cx="${cx}" cy="${cy}" r="32" fill="url(#core)"/>
  <circle cx="${cx}" cy="${cy}" r="31.5" fill="none" stroke="#ffffff" stroke-opacity=".35"/>
  <text x="${cx}" y="${cy + 9}" text-anchor="middle" class="sans" font-size="27" font-weight="700" fill="#ffffff">Σ</text>
</g>
${nodes}`;

  return svg({
    width: W,
    height: H,
    title: 'VMD, software engineer',
    desc:
      `VMD, software engineer. ${LINES.join(' ')} ` +
      `${live}. Stack: ${STACK}. ` +
      `Around a core: ${NODES.map((n) => n.label).join(', ')}.`,
    defs,
    style,
    body,
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const login = process.argv[2] ?? 'vihangamd';
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const { days, source } = await calendar(login);
  const f = figures(days);
  mkdirSync(join(root, 'assets'), { recursive: true });
  for (const [name, t] of Object.entries(THEMES)) writeFileSync(join(root, 'assets', `hero-${name}.svg`), drawHero(t, f));
  console.log(`hero drawn from the ${source}: ${f.total} in the past year, best streak ${f.longest}, to ${f.last}`);
}
