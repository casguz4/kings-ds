import { describe, expect, it } from 'vitest';
import { THEMES, resolveTheme } from '../src/index.ts';

/** The kingfisher's breast: OKLCH hues between gold and red. */
const orange = (hue: number): boolean => hue > 50 && hue < 75;

describe.each(THEMES)('%s theme tokens', (name) => {
    const theme = resolveTheme(name);

    it('resolves every token to an sRGB hex', () => {
        for (const token of Object.values(theme)) expect(token.hex, token.name).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
    });

    it('defines all sixteen ANSI slots', () => {
        const slots = Object.keys(theme).filter((id) => id.startsWith('ansi.'));
        expect(slots).toHaveLength(16);
    });

    it('applies the alpha extension to tints and the selection wash', () => {
        expect(theme['success-tint'].alpha).toBeLessThan(1);
        expect(theme.selection.hex).toHaveLength(9);
        expect(theme.bg.alpha).toBe(1);
    });

    it('uses orange for the terminal cursor and for nothing else in the terminal', () => {
        expect(orange(theme['terminal.cursor'].oklch[2])).toBe(true);
        const ansi = Object.values(theme).filter((t) => t.name.startsWith('ansi.') && t.oklch[1] > 0.05);
        for (const slot of ansi) expect(orange(slot.oklch[2]), slot.name).toBe(false);
    });
});

it('keeps the palette identical across themes', () => {
    const [dark, light] = [resolveTheme('dark'), resolveTheme('light')];
    expect(light['cobalt.500'].hex).toBe(dark['cobalt.500'].hex);
    expect(light['neutral.950'].hex).toBe(dark['neutral.950'].hex);
});
