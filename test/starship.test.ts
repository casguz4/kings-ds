// The Starship config must name only Kings roles, and each role must be the ANSI colour Ghostty paints it with in
// both themes, so the prompt follows kings-dark and kings-light. The file is committed under dist/, so any change
// to it shows up in review, and CI fails if it is stale.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
    ANSI_NAMES,
    STARSHIP_FIXUPS,
    STARSHIP_MODULES,
    STARSHIP_ROLES,
    starshipConfig,
    starshipPalette,
    type AnsiSlot,
    type StarshipColor,
    type StarshipRole,
} from '../plugins/starship.ts';
import { THEMES, resolveTheme, type ResolvedTheme, type ThemeName } from '../src/index.ts';

const themes = Object.fromEntries(THEMES.map((name) => [name, resolveTheme(name)])) as Record<ThemeName, ResolvedTheme>;
const color: StarshipColor = (theme, token) => themes[theme][token].hex;
const file = readFileSync(new URL('../dist/starship/kings.toml', import.meta.url), 'utf8');
const roles = Object.keys(STARSHIP_ROLES) as StarshipRole[];
/** The themes with light primary-text moved off every ANSI colour. */
const off: StarshipColor = (theme, token) =>
    theme === 'light' && token === 'primary-text' ? '#000000' : color(theme, token);

/** Style attributes Starship accepts besides a colour. */
const ATTRIBUTES = new Set(['bold', 'italic', 'dimmed', 'underline', 'inverted', 'blink', 'hidden', 'strikethrough']);

/** The style strings in a setting: the whole value, or each `(style)` after a `[text]` in a format string. */
function styles(value: string): string[] {
    const inFormat = [...value.matchAll(/\]\(([^)]*)\)/g)].map(([, style = '']) => style);
    return inFormat.length > 0 ? inFormat : [value];
}

describe('Starship config', () => {
    const palette = starshipPalette(color);

    it('is the file the build wrote', () => {
        expect(file).toBe(starshipConfig(palette));
    });

    it.each(THEMES)('gives each role the ANSI colour that paints it in the %s theme', (theme) => {
        for (const role of roles) {
            const slot = Object.entries(ANSI_NAMES).find(([, name]) => name === palette[role])?.[0];
            expect(slot, role).toBeDefined();
            expect(color(theme, `ansi.${Number(slot) as AnsiSlot}`), role).toBe(color(theme, STARSHIP_ROLES[role]));
        }
    });

    it('names only Kings roles and style attributes, never a hex code or colour number', () => {
        const settings = [
            ...Object.values(STARSHIP_MODULES).flatMap((module) => Object.values(module)),
            ...Object.values(STARSHIP_FIXUPS).map((role) => `bold ${role}`),
        ];
        const words = settings.flatMap(styles).flatMap((style) => style.split(/\s+/));
        const known = new Set<string>([...roles, ...ATTRIBUTES]);
        expect(words.filter((word) => !known.has(word))).toEqual([]);
        expect(file).not.toMatch(/'#[0-9a-f]{3,6}'|\b(?:fg|bg):|\(\d+/i);
    });

    it('sets the palette Starship reads', () => {
        expect(file).toMatch(/^palette = 'kings'$/m);
        expect(file).toContain(`[palettes.kings]\n${roles.map((role) => `${role} = '${palette[role]}'`).join('\n')}\n`);
    });

    it('stops the build when a role has no matching ANSI colour', () => {
        expect(() => starshipPalette(off)).toThrow(/primary-text must be the same ANSI colour 1 to 6 in every theme/);
    });
});
