// The Kings DS preview: ramps, both themes, a terminal, code and every contrast result.
// Colours come from the generated CSS variables; hex labels and ratios come from the library.
import '../dist/css/kings.css';
import './preview.css';
import {
    THEMES,
    checkTheme,
    resolveTheme,
    type ContrastResult,
    type Hex,
    type ResolvedTheme,
    type ThemeName,
    type TokenName,
} from '../src/index.ts';
import paletteSource from '../tokens/palette.json' with { type: 'json' };

/** A pixel sampled from the reference photo and the palette step it seeds. */
interface BirdSample {
    readonly part: string;
    readonly photo: Hex;
    readonly step: TokenName;
}

interface RoleGroup {
    readonly title: string;
    readonly names: readonly TokenName[];
}

type SyntaxRole = Extract<TokenName, `syntax.${string}`> extends `syntax.${infer Role}` ? Role : never;

const themes: Record<ThemeName, ResolvedTheme> = { dark: resolveTheme('dark'), light: resolveTheme('light') };
const checks: Record<ThemeName, readonly ContrastResult[]> = {
    dark: checkTheme(themes.dark, 'dark'),
    light: checkTheme(themes.light, 'light'),
};

const esc = (text: string): string =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cssVar = (name: string): string => `var(--kings-${name.replaceAll('.', '-')})`;
const title = (theme: ThemeName): string => (theme === 'dark' ? 'Dark' : 'Light');
const score = (theme: ThemeName): string =>
    `${checks[theme].filter((result) => result.pass).length}/${checks[theme].length}`;

// Palette ramps are the same in every theme, so read them from dark.
const palette = Object.values(themes.dark).filter((token) => /^[a-z]+\.\d+$/.test(token.name));
const familyOf = (name: string): string => name.slice(0, name.indexOf('.'));
const stepOf = (name: string): string => name.slice(name.indexOf('.') + 1);
const families = Object.keys(paletteSource).filter((key) => !key.startsWith('$'));

const ramps = families
    .map((family) => {
        const steps = palette
            .filter((token) => familyOf(token.name) === family)
            .toSorted((a, b) => Number(stepOf(a.name)) - Number(stepOf(b.name)));
        const cells = steps
            .map((token) => {
                const [l, c, h] = token.oklch;
                const ink = cssVar(l > 0.62 ? 'neutral.1000' : 'neutral.0');
                return `<div class="chip" style="background:${cssVar(token.name)};color:${ink}" title="${token.name} ${token.hex} oklch(${l} ${c.toFixed(3)} ${h})"><span>${stepOf(token.name)}</span><span class="hex">${token.hex.slice(1)}</span></div>`;
            })
            .join('');
        return `<div class="ramp"><div class="ramp-name">${family}</div><div class="chips" style="--n:${steps.length}">${cells}</div></div>`;
    })
    .join('');

const bird: readonly BirdSample[] = [
    { part: 'Head', photo: '#1942bf', step: 'cobalt.700' },
    { part: 'Breast', photo: '#f09f32', step: 'orange.400' },
    { part: 'Flank', photo: '#dc6479', step: 'pink.500' },
    { part: 'Throat', photo: '#fdf8d5', step: 'neutral.50' },
    { part: 'Wing', photo: '#7b6c7f', step: 'neutral.500' },
    { part: 'Bill', photo: '#332b27', step: 'neutral.850' },
];
const birdRow = bird
    .map(
        ({ part, photo, step }) =>
            `<figure class="bird"><div class="pair"><span style="background:${photo}" title="photo ${photo}"></span><span style="background:${cssVar(step)}" title="${step} ${themes.dark[step].hex}"></span></div><figcaption><b>${part}</b><span>photo ${photo}</span><span>→ ${step}</span></figcaption></figure>`,
    )
    .join('');

const roleGroups: readonly RoleGroup[] = [
    { title: 'Grounds', names: ['bg-sunken', 'bg', 'surface', 'surface-raised', 'border', 'border-strong'] },
    { title: 'Text', names: ['text', 'text-muted', 'text-subtle', 'text-disabled'] },
    {
        title: 'Brand',
        names: ['primary', 'primary-hover', 'primary-text', 'accent', 'accent-text', 'highlight', 'focus'],
    },
    { title: 'Status', names: ['success', 'warning', 'info', 'danger'] },
];

/** One ANSI-coloured span in the terminal mock. */
const a = (slot: number, text: string): string => `<span style="color:${cssVar(`ansi.${slot}`)}">${text}</span>`;
/** One syntax-coloured span in the code sample. */
const s = (role: SyntaxRole, text: string): string =>
    `<span style="color:${cssVar(`syntax.${role}`)}">${esc(text)}</span>`;
const prompt = `<span style="color:${cssVar('terminal.foreground')}">❯ </span>`;

