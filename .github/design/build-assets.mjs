// Builds the static art for the profile (hero banner and project covers, dark and light) and the
// Charter figure outlines the stats card uses. macOS only: display type is set with CoreText
// through ./outline.swift, which is compiled on first run.
//
//   node .github/design/build-assets.mjs
//
// Edit the hero() stations or a cover, run this, and commit the changed files in assets/.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, esc, n, svgDoc, mono } from '../scripts/theme.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../assets');
const BIN = join(HERE, 'outline');
if (!existsSync(BIN)) execFileSync('swiftc', ['-O', join(HERE, 'outline.swift'), '-o', BIN], { stdio: 'inherit' });
const cache = new Map();
export function outline(font, size, text, tracking = 0) {
  const k = [font, size, text, tracking].join('|');
  if (!cache.has(k)) cache.set(k, JSON.parse(execFileSync(BIN, [font, String(size), text, String(tracking)]).toString()));
  return cache.get(k);
}

const grid = (id, w, h, t, { cell = 24, fade = 'right' } = {}) => {
  const grad = fade === 'right'
    ? `<linearGradient id="${id}-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0.15"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.75"/><stop offset="1" stop-color="#fff"/></linearGradient>`
    : `<radialGradient id="${id}-g" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
  return `<defs>
  <pattern id="${id}-p" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse"><path d="M${cell} 0H0V${cell}" stroke="${t.grid}" stroke-opacity="${t.gridOpacity}" stroke-width="1"/></pattern>
  ${grad}
  <mask id="${id}-m"><rect width="${w}" height="${h}" fill="url(#${id}-g)"/></mask>
</defs>
<rect width="${w}" height="${h}" fill="url(#${id}-p)" mask="url(#${id}-m)"/>`;
};


// Deterministic PRNG so the art is stable between builds.
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// A figure-ground plan (Nolli-style): rotated street grid, blocks split into building footprints, a few open spaces.
function figureGround(t, { x, y, w, h, angle = -16, seed = 7, opacity = 0.09, id = 'fg', cx, cy, r }) {
  const R = rng(seed), rects = [];
  let bx = x - 120;
  while (bx < x + w + 120) {
    const bw = 30 + R() * 34; let by = y - 120;
    while (by < y + h + 120) {
      const bh = 22 + R() * 26;
      if (R() < 0.1) { rects.push(`<rect x="${n(bx)}" y="${n(by)}" width="${n(bw)}" height="${n(bh)}" rx="2" fill="none" stroke="${t.ink}" stroke-width="0.8"/>`); }
      else {
        // split the block into 2–4 lots along its longer side, each with its own setback
        const k = 2 + Math.floor(R() * 4), horiz = bw > bh;
        for (let i = 0; i < k; i++) {
          const f0 = i / k, f1 = (i + 1) / k, g = 1.6;
          const lx = horiz ? bx + bw * f0 + g / 2 : bx, ly = horiz ? by : by + bh * f0 + g / 2;
          const lw = horiz ? bw * (f1 - f0) - g : bw, lh = horiz ? bh : bh * (f1 - f0) - g;
          const inset = R() < 0.3 ? 2 + R() * 4 : 0;
          if (R() < 0.08) continue; // vacant lot
          rects.push(`<rect x="${n(lx + inset / 2)}" y="${n(ly + inset / 2)}" width="${n(Math.max(lw - inset, 3))}" height="${n(Math.max(lh - inset, 3))}"/>`);
        }
      }
      by += bh + 6 + R() * 4;
    }
    bx += bw + 6 + R() * 5;
  }
  // Drop footprints that end up outside the clip or the visible part of the fade, to keep the file small.
  const px = x + w / 2, py = y + h / 2, a = (angle * Math.PI) / 180;
  const visible = rects.filter((rect) => {
    const m = /x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/.exec(rect);
    const lx = +m[1] + +m[3] / 2 - px, ly = +m[2] + +m[4] / 2 - py;
    const X = px + lx * Math.cos(a) - ly * Math.sin(a), Y = py + lx * Math.sin(a) + ly * Math.cos(a);
    return X > x - 30 && X < x + w + 30 && Y > y - 30 && Y < y + h + 30 && Math.hypot(X - cx, Y - cy) < r + 30;
  });
  rects.length = 0; rects.push(...visible);
  return `<defs><radialGradient id="${id}-g" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="${id}-m"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}-g)"/></mask><clipPath id="${id}-c"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs>
