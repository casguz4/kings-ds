// Terrazzo plugin for Stylus: writes dist/stylus/kings-github.user.css, a UserCSS style that paints GitHub in Kings.
// GitHub takes every colour from its own Primer CSS variables, so the style sets those variables to theme roles
// instead of restyling elements, and keeps working when GitHub changes its markup. Colours take the same
// OKLCH-to-sRGB step as the library, and the build stops if text on a GitHub fill misses its contrast minimum.
import type { Plugin } from '@terrazzo/parser';
import packageJson from '../package.json' with { type: 'json' };
import { contrast, oklch, toHex, type Hex } from '../src/color.ts';
import { TEXT_MINIMUM } from '../src/contrast.ts';
import { ALPHA_EXTENSION, THEMES, type ThemeName } from '../src/source.ts';
import type { TokenName } from '../src/tokens.ts';

/** GitHub's Primer colour variables and the theme role each one takes, in file order. */
export const GITHUB_VARIABLES = {
    // Grounds
    '--bgColor-default': 'bg',
    '--bgColor-muted': 'surface',
    '--bgColor-inset': 'bg-sunken',
    '--card-bgColor': 'surface',
    '--overlay-bgColor': 'surface-raised',
    '--header-bgColor': 'surface',
    '--headerSearch-bgColor': 'bg',
    '--control-bgColor-rest': 'surface',
    '--control-bgColor-hover': 'bg-sunken',
    '--button-default-bgColor-rest': 'surface',
    '--button-default-bgColor-hover': 'bg-sunken',
    '--button-default-bgColor-active': 'bg-sunken',
    // Text
    '--fgColor-default': 'text',
    '--fgColor-muted': 'text-muted',
    '--fgColor-disabled': 'text-disabled',
    '--fgColor-link': 'link',
    '--fgColor-accent': 'primary-text',
    '--fgColor-success': 'success',
    '--fgColor-open': 'success',
    '--fgColor-attention': 'warning',
    '--fgColor-danger': 'danger',
    '--fgColor-closed': 'danger',
    '--button-danger-fgColor-rest': 'danger',
    '--button-danger-iconColor-rest': 'danger',
    '--fgColor-done': 'highlight',
    '--fgColor-sponsors': 'highlight',
    '--fgColor-severe': 'accent-text',
    '--fgColor-neutral': 'text-muted',
    '--header-fgColor-default': 'text',
    '--header-fgColor-logo': 'text',
    '--button-default-fgColor-rest': 'text',
    // Fills, and the text GitHub writes on them
    '--fgColor-onEmphasis': 'on-primary',
    '--bgColor-accent-emphasis': 'primary',
    '--bgColor-success-emphasis': 'success',
    '--bgColor-open-emphasis': 'success',
    '--bgColor-attention-emphasis': 'warning',
    '--bgColor-danger-emphasis': 'danger',
    '--bgColor-closed-emphasis': 'danger',
    '--bgColor-done-emphasis': 'highlight',
    '--bgColor-severe-emphasis': 'accent-text',
    '--bgColor-sponsors-emphasis': 'highlight',
    '--bgColor-upsell-emphasis': 'highlight',
    '--bgColor-neutral-emphasis': 'text-subtle',
    '--bgColor-draft-emphasis': 'text-subtle',
    '--bgColor-emphasis': 'text',
    '--button-primary-bgColor-rest': 'primary',
    '--button-primary-bgColor-hover': 'primary-hover',
    '--button-primary-bgColor-active': 'primary-hover',
    '--button-primary-borderColor-rest': 'primary',
    '--button-primary-borderColor-hover': 'primary-hover',
    '--button-primary-borderColor-active': 'primary-hover',
    '--button-primary-fgColor-rest': 'on-primary',
    '--button-primary-iconColor-rest': 'on-primary',
    '--button-danger-bgColor-hover': 'danger',
    '--button-danger-bgColor-active': 'danger',
    '--button-danger-borderColor-hover': 'danger',
    '--button-danger-borderColor-active': 'danger',
    '--button-danger-fgColor-hover': 'on-primary',
    '--button-danger-fgColor-active': 'on-primary',
    '--button-danger-iconColor-hover': 'on-primary',
    // Disabled controls: text-disabled is exempt from contrast minimums, like any disabled label
    '--button-primary-bgColor-disabled': 'border',
    '--button-primary-borderColor-disabled': 'border',
    '--button-primary-fgColor-disabled': 'text-disabled',
    '--button-primary-iconColor-disabled': 'text-disabled',
    '--button-danger-fgColor-disabled': 'text-disabled',
    '--button-danger-iconColor-disabled': 'text-disabled',
    // Tints and the selection wash
    '--bgColor-accent-muted': 'info-tint',
    '--bgColor-success-muted': 'success-tint',
    '--bgColor-open-muted': 'success-tint',
    '--bgColor-attention-muted': 'warning-tint',
    '--bgColor-danger-muted': 'danger-tint',
    '--bgColor-closed-muted': 'danger-tint',
    '--bgColor-neutral-muted': 'bg-sunken',
    '--selection-bgColor': 'selection',
    // Edges
    '--borderColor-default': 'border',
    '--borderColor-muted': 'border',
    '--borderColor-emphasis': 'border-strong',
    '--borderColor-accent-emphasis': 'primary',
    '--borderColor-success-emphasis': 'success',
    '--borderColor-attention-emphasis': 'warning',
    '--borderColor-danger-emphasis': 'danger',
    '--borderColor-done-emphasis': 'highlight',
    '--borderColor-neutral-emphasis': 'border-strong',
    '--borderColor-neutral-muted': 'border',
    '--control-borderColor-rest': 'border-strong',
    '--button-default-borderColor-rest': 'border',
    '--header-borderColor-divider': 'border',
    '--headerSearch-borderColor': 'border-strong',
    '--focus-outlineColor': 'focus',
    '--underlineNav-borderColor-active': 'accent',
    // Diffs
    '--diffBlob-additionLine-bgColor': 'success-tint',
    '--diffBlob-additionNum-bgColor': 'success-tint',
    '--diffBlob-deletionLine-bgColor': 'danger-tint',
    '--diffBlob-deletionNum-bgColor': 'danger-tint',
    '--diffBlob-hunkLine-bgColor': 'info-tint',
    '--diffBlob-hunkNum-bgColor-rest': 'info-tint',
    // Code
    '--color-prettylights-syntax-keyword': 'syntax.keyword',
    '--color-prettylights-syntax-entity': 'syntax.function',
    '--color-prettylights-syntax-entity-tag': 'syntax.tag',
    '--color-prettylights-syntax-constant': 'syntax.constant',
    '--color-prettylights-syntax-string': 'syntax.string',
    '--color-prettylights-syntax-string-regexp': 'syntax.string',
    '--color-prettylights-syntax-comment': 'syntax.comment',
    '--color-prettylights-syntax-variable': 'syntax.parameter',
    '--color-prettylights-syntax-storage-modifier-import': 'syntax.variable',
    '--color-prettylights-syntax-markup-heading': 'primary-text',
    '--color-prettylights-syntax-markup-list': 'accent-text',
    '--color-prettylights-syntax-markup-inserted-text': 'success',
    '--color-prettylights-syntax-markup-inserted-bg': 'success-tint',
    '--color-prettylights-syntax-markup-deleted-text': 'danger',
    '--color-prettylights-syntax-markup-deleted-bg': 'danger-tint',
    '--color-prettylights-syntax-markup-changed-text': 'warning',
    '--color-prettylights-syntax-markup-changed-bg': 'warning-tint',
} as const satisfies Record<`--${string}`, TokenName>;

