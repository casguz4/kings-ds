// The GitHub UserCSS must set every Primer variable to what the library resolves, in both themes, and carry the
// metadata Stylus needs to install and update it. The file is committed under dist/, and CI fails if it is stale.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import packageJson from '../package.json' with { type: 'json' };
import {
    EMPHASIS_FILLS,
    GITHUB_FILE,
    GITHUB_VARIABLES,
    ROOT,
    THEME_OPTIONS,
    THEME_PLACEHOLDER,
    UPDATE_URL,
    githubUserCss,
    stylusContrastFailures,
    type StylusColor,
} from '../plugins/stylus.ts';
import { THEMES, resolveTheme, type ThemeName } from '../src/index.ts';

function colorOf(name: ThemeName): StylusColor {
    const theme = resolveTheme(name);
    return (token) => theme[token].hex;
}

const rendered = githubUserCss(packageJson.version, colorOf);
const file = readFileSync(new URL(`../dist/stylus/${GITHUB_FILE}`, import.meta.url), 'utf8');

/** The value of a UserCSS metadata key, e.g. "@version". */
const meta = (key: string): string | undefined => file.match(new RegExp(`^${key} +(.+)$`, 'm'))?.[1];

/** The light rule comes before the Theme media query, the dark rule inside it. */
const [lightPart = '', darkPart = ''] = file.split(`@media ${THEME_PLACEHOLDER} {`);
const parts: Record<ThemeName, string> = { light: lightPart, dark: darkPart };

/** Every `name: value !important;` declaration in part of the file. */
function declarations(part: string): [string, string][] {
    const matches = part.matchAll(/^ +(--[\w-]+|color-scheme): (\S+) !important;/gm);
    return [...matches].map(([, name = '', value = '']) => [name, value]);
}

describe('GitHub UserCSS', () => {
    it('is the file the build wrote', () => {
        expect(file).toBe(rendered);
    });

    it('carries the package version, so Stylus offers an update on each release', () => {
        expect(meta('@version')).toBe(packageJson.version);
    });

    it('updates from the file attached to the latest release', () => {
        expect(meta('@updateURL')).toBe(UPDATE_URL);
        expect(UPDATE_URL.endsWith(`/releases/latest/download/${GITHUB_FILE}`)).toBe(true);
        expect(GITHUB_FILE).toMatch(/\.user\.css$/);
    });

    it('has the release workflow attach the file it installs from', () => {
        const workflow = readFileSync(new URL('../.github/workflows/release.yml', import.meta.url), 'utf8');
        expect(workflow).toContain(`dist/stylus/${GITHUB_FILE}`);
    });

    it('offers System, Dark and Light, with System the default', () => {
        const select = meta('@var select theme "Theme"');
        expect(select).toBeDefined();
        expect(JSON.parse(select ?? '')).toEqual(THEME_OPTIONS);
        expect(Object.keys(THEME_OPTIONS).filter((label) => label.endsWith('*'))).toEqual(['System*']);
        expect(THEME_OPTIONS['System*']).toBe('(prefers-color-scheme: dark)');
    });

    it('puts the dark rule, and only the dark rule, behind the Theme setting', () => {
        expect(file.split(THEME_PLACEHOLDER)).toHaveLength(2);
        expect(lightPart).toContain(`  ${ROOT} {\n    color-scheme: light !important;`);
        expect(lightPart).not.toContain('color-scheme: dark !important');
        expect(darkPart.startsWith(`\n    ${ROOT} {\n      color-scheme: dark !important;`)).toBe(true);
        expect(darkPart.endsWith('\n    }\n  }\n}\n')).toBe(true);
    });

    it('paints the page root only, so sections GitHub fixes to one mode keep their own colours', () => {
        expect(file.match(/^ *\S.*\{$/gm)).toEqual([
            '@-moz-document domain("github.com") {',
            `  ${ROOT} {`,
            `  @media ${THEME_PLACEHOLDER} {`,
            `    ${ROOT} {`,
        ]);
    });

    it('checks on-primary on every emphasis fill it sets', () => {
        const fills = Object.entries(GITHUB_VARIABLES)
            .filter(([variable]) => /^--bgColor-(?:[a-z]+-)?emphasis$/.test(variable))
            .map(([, token]) => token);
        expect(fills.length).toBeGreaterThan(0);
        expect(EMPHASIS_FILLS).toEqual(expect.arrayContaining(fills));
    });

    it('applies on GitHub only', () => {
        expect(file).toMatch(/^@-moz-document domain\("github\.com"\) \{$/m);
    });
});

describe.each(THEMES)('%s GitHub colours', (name) => {
    const theme = resolveTheme(name);
    const color = colorOf(name);
    /** The theme with on-primary painted in the primary fill, which no contrast rule can pass. */
    const flat: StylusColor = (token) => color(token === 'on-primary' ? EMPHASIS_FILLS[0] : token);

    it('sets every Primer variable to the library hex', () => {
        expect(declarations(parts[name])).toEqual([
            ['color-scheme', name],
            ...Object.entries(GITHUB_VARIABLES).map(([variable, token]) => [variable, theme[token].hex]),
        ]);
    });

    it('keeps on-primary readable on every fill GitHub writes it on', () => {
        expect(stylusContrastFailures(color)).toEqual([]);
    });

    it('reports a fill that on-primary misses', () => {
        expect(stylusContrastFailures(flat)).toContainEqual(expect.stringMatching(/^on-primary on primary is 1\.00:1/));
    });
});
