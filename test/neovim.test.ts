// The Neovim colorscheme must paint what the library resolves, group by group. The Lua files are committed, so any
// change shows up in review, and CI fails if they are stale. The headless tests load the files in a real Neovim.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
    NEOVIM_FLAGS,
    NEOVIM_GROUPS,
    NEOVIM_ROLES,
    NEOVIM_TERMINAL,
    groupRoles,
    luaKey,
    luaString,
    neovimContrastFailures,
    neovimFiles,
    neovimPalette,
    type NeovimPalette,
} from '../plugins/neovim.ts';
import { THEMES, composite, isPaletteStep, resolveTheme, type ThemeName } from '../src/index.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const palettes = Object.fromEntries(
    THEMES.map((name): [ThemeName, NeovimPalette] => {
        const theme = resolveTheme(name);
        return [name, neovimPalette((role) => theme[role].hex)];
    }),
) as Record<ThemeName, NeovimPalette>;

describe('Neovim files', () => {
    it.each(Object.entries(neovimFiles(palettes)))('%s is the file the build wrote', (path, rendered) => {
        expect(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')).toBe(rendered);
    });

    it('resolves every group colour to a theme role', () => {
        const roles = new Set(Object.keys(resolveTheme('dark')));
        const used = Object.values(NEOVIM_GROUPS).flatMap(groupRoles);
        expect(used.filter((role) => !roles.has(role) || isPaletteStep(role))).toEqual([]);
    });

    it('links only to groups it defines', () => {
        const links = Object.values(NEOVIM_GROUPS).flatMap((group) => ('link' in group ? [group.link] : []));
        expect(links.filter((link) => !(link in NEOVIM_GROUPS))).toEqual([]);
    });

    it('covers core UI, Treesitter, LSP, diagnostics and the kickstart plugins', () => {
        const names = Object.keys(NEOVIM_GROUPS);
        for (const prefix of [
            'Normal',
            '@variable',
            '@lsp.type.',
            'DiagnosticUnderline',
            'GitSigns',
            'WhichKey',
            'FzfLua',
            'BlinkCmp',
            'MiniStatusline',
            'NeoTree',
            'Ibl',
            'Dashboard',
            'DapUI',
            'Lazy',
            'Mason',
            'ConflictMarker',
        ]) {
            expect(
                names.some((name) => name.startsWith(prefix)),
                prefix,
            ).toBe(true);
        }
    });
});

describe.each(THEMES)('%s Neovim palette', (name) => {
    const theme = resolveTheme(name);
    const palette = palettes[name];

    it('paints each role as the library resolves it, flattened onto bg', () => {
        for (const role of NEOVIM_ROLES) expect(palette[role], role).toBe(composite(theme[role].hex, theme.bg.hex));
    });

    it('is opaque everywhere', () => {
        expect(Object.values(palette).filter((hex) => !/^#[0-9a-f]{6}$/.test(hex))).toEqual([]);
    });

    it('passes every group contrast minimum', () => {
        expect(neovimContrastFailures(palette)).toEqual([]);
    });

    it('reports a group whose text misses its minimum', () => {
        const flat = { ...palette, text: palette.bg };
        expect(neovimContrastFailures(flat)).toContainEqual(
            expect.stringMatching(/^Normal: text on bg is 1\.00:1, needs 4\.5:1$/),
        );
    });

    it('reports buffer text that a background-only group makes unreadable', () => {
        const flat = { ...palette, 'success-tint': palette['syntax.comment'] };
        expect(neovimContrastFailures(flat)).toContainEqual(
            expect.stringMatching(/^DiffAdd: syntax\.comment on success-tint is 1\.00:1, needs 4\.5:1$/),
        );
    });

    it('reports a group that sets no background when the selection hides it', () => {
        const flat = { ...palette, selection: palette['syntax.keyword'] };
        expect(neovimContrastFailures(flat)).toContainEqual(
            expect.stringMatching(/^Statement: syntax\.keyword on selection is 1\.00:1, needs 4\.5:1$/),
        );
    });

    it('keeps the search match the cursor lands on off the cursor colour', () => {
        const cursor = composite(theme['terminal.cursor'].hex, theme.bg.hex);
        for (const groupName of ['CurSearch', 'Substitute']) {
            const group = NEOVIM_GROUPS[groupName];
            if (group === undefined || 'link' in group || group.bg === undefined)
                throw new Error(`${groupName}: no bg`);
            expect(palette[group.bg], groupName).not.toBe(cursor);
        }
    });
});

describe('Lua writer', () => {
    it('brackets keys that are Lua keywords or not plain names', () => {
        expect(luaKey('Normal')).toBe('Normal');
        expect(luaKey('end')).toBe("['end']");
        expect(luaKey('@lsp.type.class')).toBe("['@lsp.type.class']");
    });

    it('escapes quotes, backslashes and line breaks in strings', () => {
        expect(luaString("it's a \\ path\n")).toBe("'it\\'s a \\\\ path\\n'");
    });
});

/** Neovim on PATH. CI installs it; elsewhere the headless tests skip when it is missing. */
const nvim = spawnSync('nvim', ['--version'], { encoding: 'utf8' }).status === 0;

it.runIf(process.env['CI'] !== undefined)('has Neovim on PATH in CI', () => {
    expect(nvim).toBe(true);
});

interface Dump {
    colors_name: string;
    errmsg: string;
    groups: Record<string, Record<string, unknown>>;
    terminal: string[];
}

/** Lua that puts the repository (KINGS_ROOT) first on 'runtimepath', whatever characters its path holds. */
const PREPEND_ROOT = String.raw`vim.o.runtimepath = vim.env.KINGS_ROOT:gsub(',', '\\,') .. ',' .. vim.o.runtimepath`;

/** Load the colorscheme headless, starting in `first` and switching 'background' to `background`. */
function load(first: ThemeName, background: ThemeName, transparent: boolean): Dump {
    const run = spawnSync(
        'nvim',
        // Prepend through Lua, not `set rtp^=`: an Ex command ends the path at a space. Commas separate 'runtimepath'
        // entries, so one inside the path is escaped.
        ['--headless', '--clean', '--cmd', `lua ${PREPEND_ROOT}`, '-l', 'test/neovim/dump.lua'],
        {
            cwd: root,
            encoding: 'utf8',
            env: {
                ...process.env,
                KINGS_ROOT: root,
                KINGS_TEST: JSON.stringify({ first, background, transparent }),
            },
            timeout: 20_000,
        },
    );
    if (run.status !== 0) throw new Error(`nvim exited ${run.status}: ${run.stderr}`);
    return JSON.parse(run.stdout) as Dump;
}

/** What Neovim should report for one group: a link, or colours as 24-bit integers plus flags. */
function expected(name: string, palette: NeovimPalette, transparent: boolean): Record<string, unknown> {
    const group = NEOVIM_GROUPS[name];
    if (group === undefined) throw new Error(`${name}: not a Kings group`);
    if ('link' in group) return { link: group.link };
    const hl: Record<string, unknown> = {};
    for (const key of ['fg', 'bg', 'sp'] as const) {
        const role = group[key];
        if (role === undefined || (transparent && key === 'bg' && role === 'bg')) continue;
        hl[key] = Number.parseInt(palette[role].slice(1), 16);
    }
    for (const flag of NEOVIM_FLAGS) if (group[flag]) hl[flag] = true;
    return hl;
}

describe.runIf(nvim).each(THEMES)('%s in headless Neovim', (name) => {
    const other = name === 'dark' ? 'light' : 'dark';
    const palette = palettes[name];

    it.each([
        ['loaded directly', name, false],
        [`repainted after 'background' changes from ${other}`, other, false],
        ['transparent', name, true],
    ] as const)('sets every group when %s', (_, first, transparent) => {
        const dump = load(first, name, transparent);
        expect(dump.colors_name).toBe('kings');
        expect(dump.errmsg).toBe('');
        expect(Object.keys(dump.groups).toSorted()).toEqual(Object.keys(NEOVIM_GROUPS).toSorted());
        for (const group of Object.keys(NEOVIM_GROUPS)) {
            expect(dump.groups[group], group).toEqual(expected(group, palette, transparent));
        }
        expect(dump.terminal).toEqual(NEOVIM_TERMINAL.map((role) => palette[role]));
    });
});