/** A Primer variable the style sets. */
export type GithubVariable = keyof typeof GITHUB_VARIABLES;
/** A theme role the style paints. */
export type GithubToken = (typeof GITHUB_VARIABLES)[GithubVariable];

/** The colour of a role in one theme. */
export type StylusColor = (token: GithubToken) => Hex;

/**
 * Fills GitHub writes `--fgColor-onEmphasis` on: primary and danger buttons, state badges (open, draft, merged,
 * closed), counters, tooltips and labels. Kings sets that text to on-primary, so on-primary must read on every one.
 * test/stylus.test.ts checks this list holds the role of every `-emphasis` fill in GITHUB_VARIABLES.
 */
export const EMPHASIS_FILLS = [
    'primary',
    'primary-hover',
    'success',
    'warning',
    'danger',
    'highlight',
    'accent-text',
    'text-subtle',
    'text',
] as const satisfies readonly GithubToken[];

/** The file Stylus installs, under dist/stylus. */
export const GITHUB_FILE = 'kings-github.user.css';

/**
 * Where Stylus installs from and checks for a newer @version: the file attached to the latest release, by
 * .github/workflows/release.yml. A colour merged to main between releases reaches nobody until it ships under a new
 * version, so one @version always means one set of colours.
 */
export const UPDATE_URL = `https://github.com/casguz4/kings-ds/releases/latest/download/${GITHUB_FILE}`;

