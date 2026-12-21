// Each Starship config must paint its theme's library hex for every role, name only Kings roles in its styles,
// and keep every role at 4.5:1 on the terminal background. The files are committed under dist/, so any change to
// them shows up in review, and CI fails if they are stale.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
    STARSHIP_BACKGROUND,
    STARSHIP_FIXUPS,
    STARSHIP_MODULES,
    STARSHIP_ROLES,
    starshipConfig,
    starshipContrastFailures,
    starshipFileName,
    type StarshipColor,
    type StarshipRole,
} from '../plugins/starship.ts';
import { THEMES, resolveTheme } from '../src/index.ts';

const roles = Object.keys(STARSHIP_ROLES) as StarshipRole[];

/** Style attributes Starship accepts besides a colour. */
const ATTRIBUTES = new Set(['bold', 'italic', 'dimmed', 'underline', 'inverted', 'blink', 'hidden', 'strikethrough']);

/** The style strings in a setting: the whole value, or each `(style)` after a `[text]` in a format string. */
function styles(value: string): string[] {
    const inFormat = [...value.matchAll(/\]\(([^)]*)\)/g)].map(([, style = '']) => style);
    return inFormat.length > 0 ? inFormat : [value];
}

describe('Starship styles', () => {
    it('name only Kings roles and style attributes, never a hex code or colour number', () => {
        const settings = [
            ...Object.values(STARSHIP_MODULES).flatMap((module) => Object.values(module)),
            ...Object.values(STARSHIP_FIXUPS).map((role) => `bold ${role}`),
        ];
        const words = settings.flatMap(styles).flatMap((style) => style.split(/\s+/));
        const known = new Set<string>([...roles, ...ATTRIBUTES]);
        expect(words.filter((word) => !known.has(word))).toEqual([]);
    });
});

describe.each(THEMES)('%s Starship config', (name) => {
    const theme = resolveTheme(name);
    const color: StarshipColor = (token) => theme[token].hex;
    /** The theme with orange painted in the background colour, which no contrast rule can pass. */
    const flat: StarshipColor = (token) => color(token === 'accent-text' ? STARSHIP_BACKGROUND : token);
    const file = readFileSync(new URL(`../dist/starship/${starshipFileName(name)}`, import.meta.url), 'utf8');

    it('is the file the build wrote', () => {
        expect(file).toBe(starshipConfig(name, color));
    });

    it('sets each role in the palette to the library hex', () => {
        expect(file).toMatch(/^palette = 'kings'$/m);
        const palette = roles.map((role) => `${role} = '${theme[STARSHIP_ROLES[role]].hex}'`).join('\n');
        expect(file).toContain(`[palettes.kings]\n${palette}\n`);
    });

    it('writes no colour outside the palette', () => {
        const modules = file.slice(file.indexOf('\n[character]'));
        expect(modules).not.toMatch(/#[0-9a-f]{6}|\b(?:fg|bg):|\(\d+/i);
    });

    it('keeps every role at 4.5:1 on the terminal background', () => {
        expect(starshipContrastFailures(color)).toEqual([]);
    });

    it('reports a role that misses its minimum', () => {
        expect(starshipContrastFailures(flat)).toContainEqual(
            expect.stringMatching(/^accent-text on terminal\.background is 1\.00:1/),
        );
    });
});
