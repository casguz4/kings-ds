// Facts about the token source files and their CSS names, shared by terrazzo.config.ts, the library, the tests
// and the preview.
// Nothing here reads generated output, so the build config can import it before the first build.
import palette from '../tokens/palette.json' with { type: 'json' };

/** The contexts of the `theme` modifier in tokens/kings.resolver.json. test/tokens.test.ts checks they match. */
export const THEMES = ['dark', 'light'] as const;
export type ThemeName = (typeof THEMES)[number];

/** `$extensions` key that sets a role's opacity (tints, the selection wash). */
export const ALPHA_EXTENSION = 'dev.kings.alpha';

/** Palette families in palette.json order, e.g. "cobalt", "orange", "neutral". */
export const PALETTE_FAMILIES: readonly string[] = Object.keys(palette).filter((key) => !key.startsWith('$'));

const families: ReadonlySet<string> = new Set(PALETTE_FAMILIES);

/** Whether a token id is a palette step ("cobalt.500") rather than a theme role ("bg", "ansi.4"). */
export function isPaletteStep(id: string): boolean {
    const dot = id.indexOf('.');
    return dot > 0 && families.has(id.slice(0, dot));
}

/** The CSS custom property for a token: "text-muted" → "--kings-text-muted", "cobalt.500" → "--kings-cobalt-500". */
export function cssVariable(id: string): `--kings-${string}` {
    return `--kings-${id.replaceAll('.', '-')}`;
}
