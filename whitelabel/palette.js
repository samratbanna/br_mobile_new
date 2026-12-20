/**
 * Redesign palette — brand.json ke do rang (primary + navBar) se baaki saare
 * shades yahin banते hain, taaki har white-label org ka app apne rang me dikhe.
 *
 * Plain CommonJS: tailwind.config.js (Node) aur app code (lib/theme.ts) dono
 * isi file ko padhte hain, isliye dono jagah ek jaise rang.
 */
const brand = require('./brand.json');

function hexToRgb(hex) {
  let h = String(hex || '').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  if (Number.isNaN(n) || h.length !== 6) return [12, 43, 51];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]) {
  const c = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

/** `amount` (0–1) of colour `b` mixed into colour `a` */
function mix(a, b, amount) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex(x.map((v, i) => v + (y[i] - v) * amount));
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

/** Mix `towards` into `base` step by step until it reaches `ratio` contrast against `against` */
function untilContrast(base, towards, against, ratio) {
  let out = base;
  for (let t = 0; t <= 1 && contrast(out, against) < ratio; t += 0.04) {
    out = mix(base, towards, t);
  }
  return out;
}

const primary = brand.colors.primary || '#07988C';
const ink = brand.colors.navBar || brand.colors.header || '#0C2B33';
const white = '#FFFFFF';

const palette = {
  // Dark surfaces (headers, hero cards, active tab)
  ink,
  inkSoft: mix(ink, white, 0.1), // glass buttons / tiles on ink
  inkLine: mix(ink, white, 0.18), // rings, dividers on ink
  inkMuted: untilContrast(mix(ink, white, 0.6), white, ink, 4.6), // secondary text on ink

  // Brand
  primary,
  primaryText: untilContrast(primary, '#000000', white, 4.6), // links / numbers on white
  primarySoft: mix(primary, white, 0.86), // tinted backgrounds
  highlight: untilContrast(mix(primary, white, 0.3), white, ink, 6), // the one bright action on ink
  onHighlight: ink,

  // Neutrals
  canvas: '#F3F6F7',
  surface: white,
  text: mix(ink, '#000000', 0.25),
  body: '#33454D',
  muted: '#5D6E76',
  faint: '#6F7D86',
  line: '#EEF2F3',
  field: '#F1F5F6',
  border: '#E1E8EA',
};

/** Status tints — same everywhere (pills, charts, avatars) */
const tones = {
  neutral: {bg: '#EEF2F3', fg: '#33454D', solid: '#B6C2C8'},
  info: {bg: '#E8E9FE', fg: '#4338CA', solid: '#6366F1'},
  warn: {bg: '#FFEFD9', fg: '#9A3412', solid: '#F59E0B'},
  danger: {bg: '#FFE4E6', fg: '#9F1239', solid: '#FB7185'},
  success: {bg: palette.primarySoft, fg: palette.primaryText, solid: palette.primary},
  pink: {bg: '#FCE7F3', fg: '#BE185D', solid: '#EC4899'},
  green: {bg: '#DCFCE7', fg: '#166534', solid: '#22C55E'},
};

module.exports = {palette, tones, mix, contrast};
