import { describe, expect, it } from 'vitest';
import { THEMES, resolveTheme, type TokenName } from '../src/index.ts';
import palette from '../tokens/palette.json' with { type: 'json' };

/** The kingfisher's breast: OKLCH hues between gold and red. */
const orange = (hue: number): boolean => hue > 50 && hue < 75;

const families = new Set(Object.keys(palette).filter((key) => !key.startsWith('$')));
const isPaletteStep = (name: string): boolean => families.has(name.slice(0, name.indexOf('.')));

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
        const terminal = Object.values(theme).filter(
            (t) => (t.name.startsWith('ansi.') || t.name.startsWith('terminal.')) && t.name !== 'terminal.cursor',
        );
        for (const slot of terminal.filter((t) => t.oklch[1] > 0.05))
            expect(orange(slot.oklch[2]), slot.name).toBe(false);
    });
});

// The CSS writes the palette once, from the dark theme. A theme that changed a palette step would
// pass the contrast tests here while the CSS painted the original colour.
it('keeps every palette step identical across themes', () => {
    const [dark, light] = [resolveTheme('dark'), resolveTheme('light')];
    const steps = new Set([...Object.keys(dark), ...Object.keys(light)].filter(isPaletteStep)) as Set<TokenName>;
    expect(steps.size).toBeGreaterThan(0);
    for (const step of steps) {
        expect({ hex: light[step]?.hex, alpha: light[step]?.alpha }, step).toEqual({
            hex: dark[step]?.hex,
            alpha: dark[step]?.alpha,
        });
    }
});
