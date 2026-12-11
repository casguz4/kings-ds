// Colour conversion and contrast, delegated to culori.
import { blend, clampChroma, formatHex, formatHex8, wcagContrast, type Oklch } from 'culori';

/** "#rrggbb", or "#rrggbbaa" for a translucent colour. */
export type Hex = `#${string}`;

/** Build a culori OKLCH colour from DTCG components ([lightness 0-1, chroma, hue in degrees]). */
export function oklch(components: readonly (number | null)[], alpha = 1): Oklch {
    const [l, c, h] = components;
    return { mode: 'oklch', l: l ?? 0, c: c ?? 0, h: h ?? 0, alpha };
}

/** Convert to sRGB hex, reducing chroma until the colour fits the gamut. */
export function toHex(color: Oklch): Hex {
    const mapped = clampChroma(color, 'oklch', 'rgb');
    return ((color.alpha ?? 1) < 1 ? formatHex8(mapped) : formatHex(mapped)) as Hex;
}

/** Flatten a translucent colour onto an opaque ground, the way the browser paints it. */
export function composite(foreground: Hex, ground: Hex): Hex {
    return formatHex(blend([ground, foreground], 'normal', 'rgb')) as Hex;
}

/** WCAG 2 contrast ratio. A translucent foreground is composited over the background, which must be opaque. */
export function contrast(foreground: Hex, background: Hex): number {
    if (background.length > 7) throw new Error(`${background} is translucent; composite it onto its ground first`);
    return wcagContrast(composite(foreground, background), background);
}
