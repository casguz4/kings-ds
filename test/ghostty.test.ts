// The Ghostty theme files must paint what the library resolves, key by key. The snapshots make any change to a
// theme file show up in review.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
    GHOSTTY_KEYS,
    GHOSTTY_TOKENS,
    ghosttyContrastFailures,
    ghosttyFileName,
    ghosttyTheme,
    type GhosttyToken,
} from '../plugins/ghostty.ts';
import { THEMES, resolveTheme } from '../src/index.ts';

describe.each(THEMES)('%s Ghostty theme', (name) => {
    const theme = resolveTheme(name);
    const color = (token: GhosttyToken) => theme[token].hex;
    /** The theme with its text painted in the background colour, which no contrast rule can pass. */
    const flat = (token: GhosttyToken) => color(token === 'terminal.foreground' ? 'terminal.background' : token);
    const rendered = ghosttyTheme(name, color);
    const file = readFileSync(new URL(`../dist/ghostty/${ghosttyFileName(name)}`, import.meta.url), 'utf8');
    const settings = [...file.matchAll(/^([a-z-]+) = (\S+)$/gm)].map(([, key = '', value = '']) => [key, value]);

    it('matches its snapshot', async () => {
        await expect(rendered).toMatchFileSnapshot(`__snapshots__/ghostty/${ghosttyFileName(name)}`);
    });

    it('is the file the build wrote', () => {
        expect(file).toBe(rendered);
    });

    it('sets ANSI 0 to 15 to the library hex', () => {
        const palette = settings.filter(([key]) => key === 'palette').map(([, value]) => value);
        const ansi = GHOSTTY_TOKENS.filter((token) => token.startsWith('ansi.'));
        expect(ansi).toHaveLength(16);
        expect(palette).toEqual(ansi.map((token) => `${token.slice('ansi.'.length)}=${theme[token].hex}`));
    });

    it('sets every Ghostty colour key to the library hex', () => {
        const keys = settings.filter(([key]) => key !== 'palette');
        expect(keys).toEqual(Object.entries(GHOSTTY_KEYS).map(([key, token]) => [key, theme[token].hex]));
    });

    it('passes every terminal contrast rule', () => {
        expect(ghosttyContrastFailures(name, color)).toEqual([]);
    });

    it('reports a terminal colour that misses its minimum', () => {
        expect(ghosttyContrastFailures(name, flat)).toContainEqual(
            expect.stringMatching(/^terminal\.foreground on terminal\.background is 1\.00:1/),
        );
    });
});
