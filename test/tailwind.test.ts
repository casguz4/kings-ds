// The Tailwind theme must name every theme role, point each at the variable kings.css sets, and hold no colour of
// its own. Compiling it with Tailwind itself shows that the utilities and the dark variant come out as documented.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';
import { tailwindTheme, tailwindVariable } from '../plugins/tailwind.ts';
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

/** The utility each role is for, by its theme variable's namespace. A --color-* role takes any prefix. */
const PREFIXES = { 'background-color': 'bg', 'text-color': 'text', 'border-color': 'border', color: 'bg' };
function utilityFor(id: string): string {
    const [, namespace = '', name = ''] =
        /^--((?:background-|text-|border-)?color)-(.+)$/.exec(tailwindVariable(id)) ?? [];
    return `${PREFIXES[namespace as keyof typeof PREFIXES]}-${name}`;
}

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
        const css = await utilities(dark.map(utilityFor));
        for (const id of dark) {
            const rule = css.split(`.${utilityFor(id)} {`)[1]?.split('}')[0];
            expect(rule, id).toContain(`color: var(--kings-${id.replaceAll('.', '-')});`);
        }
    });

    // Written out here, so the test also checks the names the README documents.
    it.each([
        ['text-muted', 'color', 'text-muted'],
        ['text-default', 'color', 'text'],
        ['text-primary', 'color', 'primary-text'],
        ['text-accent', 'color', 'accent-text'],
        ['text-syntax-string', 'color', 'syntax-string'],
        ['bg-sunken', 'background-color', 'bg-sunken'],
        ['bg-default', 'background-color', 'bg'],
        ['bg-primary', 'background-color', 'primary'],
        ['border-strong', 'border-color', 'border-strong'],
        ['border-default', 'border-color', 'border'],
        ['outline-focus', 'outline-color', 'focus'],
    ])('%s sets %s to the %s role', async (utility, property, role) => {
        const css = await utilities([utility]);
        expect(css).toContain(`.${utility} {\n    ${property}: var(--kings-${role});\n  }`);
    });

    it('has no utility that says its prefix twice, under any role', async () => {
        const names = dark.map((id) => id.replaceAll('.', '-'));
        const stutters = names.flatMap((name) => {
            const family = /^(bg|text|border)\b/.exec(name)?.[1];
            return family === undefined ? [] : [`${family}-${name}`];
        });
        expect(stutters).toContain('text-text-muted');
        const css = await utilities([...stutters, 'text-primary-text', 'text-accent-text']);
        expect(css).not.toContain('--kings-');
        expect(dark.map(utilityFor).filter((name) => /\b(\w+)-\1\b/.test(name))).toEqual([]);
    });

    it('gives every role its own name', () => {
        expect(new Set(dark.map(tailwindVariable)).size).toBe(dark.length);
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

    // Tailwind drops a negated variant it can't build without a warning, so this fails if the theme stops writing it.
    it('has a not-dark variant that follows data-theme, then the OS', async () => {
        const css = await utilities(['not-dark:hidden']);
        expect(css).toContain('.not-dark\\:hidden:where([data-theme="light"], [data-theme="light"] *)');
        expect(css).toContain('@media (prefers-color-scheme: light)');
        expect(css.match(/display: none/g)).toHaveLength(2);
    });

    // An & nested in a ::before rule never matches, so the pseudo-element has to end the selector.
    it.each(['dark', 'not-dark'])('takes %s: before a pseudo-element', async (variant) => {
        const css = await utilities([`${variant}:before:hidden`]);
        const selectors = css.split('\n').filter((line) => line.includes(`${variant}\\:before`));
        expect(selectors).toHaveLength(2);
        for (const selector of selectors) expect(selector).toMatch(/\)::before \{$/);
        expect(css).not.toContain('&');
    });
});