const panel = (theme: ThemeName): string => {
    const tokens = themes[theme];
    const roles = roleGroups
        .map(
            ({ title: group, names }) =>
                `<div class="roles"><h4>${group}</h4>${names.map((name) => `<div class="role"><span class="sw" style="background:${cssVar(name)}"></span><code>${name}</code><span class="hexv">${tokens[name].hex}</span></div>`).join('')}</div>`,
        )
        .join('');
    const ansi = Array.from({ length: 16 }, (_, slot): string => {
        const token = tokens[`ansi.${slot}` as TokenName];
        return `<div class="ansi" title="${esc(token.description ?? '')} ${token.hex}"><span style="background:${cssVar(token.name)}"></span><small>${slot}</small></div>`;
    }).join('');
    const results = checks[theme];
    const passed = results.filter((result) => result.pass).length;
    return `<section class="panel" data-theme="${theme}" aria-label="${theme} theme">
  <header class="panel-head"><h3>${title(theme)}</h3><span class="pill">${passed}/${results.length} contrast checks pass</span></header>
  <div class="ui">
    <div class="buttons"><button class="btn primary" type="button">Primary</button><button class="btn accent" type="button">Accent</button><button class="btn outline" type="button">Outline</button><a href="#ramps" class="link">A link</a></div>
    <div class="callouts">
      <div class="callout success">✓ Build passed</div>
      <div class="callout warning">! 2 warnings</div>
      <div class="callout info">i New release</div>
      <div class="callout danger">× Deploy failed</div>
    </div>
  </div>
  <div class="term" role="img" aria-label="Ghostty terminal sample">
    <div class="term-bar"><i></i><i></i><i></i><span>ghostty</span></div>
<pre>${a(4, '~/kings-ds')} ${a(5, 'main')} ${a(8, '+2')}
${prompt}git status -s
${a(2, ' M')} tokens/palette.json
${a(1, ' D')} tokens/old.json
${a(3, '??')} preview/
${prompt}ls
${a(4, 'src')}  ${a(4, 'tokens')}  ${a(6, 'dist')}  README.md  ${a(2, 'build.sh')}
${prompt}pnpm test
${a(2, '✓')} dark  ${a(10, score('dark'))}   ${a(2, '✓')} light ${a(10, score('light'))}
${a(9, 'error')} ${a(8, 'none')}  ${a(11, 'warn')} ${a(8, 'none')}  ${a(13, 'magenta')} ${a(14, 'cyan')} ${a(12, 'blue')}
${prompt}<span class="sel">selected text</span> <span class="cursor">▌</span></pre>
  </div>
  <div class="ansi-grid">${ansi}</div>
  <div class="code" role="img" aria-label="Code sample">
<pre>${s('comment', '// Resolve a token, following aliases.')}
${s('keyword', 'export function')} ${s('function', 'resolve')}${s('punctuation', '(')}${s('parameter', 'name')}${s('punctuation', ':')} ${s('type', 'string')}${s('punctuation', ')')} ${s('punctuation', '{')}
  ${s('keyword', 'const')} ${s('variable', 'token')} ${s('operator', '=')} ${s('variable', 'tokens')}${s('punctuation', '[')}${s('variable', 'name')}${s('punctuation', '];')}
  ${s('keyword', 'if')} ${s('punctuation', '(!')}${s('variable', 'token')}${s('punctuation', ')')} ${s('keyword', 'throw new')} ${s('builtin', 'Error')}${s('punctuation', '(')}${s('string', '`unknown ${name}`')}${s('punctuation', ');')}
  ${s('keyword', 'return')} ${s('variable', 'token')}${s('punctuation', '.')}${s('property', 'alpha')} ${s('operator', '??')} ${s('number', '1')}${s('punctuation', ';')}
${s('punctuation', '}')}
${s('tag', '<Swatch')} ${s('attribute', 'step')}${s('operator', '=')}${s('string', '"700"')} ${s('tag', '/>')}</pre>
  </div>
  <div class="role-grid">${roles}</div>
</section>`;
};

const checkTable = (theme: ThemeName): string => {
    const rows = checks[theme]
        .map(
            (r) =>
                `<tr class="${r.pass ? '' : 'bad'}"><td><span class="mini" style="background:${r.backgroundHex};color:${r.foregroundHex}">Aa</span></td><td><code>${r.foreground}</code></td><td><code>${r.background}</code></td><td class="num">${r.ratio.toFixed(2)}</td><td class="num">${r.minimum}</td><td>${r.pass ? 'pass' : '<b>fail</b>'}</td></tr>`,
        )
        .join('');
    return `<details class="checks"><summary>${title(theme)}: every contrast check</summary><div class="scroll"><table><thead><tr><th></th><th>Foreground</th><th>Background</th><th>Ratio</th><th>Needs</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
};

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('preview/index.html is missing #app');
app.innerHTML = `
  <header>
    <h1>Kings DS palette</h1>
    <p class="lede">Every colour below comes from <code>tokens/palette.json</code> and the two theme files. Cobalt leads, orange accents, and the neutrals run from the wing's brown-violet to the throat's cream. Red, gold, green and cyan are derived to sit at the same lightness and chroma, and they carry the status colours.</p>
  </header>
  <section><h2>From the kingfisher</h2><div class="birds">${birdRow}</div></section>
  <section id="ramps"><h2>Hue ramps</h2><div class="ramps">${ramps}</div></section>
  <section><h2>Themes</h2><div class="themes">${THEMES.map(panel).join('')}</div></section>
  <section><h2>Contrast</h2>${THEMES.map(checkTable).join('')}</section>
  <p class="foot">Text needs 4.5:1. Borders, focus rings and the cursor need 3:1.</p>`;
