// The Tailwind theme must name every theme role, point each at the variable kings.css sets, and hold no colour of
// its own. Compiling it with Tailwind itself shows that the utilities and the dark variant come out as documented.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';
import { tailwindTheme } from '../plugins/tailwind.ts';
import { THEMES, isPaletteStep, resolveTheme } from '../src/index.ts';

const { resolve } = createRequire(import.meta.url);
const file = readFileSync(new URL('../dist/tailwind/kings.css', import.meta.url), 'utf8');
const [dark = [], light = []] = THEMES.map((name) =>
    Object.keys(resolveTheme(name)).filter((id) => !isPaletteStep(id)),
);

const STYLESHEETS: Record<string, string> = {
    tailwindcss: 'tailwindcss/index.css',
    'kings-ds/tailwind.css': '../dist/tailwind/kings.css',
    '../css/kings.css': '../dist/css/kings.css',
};

const lines = (css: string): string[] => css.split('\n').toSorted();

/** What Tailwind writes for these classes, with the stylesheets imported in this order. */
async function utilities(classes: string[], imports = ['tailwindcss', 'kings-ds/tailwind.css']): Promise<string> {
    const { build } = await compile(imports.map((id) => `@import '${id}';`).join('\n'), {
        loadStylesheet: async (id) => {
            const path = resolve(STYLESHEETS[id] ?? id);
            return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
        },
    });
    const css = build(classes);
    const start = css.indexOf('@layer utilities {');
    return css.slice(start, css.indexOf('\n}', start));
}

it('has the same roles in every theme', () => {
    expect(light.toSorted()).toEqual(dark.toSorted());
});

it('is the file the build wrote, whatever order the roles come in', () => {
    expect(lines(file)).toEqual(lines(tailwindTheme(dark)));
});

it('writes no colour of its own', () => {
    expect(file).not.toMatch(/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|color-mix)\(/i);
});

describe('compiled by Tailwind', () => {
    it('paints a utility for every role with its Kings variable', async () => {
        const css = await utilities(dark.map((id) => `bg-${id.replaceAll('.', '-')}`));
        for (const id of dark) {
            const name = id.replaceAll('.', '-');
            expect(css).toContain(`.bg-${name} {\n    background-color: var(--kings-${name});\n  }`);
        }
    });

    it('takes an opacity', async () => {
        expect(await utilities(['bg-primary/50'])).toContain(
            'color-mix(in oklab, var(--kings-primary) 50%, transparent)',
        );
    });

    it("drops Tailwind's own colours, and keeps them when it is imported first", async () => {
        const classes = ['bg-red-500', 'text-white', 'bg-surface'];
        const after = await utilities(classes);
        expect(after).not.toMatch(/red-500|text-white/);
        expect(after).toContain('.bg-surface');
        const before = await utilities(classes, ['kings-ds/tailwind.css', 'tailwindcss']);
        for (const name of classes) expect(before).toContain(`.${name} {`);
    });

    it('has a dark variant that follows data-theme, then the OS', async () => {
        const css = await utilities(['dark:hidden']);
        expect(css).toContain('.dark\\:hidden:where([data-theme="dark"], [data-theme="dark"] *)');
        expect(css).toContain('@media not (prefers-color-scheme: light)');
        expect(css.match(/display: none/g)).toHaveLength(2);
    });
});
