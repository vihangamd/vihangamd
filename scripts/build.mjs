// Draws the images that change only when I change them: the four project cards and the
// LinkedIn button.   node scripts/build.mjs
//
// Each card opens with a small drawing of what the thing actually does, instead of an
// icon: the nights booked in a hotel, orders coming in from tables, a venue filling up,
// a conversation as it happens. No product or company names anywhere.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, at, esc, svg, textWidth } from './svg.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'assets');
mkdirSync(out, { recursive: true });

const CW = 428;
const CH = 262;
const GAP = 24;
const PANEL = 120;

const WORK = [
  {
    title: 'Hotel management system',
    badge: 'Main project',
    glimpse: 'nights',
    hue: 'violet',
    lines: ['Runs a hotel, with the accounting at its core.', 'Every booking and sale posts to the books.'],
    tags: ['NestJS', 'PostgreSQL', 'AWS'],
  },
  {
    title: 'Restaurant and bar system',
    glimpse: 'floor',
    hue: 'rose',
    lines: ['Phone ordering, a live floor map, a bar till and', 'a screen for each station, all updating live.'],
    tags: ['Fastify', 'PostgreSQL', 'SSE'],
  },
  {
    title: 'Event bookings',
    glimpse: 'venue',
    hue: 'amber',
    lines: ['Guests pick a table on a live venue map.', 'They get a QR ticket that is scanned at the door.'],
    tags: ['Next.js', 'Drizzle', 'Postgres'],
  },
  {
    title: 'Voice assistant',
    glimpse: 'voice',
    hue: 'teal',
    lines: ['Talk to it in the browser and it talks back.', 'Every conversation is saved as a transcript.'],
    tags: ['LiveKit', 'Gemini', 'Node'],
  },
];

/* ── The drawings. Each gets the inner area of the card's top panel: (X, Y) to (X+388, Y+92). ── */

/** A hotel's room-night grid: rooms down the side, nights across, bookings sliding in. */
function nights(t, hue, X, Y) {
  const rooms = ['101', '102', '103', '104', '105'];
  const gx = X + 30;
  const cols = 14;
  const colW = (388 - 30) / cols;
  const rowH = 17;
  const stays = [
    [0, 0, 4, 1], [0, 5, 3, 0.5], [0, 10, 4, 1],
    [1, 1, 5, 0.5], [1, 8, 5, 1],
    [2, 0, 2, 1], [2, 3, 6, 't'], [2, 11, 3, 0.5],
    [3, 2, 4, 1], [3, 7, 2, 0.5], [3, 10, 4, 't'],
    [4, 0, 6, 0.5], [4, 7, 7, 1],
  ];
  const grid = Array.from({ length: cols + 1 }, (_, c) => {
    const x = (gx + c * colW).toFixed(1);
    return `<line x1="${x}" y1="${Y}" x2="${x}" y2="${Y + rooms.length * rowH + 4}" stroke="${t.ring}" stroke-opacity=".55"/>`;
  }).join('');
  const labels = rooms
    .map((r, i) => `<text x="${X}" y="${Y + 13 + i * rowH}" class="mono" font-size="8.5" fill="${t.faint}">${r}</text>`)
    .join('');
  const bars = stays
    .map(([row, c, len, shade], i) => {
      const fill = shade === 't' ? t.teal : hue;
      const opacity = shade === 't' ? 0.85 : shade;
      return `<rect x="${(gx + c * colW + 2).toFixed(1)}" y="${Y + 4 + row * rowH}" width="${(len * colW - 4).toFixed(1)}" height="11" rx="4" fill="${fill}" fill-opacity="${opacity}" class="grow" style="${at(0.5 + i * 0.09)}"/>`;
    })
    .join('');
  const today = gx + 6 * colW;
  return `${grid}${labels}${bars}
  <line x1="${today.toFixed(1)}" y1="${Y - 4}" x2="${today.toFixed(1)}" y2="${Y + 92}" stroke="${t.teal}" stroke-width="1.5" stroke-dasharray="3 3"/>
  <circle cx="${today.toFixed(1)}" cy="${Y - 4}" r="3.5" fill="${t.teal}" class="blink"/>`;
}