<g clip-path="url(#${id}-c)" mask="url(#${id}-m)"><g transform="rotate(${angle} ${x + w / 2} ${y + h / 2})" fill="${t.ink}" fill-opacity="${opacity}" stroke-opacity="${opacity}">${rects.join('')}</g></g>`;
}

// ---------------------------------------------------------------- hero
function hero(t) {
  const W = 1200, H = 428, X0 = 64;
  const name = outline('Charter-Roman', 112, 'Charan Vijayan', -1.2);
  const tag = outline('Charter-Italic', 34, 'Local-first software for the physical world.', 0);
  const UP = 316, LO = 340; // line levels: the line steps south-east when the story moves from India to Singapore
  const stations = [
    { x: 84, y: UP, year: '2018', name: 'CEPT', what: 'Urban design' },
    { x: 330, y: UP, year: '2023', name: 'IIHS', what: 'Urban informatics' },
    { x: 610, y: LO, year: '2026', name: 'NTU', what: 'Technopreneurship' },
    { x: 840, y: LO, year: '2026', name: 'ECOXIDISER', what: 'Deep tech' },
    { x: 1060, y: LO, year: 'NOW', name: 'SHIPPING', what: 'Local-first tools', now: true },
  ];
  const R = 9; // station ring radius
  // Line path with a 45° step between IIHS and NTU.
  const jogX = 452;
  const pts = [[stations[0].x, UP], [jogX, UP], [jogX + (LO - UP), LO], [stations[4].x, LO]];
  // Break the line at every station so ring centres stay transparent on any canvas.
  const segs = [];
  const along = [stations[0].x, stations[1].x, stations[2].x, stations[3].x, stations[4].x];
  for (let i = 0; i < along.length - 1; i++) {
    const a = along[i] + R + 3, b = along[i + 1] - R - 3;
    if (i === 1) {
      segs.push(`M${a} ${UP}H${jogX}L${jogX + (LO - UP)} ${LO}H${b}`);
    } else {
      const y = i < 1 ? UP : LO;
      segs.push(`M${a} ${y}H${b}`);
    }
  }
  const line = `<path d="${segs.join('')}" stroke="${t.accent}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
  const future = `<path class="future" d="M${stations[4].x + R + 8} ${LO}H${W - 40}" stroke="${t.accent}" stroke-opacity="0.55" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 10"/>`;
  const rings = stations.map((s) => s.now
    ? `<circle class="pulse" cx="${s.x}" cy="${s.y}" r="${R + 2}" stroke="${t.accent}" stroke-width="2"/>
<circle cx="${s.x}" cy="${s.y}" r="${R + 1}" fill="${t.accent}"/>
<circle cx="${s.x}" cy="${s.y}" r="3.5" fill="${t.name === 'dark' ? '#0D1117' : '#FFFFFF'}"/>`
    : `<circle cx="${s.x}" cy="${s.y}" r="${R}" stroke="${t.ink}" stroke-width="3.5"/>`).join('\n');
  const labels = stations.map((s) => [
    mono(s.x, s.y - 22, s.year, { size: 12.5, fill: s.now ? t.accent : t.ink3, anchor: 'middle', ls: 1.6, weight: s.now ? 700 : 400 }),
    mono(s.x, s.y + 37, s.name, { size: 15, fill: t.ink, anchor: 'middle', ls: 1.4, weight: 700 }),
    mono(s.x, s.y + 58, s.what, { size: 14, fill: t.ink2, anchor: 'middle' }),
  ].join('\n')).join('\n');

  const nameY = 186, tagY = 240;
  const body = `${grid('hg', W, H, t)}
${figureGround(t, { x: 600, y: 0, w: 600, h: 300, cx: 1090, cy: 40, r: 520, opacity: t.name === 'dark' ? 0.085 : 0.07 })}
<g fill="${t.ink}"><path transform="translate(${X0 - 6} ${nameY})" d="${name.d}"/></g>
<g fill="${t.ink2}"><path transform="translate(${X0 - 2} ${tagY})" d="${tag.d}"/></g>
${mono(X0, 78, 'URBAN DESIGNER', { size: 14, fill: t.ink2, ls: 2.4 })}
<path d="M${X0 + 168} 73h26m-7-6 7 6-7 6" stroke="${t.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
${mono(X0 + 206, 78, 'TECHNOPRENEUR', { size: 14, fill: t.ink2, ls: 2.4 })}
${mono(W - 64, 78, 'SINGAPORE · 1.35°N 103.82°E', { size: 13, fill: t.ink3, anchor: 'end', ls: 1.2 })}
${line}
${mono(jogX + (LO - UP) / 2 + 30, UP - 4, 'IN → SG', { size: 11, fill: t.ink3, ls: 1.2 })}
${future}
${rings}
${labels}`;
  const css = `
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.6s cubic-bezier(.2,.6,.3,1) infinite}
@keyframes pulse{0%{transform:scale(1);opacity:.75}80%,100%{transform:scale(2.6);opacity:0}}
.future{animation:march 1.4s linear infinite}
@keyframes march{to{stroke-dashoffset:-24}}
@media (prefers-reduced-motion:reduce){.pulse,.future{animation:none}}`;
  return svgDoc({ w: W, h: H, title: 'Charan Vijayan — urban designer turned technopreneur', desc: 'Name and tagline “Local-first software for the physical world”, above a transit-map line of the journey so far: CEPT (urban design, 2018), IIHS (urban informatics, 2023), NTU (technopreneurship, 2026), Ecoxidiser (deep tech, 2026) and now, shipping local-first tools.' }, body, css);
}

