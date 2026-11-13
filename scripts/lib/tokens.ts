// Load the DTCG token files, resolve {aliases}, and return flat, ready-to-use colours.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gamutMap, oklchToHex, type Hex, type Oklch } from './color.ts';

export const root: string = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export const THEMES = ['dark', 'light'] as const;
export type ThemeName = (typeof THEMES)[number];

/** `$extensions` key that sets a role's opacity (tints, the selection wash). */
const ALPHA = 'dev.kings.alpha';

/** A DTCG colour literal. Only OKLCH is accepted in this repo. */
export interface ColorLiteral {
    readonly colorSpace: string;
    readonly components: readonly [number, number, number];
}

/** A DTCG alias such as "{cobalt.500}". */
export type AliasValue = `{${string}}`;

export interface TokenExtensions {
    readonly [ALPHA]?: number;
}

/** A DTCG token as written in the JSON files. */
export interface RawToken {
    readonly $value: ColorLiteral | AliasValue;
    readonly $type?: string;
    readonly $description?: string;
    readonly $extensions?: TokenExtensions;
}

/** A DTCG group: `$`-prefixed metadata plus nested tokens and groups. */
export interface TokenGroup {
    readonly $type?: string;
    readonly $description?: string;
    readonly [name: string]: RawToken | TokenGroup | string | undefined;
}

/** A token after alias resolution and conversion to sRGB. */
export interface ResolvedToken {
    readonly oklch: Oklch;
    readonly alpha: number;
    /** "#rrggbb", or "#rrggbbaa" when alpha < 1. */
    readonly hex: Hex;
    /** The token this one points at, or null for a palette literal. */
    readonly alias: string | null;
    readonly description: string | undefined;
}

export type ResolvedTokens = Readonly<Record<string, ResolvedToken>>;

export interface LoadedTheme {
    readonly tokens: ResolvedTokens;
    /** Dotted names from the theme file, in file order. */
    readonly semanticNames: readonly string[];
    /** Dotted names from palette.json, in file order. */
    readonly paletteNames: readonly string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isAlias = (v: unknown): v is AliasValue => typeof v === 'string' && /^\{[^}]+\}$/.test(v);
const isLiteral = (v: unknown): v is ColorLiteral =>
    isRecord(v) &&
    typeof v['colorSpace'] === 'string' &&
    Array.isArray(v['components']) &&
    v['components'].length === 3 &&
    v['components'].every((c) => typeof c === 'number');
const isToken = (v: unknown): v is RawToken => isRecord(v) && (isAlias(v['$value']) || isLiteral(v['$value']));

function readGroup(path: string): TokenGroup {
    const data: unknown = JSON.parse(readFileSync(resolve(root, path), 'utf8'));
    if (!isRecord(data)) throw new Error(`${path}: expected a token group at the top level`);
    return data as TokenGroup;
}

/** Flatten nested groups to { 'a.b.c': token }, inheriting $type from groups. */
function flatten(
    node: TokenGroup,
    path: readonly string[] = [],
    inherited?: string,
    out: Map<string, RawToken> = new Map(),
): Map<string, RawToken> {
    const groupType = node.$type ?? inherited;
    for (const [key, child] of Object.entries(node)) {
        if (key.startsWith('$') || !isRecord(child)) continue;
        const here = [...path, key];
        const name = here.join('.');
        if ('$value' in child) {
            if (!isToken(child)) throw new Error(`${name}: $value must be an {alias} or an OKLCH literal`);
            const type = child.$type ?? groupType;
            out.set(name, type === undefined ? child : { ...child, $type: type });
        } else flatten(child as TokenGroup, here, groupType, out);
    }
    return out;
}

/**
 * Resolve one theme: every palette and theme token, keyed by dotted name.
 * Throws on a missing or circular alias, or a non-OKLCH literal.
 */
export function loadTheme(theme: ThemeName): LoadedTheme {
    const palette = flatten(readGroup('tokens/palette.json'));
    const semantic = flatten(readGroup(`tokens/themes/${theme}.json`));
    const all = new Map<string, RawToken>([...palette, ...semantic]);
    const done = new Map<string, ResolvedToken>();

    const resolveToken = (name: string, seen: readonly string[] = []): ResolvedToken => {
        const cached = done.get(name);
        if (cached) return cached;
        const token = all.get(name);
        if (!token) {
            const from = seen.at(-1);
            throw new Error(`${theme}: unknown token {${name}}${from === undefined ? '' : ` (from ${from})`}`);
        }
        if (seen.includes(name)) throw new Error(`${theme}: circular alias ${[...seen, name].join(' -> ')}`);

        const value = token.$value;
        let oklch: Oklch;
        let baseAlpha = 1;
        let alias: string | null = null;
        if (isAlias(value)) {
            alias = value.slice(1, -1);
            const target = resolveToken(alias, [...seen, name]);
            oklch = target.oklch;
            baseAlpha = target.alpha;
        } else {
            if (value.colorSpace !== 'oklch') throw new Error(`${name}: only oklch literals are supported`);
            oklch = gamutMap(value.components);
        }

        const alpha = token.$extensions?.[ALPHA] ?? baseAlpha;
        const resolved: ResolvedToken = {
            oklch,
            alpha,
            hex: oklchToHex(oklch, alpha),
            alias,
            description: token.$description,
        };
        done.set(name, resolved);
        return resolved;
    };

    for (const name of all.keys()) resolveToken(name);
    return {
        tokens: Object.fromEntries(done),
        semanticNames: [...semantic.keys()],
        paletteNames: [...palette.keys()],
    };
}

/** Look up a resolved token by name, throwing if the theme does not define it. */
export function getToken(tokens: ResolvedTokens, name: string): ResolvedToken {
    const token = tokens[name];
    if (!token) throw new Error(`unknown token: ${name}`);
    return token;
}
