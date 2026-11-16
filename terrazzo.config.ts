import { defineConfig } from '@terrazzo/cli';
import css from '@terrazzo/plugin-css';
import js from '@terrazzo/plugin-js';
import palette from './tokens/palette.json' with { type: 'json' };

/** `$extensions` key that sets a role's opacity (tints, the selection wash). */
const ALPHA = 'dev.kings.alpha';

/**
 * Palette families, read from palette.json. They are identical in every theme
 * (test/tokens.test.ts enforces it), so only the default theme emits them.
 */
const PALETTE = Object.keys(palette)
    .filter((key) => !key.startsWith('$'))
    .map((family) => `${family}.*`);

const variableName = (id: string): string => `--kings-${id.replaceAll('.', '-')}`;
const indent = (text: string, by: string): string => text.replaceAll('\n', `\n${by}`);

export default defineConfig({
    tokens: ['./tokens/kings.resolver.json'],
    outDir: './dist/',
    plugins: [
        // Typed token data for the library in src/.
        js({ filename: '../src/generated/tokens.js' }),
        // CSS custom properties: dark by default, light when the OS asks for it, either forced with data-theme.
        css({
            filename: 'css/kings.css',
            variableName: (token) => variableName(token.id),
            transform(token) {
                const alpha: unknown = token.$extensions?.[ALPHA];
                if (alpha === undefined) return undefined;
                // The library applies the same alpha, so anything CSS cannot express must fail the build
                // rather than paint a different colour from the one the contrast tests measured.
                if (typeof alpha !== 'number' || alpha < 0 || alpha > 1) {
                    throw new Error(`${token.id}: ${ALPHA} must be a number from 0 to 1`);
                }
                if (token.aliasOf === undefined) {
                    throw new Error(
                        `${token.id}: ${ALPHA} needs an alias; give a literal colour an alpha in its $value`,
                    );
                }
                const percent = Number((alpha * 100).toFixed(2));
                return `color-mix(in oklab, var(${variableName(token.aliasOf)}) ${percent}%, transparent)`;
            },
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
    ],
});