/** A restaurant and bar from above: two zones of tables in different states, and each order
    routed live to its own station (kitchen, pizza oven, bar), where the tickets stack up. */
function floor(t, hue, X, Y) {
  const stations = [
    { x: X + 262, colour: hue, tickets: 3 },
    { x: X + 304, colour: t.amber, tickets: 2 },
    { x: X + 346, colour: t.violet, tickets: 3 },
  ];
  /* free: an outline; seated: a soft fill; ordered: a full fill that pings; bill: teal. */
  const state = ['seated', 'free', 'ordered', 'seated', 'bill', 'seated', 'free', 'ordered', 'free', 'seated', 'seated', 'free'];
  const tables = [];
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 4; i++) {
      const k = r * 4 + i;
      tables.push({ cx: X + 26 + i * 50 + (i > 1 ? 14 : 0), cy: Y + 18 + r * 28, round: (i + r) % 2 === 0, state: state[k], k });
    }
  }
  const zones = `<rect x="${X + 2}" y="${Y + 2}" width="${110}" height="${86}" rx="10" fill="none" stroke="${t.ring}" stroke-dasharray="3 4"/>
  <rect x="${X + 128}" y="${Y + 2}" width="${110}" height="${86}" rx="10" fill="none" stroke="${t.ring}" stroke-dasharray="3 4"/>`;
  let pings = 0;
  const drawn = tables
    .map((tb) => {
      const look = {
        free: { fill: 'none', fo: 0, stroke: hue, so: 0.4 },
        seated: { fill: hue, fo: 0.3, stroke: hue, so: 0.6 },
        ordered: { fill: hue, fo: 0.9, stroke: hue, so: 1 },
        bill: { fill: t.teal, fo: 0.85, stroke: t.teal, so: 1 },
      }[tb.state];
      const paint = `fill="${look.fill}" fill-opacity="${look.fo}" stroke="${look.stroke}" stroke-opacity="${look.so}" stroke-width="1.4"`;
      const shape = tb.round
        ? `<circle cx="${tb.cx}" cy="${tb.cy}" r="7.5" ${paint}/>`
        : `<rect x="${tb.cx - 7.5}" y="${tb.cy - 7.5}" width="15" height="15" rx="4" ${paint}/>`;
      const seats = [[-12, 0], [12, 0], [0, -11], [0, 11]]
        .map(([dx, dy]) => `<circle cx="${tb.cx + dx}" cy="${tb.cy + dy}" r="1.7" fill="${t.faint}"/>`)
        .join('');
      const ring =
        tb.state === 'ordered'
          ? `<circle cx="${tb.cx}" cy="${tb.cy}" r="13" fill="none" stroke="${hue}" stroke-width="1.5" class="ping" style="${at(pings++ * 1.3)}"/>`
          : '';
      return `${seats}${shape}${ring}`;
    })
    .join('');

  /* Each ordered table's line runs down its aisle to the pass in front of the stations,
     coloured for the station it is going to. */
  const pass = X + 252;
  const routes = [
    [tables[2], stations[0], Y + 32],
    [tables[7], stations[1], Y + 60],
  ]
    .map(
      ([tb, st, aisle], i) =>
        `<path d="M${tb.cx} ${tb.cy + 8} L${tb.cx} ${aisle} L${pass} ${aisle}" stroke="${st.colour}" stroke-opacity=".3" stroke-width="1.2" fill="none"/>
  <path d="M${tb.cx} ${tb.cy + 8} L${tb.cx} ${aisle} L${pass} ${aisle}" pathLength="100" stroke="${st.colour}" stroke-width="1.8" stroke-linecap="round" fill="none" class="flow" style="${at(i * 0.6)}"/>
  <circle cx="${pass}" cy="${aisle}" r="2.5" fill="${st.colour}"/>`,
    )
    .join('');

  const columns = stations
    .map((st, s) => {
      const tickets = Array.from(
        { length: st.tickets },
        (_, i) =>
          `<rect x="${st.x + 5}" y="${Y + 16 + i * 22}" width="28" height="16" rx="3" fill="${st.colour}" fill-opacity="${(0.75 - i * 0.18).toFixed(2)}" class="rise" style="${at(0.7 + s * 0.35 + i * 0.45)}"/>`,
      ).join('');
      return `<rect x="${st.x}" y="${Y + 2}" width="38" height="86" rx="7" fill="${st.colour}" fill-opacity=".07" stroke="${st.colour}" stroke-opacity=".4"/>
  <rect x="${st.x + 10}" y="${Y + 7}" width="18" height="3" rx="1.5" fill="${st.colour}"/>
  ${tickets}`;
    })
    .join('\n  ');

  return `${zones}
  ${routes}
  ${drawn}
  ${columns}`;
}

