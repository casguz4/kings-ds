// Contrast rules every theme must pass. The build refuses to write outputs if any fail.
import { contrast } from './color.mjs';

const TEXT = 4.5; // WCAG AA, body text
const UI = 3; // WCAG AA, non-text UI and large text

const readable = ['text', 'text-muted', 'text-subtle', 'primary-text', 'link', 'accent-text', 'highlight', 'success', 'warning', 'info', 'danger'];
const grounds = ['bg', 'bg-sunken', 'surface', 'surface-raised'];
const ansiText = ['ansi.1', 'ansi.2', 'ansi.3', 'ansi.4', 'ansi.5', 'ansi.6', 'ansi.8', 'ansi.9', 'ansi.10', 'ansi.11', 'ansi.12', 'ansi.13', 'ansi.14'];

/** [foreground, background, minimum, why] */
export const RULES = [
    ...readable.flatMap((fg) => grounds.map((bg) => [fg, bg, TEXT, 'text on a ground'])),
    ...['success', 'warning', 'info', 'danger'].map((s) => [s, `${s}-tint`, TEXT, 'status text on its tint (over bg)']),
    ['text', 'selection', TEXT, 'text on selection (over bg)'],
    ['on-primary', 'primary', TEXT, 'label on primary'],
    ['on-primary', 'primary-hover', TEXT, 'label on primary hover'],
    ['on-accent', 'accent', TEXT, 'label on accent'],
    ...['bg', 'surface'].flatMap((bg) => [
        ['border-strong', bg, UI, 'control outline'],
        ['focus', bg, UI, 'focus ring'],
        ['primary', bg, UI, 'primary fill edge'],
    ]),
    ...ansiText.map((fg) => [fg, 'terminal.background', TEXT, 'ANSI text on terminal background']),
    ['terminal.foreground', 'terminal.selection-background', TEXT, 'terminal selection'],
    ['terminal.cursor', 'terminal.background', UI, 'cursor visible'],
    ['terminal.cursor-text', 'terminal.cursor', TEXT, 'character under cursor'],
];

/**
 * Run every rule against a resolved theme. Translucent backgrounds (tints, selection)
 * are composited over bg first, the way they appear on screen.
 */
export function runChecks(tokens) {
    const opaque = (name) => {
        const t = tokens[name];
        if (t.alpha >= 1) return t.hex;
        const base = tokens.bg.hex;
        const a = t.alpha;
        const mix = [1, 3, 5].map((i) => {
            const f = parseInt(t.hex.slice(i, i + 2), 16);
            const b = parseInt(base.slice(i, i + 2), 16);
            return Math.round(f * a + b * (1 - a)).toString(16).padStart(2, '0');
        });
        return `#${mix.join('')}`;
    };
    return RULES.map(([fg, bg, min, why]) => {
        const ratio = contrast(tokens[fg].hex, opaque(bg));
        return { fg, bg, min, why, ratio, pass: ratio >= min, fgHex: tokens[fg].hex, bgHex: opaque(bg) };
    });
}
