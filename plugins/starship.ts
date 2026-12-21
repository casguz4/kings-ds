// Terrazzo plugin for Starship: writes dist/starship/kings-dark.toml and kings-light.toml, prompt configs in Kings
// theme roles. Each file's palette holds that theme's hex for each role, so the prompt can take Kings orange,
// which has no ANSI slot. Starship can't tell which Ghostty theme is on, so you point it at the matching file.
// Colours take the same OKLCH-to-sRGB step as the library, and the build stops if a role misses 4.5:1 on the
// terminal background.
import type { Plugin } from '@terrazzo/parser';
import { contrast, oklch, toHex, type Hex } from '../src/color.ts';
import { TEXT_MINIMUM } from '../src/contrast.ts';
import { ALPHA_EXTENSION, THEMES, type ThemeName } from '../src/source.ts';
import type { TokenName } from '../src/tokens.ts';

/** The colour names the config uses, in palette order, and the theme role each one takes. */
export const STARSHIP_ROLES = {
    primary: 'primary-text',
    accent: 'accent-text',
    highlight: 'highlight',
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    info: 'info',
} as const satisfies Record<string, TokenName>;
export type StarshipRole = keyof typeof STARSHIP_ROLES;

/** The ground every role is checked on. */
export const STARSHIP_BACKGROUND = 'terminal.background' satisfies TokenName;

/** Every token the plugin reads. */
export type StarshipToken = (typeof STARSHIP_ROLES)[StarshipRole] | typeof STARSHIP_BACKGROUND;

/** The colour of a token in one theme. */
export type StarshipColor = (token: StarshipToken) => Hex;

/**
 * Modules whose default style is a 256-colour number or a hex code from outside Kings, and the role each one
 * takes instead.
 */
export const STARSHIP_FIXUPS = {
    c: 'success',
    cpp: 'success',
    gleam: 'highlight',
    haxe: 'accent',
    mojo: 'accent',
    package: 'accent',
    perl: 'success',
    php: 'primary',
    pulumi: 'highlight',
    quarto: 'primary',
    raku: 'success',
    swift: 'accent',
    terraform: 'highlight',
    typst: 'info',
} as const satisfies Record<string, StarshipRole>;

/**
 * git_status with each part in its own role: changed and untracked files in accent, staged in success, deleted
 * and conflicted in danger, ahead and behind in primary. Starship's own symbols and brackets.
 */
const GIT_STATUS_FORMAT = [
    '(',
    '[\\[](bold danger)',
    '([$conflicted](bold danger))',
    '([$stashed](bold highlight))',
    '([$deleted](bold danger))',
    '([$renamed](bold warning))',
    '([$modified](bold accent))',
    '([$typechanged](bold accent))',
    '([$staged](bold success))',
    '([$untracked](bold accent))',
    '([$ahead_behind](bold primary))',
    '[\\]](bold danger) ',
    ')',
].join('');

/** Settings in Kings roles for the modules most prompts show, by module and key, in file order. */
export const STARSHIP_MODULES = {
    character: {
        success_symbol: '[❯](bold accent)',
        error_symbol: '[❯](bold danger)',
        vimcmd_symbol: '[❮](bold primary)',
        vimcmd_visual_symbol: '[❮](bold accent)',
        vimcmd_replace_symbol: '[❮](bold highlight)',
        vimcmd_replace_one_symbol: '[❮](bold highlight)',
    },
    directory: { style: 'bold primary', read_only_style: 'danger' },
    git_branch: { style: 'bold highlight' },
    git_commit: { style: 'bold primary' },
    git_state: { style: 'bold accent' },
    git_status: { format: GIT_STATUS_FORMAT, style: 'bold danger' },
    cmd_duration: { style: 'bold accent' },
    jobs: { style: 'bold primary' },
    status: { style: 'bold danger' },
    username: { style_user: 'bold accent', style_root: 'bold danger' },
    hostname: { style: 'bold primary' },
} as const satisfies Record<string, Record<string, string>>;

/** The name of one theme's config in dist/starship, for STARSHIP_CONFIG. */
export function starshipFileName(theme: ThemeName): string {
    return `kings-${theme}.toml`;
}

/** Every role that misses 4.5:1 on the terminal background, as a sentence each. Empty when the theme passes. */
export function starshipContrastFailures(color: StarshipColor): string[] {
    return Object.values(STARSHIP_ROLES).flatMap((token) => {
        const ratio = contrast(color(token), color(STARSHIP_BACKGROUND));
        return ratio >= TEXT_MINIMUM
            ? []
            : [`${token} on ${STARSHIP_BACKGROUND} is ${ratio.toFixed(2)}:1, needs ${TEXT_MINIMUM}:1`];
    });
}

/** TOML literal string. None of the config's values holds a quote or a line break. */
function literal(value: string): string {
    if (/['\n\r]/.test(value)) throw new Error(`Starship: ${JSON.stringify(value)} can't be a TOML literal string`);
    return `'${value}'`;
}

const table = (name: string, settings: Readonly<Record<string, string>>): string =>
    [`[${name}]`, ...Object.entries(settings).map(([key, value]) => `${key} = ${literal(value)}`)].join('\n');

/** One theme's Starship config. */
export function starshipConfig(theme: ThemeName, color: StarshipColor): string {
    const palette = Object.fromEntries(
        (Object.keys(STARSHIP_ROLES) as StarshipRole[]).map((role) => [role, color(STARSHIP_ROLES[role])]),
    );
    const fixups = Object.entries(STARSHIP_FIXUPS).map(([module, role]) => table(module, { style: `bold ${role}` }));
    const sections = [
        [
            `# Kings DS ${theme} for Starship. Generated from the kings-ds tokens: edit tokens/, not this file.`,
            "# Starship can't tell which Ghostty theme is on, so set STARSHIP_CONFIG to the file for the one you use.",
            "# The layout is Starship's own: the details on one line, the prompt character on the next.",
            `"$schema" = ${literal('https://starship.rs/config-schema.json')}`,
            `palette = ${literal('kings')}`,
        ].join('\n'),
        table('palettes.kings', palette),
        ...Object.entries(STARSHIP_MODULES).map(([module, settings]) => table(module, settings)),
        `# Modules that default to a 256-colour number or a hex code.\n${fixups[0]}`,
        ...fixups.slice(1),
    ];
    return `${sections.join('\n\n')}\n`;
}

export default function starship(): Plugin {
    return {
        name: 'kings-starship',
        build({ resolver, outputFile }) {
            for (const theme of THEMES) {
                const tokens = resolver.apply({ theme });
                const color: StarshipColor = (id) => {
                    const token = tokens[id];
                    if (token?.$type !== 'color') throw new Error(`${id}: missing, or not a colour`);
                    if (token.$value.colorSpace !== 'oklch') throw new Error(`${id}: palette colours must be OKLCH`);
                    if (token.$value.alpha < 1 || token.$extensions?.[ALPHA_EXTENSION] !== undefined) {
                        throw new Error(`${id}: Starship colours must be opaque`);
                    }
                    return toHex(oklch(token.$value.components));
                };
                const failures = starshipContrastFailures(color);
                if (failures.length > 0) throw new Error(`${starshipFileName(theme)}: ${failures.join('; ')}`);
                outputFile(`starship/${starshipFileName(theme)}`, starshipConfig(theme, color));
            }
        },
    };
}
