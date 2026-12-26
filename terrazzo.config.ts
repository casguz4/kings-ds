import { defineConfig } from '@terrazzo/cli';
import css from '@terrazzo/plugin-css';
import js from '@terrazzo/plugin-js';
import type { TokenNormalized, TokenNormalizedSet } from '@terrazzo/token-types';
import ghostty from './plugins/ghostty.ts';
import neovim from './plugins/neovim.ts';
import starship from './plugins/starship.ts';
import stylus from './plugins/stylus.ts';
import tailwind from './plugins/tailwind.ts';
import { oklch, toHex } from './src/color.ts';
import { ALPHA_EXTENSION, PALETTE_FAMILIES, cssVariable } from './src/source.ts';

/** Palette families are identical in every theme (test/tokens.test.ts enforces it), so only the default theme emits them. */
const PALETTE = PALETTE_FAMILIES.map((family) => `${family}.*`);

const indent = (text: string, by: string): string => text.replaceAll('\n', `\n${by}`);
const translucent = (token: TokenNormalized | undefined): boolean =>
    token?.$extensions?.[ALPHA_EXTENSION] !== undefined;

/**
 * Write each colour exactly as the library resolves it, so the CSS paints what the contrast tests measure and
 * what Ghostty and Neovim show. Anything the CSS would paint differently fails the build instead.
 */
function transformColor(token: TokenNormalized, tokensSet: TokenNormalizedSet): string | undefined {
    if (token.$type !== 'color') return undefined;

    // CSS keeps an alias as var(), so it inherits a tint's opacity; the library follows the alias to its opaque source.
    const throughTint = token.aliasChain?.find((id) => translucent(tokensSet[id]));
    if (throughTint !== undefined) {
        throw new Error(
            `${token.id}: aliases ${throughTint}, which sets ${ALPHA_EXTENSION}; alias its opaque source and set the alpha here`,
        );
    }

    const alpha: unknown = token.$extensions?.[ALPHA_EXTENSION];
    if (alpha === undefined) {
        // Aliases stay var() references, so a nested data-theme re-resolves them.
        if (token.aliasOf !== undefined) return undefined;
        // Literal colours become the library's sRGB hex. A plain string also stops Terrazzo adding
        // @media (color-gamut) blocks that would paint the unmapped OKLCH on wide-gamut screens.
        if (token.$value.colorSpace !== 'oklch') throw new Error(`${token.id}: palette colours must be OKLCH`);
        return toHex(oklch(token.$value.components, token.$value.alpha));
    }

    if (typeof alpha !== 'number' || alpha < 0 || alpha > 1) {
        throw new Error(`${token.id}: ${ALPHA_EXTENSION} must be a number from 0 to 1`);
    }
    if (token.aliasOf === undefined) {
        throw new Error(`${token.id}: ${ALPHA_EXTENSION} needs an alias; give a literal colour an alpha in its $value`);
    }
    // color-mix() multiplies the alias's own alpha, but the library replaces it, so the alias must be opaque.
    if (token.$value.alpha < 1) {
        throw new Error(`${token.id}: ${ALPHA_EXTENSION} needs an opaque alias, and ${token.aliasOf} is translucent`);
    }
    const percent = Number((alpha * 100).toFixed(2));
    return `color-mix(in oklab, var(${cssVariable(token.aliasOf)}) ${percent}%, transparent)`;
}

export default defineConfig({
    tokens: ['./tokens/kings.resolver.json'],
    outDir: './dist/',
    plugins: [
        // Typed token data for the library in src/.
        js({ filename: '../src/generated/tokens.js' }),
        // CSS custom properties: dark by default, light when the OS asks for it, either forced with data-theme.
        css({
            filename: 'css/kings.css',
            variableName: (token) => cssVariable(token.id),
            transform: (token, { tokensSet }) => transformColor(token, tokensSet),
            permutations: [
                {
                    input: { theme: 'dark' },
                    prepare: (vars) => `:root,\n[data-theme="dark"] {\n  color-scheme: dark;\n  ${vars}\n}`,
                },
                {
                    input: { theme: 'light' },
                    exclude: PALETTE,
                    prepare: (vars) =>
                        [
                            `[data-theme="light"] {\n  color-scheme: light;\n  ${vars}\n}`,
                            `@media (prefers-color-scheme: light) {\n  :root:not([data-theme="dark"]) {\n    color-scheme: light;\n    ${indent(vars, '  ')}\n  }\n}`,
                        ].join('\n\n'),
                },
            ],
        }),
        // Ghostty theme files, kings-dark and kings-light, in dist/ghostty.
        ghostty(),
        // Neovim colorscheme: colors/kings.lua and lua/kings/ at the repository root, where Neovim looks for them.
        neovim(),
        // Stylus UserCSS for GitHub, in dist/stylus: Kings roles on GitHub's own colour variables.
        stylus(),
        // Starship prompt configs, dist/starship/kings-dark.toml and kings-light.toml: Kings roles as hex.
        starship(),
        // Tailwind CSS theme, dist/tailwind/kings.css: a colour utility for every role, on the variables in kings.css.
        tailwind(),
    ],
});
