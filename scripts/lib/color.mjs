// Colour maths for Kings DS: OKLCH <-> sRGB, gamut mapping, WCAG contrast.
// Zero dependencies. Formulas from Björn Ottosson's OKLab and WCAG 2.2.

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** OKLCH (L 0-1, C, H degrees) -> linear sRGB [r, g, b], unclamped. */
export function oklchToLinear([L, C, H]) {
    const h = (H * Math.PI) / 180;
    const a = C * Math.cos(h);
    const b = C * Math.sin(h);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
}

/** sRGB hex -> OKLCH [L, C, H]. */
export function hexToOklch(hex) {
    const [r, g, b] = parseHex(hex).rgb.map(toLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const H = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
    return [L, Math.hypot(A, B), H];
}

const inGamut = (rgb) => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4);

/** Reduce chroma (keeping L and H) until the colour fits sRGB. */
export function gamutMap([L, C, H]) {
    if (inGamut(oklchToLinear([L, C, H]))) return [L, C, H];
    let lo = 0;
    let hi = C;
    for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (inGamut(oklchToLinear([L, mid, H]))) lo = mid;
        else hi = mid;
    }
    return [L, lo, H];
}

/** OKLCH -> sRGB 0-1 triple, gamut mapped. */
export function oklchToRgb(lch) {
    return oklchToLinear(gamutMap(lch)).map((c) => Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, c))))));
}

const hex2 = (n) => Math.round(n * 255).toString(16).padStart(2, '0');

/** OKLCH -> "#rrggbb" or "#rrggbbaa" when alpha < 1. */
export function oklchToHex(lch, alpha = 1) {
    const out = `#${oklchToRgb(lch).map(hex2).join('')}`;
    return alpha < 1 ? out + hex2(alpha) : out;
}

export function parseHex(hex) {
    const h = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const alpha = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return { rgb, alpha };
}

/** Composite a (possibly translucent) hex colour over an opaque ground. */
export function over(fgHex, bgHex) {
    const fg = parseHex(fgHex);
    const bg = parseHex(bgHex);
    const rgb = fg.rgb.map((c, i) => c * fg.alpha + bg.rgb[i] * (1 - fg.alpha));
    return `#${rgb.map(hex2).join('')}`;
}

export function luminance(hex) {
    const [r, g, b] = parseHex(hex).rgb.map(toLinear);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio. A translucent foreground is composited over bg first. */
export function contrast(fgHex, bgHex) {
    const fg = parseHex(fgHex).alpha < 1 ? over(fgHex, bgHex) : fgHex;
    const [a, b] = [luminance(fg), luminance(bgHex)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
}
