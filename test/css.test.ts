// The CSS must paint what the library resolves, because that is what the contrast tests measure
// and what the Ghostty and Neovim themes use.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THEMES, resolveTheme, type ThemeName, type TokenName } from '../src/index.ts';

const css = readFileSync(new URL('../dist/css/kings.css', import.meta.url), 'utf8');

// Written out here rather than imported, so the test also checks the naming the README documents.
const variableName = (id: string): string => `--kings-${id.replaceAll('.', '-')}`;

/** The declarations of the first rule that opens with `selector`. */
function declarations(selector: string): Map<string, string> {
    const start = css.indexOf(selector);
    if (start === -1) throw new Error(`kings.css has no rule opening with ${JSON.stringify(selector)}`);
    const block = css.slice(start, css.indexOf('\n}', start));
    return new Map(
        [...block.matchAll(/(--kings-[\w-]+): ([^;]+);/g)].map(([, name = '', value = '']) => [name, value]),
    );
}

const blocks: Record<ThemeName, Map<string, string>> = {
    dark: declarations(':root,\n[data-theme="dark"] {'),
    light: declarations('[data-theme="light"] {'),
};

it('paints only sRGB, with no wide-gamut overrides', () => {
    expect(css).not.toMatch(/color-gamut|oklch\(/);
});

it('gives prefers-color-scheme: light the same values as data-theme="light"', () => {
    expect(declarations(':root:not([data-theme="dark"]) {')).toEqual(blocks.light);
});

describe.each(THEMES)('%s theme CSS', (name) => {
    const theme = resolveTheme(name);
    const byVariable = new Map((Object.keys(theme) as TokenName[]).map((id) => [variableName(id), id]));
    // Light roles read the palette from :root, as they do in the browser.
    const scope = name === 'dark' ? [blocks.dark] : [blocks.light, blocks.dark];
    const lookup = (variable: string): string => scope.find((block) => block.has(variable))?.get(variable) ?? '';
    const paint = (value: string): string => {
        const alias = /^var\((--kings-[\w-]+)\)$/.exec(value)?.[1];
        return alias === undefined ? value : paint(lookup(alias));
    };

    it('paints every opaque token, palette steps and roles, as the library hex', () => {
        const opaque = Object.values(theme).filter((token) => token.alpha === 1);
        expect(opaque.length).toBeGreaterThan(0);
        for (const token of opaque) expect(paint(lookup(variableName(token.name))), token.name).toBe(token.hex);
    });

    it('mixes every translucent role from its alias at the library alpha', () => {
        const tints = Object.values(theme).filter((token) => token.alpha < 1);
        expect(tints.length).toBeGreaterThan(0);
        for (const tint of tints) {
            const value = blocks[name].get(variableName(tint.name)) ?? '';
            const [, alias = '', percent = ''] =
                /^color-mix\(in oklab, var\((--kings-[\w-]+)\) ([\d.]+)%, transparent\)$/.exec(value) ?? [];
            const source = byVariable.get(alias);
            expect(source && theme[source].hex, `${tint.name}: ${value}`).toBe(tint.hex.slice(0, 7));
            expect(Number(percent) / 100, tint.name).toBeCloseTo(tint.alpha, 4);
        }
    });
});
