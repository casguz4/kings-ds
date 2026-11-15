import { defineConfig } from '@terrazzo/cli';
import css from '@terrazzo/plugin-css';
import js from '@terrazzo/plugin-js';

/** `$extensions` key that sets a role's opacity (tints, the selection wash). */
const ALPHA = 'dev.kings.alpha';

/** Palette families. They are identical in every theme, so only the default theme emits them. */
const PALETTE = ['cobalt', 'orange', 'pink', 'red', 'gold', 'green', 'cyan', 'neutral'].map((hue) => `${hue}.*`);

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
                const alpha = token.$extensions?.[ALPHA];
                if (typeof alpha !== 'number' || token.aliasOf === undefined) return undefined;
                return `color-mix(in oklab, var(${variableName(token.aliasOf)}) ${Math.round(alpha * 100)}%, transparent)`;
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