// ---------------------------------------------------------------- project covers
// 640×300 each. Shown inside a two-column table, so they render at roughly 380 px wide:
// every stroke and label is sized for that.
const CW = 640, CH = 300;
const coverFrame = (t, id, index, kicker, caption, art) => `${grid(id, CW, CH, t, { fade: 'center' })}
${mono(32, 44, `${index}`, { size: 17, fill: t.accent, weight: 700, ls: 1 })}
${mono(64, 44, kicker, { size: 17, fill: t.ink2, ls: 2 })}
${art}
${mono(32, CH - 28, caption, { size: 17, fill: t.ink2, ls: 1.2 })}`;

// Isometric projection helper for the PlanTrue frame.
const iso = (ox, oy, s) => (x, y, z) => [n(ox + (x - y) * Math.cos(Math.PI / 6) * s), n(oy + (x + y) * Math.sin(Math.PI / 6) * s - z * s)];

function coverPlanTrue(t) {
  const P = iso(236, 138, 32.5), NX = 4, NY = 3, H1 = 1.1, H2 = 2.2;
  const seg = (a, b, attrs) => `<path d="M${P(...a).join(' ')}L${P(...b).join(' ')}" ${attrs}/>`;
  const out = [];
  // ground slab + level 1 slab (built)
  const poly = (z) => [P(0, 0, z), P(NX, 0, z), P(NX, NY, z), P(0, NY, z)].map((p) => p.join(' ')).join(' ');
  out.push(`<polygon points="${poly(0)}" stroke="${t.ink3}" stroke-width="1.2" stroke-dasharray="3 4"/>`);
  out.push(`<polygon points="${poly(H1)}" fill="${t.ink}" fill-opacity="0.07" stroke="${t.ink2}" stroke-width="1.6"/>`);
  // level 1 columns + beams (built)
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) out.push(seg([i, j, 0], [i, j, H1], `stroke="${t.ink2}" stroke-width="2.4" stroke-linecap="round"`));
  for (let j = 0; j <= NY; j++) out.push(seg([0, j, H1], [NX, j, H1], `stroke="${t.ink2}" stroke-width="1.6"`));
  for (let i = 0; i <= NX; i++) out.push(seg([i, 0, H1], [i, NY, H1], `stroke="${t.ink2}" stroke-width="1.6"`));
  // level 2: today's build list (accent) and planned (dashed)
  const today = new Set(['0,0', '1,0', '2,0', '0,1', '0,2']);
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) {
    const k = `${i},${j}`;
    out.push(today.has(k)
      ? seg([i, j, H1], [i, j, H2], `stroke="${t.accent}" stroke-width="3.4" stroke-linecap="round"`)
      : seg([i, j, H1], [i, j, H2], `stroke="${t.ink3}" stroke-width="1.4" stroke-dasharray="3 5"`));
  }
  for (let j = 0; j <= NY; j++) out.push(seg([0, j, H2], [NX, j, H2], `stroke="${t.ink3}" stroke-width="1.2" stroke-dasharray="3 5"`));
  for (let i = 0; i <= NX; i++) out.push(seg([i, 0, H2], [i, NY, H2], `stroke="${t.ink3}" stroke-width="1.2" stroke-dasharray="3 5"`));
  // evening debrief stamp
  const stamp = `${mono(CW - 34, 104, 'GO TO SITE', { size: 15, fill: t.ink2, anchor: 'end', ls: 1.6 })}
${mono(CW - 34, 124, 'TOMORROW?', { size: 15, fill: t.ink2, anchor: 'end', ls: 1.6 })}
<rect x="${CW - 34 - 86}" y="140" width="86" height="44" rx="22" stroke="${t.accent}" stroke-width="2.5"/>
${mono(CW - 34 - 43, 170, 'NO', { size: 22, fill: t.accent, anchor: 'middle', weight: 700, ls: 2 })}
<g stroke="${t.ink3}" stroke-width="1.5" stroke-linecap="round"><path d="M${CW - 150} 214h116"/></g>
${mono(CW - 34, 238, 'DEBRIEF · 18:00', { size: 13, fill: t.ink3, anchor: 'end', ls: 1.4 })}`;
  return coverFrame(t, 'c1', '01', 'CONSTRUCTION TECH', 'DXF → 3D MODEL → DAILY DEBRIEF', `<g>${out.join('')}</g>\n${stamp}`);
}

