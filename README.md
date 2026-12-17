# Kings DS

One set of design tokens for the terminal (Ghostty), the editor (Neovim) and the web (CSS). The palette comes from a kingfisher: cobalt leads, orange accents, and the neutrals run from the wing's brown-violet to the throat's cream.

## Use it

Nothing is published to a registry. Install from GitHub:

```sh
pnpm add github:casguz4/kings-ds
```

```css
@import 'kings-ds/kings.css';

body {
    background: var(--kings-bg);
    color: var(--kings-text);
}
```

The CSS is dark by default and follows the OS when it asks for light. Force either with `data-theme="dark"` or `data-theme="light"` on any element.

Every colour is plain sRGB: the CSS paints the same hex as the library, the contrast tests and the terminal and editor themes, on every screen.

```ts
import { resolveTheme, checkTheme } from 'kings-ds';

const dark = resolveTheme('dark');
dark['terminal.cursor'].hex; // "#f58e02"
checkTheme(dark, 'dark').every((result) => result.pass); // true
```

### Ghostty

Copy `dist/ghostty/kings-dark` and `dist/ghostty/kings-light` into `~/.config/ghostty/themes/`, then set the theme in your Ghostty config. Ghostty switches between the two as the OS goes light or dark.

```ini
theme = light:kings-light,dark:kings-dark
```

## Layout

| Path                                    | What it is                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `tokens/palette.json`                   | Hue ramps in OKLCH. The only file with literal colours.                                                       |
| `tokens/themes/dark.json`, `light.json` | Semantic roles, ANSI 0-15, terminal chrome and syntax roles. Every value aliases the palette or another role. |
| `tokens/kings.resolver.json`            | [DTCG resolver](https://www.designtokens.org/tr/2025.10/resolver/): the palette set plus a `theme` modifier.  |
| `terrazzo.config.ts`                    | [Terrazzo](https://terrazzo.app) build: CSS variables, typed token data and the Ghostty themes.               |
| `plugins/ghostty.ts`                    | Terrazzo plugin that writes the Ghostty themes and stops the build if a terminal colour misses its contrast.  |
| `src/`                                  | The library: resolved themes and the contrast rules. Colour maths is [culori](https://culorijs.org).          |
| `test/`                                 | Vitest. Every contrast rule is a test case in both themes.                                                    |
| `preview/`                              | Vite page with ramps, both themes, a terminal and code sample, and every contrast result.                     |
| `dist/`, `src/generated`                | Build outputs, Ghostty themes included. Committed so the repo installs without a build; CI fails if stale.    |

Tokens use the [W3C Design Tokens format](https://www.designtokens.org/tr/2025.10/format/). A translucent role (a tint or the selection wash) sets its opacity with `$extensions["dev.kings.alpha"]`.

## Develop

Node 22.18+, 24.11+ or 26+ (what tsdown and Vitest support) and pnpm.

```sh
pnpm install
pnpm build           # Terrazzo, then tsdown
pnpm dev             # preview page with hot reload
pnpm check           # oxlint, oxfmt, tsc and vitest
pnpm build:preview   # one self-contained dist/preview/index.html
```

After editing a token, run `pnpm build` and commit the regenerated files.

Text roles need 4.5:1 on every ground, and borders, focus rings and the cursor need 3:1. In the terminal, orange appears only as the cursor.

## Roadmap

1. Palette and preview (done)
2. Build core, CSS output, CI check (done)
3. Ghostty themes (this release)
4. Neovim colorscheme
5. v0.1.0
