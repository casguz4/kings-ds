// Terrazzo plugin for Ghostty: writes dist/ghostty/kings-dark and kings-light from the ANSI and terminal tokens.
// Colours take the same OKLCH-to-sRGB step as the library, and the build stops if a terminal colour misses its
// contrast minimum, so a theme file never ships colours the contrast tests reject.
import type { defineConfig } from '@terrazzo/cli';
import { contrast, oklch, toHex, type Hex } from '../src/color.ts';
import { contrastRules } from '../src/contrast.ts';
import { ALPHA_EXTENSION } from '../src/source.ts';
import type { ThemeName, TokenName } from '../src/tokens.ts';

type Plugin = NonNullable<Parameters<typeof defineConfig>[0]['plugins']>[number];

/** Written out rather than imported: src/tokens.ts reads generated output, which the build must not need. */
const THEMES = ['dark', 'light'] as const satisfies readonly ThemeName[];

const ANSI_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;

/** Ghostty's colour keys in file order, and the token each one takes. ANSI 0-15 come first, as `palette`. */
export const GHOSTTY_KEYS = {
    background: 'terminal.background',
    foreground: 'terminal.foreground',
    'cursor-color': 'terminal.cursor',
    'cursor-text': 'terminal.cursor-text',
    'selection-background': 'terminal.selection-background',
    'selection-foreground': 'terminal.selection-foreground',
} as const satisfies Record<string, TokenName>;

/** A token that a Ghostty theme file paints. */
export type GhosttyToken = `ansi.${(typeof ANSI_SLOTS)[number]}` | (typeof GHOSTTY_KEYS)[keyof typeof GHOSTTY_KEYS];

/** Every token a Ghostty theme file paints, in file order. */
export const GHOSTTY_TOKENS: readonly GhosttyToken[] = [
    ...ANSI_SLOTS.map((slot) => `ansi.${slot}` as const),
    ...Object.values(GHOSTTY_KEYS),
];

/** The colour of a token in one theme. */
export type GhosttyColor = (token: GhosttyToken) => Hex;

const isGhosttyToken = (id: string): id is GhosttyToken => (GHOSTTY_TOKENS as readonly string[]).includes(id);

/** Ghostty reads opaque sRGB only. */
const OPAQUE_HEX = /^#[0-9a-f]{6}$/;

/** The name Ghostty looks up in its themes directory, as in `theme = light:kings-light,dark:kings-dark`. */
export function ghosttyFileName(theme: ThemeName): string {
    return `kings-${theme}`;
}

/** Every terminal contrast rule that a theme's colours miss, as a sentence each. Empty when the theme passes. */
export function ghosttyContrastFailures(theme: ThemeName, color: GhosttyColor): string[] {
    return contrastRules(theme).flatMap(({ foreground, background, minimum }) => {
        if (!isGhosttyToken(foreground) || !isGhosttyToken(background)) return [];
        const ratio = contrast(color(foreground), color(background));
        return ratio >= minimum ? [] : [`${foreground} on ${background} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`];
    });
}

/** One theme as a Ghostty theme file. */
export function ghosttyTheme(theme: ThemeName, color: GhosttyColor): string {
    for (const token of GHOSTTY_TOKENS) {
        const hex = color(token);
        if (!OPAQUE_HEX.test(hex)) throw new Error(`${token}: Ghostty needs an opaque #rrggbb, not ${hex}`);
    }
    const keys = Object.keys(GHOSTTY_KEYS) as (keyof typeof GHOSTTY_KEYS)[];
    const lines = [
        `# Kings DS ${theme} for Ghostty. Generated from the kings-ds tokens: edit tokens/, not this file.`,
        ...ANSI_SLOTS.map((slot) => `palette = ${slot}=${color(`ansi.${slot}`)}`),
        ...keys.map((key) => `${key} = ${color(GHOSTTY_KEYS[key])}`),
    ];
    return `${lines.join('\n')}\n`;
}

export default function ghostty(): Plugin {
    return {
        name: 'kings-ghostty',
        build({ resolver, outputFile }) {
            for (const theme of THEMES) {
                const tokens = resolver.apply({ theme });
                const color = (id: GhosttyToken): Hex => {
                    const token = tokens[id];
                    if (token?.$type !== 'color') throw new Error(`${id}: missing, or not a colour`);
                    if (token.$value.colorSpace !== 'oklch') throw new Error(`${id}: palette colours must be OKLCH`);
                    if (token.$value.alpha < 1 || token.$extensions?.[ALPHA_EXTENSION] !== undefined) {
                        throw new Error(`${id}: Ghostty has no alpha, so terminal colours must be opaque`);
                    }
                    return toHex(oklch(token.$value.components));
                };
                const failures = ghosttyContrastFailures(theme, color);
                if (failures.length > 0) throw new Error(`${ghosttyFileName(theme)}: ${failures.join('; ')}`);
                outputFile(`ghostty/${ghosttyFileName(theme)}`, ghosttyTheme(theme, color));
            }
        },
    };
}
