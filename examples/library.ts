// Make a theme for a tool Kings DS doesn't ship: here, the kitty terminal. To cover another tool, change the
// settings, the pairs and the line format.
//
// In a clone, run `pnpm install` once, then:
//
//     node examples/library.ts dark > ~/.config/kitty/dark-theme.auto.conf
//     node examples/library.ts light > ~/.config/kitty/light-theme.auto.conf
//
// kitty 0.38 and later switches between those two files with the OS.
import { TEXT_MINIMUM, THEMES, UI_MINIMUM, contrast, resolveTheme, type TokenName } from 'kings-ds';

/** Each kitty setting and the Kings role it takes. Name roles, not palette steps, so one map fits both themes. */
const settings = {
    background: 'terminal.background',
    foreground: 'terminal.foreground',
    cursor: 'terminal.cursor',
    cursor_text_color: 'terminal.cursor-text',
    selection_background: 'terminal.selection-background',
    selection_foreground: 'terminal.selection-foreground',
    url_color: 'link',
    active_border_color: 'focus',
    inactive_border_color: 'border',
    active_tab_background: 'primary',
    active_tab_foreground: 'on-primary',
    inactive_tab_background: 'bg-sunken',
    inactive_tab_foreground: 'text-muted',
    color0: 'ansi.0',
    color1: 'ansi.1',
    color2: 'ansi.2',
    color3: 'ansi.3',
    color4: 'ansi.4',
    color5: 'ansi.5',
    color6: 'ansi.6',
    color7: 'ansi.7',
    color8: 'ansi.8',
    color9: 'ansi.9',
    color10: 'ansi.10',
    color11: 'ansi.11',
    color12: 'ansi.12',
    color13: 'ansi.13',
    color14: 'ansi.14',
    color15: 'ansi.15',
} as const satisfies Record<string, TokenName>;
type Setting = keyof typeof settings;

/** What this tool draws on what, and the contrast it needs. */
const pairs: readonly (readonly [foreground: Setting, background: Setting, minimum: number])[] = [
    ['foreground', 'background', TEXT_MINIMUM],
    ['cursor_text_color', 'cursor', TEXT_MINIMUM],
    ['selection_foreground', 'selection_background', TEXT_MINIMUM],
    ['active_tab_foreground', 'active_tab_background', TEXT_MINIMUM],
    ['inactive_tab_foreground', 'inactive_tab_background', TEXT_MINIMUM],
    ['cursor', 'background', UI_MINIMUM],
    ['active_border_color', 'background', UI_MINIMUM],
];

const name = THEMES.find((theme) => theme === process.argv[2]);
if (name === undefined) throw new Error(`Name a theme: ${THEMES.join(' or ')}`);

const theme = resolveTheme(name);
const hex = (setting: Setting) => theme[settings[setting]].hex;

for (const [foreground, background, minimum] of pairs) {
    const ratio = contrast(hex(foreground), hex(background));
    if (ratio < minimum) {
        throw new Error(`${foreground} on ${background} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`);
    }
}

const lines = (Object.keys(settings) as Setting[]).map((setting) => `${setting} ${hex(setting)}`);
console.log([`# Kings DS ${name} for kitty.`, ...lines].join('\n'));
