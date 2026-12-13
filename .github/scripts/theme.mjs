// Design tokens shared by every SVG in this profile (hero, project covers, live stats card).
// Each image is rendered twice, once per theme, and the README picks one with
// <picture> + prefers-color-scheme. Backgrounds stay transparent so the art sits on
// GitHub's own canvas in every theme variant (light, dark, dimmed, high contrast).

export const FONTS = {
  // Display type in the hero is converted to outlines, so these stacks only cover live text.
  serif: "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, Georgia, 'Noto Serif', serif",
  mono: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace",
};

export const THEMES = {
  dark: {
    name: 'dark',
    ink: '#E6EDF3', // primary text (GitHub dark fg)
    ink2: '#9198A1', // secondary text, 6.5:1 on #0d1117
    ink3: '#656C76', // tertiary labels and hairlines
    rule: '#3D444D', // card borders (GitHub dark border)
    grid: '#E6EDF3', // drafting grid, drawn at low opacity
    gridOpacity: 0.07,
    fill: '#161B22', // subtle surface for small chips
    accent: '#FF7A59', // signal vermilion, 7.4:1 on #0d1117
  },
  light: {
    name: 'light',
    ink: '#1F2328',
    ink2: '#59636E', // 6.1:1 on white
    ink3: '#818B98',
    rule: '#D1D9E0',
    grid: '#1F2328',
    gridOpacity: 0.06,
    fill: '#F6F8FA',
    accent: '#CF3F16', // 4.8:1 on white
  },
};

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Rounds coordinates so generated SVGs stay small and diff cleanly.
export const n = (v) => Number(v.toFixed(2));

// An accessible SVG document: role="img" with a title and a long description.
export const svgDoc = ({ w, h, title, desc }, body, css = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
${css ? `<style>${css}</style>\n` : ''}${body}
</svg>
`;

// Live monospace label. Small type stays live text; display type is set as outlines.
export const mono = (x, y, text, { size = 14, fill, weight = 400, anchor = 'start', ls = 0, opacity } = {}) =>
  `<text x="${n(x)}" y="${n(y)}" font-family="${FONTS.mono}" font-size="${size}" font-weight="${weight}"${ls ? ` letter-spacing="${ls}"` : ''} text-anchor="${anchor}" fill="${fill}"${opacity != null ? ` fill-opacity="${opacity}"` : ''}>${esc(text)}</text>`;