/** A venue from above: the stage, rows of tables curving round it, filling up, one picked. */
function venue(t, hue, X, Y) {
  const cx = X + 194;
  const parts = [
    `<rect x="${cx - 80}" y="${Y + 2}" width="160" height="14" rx="7" fill="${hue}" fill-opacity=".22" stroke="${hue}" stroke-opacity=".55"/>`,
  ];
  let k = 0;
  for (let row = 0; row < 3; row++) {
    const n = 9 + row * 2;
    const span = 216 + row * 54;
    for (let i = 0; i < n; i++) {
      const x = cx - span / 2 + (i * span) / (n - 1);
      const y = Y + 36 + row * 22 - ((x - cx) / (span / 2)) ** 2 * 4;
      const picked = row === 1 && i === 7;
      const booked = !picked && (i * 7 + row * 3) % 5 < 3;
      if (picked) {
        parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="${t.teal}"/>
  <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="none" stroke="${t.teal}" stroke-width="1.5" class="ping"/>`);
      } else if (booked) {
        parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="${hue}" fill-opacity=".8" class="pop" style="${at(0.4 + k * 0.04)}"/>`);
      } else {
        parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="none" stroke="${hue}" stroke-opacity=".45" stroke-width="1.3"/>`);
      }
      k++;
    }
  }
  return parts.join('\n  ');
}

/** A conversation as it happens: the voice level, then the two sides of the transcript. */
function voice(t, hue, X, Y) {
  const n = 40;
  const step = 388 / n;
  const bars = Array.from({ length: n }, (_, i) => {
    const h = 6 + Math.round(22 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.17)));
    const x = X + i * step + 2;
    return `<rect x="${x.toFixed(1)}" y="${Y + 22 - h / 2}" width="4" height="${h}" rx="2" fill="${hue}" fill-opacity="${(0.45 + (h / 28) * 0.5).toFixed(2)}" class="eq" style="animation-duration:${(0.9 + (i % 5) * 0.17).toFixed(2)}s;animation-delay:${(-(i % 7) * 0.13).toFixed(2)}s"/>`;
  }).join('');
  const bubble = (bx, by, widths, tint, delay) => `<g class="rise" style="${at(delay)}">
    <rect x="${bx}" y="${by}" width="180" height="28" rx="12" fill="${tint}" fill-opacity=".12" stroke="${tint}" stroke-opacity=".35"/>
    ${widths.map((w, i) => `<rect x="${bx + 12}" y="${by + 8 + i * 8}" width="${w}" height="4.5" rx="2.25" fill="${t.muted}" fill-opacity=".55"/>`).join('')}
  </g>`;
  return `${bars}
  ${bubble(X, Y + 50, [150, 96], t.muted, 0.6)}
  ${bubble(X + 208, Y + 62, [140, 110], hue, 1.4)}`;
}

const GLIMPSES = { nights, floor, venue, voice };

function work(t) {
  const W = 880;
  const H = CH * 2 + GAP;
  let defs = `
  <pattern id="wdots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${t.dots}"/></pattern>`;

  const cards = WORK.map((p, i) => {
    const x = (i % 2) * (CW + GAP);
    const y = Math.floor(i / 2) * (CH + GAP);
    const hue = t[p.hue];
    defs += `
  <clipPath id="wc${i}"><rect x="${x}" y="${y}" width="${CW}" height="${CH}" rx="20"/></clipPath>
  <linearGradient id="wp${i}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${hue}" stop-opacity="${(t.tile * 0.9).toFixed(3)}"/><stop offset="1" stop-color="${hue}" stop-opacity="0"/>
  </linearGradient>`;

    let tx = x + 24;
    const tags = p.tags
      .map((tag) => {
        const w = Math.round(tag.length * 11.5 * 0.6 + 20);
        const pill = `<rect x="${tx}" y="${y + 214}" width="${w}" height="24" rx="12" fill="${t.pill}" stroke="${t.pillStroke}"/>
    <text x="${tx + w / 2}" y="${y + 230}" text-anchor="middle" class="mono" font-size="11.5" fill="${t.muted}">${esc(tag)}</text>`;
        tx += w + 8;
        return pill;
      })
      .join('\n    ');

    const badge = p.badge
      ? (() => {
          const label = p.badge.toUpperCase();
          const w = Math.round(textWidth(label, 10, 700) + label.length * 1.6 + 26);
          return `<rect x="${x + CW - 24 - w}" y="${y + 140}" width="${w}" height="22" rx="11" fill="${hue}" fill-opacity="${t.tile}" stroke="${hue}" stroke-opacity=".45"/>
    <text x="${x + CW - 24 - w / 2}" y="${y + 155}" text-anchor="middle" class="sans" font-size="10" font-weight="700" letter-spacing="1.6" fill="${hue}">${esc(label)}</text>`;
        })()
      : '';

    return `<g class="rise" style="${at(0.1 + i * 0.12)}">
    <rect x="${x + 0.5}" y="${y + 0.5}" width="${CW - 1}" height="${CH - 1}" rx="20" fill="${t.surface}"/>
    <g clip-path="url(#wc${i})">
      <rect x="${x}" y="${y}" width="${CW}" height="${PANEL}" fill="url(#wp${i})"/>
      <rect x="${x}" y="${y}" width="${CW}" height="${PANEL}" fill="url(#wdots)"/>
    </g>
    <line x1="${x + 1}" y1="${y + PANEL}" x2="${x + CW - 1}" y2="${y + PANEL}" stroke="${t.border}"/>
    <g>${GLIMPSES[p.glimpse](t, hue, x + 20, y + 16)}</g>
    ${badge}
    <rect x="${x + 0.5}" y="${y + 0.5}" width="${CW - 1}" height="${CH - 1}" rx="20" fill="none" stroke="${t.border}"/>
    <text x="${x + 24}" y="${y + 156}" class="sans" font-size="18" font-weight="700" fill="${t.ink}">${esc(p.title)}</text>
    <text x="${x + 24}" y="${y + 180}" class="sans" font-size="13.5" fill="${t.muted}">${esc(p.lines[0])}</text>
    <text x="${x + 24}" y="${y + 199}" class="sans" font-size="13.5" fill="${t.muted}">${esc(p.lines[1])}</text>
    ${tags}
  </g>`;
  }).join('\n');

  return svg({
    width: W,
    height: H,
    title: 'Projects',
    desc: WORK.map((p) => `${p.title}: ${p.lines.join(' ')} Built with ${p.tags.join(', ')}.`).join(' '),
    defs,
    style: `
  .eq{transform-box:fill-box;transform-origin:center;animation:eq 1.1s ease-in-out infinite}
  .grow{transform-box:fill-box;transform-origin:left center;animation:grow .6s cubic-bezier(.2,.7,.2,1) both}
  .ping{transform-box:fill-box;transform-origin:center;animation:ping 2.7s ease-out infinite}
  .flow{stroke-dasharray:14 86;animation:flow 1.8s linear infinite}
  @keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
  @keyframes ping{0%{transform:scale(.6);opacity:0}25%{opacity:.9}100%{transform:scale(1.5);opacity:0}}`,
    body: cards,
  });
}

function button(t, { width, label }) {
  return svg({
    width,
    height: 40,
    title: label,
    desc: label,
    body: `<rect x="0.5" y="0.5" width="${width - 1}" height="39" rx="19.5" fill="${t.surface}" stroke="${t.border}"/>
<text x="${width / 2}" y="25.5" text-anchor="middle" class="sans" font-size="14" font-weight="700" fill="${t.ink}">${esc(label)}</text>`,
  });
}

for (const [name, t] of Object.entries(THEMES)) {
  writeFileSync(join(out, `work-${name}.svg`), work(t));
  writeFileSync(join(out, `btn-linkedin-${name}.svg`), button(t, { width: 132, label: 'LinkedIn  ↗' }));
}
console.log('drew the project cards and the button, light and dark');
