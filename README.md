# Kings DS

One set of design tokens for the terminal (Ghostty), the editor (Neovim), the web (CSS and Tailwind) and GitHub in your browser (Stylus). The palette comes from a kingfisher: cobalt leads, orange accents, and the neutrals run from the wing's brown-violet to the throat's cream.

## Use it

Nothing is published to a registry. Each release is a git tag, and every install below pins the current one, `v0.3.0`. To move to a later release, change the tag in each place. The repository is public, so no install needs GitHub access.

### CSS and the library

```sh
pnpm add github:casguz4/kings-ds#v0.3.0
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

### Tailwind CSS

Needs Tailwind CSS 4 and the Kings release that added this theme (next release). Install the package as above, then import the theme after Tailwind. It brings `kings.css` with it, so don't import that too.

```css
@import 'tailwindcss';
@import 'kings-ds/tailwind.css';
```

Every role is a colour utility, and none says its prefix twice:

| Role                                            | Utility                                                                          |
| ----------------------------------------------- | -------------------------------------------------------------------------------- |
| `text-muted`, `bg-sunken`, `border-strong`      | The same name, with that prefix only: `text-muted`, `bg-sunken`, `border-strong` |
| `text`, `bg`, `border`                          | `text-default`, `bg-default`, `border-default`                                   |
| `primary-text`, `accent-text`                   | `text-primary`, `text-accent`                                                    |
| Any other, such as `surface` or `syntax.string` | Any prefix and the role: `bg-surface`, `text-syntax-string`, `outline-focus`     |

`text-primary` and `text-accent` are the versions made for text, at 4.5:1 or more on every ground; `bg-primary` and `bg-accent` are the fills. An opacity works on any of them, as in `bg-primary/50`. For an icon, use `fill-current` or `stroke-current` with a text utility. To use a role with another prefix, name its variable: `ring-(--kings-border)`.

```html
<button class="bg-primary text-on-primary hover:bg-primary-hover">Save</button>
```

- **Themes**: the roles switch between dark and light by themselves, with the OS or `data-theme`, so colours don't need `dark:`. For anything else, `dark:` and `not-dark:` follow the same rules as the CSS, with two limits:
    - Put them before a pseudo-element: `dark:before:hidden` works, and `before:dark:hidden` does nothing.
    - In a dark part inside a light part inside a dark one, the roles are dark but `dark:` is off and `not-dark:` is on.
- **Tailwind's colours**: the theme removes them, so `bg-red-500` and `text-white` do nothing and every colour comes from Kings. To keep them, as when you add Kings to an existing project, swap the two imports.
- **Palette steps**: these aren't utilities, because a step such as `cobalt.500` doesn't change with the theme. `bg-(--kings-cobalt-500)` reaches one if you need it.

### Ghostty

Copy the two theme files from the release into Ghostty's themes folder:

```sh
git clone --depth 1 --branch v0.3.0 https://github.com/casguz4/kings-ds.git
mkdir -p ~/.config/ghostty/themes
cp kings-ds/dist/ghostty/kings-dark kings-ds/dist/ghostty/kings-light ~/.config/ghostty/themes/
```

Then set the theme in your Ghostty config. Ghostty switches between the two as the OS goes light or dark.

```ini
theme = light:kings-light,dark:kings-dark
```

### Terminal tools

Tools that colour their output with the terminal's 16 colours take Kings from Ghostty, and switch with it when the OS goes light or dark. The themes set only those 16, so a 256-colour number or a hex code in a tool's config paints outside Kings. Each tool below needs one setting at most.

**bat**: in the file that `bat --config-file` names.

```sh
--theme=ansi
```

**delta**: in `~/.gitconfig`. delta doesn't read bat's config file, so it needs its own line.

```ini
[delta]
    syntax-theme = ansi
