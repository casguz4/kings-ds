// The contrast rules every theme must pass. test/contrast.test.ts runs them.
import { composite, contrast, type Hex } from './color.ts';
import type { ResolvedTheme, TokenName } from './tokens.ts';

/** WCAG AA for body text. */
export const TEXT_MINIMUM = 4.5;
/** WCAG AA for non-text UI and large text. */
export const UI_MINIMUM = 3;

export interface ContrastRule {
    readonly foreground: TokenName;
    readonly background: TokenName;
    /** Minimum contrast ratio. */
    readonly minimum: number;
    readonly why: string;
}

export interface ContrastResult extends ContrastRule {
    readonly ratio: number;
    readonly pass: boolean;
    readonly foregroundHex: Hex;
    /** The background as it appears on screen, after compositing over bg. */
    readonly backgroundHex: Hex;
}

const rule = (foreground: TokenName, background: TokenName, minimum: number, why: string): ContrastRule => ({
    foreground,
    background,
    minimum,
    why,
});

const readable = [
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
] as const satisfies readonly TokenName[];
const grounds = ['bg', 'bg-sunken', 'surface', 'surface-raised'] as const satisfies readonly TokenName[];
const statuses = ['success', 'warning', 'info', 'danger'] as const satisfies readonly TokenName[];
/** ANSI slots used as text: everything except black (0), white (7) and bright white (15). */
const ansiText = [
    'ansi.1',
    'ansi.2',
    'ansi.3',
    'ansi.4',
    'ansi.5',
    'ansi.6',
    'ansi.8',
    'ansi.9',
    'ansi.10',
    'ansi.11',
    'ansi.12',
    'ansi.13',
    'ansi.14',
] as const satisfies readonly TokenName[];
/** Syntax roles, read in the editor and in code blocks on any ground. */
const syntax = [
    'syntax.attribute',
    'syntax.builtin',
    'syntax.comment',
    'syntax.constant',
    'syntax.function',
    'syntax.keyword',
    'syntax.number',
    'syntax.operator',
    'syntax.parameter',
    'syntax.property',
    'syntax.punctuation',
    'syntax.string',
    'syntax.tag',
    'syntax.type',
    'syntax.variable',
] as const satisfies readonly TokenName[];

export const CONTRAST_RULES: readonly ContrastRule[] = [
    ...readable.flatMap((fg) => grounds.map((bg) => rule(fg, bg, TEXT_MINIMUM, 'text on a ground'))),
    ...syntax.flatMap((fg) => grounds.map((bg) => rule(fg, bg, TEXT_MINIMUM, 'code on a ground'))),
    ...statuses.map((s) => rule(s, `${s}-tint`, TEXT_MINIMUM, 'status text on its tint (over bg)')),
    rule('text', 'selection', TEXT_MINIMUM, 'text on selection (over bg)'),
    rule('on-primary', 'primary', TEXT_MINIMUM, 'label on primary'),
    rule('on-primary', 'primary-hover', TEXT_MINIMUM, 'label on primary hover'),
    rule('on-accent', 'accent', TEXT_MINIMUM, 'label on accent'),
    ...(['bg', 'surface'] as const).flatMap((bg) => [
        rule('border-strong', bg, UI_MINIMUM, 'control outline'),
        rule('focus', bg, UI_MINIMUM, 'focus ring'),
        rule('primary', bg, UI_MINIMUM, 'primary fill edge'),
    ]),
    ...ansiText.map((fg) => rule(fg, 'terminal.background', TEXT_MINIMUM, 'ANSI text on terminal background')),
    rule('terminal.foreground', 'terminal.background', TEXT_MINIMUM, 'terminal text'),
    rule('terminal.selection-foreground', 'terminal.selection-background', TEXT_MINIMUM, 'terminal selection'),
    rule('terminal.cursor', 'terminal.background', UI_MINIMUM, 'cursor visible'),
    rule('terminal.cursor-text', 'terminal.cursor', TEXT_MINIMUM, 'character under cursor'),
];

/** Measure one rule against a resolved theme. Translucent backgrounds are composited over bg first. */
export function checkContrast(theme: ResolvedTheme, r: ContrastRule): ContrastResult {
    const foregroundHex = theme[r.foreground].hex;
    const backgroundHex = composite(theme[r.background].hex, theme.bg.hex);
    const ratio = contrast(foregroundHex, backgroundHex);
    return { ...r, ratio, pass: ratio >= r.minimum, foregroundHex, backgroundHex };
}

/** Measure every rule against a resolved theme. */
export function checkTheme(theme: ResolvedTheme): ContrastResult[] {
    return CONTRAST_RULES.map((r) => checkContrast(theme, r));
}
