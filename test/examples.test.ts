// The examples are written by hand, so a token edit can leave them behind. The Starship ones must paint the library
// hex in one shared layout, the web page must use only theme roles that kings.css has, the Tailwind one must use only classes that exist, and
// the library one must run.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, type Rolldown } from 'vite';
import { describe, expect, it } from 'vitest';
import { STARSHIP_BACKGROUND, STARSHIP_ROLES } from '../plugins/starship.ts';
import {
    TEXT_MINIMUM,
    THEMES,
    UI_MINIMUM,
    contrast,
    cssVariable,
    isPaletteStep,
    resolveTheme,
    type ThemeName,
    type TokenName,
} from '../src/index.ts';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** The generated configs' colour names, except that the examples use cyan for highlight, and two more names. */
const roles: Record<string, TokenName> = {
    ...STARSHIP_ROLES,
    highlight: 'info',
    foreground: 'text',
    muted: 'text-subtle',
};

const starship: Record<ThemeName, string> = {
    dark: read('examples/starship.toml'),
    light: read('examples/starship-light.toml'),
};

/** A Starship example's palette table, and the settings on either side of it. */
function parts(file: string): { palette: string; layout: string } {
    const start = file.indexOf('[palettes.kings]');
    const end = file.indexOf('\n[character]');
    if (start === -1 || end === -1) throw new Error('No [palettes.kings] table followed by [character]');
    return { palette: file.slice(start, end), layout: file.slice(file.indexOf('"$schema"'), start) + file.slice(end) };
}

describe.each(THEMES)('%s Starship example', (name) => {
    const theme = resolveTheme(name);
    const { palette, layout } = parts(starship[name]);

    it('sets each colour to the library hex', () => {
        const colors = [...palette.matchAll(/^(\w+) = '(#\w+)'/gm)].map(([, key = '', value = '']) => [key, value]);
        const expected = Object.entries(roles).map(([key, token]) => [key, theme[token].hex]);
        expect(Object.fromEntries(colors)).toEqual(Object.fromEntries(expected));
    });

    it('keeps every colour readable on the terminal background', () => {
        const ground = theme[STARSHIP_BACKGROUND].hex;
        for (const token of Object.values(roles)) {
            expect(contrast(theme[token].hex, ground), token).toBeGreaterThanOrEqual(TEXT_MINIMUM);
        }
    });

    it('writes no colour outside the palette', () => {
        expect(layout).not.toMatch(/#[\da-f]{3,8}\b/i);
    });
});

it('gives both Starship examples the same layout', () => {
    expect(parts(starship.light).layout).toBe(parts(starship.dark).layout);
});

describe('web example', () => {
    const page = read('examples/web/index.html');
    const style = page.slice(page.indexOf('<style>'), page.indexOf('</style>'));

    it('links the built CSS', () => {
        const href = /<link rel="stylesheet" href="([^"]+)"/.exec(page)?.[1] ?? '';
        const linked = new URL(href, new URL('../examples/web/index.html', import.meta.url));
        expect(linked.href).toBe(new URL('../dist/css/kings.css', import.meta.url).href);
    });

    it('uses only theme roles, never a palette step or an unknown variable', () => {
        const themeRoles = Object.keys(resolveTheme('dark')).filter((id) => !isPaletteStep(id));
        const known = new Set<string>(themeRoles.map(cssVariable));
        const used = [...style.matchAll(/var\((--[\w-]+)/g)].map(([, variable = '']) => variable);
        expect(used.length).toBeGreaterThan(0);
        expect(used.filter((variable) => !known.has(variable))).toEqual([]);
    });

    it.each(THEMES)('keeps the picked place visible on the river in %s', (name) => {
        const theme = resolveTheme(name);
        const tokens = Object.keys(theme) as TokenName[];
        /** The hex of the one role that a selector's property paints with. */
        const painted = (selector: string, property: string) => {
            const block = style.split(`${selector} {`)[1]?.split('}')[0] ?? '';
            const variable = new RegExp(`\\b${property}: [^;]*var\\((--[\\w-]+)\\)`).exec(block)?.[1];
            const token = tokens.find((id) => cssVariable(id) === variable);
            if (!token) throw new Error(`No role for ${property} in ${selector}`);
            return theme[token].hex;
        };
        const ring = painted('.place :checked ~ .dot', 'border');
        expect(contrast(ring, painted('.river svg', 'stroke'))).toBeGreaterThanOrEqual(UI_MINIMUM);
        expect(contrast(painted('.place :checked ~ .dot', 'background'), ring)).toBeGreaterThanOrEqual(UI_MINIMUM);
    });

    it('writes no colour of its own', () => {
        expect(style).not.toMatch(/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(/i);
    });
});

describe('Tailwind example', () => {
    const page = read('examples/tailwind/index.html');

    it('builds, and Tailwind has a rule for every class in it', async () => {
        const root = fileURLToPath(new URL('../examples/tailwind', import.meta.url));
        const { output } = (await build({
            root,
            logLevel: 'error',
            build: { write: false, minify: false, cssMinify: false },
        })) as Rolldown.RolldownOutput;
        const css = output.flatMap((file) =>
            file.type === 'asset' && file.fileName.endsWith('.css') ? [String(file.source)] : [],
        );
        const rules = css.join('\n').replaceAll('\\', '');
        const classes = new Set(
            [...page.matchAll(/class="([^"]+)"/g)].flatMap(([, names = '']) => names.trim().split(/\s+/)),
        );
        expect(classes.size).toBeGreaterThan(0);
        // A class with a Tailwind colour or a misspelt role has no rule, because the theme holds only Kings roles.
        const hasRule = (name: string) =>
            rules.split(`.${name}`).some((after, index) => index > 0 && !/^[\w-]/.test(after));
        expect([...classes].filter((name) => !hasRule(name))).toEqual([]);
    });

    it('gives both windows the same markup', () => {
        const [day, dusk] = [...page.matchAll(/<span data-theme="(?:light|dark)"[\s\S]*?<\/label>/g)].map(([markup]) =>
            markup
                .replace(/data-theme="\w+"/, '')
                .replace(/\bchecked\b/, '')
                .replaceAll(/Day|Dusk|\d+:00/g, '')
                .replaceAll(/\s+/g, ' '),
        );
        expect(day).toBeDefined();
        expect(dusk).toBe(day);
    });

    it('writes no colour of its own', () => {
        const styles = [read('examples/tailwind/app.css'), page.replaceAll(/href="#\w+"/g, '')].join('\n');
        expect(styles).not.toMatch(/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(/i);
    });
});

describe('library example', () => {
    const script = fileURLToPath(new URL('../examples/library.ts', import.meta.url));
    const run = (...args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

    it.each(THEMES)('writes the %s kitty theme in the library hex', (name) => {
        const theme = resolveTheme(name);
        const { status, stdout, stderr } = run(name);
        expect(status, stderr).toBe(0);
        const lines = stdout.trimEnd().split('\n');
        expect(lines[0]).toBe(`# Kings DS ${name} for kitty.`);
        expect(lines).toContain(`background ${theme['terminal.background'].hex}`);
        expect(lines).toContain(`color4 ${theme['ansi.4'].hex}`);
        for (const line of lines.slice(1)) expect(line).toMatch(/^\w+ #[\da-f]{6}$/);
    });

    it('stops when the theme is missing', () => {
        const { status, stderr } = run();
        expect(status).toBe(1);
        expect(stderr).toContain('Name a theme: dark or light');
    });
});
