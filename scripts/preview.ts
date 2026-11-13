// tsx scripts/preview.ts — writes preview/index.html: ramps, both themes, a terminal, code and contrast results.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runChecks, type CheckResult } from './lib/checks.ts';
import { hexToOklch, type Hex } from './lib/color.ts';
import { getToken, loadTheme, root, THEMES, type LoadedTheme, type ThemeName } from './lib/tokens.ts';

/** A pixel sampled from the reference photo and the palette step it seeds. */
interface BirdSample {
    readonly part: string;
    readonly photo: Hex;
    readonly step: string;
}

interface RoleGroup {
    readonly title: string;
    readonly names: readonly string[];
}

/** Syntax roles defined under `syntax.*` in each theme file. */
type SyntaxRole =
    | 'keyword'
    | 'function'
    | 'type'
    | 'builtin'
    | 'string'
    | 'constant'
    | 'number'
    | 'comment'
    | 'operator'
    | 'punctuation'
    | 'variable'
    | 'parameter'
    | 'property'
    | 'tag'
    | 'attribute';

const themes: Record<ThemeName, LoadedTheme> = { dark: loadTheme('dark'), light: loadTheme('light') };
const checks: Record<ThemeName, readonly CheckResult[]> = {
    dark: runChecks(themes.dark.tokens),
    light: runChecks(themes.light.tokens),
};

const esc = (s: string): string =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cssName = (name: string): string => `--k-${name.replace(/\./g, '-')}`;
const title = (theme: ThemeName): string => (theme === 'dark' ? 'Dark' : 'Light');

const varsFor = (theme: ThemeName): string => {
    const { tokens, semanticNames } = themes[theme];
    return semanticNames.map((n) => `${cssName(n)}: ${getToken(tokens, n).hex};`).join(' ');
};

// Palette ramps (theme-independent; read from dark, which holds the same palette).
const { tokens: pal, paletteNames } = themes.dark;
const familyOf = (name: string): string => name.slice(0, name.indexOf('.'));
const stepOf = (name: string): string => name.slice(name.indexOf('.') + 1);
const families: readonly string[] = [...new Set(paletteNames.map(familyOf))];

const ramps: string = families
    .map((family) => {
        const steps = paletteNames.filter((n) => familyOf(n) === family);
        const cells = steps
            .map((n) => {
                const t = getToken(pal, n);
                const [L, C, H] = t.oklch;
                const ink: Hex = L > 0.62 ? '#120d14' : '#fefcef';
                return `<div class="chip" style="background:${t.hex};color:${ink}" title="${n} ${t.hex} oklch(${L} ${C.toFixed(3)} ${H})"><span>${stepOf(n)}</span><span class="hex">${t.hex.slice(1)}</span></div>`;
            })
            .join('');
        return `<div class="ramp"><div class="ramp-name">${family}</div><div class="chips" style="--n:${steps.length}">${cells}</div></div>`;
    })
    .join('\n');

// Bird samples taken from the reference photo, shown beside the palette step they seed.
const bird: readonly BirdSample[] = [
    { part: 'Head', photo: '#1942bf', step: 'cobalt.700' },
    { part: 'Breast', photo: '#f09f32', step: 'orange.400' },
    { part: 'Flank', photo: '#dc6479', step: 'pink.500' },
    { part: 'Throat', photo: '#fdf8d5', step: 'neutral.50' },
    { part: 'Wing', photo: '#7b6c7f', step: 'neutral.500' },
    { part: 'Bill', photo: '#332b27', step: 'neutral.850' },
];
const birdRow: string = bird
    .map(({ part, photo, step }) => {
        const [L, , H] = hexToOklch(photo);
        const seeded = getToken(pal, step).hex;
        return `<figure class="bird"><div class="pair"><span style="background:${photo}" title="photo ${photo}"></span><span style="background:${seeded}" title="${step} ${seeded}"></span></div><figcaption><b>${part}</b><span>photo ${photo} · L ${L.toFixed(2)} H ${Math.round(H)}°</span><span>→ ${step}</span></figcaption></figure>`;
    })
    .join('');

const roleGroups: readonly RoleGroup[] = [
    { title: 'Grounds', names: ['bg-sunken', 'bg', 'surface', 'surface-raised', 'border', 'border-strong'] },
    { title: 'Text', names: ['text', 'text-muted', 'text-subtle', 'text-disabled'] },
    { title: 'Brand', names: ['primary', 'primary-hover', 'primary-text', 'accent', 'accent-text', 'highlight', 'focus'] },
    { title: 'Status', names: ['success', 'warning', 'info', 'danger'] },
];

/** One ANSI-coloured span in the terminal mock. */
const a = (slot: number, text: string): string => `<span style="color:var(--k-ansi-${slot})">${text}</span>`;
/** One syntax-coloured span in the code sample. */
const s = (role: SyntaxRole, text: string): string => `<span style="color:var(--k-syntax-${role})">${esc(text)}</span>`;
const prompt = '<span style="color:var(--k-terminal-foreground)">❯ </span>';

