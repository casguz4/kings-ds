// Typed access to the tokens Terrazzo generates from tokens/ (see terrazzo.config.ts).
import { oklch, toHex, type Hex } from './color.ts';
import { resolver, type Tokens } from './generated/tokens.js';

export const THEMES = ['dark', 'light'] as const;
export type ThemeName = (typeof THEMES)[number];

/** Every token id, palette steps and theme roles alike, e.g. "cobalt.500" or "text-muted". */
export type TokenName = keyof Tokens;

/** `$extensions` key that sets a role's opacity (tints, the selection wash). */
export const ALPHA_EXTENSION = 'dev.kings.alpha';

export interface ResolvedColor {
    readonly name: TokenName;
    /** "#rrggbb", or "#rrggbbaa" when alpha < 1. */
    readonly hex: Hex;
    /** [lightness 0-1, chroma, hue in degrees], before gamut mapping. */
    readonly oklch: readonly [l: number, c: number, h: number];
    readonly alpha: number;
    readonly description: string | undefined;
}

export type ResolvedTheme = Readonly<Record<TokenName, ResolvedColor>>;

const tokenNames = (tokens: Tokens): TokenName[] => Object.keys(tokens) as TokenName[];

/** Every token of one theme as an sRGB hex, with aliases already followed. */
export function resolveTheme(theme: ThemeName): ResolvedTheme {
    const tokens = resolver.apply({ theme });
    const entries = tokenNames(tokens).map((name): [TokenName, ResolvedColor] => {
        const token = tokens[name];
        const { components, alpha: literalAlpha } = token.$value;
        const override: unknown = token.$extensions?.[ALPHA_EXTENSION];
        const alpha = typeof override === 'number' ? override : literalAlpha;
        const color = oklch(components, alpha);
        return [
            name,
            {
                name,
                hex: toHex(color),
                oklch: [color.l, color.c, color.h ?? 0],
                alpha,
                description: token.$description,
            },
        ];
    });
    return Object.fromEntries(entries) as ResolvedTheme;
}
