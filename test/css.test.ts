// The CSS must paint what the library resolves, because that is what the contrast tests measure
// and what the Ghostty and Neovim themes use.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THEMES, isPaletteStep, resolveTheme, type ThemeName, type TokenName } from '../src/index.ts';

const css = readFileSync(new URL('../dist/css/kings.css', import.meta.url), 'utf8');

const variableName = (id: string): string => `--kings-${id.replaceAll('.', '-')}`;

/** The declarations of the first rule that opens with `selector`. */
function declarations(selector: string): Map<string, string> {
    const start = css.indexOf(selector);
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

it('writes every palette step as the library hex', () => {
    const steps = Object.values(resolveTheme('dark')).filter((token) => isPaletteStep(token.name));
    expect(steps.length).toBeGreaterThan(0);
    for (const step of steps) expect(blocks.dark.get(variableName(step.name)), step.name).toBe(step.hex);
});

describe.each(THEMES)('%s theme CSS', (name) => {
    const theme = resolveTheme(name);
    const byVariable = new Map((Object.keys(theme) as TokenName[]).map((id) => [variableName(id), id]));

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
