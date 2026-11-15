// Contrast rules every theme must pass. The build refuses to write outputs if any fail.
import { contrast, over, type Hex } from './color.ts';
import { getToken, type ResolvedTokens } from './tokens.ts';

/** WCAG AA for body text. */
const TEXT = 4.5;
/** WCAG AA for non-text UI and large text. */
const UI = 3;

export interface Rule {
    /** Token name of the foreground. */
    readonly fg: string;
    /** Token name of the background. */
    readonly bg: string;
    /** Minimum contrast ratio. */
    readonly min: number;
    readonly why: string;
}

export interface CheckResult extends Rule {
    readonly ratio: number;
    readonly pass: boolean;
    readonly fgHex: Hex;
    /** The background as it appears on screen, after compositing over bg. */
    readonly bgHex: Hex;
}

const rule = (fg: string, bg: string, min: number, why: string): Rule => ({ fg, bg, min, why });

const readable: readonly string[] = [
    'text',
    'text-muted',
    'text-subtle',
    'primary-text',
    'link',
    'accent-text',
    'highlight',
    'success',
    'warning',
    'info',
    'danger',
];
const grounds: readonly string[] = ['bg', 'bg-sunken', 'surface', 'surface-raised'];
const statuses: readonly string[] = ['success', 'warning', 'info', 'danger'];
/** ANSI slots used as text: everything except black (0), white (7) and bright white (15). */
const ansiText: readonly string[] = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14].map((n) => `ansi.${n}`);

export const RULES: readonly Rule[] = [
    ...readable.flatMap((fg) => grounds.map((bg) => rule(fg, bg, TEXT, 'text on a ground'))),
    ...statuses.map((s) => rule(s, `${s}-tint`, TEXT, 'status text on its tint (over bg)')),
    rule('text', 'selection', TEXT, 'text on selection (over bg)'),
    rule('on-primary', 'primary', TEXT, 'label on primary'),
    rule('on-primary', 'primary-hover', TEXT, 'label on primary hover'),
    rule('on-accent', 'accent', TEXT, 'label on accent'),
    ...['bg', 'surface'].flatMap((bg) => [
        rule('border-strong', bg, UI, 'control outline'),
        rule('focus', bg, UI, 'focus ring'),
        rule('primary', bg, UI, 'primary fill edge'),
    ]),
    ...ansiText.map((fg) => rule(fg, 'terminal.background', TEXT, 'ANSI text on terminal background')),
    rule('terminal.foreground', 'terminal.selection-background', TEXT, 'terminal selection'),
    rule('terminal.cursor', 'terminal.background', UI, 'cursor visible'),
    rule('terminal.cursor-text', 'terminal.cursor', TEXT, 'character under cursor'),
];

/**
 * Run every rule against a resolved theme. Translucent backgrounds (tints, selection)
 * are composited over bg first, the way they appear on screen.
 */
export function runChecks(tokens: ResolvedTokens): CheckResult[] {
    const ground = getToken(tokens, 'bg').hex;
    const opaque = (name: string): Hex => {
        const token = getToken(tokens, name);
        return token.alpha >= 1 ? token.hex : over(token.hex, ground, token.alpha);
    };
    return RULES.map((r) => {
        const fgHex = getToken(tokens, r.fg).hex;
        const bgHex = opaque(r.bg);
        const ratio = contrast(fgHex, bgHex);
        return { ...r, ratio, pass: ratio >= r.min, fgHex, bgHex };
    });
}