const panel = (theme: ThemeName): string => {
    const { tokens } = themes[theme];
    const roles = roleGroups
        .map(
            ({ title: group, names }) =>
                `<div class="roles"><h4>${group}</h4>${names.map((n) => `<div class="role"><span class="sw" style="background:var(${cssName(n)})"></span><code>${n}</code><span class="hexv">${getToken(tokens, n).hex}</span></div>`).join('')}</div>`,
        )
        .join('');
    const ansi = Array.from({ length: 16 }, (_, i): string => {
        const t = getToken(tokens, `ansi.${i}`);
        return `<div class="ansi" title="${esc(t.description ?? '')} ${t.hex}"><span style="background:var(${cssName(`ansi.${i}`)})"></span><small>${i}</small></div>`;
    }).join('');
    const results = checks[theme];
    const pass = results.filter((r) => r.pass).length;
    return `<section class="panel" data-k="${theme}" aria-label="${theme} theme">
  <header class="panel-head"><h3>${title(theme)}</h3><span class="pill ok">${pass}/${results.length} contrast checks pass</span></header>
  <div class="ui">
    <div class="buttons"><button class="btn primary" type="button">Primary</button><button class="btn accent" type="button">Accent</button><button class="btn outline" type="button">Outline</button><a href="#ramps" class="link">A link</a></div>
    <div class="callouts">
      <div class="callout" style="background:var(--k-success-tint);color:var(--k-success)">✓ Build passed</div>
      <div class="callout" style="background:var(--k-warning-tint);color:var(--k-warning)">! 2 warnings</div>
      <div class="callout" style="background:var(--k-info-tint);color:var(--k-info)">i New release</div>
      <div class="callout" style="background:var(--k-danger-tint);color:var(--k-danger)">× Deploy failed</div>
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
${a(4, 'scripts')}  ${a(4, 'tokens')}  ${a(6, 'colors')}  README.md  ${a(2, 'build.sh')}
${prompt}npm run check
${a(2, '✓')} dark  ${a(10, '74/74')}   ${a(2, '✓')} light ${a(10, '74/74')}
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
                `<tr class="${r.pass ? '' : 'bad'}"><td><span class="mini" style="background:${r.bgHex};color:${r.fgHex}">Aa</span></td><td><code>${r.fg}</code></td><td><code>${r.bg}</code></td><td class="num">${r.ratio.toFixed(2)}</td><td class="num">${r.min}</td><td>${r.pass ? 'pass' : '<b>fail</b>'}</td></tr>`,
        )
        .join('');
    return `<details class="checks"><summary>${title(theme)}: every contrast check</summary><div class="scroll"><table><thead><tr><th></th><th>Foreground</th><th>Background</th><th>Ratio</th><th>Needs</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
};

