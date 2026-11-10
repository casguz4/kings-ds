// Load the DTCG token files, resolve {aliases}, and return flat, ready-to-use colours.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { oklchToHex, gamutMap } from './color.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const THEMES = ['dark', 'light'];
const ALPHA = 'dev.kings.alpha';

const readJson = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));

/** Flatten nested DTCG groups to { 'a.b.c': token }, inheriting $type from groups. */
function flatten(node, path = [], type, out = {}) {
    const groupType = node.$type ?? type;
    for (const [key, child] of Object.entries(node)) {
        if (key.startsWith('$') || typeof child !== 'object') continue;
        const p = [...path, key];
        if ('$value' in child) out[p.join('.')] = { ...child, $type: child.$type ?? groupType };
        else flatten(child, p, groupType, out);
    }
    return out;
}

const aliasOf = (v) => (typeof v === 'string' && /^\{[^}]+\}$/.test(v) ? v.slice(1, -1) : null);

/**
 * Resolve one theme. Returns { name: { hex, oklch, alpha, alias, description } }
 * for every palette and theme token. Throws on a missing or circular alias.
 */
export function loadTheme(theme) {
    const palette = flatten(readJson('tokens/palette.json'));
    const semantic = flatten(readJson(`tokens/themes/${theme}.json`));
    const all = { ...palette, ...semantic };
    const done = {};

    const resolveToken = (name, seen = []) => {
        if (done[name]) return done[name];
        const token = all[name];
        if (!token) throw new Error(`${theme}: unknown token {${name}}${seen.length ? ` (from ${seen.at(-1)})` : ''}`);
        if (seen.includes(name)) throw new Error(`${theme}: circular alias ${[...seen, name].join(' -> ')}`);
        const target = aliasOf(token.$value);
        let base;
        if (target) base = resolveToken(target, [...seen, name]);
        else {
            const { colorSpace, components } = token.$value;
            if (colorSpace !== 'oklch') throw new Error(`${name}: only oklch literals are supported`);
            const lch = gamutMap(components);
            base = { oklch: lch, alpha: 1 };
        }
        const alpha = token.$extensions?.[ALPHA] ?? base.alpha;
        done[name] = {
            oklch: base.oklch,
            alpha,
            hex: oklchToHex(base.oklch, alpha),
            alias: target,
            description: token.$description,
        };
        return done[name];
    };

    for (const name of Object.keys(all)) resolveToken(name);
    return { tokens: done, semanticNames: Object.keys(semantic), paletteNames: Object.keys(palette) };
}
