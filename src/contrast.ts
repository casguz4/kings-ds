// The contrast rules every theme must pass. test/contrast.test.ts runs them.
import { composite, contrast, type Hex } from './color.ts';
import type { ThemeName } from './source.ts';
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
    /** The opaque ground a translucent background is laid over. Defaults to bg. */
    readonly over?: TokenName;
}

export interface ContrastResult extends ContrastRule {
    readonly ratio: number;
    readonly pass: boolean;
    readonly foregroundHex: Hex;
    /** The background as it appears on screen, after compositing over its ground. */
    readonly backgroundHex: Hex;
}

const rule = (
    foreground: TokenName,
    background: TokenName,
    minimum: number,
    why: string,
    over?: TokenName,
): ContrastRule => ({
    foreground,
    background,
    minimum,
    why,
    ...(over === undefined ? {} : { over }),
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
/**
 * ANSI slots used as text in every theme: all but black (0), white (7) and bright white (15). Those three sit on the
 * ground in one theme and are text in the other, so `contrastRules` adds them per theme.
 */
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

/** The rules every theme must pass. `contrastRules` adds the ones that hold for a single theme. */
export const CONTRAST_RULES: readonly ContrastRule[] = [
    ...readable.flatMap((fg) => grounds.map((bg) => rule(fg, bg, TEXT_MINIMUM, 'text on a ground'))),
    ...syntax.flatMap((fg) => grounds.map((bg) => rule(fg, bg, TEXT_MINIMUM, 'code on a ground'))),
    ...statuses.map((s) => rule(s, `${s}-tint`, TEXT_MINIMUM, 'status text on its tint (over bg)')),
    // The selection wash tints whatever ground the text sits on, so check it over each of them.
    ...grounds.map((ground) => rule('text', 'selection', TEXT_MINIMUM, `text on selection (over ${ground})`, ground)),
    ...syntax.flatMap((fg) =>
        grounds.map((ground) => rule(fg, 'selection', TEXT_MINIMUM, `code on selection (over ${ground})`, ground)),
    ),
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

/** Measure one rule against a resolved theme. A translucent background is composited over its ground (bg) first. */
export function checkContrast(theme: ResolvedTheme, r: ContrastRule): ContrastResult {
    const foregroundHex = theme[r.foreground].hex;
    const backgroundHex = composite(theme[r.background].hex, theme[r.over ?? 'bg'].hex);
    const ratio = contrast(foregroundHex, backgroundHex);
    return { ...r, ratio, pass: ratio >= r.minimum, foregroundHex, backgroundHex };
}

/** Black is text on a light terminal; white and bright white are text on a dark one. */
const ansiTextIn = {
    dark: ['ansi.7', 'ansi.15'],
    light: ['ansi.0'],
} as const satisfies Record<ThemeName, readonly TokenName[]>;

/** Every rule for one theme: the shared rules, plus the black or white ANSI slots that are text in it. */
export function contrastRules(name: ThemeName): readonly ContrastRule[] {
    return [
        ...CONTRAST_RULES,
        ...ansiTextIn[name].map((fg) =>
            rule(fg, 'terminal.background', TEXT_MINIMUM, 'ANSI text on terminal background'),
        ),
    ];
}

/** Measure every rule for one theme against its resolved tokens. */
export function checkTheme(theme: ResolvedTheme, name: ThemeName): ContrastResult[] {
    return contrastRules(name).map((r) => checkContrast(theme, r));
}
