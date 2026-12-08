import { describe, expect, it } from 'vitest';
import { THEMES, checkContrast, contrastRules, resolveTheme, type ThemeName, type TokenName } from '../src/index.ts';
import palette from '../tokens/palette.json' with { type: 'json' };

type Exemptions = Partial<Record<TokenName, string>>;

const exemptEverywhere: Exemptions = {
    border: 'decorative hairline, never the only edge of a control',
    'text-disabled': 'disabled labels are exempt from WCAG minimums',
};

/** Roles that have no contrast rule in a theme, and why. Every other role must appear in one of its rules. */
const EXEMPT: Record<ThemeName, Exemptions> = {
    dark: { ...exemptEverywhere, 'ansi.0': 'black: close to the dark ground by design' },
    light: {
        ...exemptEverywhere,
        'ansi.7': 'white: close to the light ground by design',
        'ansi.15': 'bright white: close to the light ground by design',
    },
};

const families = new Set(Object.keys(palette).filter((key) => !key.startsWith('$')));
const isPaletteStep = (name: string): boolean => families.has(name.slice(0, name.indexOf('.')));

describe.each(THEMES)('%s theme contrast', (name) => {
    const theme = resolveTheme(name);
    const rules = contrastRules(name);

    it.each(rules)('$foreground on $background is at least $minimum:1 ($why)', (rule) => {
        const result = checkContrast(theme, rule);
        expect(
            result.ratio,
            `${result.foregroundHex} on ${result.backgroundHex} is ${result.ratio.toFixed(2)}:1`,
        ).toBeGreaterThanOrEqual(rule.minimum);
    });

    it('gives every role a contrast rule or a reason to skip it', () => {
        const covered = new Set(rules.flatMap((rule) => [rule.foreground, rule.background]));
        const roles = (Object.keys(theme) as TokenName[]).filter((role) => !isPaletteStep(role));
        expect(roles.filter((role) => !covered.has(role) && EXEMPT[name][role] === undefined)).toEqual([]);
    });
});