function coverPrivatePdf(t) {
  const PW = 150, PH = 186, X = 96, Y = 70;
  const page = (dx, dy) => `M${X + dx} ${Y + dy}h${PW}v${PH}h-${PW}Z`;
  const front = `M${X} ${Y}h${PW - 28}l28 28v${PH - 28}h-${PW}Z`;
  // back pages are clipped so the transparent front page still hides them
  const back = `<defs><clipPath id="pp-c"><path clip-rule="evenodd" d="M0 0H${CW}V${CH}H0Z${front}"/></clipPath></defs>
<g clip-path="url(#pp-c)" stroke-width="1.6" stroke-linejoin="round"><path d="${page(28, -20)}" stroke="${t.ink3}"/><path d="${page(14, -10)}" stroke="${t.ink2}"/></g>`;
  const lines = [];
  const L = (y, w, o = {}) => lines.push(`<rect x="${X + 18}" y="${Y + y}" width="${w}" height="${o.h || 6}" rx="${o.h ? 2 : 3}" fill="${o.fill || t.ink2}" fill-opacity="${o.op ?? 0.45}"/>`);
  L(26, 64, { fill: t.ink, op: 0.8, h: 8 });
  L(52, 112); L(66, 96); L(80, 106, { fill: t.ink, op: 0.95, h: 10 }); L(98, 78);
  L(112, 110); L(126, 60, { fill: t.ink, op: 0.95, h: 10 }); L(144, 100); L(158, 88);
  const fp = `<path d="${front}" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${X + PW - 28} ${Y}v28h28" stroke="${t.ink}" stroke-width="1.8" stroke-linejoin="round"/>`;
  // "no network" glyph
  const gx = 430, gy = 146;
  const wifi = `<g stroke="${t.accent}" stroke-width="5" stroke-linecap="round" fill="none">
<path d="M${gx - 46} ${gy - 8}a66 66 0 0 1 92 0"/><path d="M${gx - 30} ${gy + 10}a42 42 0 0 1 60 0"/><path d="M${gx - 14} ${gy + 27}a19 19 0 0 1 28 0"/></g>
<circle cx="${gx}" cy="${gy + 42}" r="5.5" fill="${t.accent}"/>
<path d="M${gx - 52} ${gy - 44}L${gx + 52} ${gy + 56}" stroke="${t.accent}" stroke-width="5" stroke-linecap="round"/>
${mono(gx, gy + 86, '0 REQUESTS', { size: 17, fill: t.ink, anchor: 'middle', weight: 700, ls: 2 })}`;
  return coverFrame(t, 'c2', '02', 'PRIVACY TOOL', "25 TOOLS · 1 FILE · connect-src 'none'", `${back}\n${fp}\n${lines.join('')}\n${wifi}`);
}

