import { describe, expect, it } from 'vitest';
import { CONTRAST_RULES, THEMES, checkContrast, resolveTheme, type TokenName } from '../src/index.ts';
import palette from '../tokens/palette.json' with { type: 'json' };

/** Roles that have no contrast rule, and why. Every other role must appear in at least one rule. */
const EXEMPT: Partial<Record<TokenName, string>> = {
    'ansi.0': 'black: close to the dark ground by design',
    'ansi.7': 'white: close to the light ground by design',
    'ansi.15': 'bright white: close to the light ground by design',
    border: 'decorative hairline, never the only edge of a control',
    'text-disabled': 'disabled labels are exempt from WCAG minimums',
};

const families = new Set(Object.keys(palette).filter((key) => !key.startsWith('$')));
const isPaletteStep = (name: string): boolean => families.has(name.slice(0, name.indexOf('.')));

describe.each(THEMES)('%s theme contrast', (name) => {
    const theme = resolveTheme(name);

    it.each(CONTRAST_RULES)('$foreground on $background is at least $minimum:1 ($why)', (rule) => {
        const result = checkContrast(theme, rule);
        expect(
            result.ratio,
            `${result.foregroundHex} on ${result.backgroundHex} is ${result.ratio.toFixed(2)}:1`,
        ).toBeGreaterThanOrEqual(rule.minimum);
    });

    it('gives every role a contrast rule or a reason to skip it', () => {
        const covered = new Set(CONTRAST_RULES.flatMap((rule) => [rule.foreground, rule.background]));
        const roles = (Object.keys(theme) as TokenName[]).filter((role) => !isPaletteStep(role));
        expect(roles.filter((role) => !covered.has(role) && EXEMPT[role] === undefined)).toEqual([]);
    });
});
