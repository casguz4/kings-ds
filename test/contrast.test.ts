import { describe, expect, it } from 'vitest';
import { CONTRAST_RULES, THEMES, checkContrast, resolveTheme } from '../src/index.ts';

describe.each(THEMES)('%s theme contrast', (name) => {
    const theme = resolveTheme(name);

    it.each(CONTRAST_RULES)('$foreground on $background is at least $minimum:1 ($why)', (rule) => {
        const result = checkContrast(theme, rule);
        expect(
            result.ratio,
            `${result.foregroundHex} on ${result.backgroundHex} is ${result.ratio.toFixed(2)}:1`,
        ).toBeGreaterThanOrEqual(rule.minimum);
    });
});