```

The `ansi` theme colours code with the 8 base colours only, so it shows fewer shades than a full-colour theme, but it changes with the terminal. delta still shades added and removed lines with its own backgrounds; `plus-style = green` and `minus-style = red` colour their text from the terminal instead, in place of syntax colours.

**fzf**: on a 256-colour terminal, its default scheme uses 256-colour numbers. Add `--color=16` to `FZF_DEFAULT_OPTS`:

```sh
export FZF_DEFAULT_OPTS='--color=16'
```

**lazygit**: the theme uses named colours already, but the selected line sits on blue, and Kings' dark blue is too light behind text (about 2:1). In lazygit's `config.yml`:

```yaml
gui:
    theme:
        selectedLineBgColor: [reverse]
```

**starship**: unlike the tools above, Starship takes its colours from Kings hex rather than the terminal's 16, so its prompt can use Kings orange, which has no ANSI slot. `dist/starship/kings-dark.toml` and `kings-light.toml` are whole Starship configs, one per Ghostty theme. Each names Kings roles (`primary`, `accent`, `highlight`, `success`, `warning`, `danger`, `info`) and sets them to that theme's hex, every one at 4.5:1 or more on the terminal background. Orange marks the `❯` after a command that succeeded, changed and untracked files, git state and how long the last command took; `❯` turns red after an error. The layout is Starship's own: the details on one line and `❯` on the next. Every module that defaults to a 256-colour number or a hex code gets a Kings role.

Starship can't tell which theme Ghostty is showing, so point it at the file for the one you use, in your shell's startup file:

```sh
export STARSHIP_CONFIG="$HOME/kings-ds/dist/starship/kings-dark.toml"
```

To colour a module of your own, name a role in its style, such as `style = 'bold info'`, and skip presets that set hex colours. `examples/starship.toml` and `examples/starship-light.toml` are a fuller example with its own layout, one file per theme.

**tmux**: from 3.8, tmux paints its status line and menus with its own light and dark colours on a 256-colour terminal. In `~/.tmux.conf`, go back to the terminal's:

```sh
set -s theme terminal
```

### Neovim

The repository is also a Neovim plugin: `colors/kings.lua` and `lua/kings/`. With lazy.nvim, as in kickstart.nvim:

```lua
{
  'casguz4/kings-ds',
  tag = 'v0.3.0',
  priority = 1000, -- load before every other plugin
  config = function()
    require('kings').setup { transparent = false }
    vim.cmd.colorscheme 'kings'
  end,
},
```

It follows `'background'`. Neovim 0.10 and later set that from the terminal at startup, and `:set background=light` repaints the theme light. `transparent = true` leaves the editor background unset, so the terminal's shows through.

The highlight groups cover the editor UI, Treesitter, LSP semantic tokens and diagnostics, plus gitsigns, which-key, fzf-lua, blink.cmp, mini.statusline, neo-tree, indent-blankline, dashboard, nvim-dap-ui, lazy.nvim, mason and git conflict markers. bufferline and todo-comments take their colours from those groups. Every group names theme roles, never a hex, so a token edit reaches Neovim on the next build.

### Stylus for GitHub

`dist/stylus/kings-github.user.css` paints GitHub in Kings. It sets GitHub's own colour variables rather than restyling the page, so it keeps working when GitHub changes its markup. Each release has the file attached. With the [Stylus](https://github.com/openstyles/stylus) extension installed, open the latest release's copy and press Install:

```text
https://github.com/casguz4/kings-ds/releases/latest/download/kings-github.user.css
```

Stylus checks that link for updates and offers one when a release raises the version. v0.2.0 is the first release with the file attached.

The style's Theme setting in Stylus is System by default, which follows the OS like the CSS, or Dark or Light to force one. Set GitHub's own appearance to sync with system too, so the images and icons GitHub picks for each theme match. The style replaces whichever GitHub theme is set, its colourblind and high-contrast themes included, everywhere but the theme previews in GitHub's settings.

### Examples

The [`examples`](examples) folder has files to copy from:

- `starship.toml` and `starship-light.toml`: a Starship prompt with its own layout, dark and light.
- `web/index.html`: a small page that shows which roles go together, such as `on-primary` on `primary`, each status on its tint, the focus ring and the syntax roles, with a theme switch. Open it from a clone; it needs no build.
- `tailwind/`: a Tailwind page with the same markup in a light and a dark window at once, and picked, taken, hover and focus states. In a clone, run `pnpm install`, then `pnpm example:tailwind`.
- `library.ts`: makes a theme for a tool Kings doesn't ship, the kitty terminal, and checks its contrast. In a clone, run `pnpm install`, then `node examples/library.ts dark`.

## Layout

| Path                                    | What it is                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `tokens/palette.json`                   | Hue ramps in OKLCH. The only file with literal colours.                                                       |
| `tokens/themes/dark.json`, `light.json` | Semantic roles, ANSI 0-15, terminal chrome and syntax roles. Every value aliases the palette or another role. |
| `tokens/kings.resolver.json`            | [DTCG resolver](https://www.designtokens.org/tr/2025.10/resolver/): the palette set plus a `theme` modifier.  |
| `terrazzo.config.ts`                    | [Terrazzo](https://terrazzo.app) build: CSS variables, typed token data and the plugins below.                |
| `plugins/ghostty.ts`                    | Terrazzo plugin that writes the Ghostty themes and stops the build if a terminal colour misses its contrast.  |
| `plugins/neovim.ts`                     | Terrazzo plugin that writes the Neovim colorscheme: every highlight group as theme roles, contrast-checked.   |
| `plugins/stylus.ts`                     | Terrazzo plugin that writes the Stylus style for GitHub: theme roles on Primer variables, contrast-checked.   |
| `plugins/starship.ts`                   | Terrazzo plugin that writes the Starship configs, dark and light: theme roles as hex, contrast-checked.       |
| `plugins/tailwind.ts`                   | Terrazzo plugin that writes the Tailwind theme: every theme role as a colour, on the CSS variables.           |
| `colors/`, `lua/kings/`                 | The Neovim colorscheme, generated. Committed at the root, where lazy.nvim and Neovim look for it.             |
| `src/`                                  | The library: resolved themes and the contrast rules. Colour maths is [culori](https://culorijs.org).          |
| `examples/`                             | Files to copy, written by hand. `test/examples.test.ts` checks their colours against the tokens.              |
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

Text roles need 4.5:1 on every ground, and borders, focus rings and the cursor need 3:1. In the terminal, orange is the cursor and the Starship prompt's accents; no ANSI colour is orange.

## Release

A pull request that changes what ships adds a changeset: run `pnpm changeset`, pick the bump and write the line for the changelog. Releases run in CI (`.github/workflows/release.yml`), so nobody tags or publishes by hand:

1. Each push to main with changesets waiting opens or updates the release pull request, "Release vX.Y.Z". It runs `pnpm release:prepare`, which bumps `package.json`, writes `CHANGELOG.md`, moves the README pins to the new version, rebuilds so the Stylus style carries it, and runs `pnpm check`.
2. Merging that pull request is the release. The workflow tags the merge `vX.Y.Z`, creates the GitHub release with the changelog entry as its notes and attaches the Stylus style.

The release pull request comes from the workflow token, so CI's own checks don't run on it; `pnpm release:prepare` runs the same checks before it opens. Actions must be allowed to create pull requests (Settings, Actions, General, Workflow permissions). A release published by hand still gets the Stylus style attached.

## Roadmap

1. Palette and preview (done)
2. Build core, CSS output, CI check (done)
3. Ghostty themes (done)
4. Neovim colorscheme (done)
5. v0.1.0 (done)
6. Stylus UserCSS for GitHub (v0.2.0)
7. Starship configs (v0.3.0)
8. Tailwind CSS theme (next release)