function coverHushnote(t) {
  const R = rng(11), bars = [];
  const track = (y, color, amp, seed, label) => {
    const r = rng(seed);
    bars.push(mono(32, y + 6, label, { size: 14, fill: t.ink3, ls: 1.6 }));
    for (let i = 0; i < 34; i++) {
      const env = Math.sin((i / 33) * Math.PI) ** 0.6;
      const h = Math.max(3, (0.25 + 0.75 * r()) * amp * env * (i % 9 < 6 ? 1 : 0.35));
      bars.push(`<rect x="${110 + i * 7.2}" y="${n(y - h / 2)}" width="4" height="${n(h)}" rx="2" fill="${color}"/>`);
    }
  };
  track(108, t.accent, 64, 3, 'ME');
  track(184, t.ink2, 52, 9, 'OTHERS');
  void R;
  const arrow = `<path d="M372 146h34m-9-8 9 8-9 8" stroke="${t.ink2}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const nx = 428, lines = [];
  lines.push(mono(nx, 84, 'NOTES', { size: 14, fill: t.ink3, ls: 1.6 }));
  const L = (y, w, color = t.ink2, op = 0.5, h = 6) => lines.push(`<rect x="${nx}" y="${y}" width="${w}" height="${h}" rx="3" fill="${color}" fill-opacity="${op}"/>`);
  L(102, 170, t.ink, 0.85, 8); L(120, 150); L(134, 164); L(148, 120);
  lines.push(`<path d="M${nx} ${178}l5 5 9-10" stroke="${t.accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
  lines.push(`<rect x="${nx + 24}" y="175" width="126" height="7" rx="3" fill="${t.accent}" fill-opacity="0.9"/>`);
  lines.push(`<path d="M${nx} ${200}l5 5 9-10" stroke="${t.accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
  lines.push(`<rect x="${nx + 24}" y="197" width="100" height="7" rx="3" fill="${t.accent}" fill-opacity="0.9"/>`);
  // on-device chip
  const chip = `<rect x="${nx}" y="222" width="138" height="30" rx="15" stroke="${t.ink3}" stroke-width="1.5"/>
<circle cx="${nx + 17}" cy="237" r="4" fill="${t.accent}"/>
${mono(nx + 30, 242, 'ON-DEVICE', { size: 13, fill: t.ink2, ls: 1.6 })}`;
  return coverFrame(t, 'c3', '03', 'MACOS APP', 'MIC + SYSTEM AUDIO → LOCAL NOTES', `${bars.join('')}\n${arrow}\n${lines.join('')}\n${chip}`);
}

function coverChennai(t) {
  // Hex-bin choropleth of a coastal metro region: density peaks at the CBD by the sea and along radial corridors.
  const r = 10.5, out = [], R = rng(21);
  const cbd = [446, 150];
  const corridors = [200, 165, 228]; // degrees: west, north-west, south-west arterials
  const coast = (y) => 488 + Math.sin(y / 23) * 7 + Math.sin(y / 9) * 2.5 - (y > 200 ? (y - 200) * 0.35 : 0);
  const inRegion = (x, y) => {
    const dx = (x - 300) / 250, dy = (y - 152) / 96;
    return dx * dx + dy * dy < 1 + Math.sin(Math.atan2(dy, dx) * 5) * 0.08 && x < coast(y) - 6;
  };
  const w = Math.sqrt(3) * r;
  for (let row = 0; row < 18; row++) {
    for (let col = 0; col < 34; col++) {
      const x = 46 + col * w + (row % 2 ? w / 2 : 0), y = 64 + row * r * 1.5;
      if (!inRegion(x, y)) continue;
      const d = Math.hypot(x - cbd[0], y - cbd[1]);
      let v = Math.exp(-d / 95);
      const ang = (Math.atan2(y - cbd[1], x - cbd[0]) * 180) / Math.PI + 360;
      for (const c of corridors) {
        const da = Math.min(Math.abs(((ang - c + 540) % 360) - 180));
        v += 0.42 * Math.exp(-(da * da) / 60) * Math.exp(-d / 300);
      }
      v = Math.min(1, v + R() * 0.08);
      const cls = v > 0.62 ? 0.95 : v > 0.42 ? 0.7 : v > 0.27 ? 0.45 : v > 0.16 ? 0.25 : 0.1;
      const pts = Array.from({ length: 6 }, (_, k) => {
        const a = (Math.PI / 180) * (60 * k - 30);
        return `${n(x + (r - 1.4) * Math.cos(a))},${n(y + (r - 1.4) * Math.sin(a))}`;
      }).join(' ');
      out.push(`<polygon points="${pts}" fill="${cls > 0.12 ? t.accent : t.ink}" fill-opacity="${cls > 0.12 ? cls : 0.1}"/>`);
    }
  }
  // the sea: a few contour strokes east of the coastline
  const sea = [0, 1, 2].map((k) => {
    let d = '';
    for (let y = 70; y <= 222; y += 6) d += `${y === 70 ? 'M' : 'L'}${n(coast(y) + 16 + k * 14)} ${y}`;
    return `<path d="${d}" stroke="${t.ink3}" stroke-opacity="${0.55 - k * 0.15}" stroke-width="1.2"/>`;
  }).join('');
  // commute flows into the CBD
  const flows = [[96, 112], [150, 222], [214, 92], [300, 236]].map(([x, y]) =>
    `<path d="M${x} ${y}Q${n((x + cbd[0]) / 2)} ${n(Math.min(y, cbd[1]) - 46)} ${cbd[0] - 6} ${cbd[1]}" stroke="${t.ink}" stroke-opacity="0.75" stroke-width="1.6" stroke-dasharray="1 0"/><circle cx="${x}" cy="${y}" r="3.5" fill="${t.ink}"/>`).join('');
  const cbdMark = `<circle cx="${cbd[0]}" cy="${cbd[1]}" r="7" fill="${t.ink}"/><circle cx="${cbd[0]}" cy="${cbd[1]}" r="13" stroke="${t.ink}" stroke-width="1.6"/>`;
  const north = `<path d="M${CW - 52} 96l9 24-9-6-9 6z" fill="${t.ink2}"/>${mono(CW - 52, 88, 'N', { size: 14, fill: t.ink2, anchor: 'middle', weight: 700 })}`;
  const legend = [0.1, 0.25, 0.45, 0.7, 0.95].map((o, i) => `<rect x="${CW - 142 + i * 22}" y="256" width="18" height="10" rx="2" fill="${i ? t.accent : t.ink}" fill-opacity="${i ? o : 0.1}"/>`).join('') +
    mono(CW - 142, 248, 'LOW', { size: 12, fill: t.ink3, ls: 1.4 }) + mono(CW - 32, 248, 'HIGH', { size: 12, fill: t.ink3, ls: 1.4, anchor: 'end' });
  return coverFrame(t, 'c4', '04', 'URBAN ANALYTICS', 'CHENNAI METRO AREA · 5,904 KM²', `${out.join('')}\n${sea}\n${flows}\n${cbdMark}\n${north}\n${legend}`);
}

const covers = {
  plantrue: [coverPlanTrue, 'PlanTrue — isometric structural frame: built floor in grey, today’s columns highlighted, the next floor dashed, and an evening debrief that answers “Go to site tomorrow? No.”'],
  'private-pdf': [coverPrivatePdf, 'Private PDF — a stack of pages with redacted lines beside a crossed-out Wi-Fi symbol and the words “0 requests”.'],
  hushnote: [coverHushnote, 'Hushnote — two audio tracks, “me” and “others”, flowing into on-device notes with checked action items.'],
  'chennai-urban-data': [coverChennai, 'Chennai urban analytics — an illustrative hexagon map of a coastal metro region, densest at the centre by the sea, with commute flows from the periphery.'],
};

mkdirSync(join(OUT, 'work'), { recursive: true });
for (const t of Object.values(THEMES)) {
  writeFileSync(join(OUT, `hero-${t.name}.svg`), hero(t));
  for (const [slug, [fn, desc]] of Object.entries(covers)) {
    writeFileSync(join(OUT, 'work', `${slug}-${t.name}.svg`), svgDoc({ w: CW, h: CH, title: desc.split(' — ')[0], desc }, fn(t)));
  }
}

// Charter figures for the live stats card, so .github/scripts/update-profile.mjs can set numbers
// as outlines on GitHub's Linux runners. The figures are tabular: every digit has the same advance.
const glyphs = {};
for (const ch of '0123456789,.%+k—') {
  const g = outline('Charter-Roman', 1000, ch);
  glyphs[ch] = { adv: Number(g.width.toFixed(1)), d: g.d.replace(/(\d)\.(\d)\d?/g, '$1.$2') };
}
writeFileSync(join(HERE, '../scripts/figures.json'), JSON.stringify({
  _about: 'Charter Roman figures as SVG outlines at 1000 units/em, baseline at y=0, y pointing down. Generated by .github/design/build-assets.mjs; do not edit by hand.',
  unitsPerEm: 1000,
  capHeight: 679,
  glyphs,
}));
console.log('built hero, covers and figures');
