// Terrazzo plugin for Starship: writes dist/starship/kings.toml, a prompt config in Kings theme roles.
// Starship can't swap palettes when the OS goes light or dark, so the config's palette gives each role the ANSI
// colour name that Ghostty paints it with, and the prompt follows kings-dark and kings-light. The build stops
// unless every role is the same ANSI colour in both themes. ANSI has no orange, so the cursor stays the
// terminal's only orange, and the ANSI colours already pass the terminal contrast rules (plugins/ghostty.ts).
import type { Plugin } from '@terrazzo/parser';
import { oklch, toHex, type Hex } from '../src/color.ts';
import { ALPHA_EXTENSION, THEMES, type ThemeName } from '../src/source.ts';
import type { TokenName } from '../src/tokens.ts';

/** Starship's names for ANSI 1 to 6, the hues every Kings theme sets. */
export const ANSI_NAMES = { 1: 'red', 2: 'green', 3: 'yellow', 4: 'blue', 5: 'purple', 6: 'cyan' } as const;
export type AnsiSlot = keyof typeof ANSI_NAMES;
export type AnsiName = (typeof ANSI_NAMES)[AnsiSlot];

const ANSI_SLOTS = [1, 2, 3, 4, 5, 6] as const satisfies readonly AnsiSlot[];

/** The colour names the config uses, in palette order, and the theme role each one takes. */
export const STARSHIP_ROLES = {
    primary: 'primary-text',
    highlight: 'highlight',
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    info: 'info',
} as const satisfies Record<string, TokenName>;
export type StarshipRole = keyof typeof STARSHIP_ROLES;

/** Every token the plugin reads. */
export type StarshipToken = (typeof STARSHIP_ROLES)[StarshipRole] | `ansi.${AnsiSlot}`;

/** The colour of a token in a theme. */
export type StarshipColor = (theme: ThemeName, token: StarshipToken) => Hex;

/** The palette: each role's ANSI colour name. */
export type StarshipPalette = Readonly<Record<StarshipRole, AnsiName>>;

/**
 * Modules whose default style is a 256-colour number or a hex code, which would paint outside Kings, and the
 * role each one takes instead. Orange defaults (package, swift, haxe, mojo) take warning, the nearest Kings hue
 * that isn't the cursor's.
 */
export const STARSHIP_FIXUPS = {
    c: 'success',
    cpp: 'success',
    gleam: 'highlight',
    haxe: 'warning',
    mojo: 'warning',
    package: 'warning',
    perl: 'success',
    php: 'primary',
    pulumi: 'highlight',
    quarto: 'primary',
    raku: 'success',
    swift: 'warning',
    terraform: 'highlight',
    typst: 'info',
} as const satisfies Record<string, StarshipRole>;

/** Settings in Kings roles for the modules most prompts show, by module and key, in file order. */
export const STARSHIP_MODULES = {
    character: {
        success_symbol: '[❯](bold success)',
        error_symbol: '[❯](bold danger)',
        vimcmd_symbol: '[❮](bold success)',
        vimcmd_visual_symbol: '[❮](bold warning)',
        vimcmd_replace_symbol: '[❮](bold highlight)',
        vimcmd_replace_one_symbol: '[❮](bold highlight)',
    },
    directory: { style: 'bold primary', read_only_style: 'danger' },
    git_branch: { style: 'bold highlight' },
    git_commit: { style: 'bold success' },
    git_state: { style: 'bold warning' },
    git_status: { style: 'bold danger' },
    cmd_duration: { style: 'bold warning' },
    jobs: { style: 'bold primary' },
    status: { style: 'bold danger' },
    username: { style_user: 'bold warning', style_root: 'bold danger' },
    hostname: { style: 'bold success' },
} as const satisfies Record<string, Record<string, string>>;

/** Each role's ANSI colour name, or the reason a role has none. */
export function starshipPalette(color: StarshipColor): StarshipPalette {
    const failures: string[] = [];
    const entries = (Object.keys(STARSHIP_ROLES) as StarshipRole[]).map((role) => {
        const token = STARSHIP_ROLES[role];
        const slots = THEMES.map((theme) =>
            ANSI_SLOTS.find((slot) => color(theme, `ansi.${slot}`) === color(theme, token)),
        );
        const [slot] = slots;
        if (slot === undefined || slots.some((other) => other !== slot)) {
            const found = THEMES.map((theme, index) => `${theme} ${slots[index] ?? 'none'}`).join(', ');
            failures.push(`${token} must be the same ANSI colour 1 to 6 in every theme (${found})`);
            return [role, 'red'] as const;
        }
        return [role, ANSI_NAMES[slot]] as const;
    });
    if (failures.length > 0) throw new Error(`Starship: ${failures.join('; ')}`);
    return Object.fromEntries(entries) as Record<StarshipRole, AnsiName>;
}

/** TOML literal string. None of the config's values holds a quote or a line break. */
function literal(value: string): string {
    if (/['\n\r]/.test(value)) throw new Error(`Starship: ${JSON.stringify(value)} can't be a TOML literal string`);
    return `'${value}'`;
}

const table = (name: string, settings: Readonly<Record<string, string>>): string =>
    [`[${name}]`, ...Object.entries(settings).map(([key, value]) => `${key} = ${literal(value)}`)].join('\n');

/** The Starship config for a palette. */
export function starshipConfig(palette: StarshipPalette): string {
    const fixups = Object.entries(STARSHIP_FIXUPS).map(([module, role]) => table(module, { style: `bold ${role}` }));
    const sections = [
        [
            '# Kings DS for Starship. Generated from the kings-ds tokens: edit tokens/, not this file.',
            "# Colours are Kings roles, and each role is an ANSI name, so the prompt follows Ghostty's kings-dark and",
            "# kings-light. The layout is Starship's own: the details on one line, the prompt character on the next.",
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
            const themes = Object.fromEntries(THEMES.map((theme) => [theme, resolver.apply({ theme })]));
            const color: StarshipColor = (theme, id) => {
                const token = themes[theme]?.[id];
                if (token?.$type !== 'color') throw new Error(`${id}: missing, or not a colour`);
                if (token.$value.colorSpace !== 'oklch') throw new Error(`${id}: palette colours must be OKLCH`);
                if (token.$value.alpha < 1 || token.$extensions?.[ALPHA_EXTENSION] !== undefined) {
                    throw new Error(`${id}: Starship names an ANSI colour, which has no alpha`);
                }
                return toHex(oklch(token.$value.components));
            };
            outputFile('starship/kings.toml', starshipConfig(starshipPalette(color)));
        },
    };
}