/**
 * The Theme setting in Stylus, as the media query the dark block sits in. The light block always applies and the dark
 * block, written after it, replaces it whenever its query matches: System follows the OS, Dark always matches and
 * Light never does. `*` marks the default.
 */
export const THEME_OPTIONS = {
    'System*': '(prefers-color-scheme: dark)',
    Dark: 'all',
    Light: 'not all',
} as const;

/** The element GitHub sets its theme variables on for the whole page. */
export const ROOT = 'html[data-color-mode]';

/** The placeholder Stylus replaces with the chosen Theme option. */
export const THEME_PLACEHOLDER = '/*[[theme]]*/';

/** CSS reads #rrggbb, or #rrggbbaa for a tint or the selection wash. */
const HEX = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/;

const variables = Object.entries(GITHUB_VARIABLES) as [GithubVariable, GithubToken][];

/** Every fill that on-primary misses its minimum on, as a sentence each. Empty when the theme passes. */
export function stylusContrastFailures(color: StylusColor): string[] {
    return EMPHASIS_FILLS.flatMap((fill) => {
        const ratio = contrast(color('on-primary'), color(fill));
        return ratio >= TEXT_MINIMUM ? [] : [`on-primary on ${fill} is ${ratio.toFixed(2)}:1, needs ${TEXT_MINIMUM}:1`];
    });
}

/**
 * One theme's variables on the page root, indented by `by`. A section GitHub renders in a fixed mode, such as the
 * theme previews in its settings, sets its own variables on its own element and keeps GitHub's colours.
 */
function themeRule(theme: ThemeName, color: StylusColor, by: string): string {
    const declarations = variables.map(([variable, token]) => {
        const hex = color(token);
        if (!HEX.test(hex)) throw new Error(`${token}: CSS needs #rrggbb or #rrggbbaa, not ${hex}`);
        return `  ${variable}: ${hex} !important; /* ${token} */`;
    });
    const lines = [`${ROOT} {`, `  color-scheme: ${theme} !important;`, ...declarations, '}'];
    return lines.map((line) => `${by}${line}`).join('\n');
}

/** The GitHub style as a UserCSS file, at a package version, with each theme's colours. */
export function githubUserCss(version: string, colorOf: (theme: ThemeName) => StylusColor): string {
    const header = [
        '/* ==UserStyle==',
        '@name         Kings for GitHub',
        '@namespace    github.com/casguz4/kings-ds',
        `@version      ${version}`,
        '@description  Kings DS colours on GitHub, light and dark. Generated from the kings-ds tokens.',
        '@author       casguz4',
        '@homepageURL  https://github.com/casguz4/kings-ds',
        `@updateURL    ${UPDATE_URL}`,
        '@preprocessor default',
        `@var select theme "Theme" ${JSON.stringify(THEME_OPTIONS)}`,
        '==/UserStyle== */',
    ];
    const body = [
        '@-moz-document domain("github.com") {',
        '  /* Light first: the dark block below replaces it whenever the Theme setting resolves to dark. */',
        themeRule('light', colorOf('light'), '  '),
        '',
        `  @media ${THEME_PLACEHOLDER} {`,
        themeRule('dark', colorOf('dark'), '    '),
        '  }',
        '}',
    ];
    return `${[...header, '', ...body].join('\n')}\n`;
}

export default function stylus(): Plugin {
    return {
        name: 'kings-stylus',
        build({ resolver, outputFile }) {
            const colorOf = (theme: ThemeName): StylusColor => {
                const tokens = resolver.apply({ theme });
                return (id) => {
                    const token = tokens[id];
                    if (token?.$type !== 'color') throw new Error(`${id}: missing, or not a colour`);
                    if (token.$value.colorSpace !== 'oklch') throw new Error(`${id}: palette colours must be OKLCH`);
                    const override: unknown = token.$extensions?.[ALPHA_EXTENSION];
                    const alpha = typeof override === 'number' ? override : token.$value.alpha;
                    return toHex(oklch(token.$value.components, alpha));
                };
            };
            for (const theme of THEMES) {
                const failures = stylusContrastFailures(colorOf(theme));
                if (failures.length > 0) throw new Error(`${GITHUB_FILE} (${theme}): ${failures.join('; ')}`);
            }
            outputFile(`stylus/${GITHUB_FILE}`, githubUserCss(packageJson.version, colorOf));
        },
    };
}
