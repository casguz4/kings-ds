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

### Neovim

The repository is also a Neovim plugin: `colors/kings.lua` and `lua/kings/`. With lazy.nvim, as in kickstart.nvim:

```lua
{
  'casguz4/kings-ds',
  priority = 1000, -- load before every other plugin
  config = function()
    require('kings').setup { transparent = false }
    vim.cmd.colorscheme 'kings'
  end,
},
```

It follows `'background'`. Neovim 0.10 and later set that from the terminal at startup, and `:set background=light` repaints the theme light. `transparent = true` leaves the editor background unset, so the terminal's shows through.

The highlight groups cover the editor UI, Treesitter, LSP semantic tokens and diagnostics, plus gitsigns, which-key, fzf-lua, blink.cmp, mini.statusline, neo-tree, indent-blankline, dashboard, nvim-dap-ui, lazy.nvim, mason and git conflict markers. bufferline and todo-comments take their colours from those groups. Every group names theme roles, never a hex, so a token edit reaches Neovim on the next build.

## Layout

| Path                                    | What it is                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `tokens/palette.json`                   | Hue ramps in OKLCH. The only file with literal colours.                                                       |
| `tokens/themes/dark.json`, `light.json` | Semantic roles, ANSI 0-15, terminal chrome and syntax roles. Every value aliases the palette or another role. |
| `tokens/kings.resolver.json`            | [DTCG resolver](https://www.designtokens.org/tr/2025.10/resolver/): the palette set plus a `theme` modifier.  |
| `terrazzo.config.ts`                    | [Terrazzo](https://terrazzo.app) build: CSS variables, typed token data, the Ghostty themes and Neovim.       |
| `plugins/ghostty.ts`                    | Terrazzo plugin that writes the Ghostty themes and stops the build if a terminal colour misses its contrast.  |
| `plugins/neovim.ts`                     | Terrazzo plugin that writes the Neovim colorscheme: every highlight group as theme roles, contrast-checked.   |
| `colors/`, `lua/kings/`                 | The Neovim colorscheme, generated. Committed at the root, where lazy.nvim and Neovim look for it.             |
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

The Neovim tests load the colorscheme in headless Neovim when `nvim` is on your PATH; CI always runs them. Lua is formatted with [StyLua](https://github.com/JohnnyMorganz/StyLua) 2.3.1: `stylua --check .`.

Text roles need 4.5:1 on every ground, and borders, focus rings and the cursor need 3:1. In the terminal, orange appears only as the cursor.

## Roadmap

1. Palette and preview (done)
2. Build core, CSS output, CI check (done)
3. Ghostty themes (done)
4. Neovim colorscheme (this release)
5. v0.1.0