const html = `<title>Kings DS palette</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap">
<style>
/* Generated by scripts/preview.ts from tokens/. Do not edit by hand.
   Layout: header and bird samples, the hue ramps, then the two themes side by side; each theme panel sets its own tokens. */
:root { ${varsFor('light')} --sans: "Inter", system-ui, sans-serif; --mono: "JetBrains Mono", ui-monospace, Menlo, monospace; color-scheme: light; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${varsFor('dark')} color-scheme: dark; } }
:root[data-theme="dark"] { ${varsFor('dark')} color-scheme: dark; }
.panel[data-k="dark"] { ${varsFor('dark')} color-scheme: dark; }
.panel[data-k="light"] { ${varsFor('light')} color-scheme: light; }
* { box-sizing: border-box; }
body { background: var(--k-bg); color: var(--k-text); font: 15px/1.55 var(--sans); }
.wrap { max-width: 1200px; margin: 0 auto; padding-block: 40px 64px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); display: grid; gap: 48px; }
h1, h2, h3, h4 { margin: 0; text-wrap: balance; }
h1 { font-size: clamp(30px, 5vw, 44px); letter-spacing: -0.02em; }
h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--k-text-muted); font-weight: 600; }
.lede { max-width: 62ch; color: var(--k-text-muted); margin: 10px 0 0; }
code, .hexv, .hex, pre { font-family: var(--mono); }
section > h2 { margin-bottom: 16px; }
.birds { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 16px; }
.bird { margin: 0; display: grid; gap: 8px; }
.pair { display: grid; grid-template-columns: 1fr 1fr; height: 56px; border-radius: 10px; overflow: hidden; border: 1px solid var(--k-border); }
.bird figcaption { display: grid; font-size: 12.5px; color: var(--k-text-muted); font-variant-numeric: tabular-nums; }
.bird figcaption b { color: var(--k-text); font-size: 14px; }
.ramps { display: grid; gap: 10px; }
.ramp { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 12px; align-items: center; }
.ramp-name { font-weight: 600; font-size: 13.5px; }
.chips { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 3px; }
.chip { height: 52px; border-radius: 6px; padding: 6px; display: flex; flex-direction: column; justify-content: space-between; font-size: 11px; font-weight: 600; min-width: 0; overflow: hidden; }
.chip .hex { font-weight: 400; font-size: 10px; opacity: .85; }
.themes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 520px), 1fr)); gap: 20px; }
.panel { background: var(--k-bg); color: var(--k-text); border: 1px solid var(--k-border); border-radius: 14px; padding: 20px; display: grid; gap: 18px; min-width: 0; }
.panel-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.pill { font-size: 12px; padding: 3px 10px; border-radius: 99px; background: var(--k-success-tint); color: var(--k-success); font-weight: 600; }
.ui { display: grid; gap: 12px; }
.buttons { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.btn { font: 600 14px var(--sans); border-radius: 8px; padding: 9px 16px; border: 1px solid transparent; cursor: pointer; }
.btn:focus-visible, .link:focus-visible { outline: 2px solid var(--k-focus); outline-offset: 2px; }
.btn.primary { background: var(--k-primary); color: var(--k-on-primary); }
.btn.primary:hover { background: var(--k-primary-hover); }
.btn.accent { background: var(--k-accent); color: var(--k-on-accent); }
.btn.outline { background: var(--k-surface); color: var(--k-text); border-color: var(--k-border-strong); }
.link { color: var(--k-link); font-weight: 500; }
.callouts { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; }
.callout { border-radius: 8px; padding: 8px 10px; font-size: 13px; font-weight: 600; }
.term, .code { background: var(--k-bg-sunken); border: 1px solid var(--k-border); border-radius: 10px; overflow: hidden; min-width: 0; }
.term { background: var(--k-terminal-background); }
.term-bar { display: flex; gap: 6px; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--k-border); font: 12px var(--mono); color: var(--k-text-subtle); }
.term-bar i { width: 10px; height: 10px; border-radius: 50%; background: var(--k-border-strong); }
.term-bar span { margin-left: 6px; }
pre { margin: 0; padding: 14px 16px; font-size: 13px; line-height: 1.6; overflow-x: auto; color: var(--k-terminal-foreground); }
.code pre { color: var(--k-text); }
.cursor { color: var(--k-terminal-cursor); }
.sel { background: var(--k-terminal-selection-background); color: var(--k-terminal-selection-foreground); }
.ansi-grid { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px; }
.ansi { display: grid; gap: 2px; text-align: center; }
.ansi span { height: 28px; border-radius: 6px; border: 1px solid var(--k-border); }
.ansi small { font: 11px var(--mono); color: var(--k-text-muted); }
.role-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.roles { display: grid; gap: 6px; align-content: start; }
.roles h4 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--k-text-muted); }
.role { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; gap: 8px; align-items: center; font-size: 13px; }
.role .sw { width: 22px; height: 22px; border-radius: 6px; border: 1px solid var(--k-border); }
.role code { overflow: hidden; text-overflow: ellipsis; }
.hexv { color: var(--k-text-muted); font-size: 12px; }
.checks { border: 1px solid var(--k-border); border-radius: 10px; padding: 12px 16px; background: var(--k-surface); }
.checks + .checks { margin-top: 12px; }
.checks summary { cursor: pointer; font-weight: 600; }
.scroll { overflow-x: auto; margin-top: 12px; }
table { border-collapse: collapse; width: 100%; font-size: 13px; }
th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid var(--k-border); white-space: nowrap; }
th { color: var(--k-text-muted); font-weight: 600; }
.num { font-variant-numeric: tabular-nums; text-align: right; }
tr.bad td { color: var(--k-danger); }
.mini { display: inline-block; padding: 1px 6px; border-radius: 4px; font-weight: 600; }
.foot { color: var(--k-text-muted); font-size: 13px; }
@media (max-width: 520px) { .ramp { grid-template-columns: 1fr; gap: 4px; } .chip .hex { display: none; } .chip { height: 40px; } }
</style>
<main class="wrap">
  <header>
    <h1>Kings DS palette</h1>
    <p class="lede">Every colour below comes from <code>tokens/palette.json</code> and the two theme files. Cobalt leads, orange accents, and the neutrals run from the wing's brown-violet to the throat's cream. Red, gold, green and cyan are derived to sit at the same lightness and chroma, and they carry the status colours.</p>
  </header>
  <section><h2>From the kingfisher</h2><div class="birds">${birdRow}</div></section>
  <section id="ramps"><h2>Hue ramps</h2><div class="ramps">${ramps}</div></section>
  <section><h2>Themes</h2><div class="themes">${THEMES.map(panel).join('\n')}</div></section>
  <section><h2>Contrast</h2>${THEMES.map(checkTable).join('')}</section>
  <p class="foot">Generated by <code>npm run preview</code>. Text needs 4.5:1, borders, focus rings and the cursor need 3:1.</p>
</main>
`;
writeFileSync(resolve(root, 'preview/index.html'), html);
console.log('wrote preview/index.html');
