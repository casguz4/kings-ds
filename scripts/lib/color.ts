// Colour maths for Kings DS: OKLCH <-> sRGB, gamut mapping, WCAG contrast.
// No runtime dependencies. Formulas from Björn Ottosson's OKLab and WCAG 2.2.

/** OKLCH as [lightness 0-1, chroma, hue in degrees]. */
export type Oklch = readonly [l: number, c: number, h: number];

/** An RGB triple. Channels are 0-1; linear-light values may fall outside that range. */
export type Rgb = readonly [r: number, g: number, b: number];

/** "#rrggbb" or "#rrggbbaa". */
export type Hex = `#${string}`;

export interface ParsedHex {
    readonly rgb: Rgb;
    readonly alpha: number;
}

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number): number => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp01 = (c: number): number => Math.min(1, Math.max(0, c));
const hex2 = (n: number): string =>
    Math.round(n * 255)
        .toString(16)
        .padStart(2, '0');
const toHex = ([r, g, b]: Rgb): Hex => `#${hex2(r)}${hex2(g)}${hex2(b)}`;
const mapRgb = ([r, g, b]: Rgb, fn: (c: number) => number): Rgb => [fn(r), fn(g), fn(b)];

/** OKLCH -> linear sRGB, unclamped. */
export function oklchToLinear([L, C, H]: Oklch): Rgb {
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

/** sRGB hex -> OKLCH. */
export function hexToOklch(hex: Hex): Oklch {
    const [r, g, b] = mapRgb(parseHex(hex).rgb, toLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const H = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
    return [L, Math.hypot(A, B), H];
}

const inGamut = (rgb: Rgb): boolean => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4);

/** Reduce chroma (keeping L and H) until the colour fits sRGB. */
export function gamutMap([L, C, H]: Oklch): Oklch {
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
export function oklchToRgb(lch: Oklch): Rgb {
    return mapRgb(oklchToLinear(gamutMap(lch)), (c) => clamp01(toGamma(clamp01(c))));
}

/** OKLCH -> "#rrggbb", or "#rrggbbaa" when alpha < 1. */
export function oklchToHex(lch: Oklch, alpha = 1): Hex {
    const out = toHex(oklchToRgb(lch));
    return alpha < 1 ? `${out}${hex2(alpha)}` : out;
}

export function parseHex(hex: Hex): ParsedHex {
    const h = hex.slice(1);
    if (!/^(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(h)) throw new Error(`not a hex colour: ${hex}`);
    const channel = (i: number): number => parseInt(h.slice(i, i + 2), 16) / 255;
    return { rgb: [channel(0), channel(2), channel(4)], alpha: h.length === 8 ? channel(6) : 1 };
}

/**
 * Composite a (possibly translucent) hex colour over an opaque ground.
 * Pass `alpha` to use an exact opacity instead of the 8-bit one in the hex.
 */
export function over(fgHex: Hex, bgHex: Hex, alpha: number = parseHex(fgHex).alpha): Hex {
    const [fr, fg, fb] = parseHex(fgHex).rgb;
    const [br, bg, bb] = parseHex(bgHex).rgb;
    const mix = (f: number, b: number): number => f * alpha + b * (1 - alpha);
    return toHex([mix(fr, br), mix(fg, bg), mix(fb, bb)]);
}

/** WCAG relative luminance of an opaque colour. */
export function luminance(hex: Hex): number {
    const [r, g, b] = mapRgb(parseHex(hex).rgb, toLinear);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio. A translucent foreground is composited over bg first. */
export function contrast(fgHex: Hex, bgHex: Hex): number {
    const fg = parseHex(fgHex).alpha < 1 ? over(fgHex, bgHex) : fgHex;
    const a = luminance(fg);
    const b = luminance(bgHex);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
