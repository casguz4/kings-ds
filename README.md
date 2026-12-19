# Kings DS

One set of design tokens for the terminal (Ghostty), the editor (Neovim), the web (CSS) and GitHub in your browser (Stylus). The palette comes from a kingfisher: cobalt leads, orange accents, and the neutrals run from the wing's brown-violet to the throat's cream.

## Use it

Nothing is published to a registry. Each release is a git tag, and every install below pins the current one, `v0.1.0`. To move to a later release, change the tag in each place. The repository is private, so every install needs your GitHub access: an SSH key, or HTTPS through `gh auth login` and `gh auth setup-git`.

### CSS and the library

```sh
pnpm add github:casguz4/kings-ds#v0.1.0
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

Copy the two theme files from the release into Ghostty's themes folder:

```sh
git clone --depth 1 --branch v0.1.0 https://github.com/casguz4/kings-ds.git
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

**starship**: most modules use named colours. A few default to a 256-colour number or a hex code, among them `c`, `package`, `php`, `swift` and `terraform`. Give the ones your prompt shows a named colour in `starship.toml`, and skip presets that set hex colours:

```toml
[package]
style = 'bold yellow'
```

**tmux**: from 3.8, tmux paints its status line and menus with its own light and dark colours on a 256-colour terminal. In `~/.tmux.conf`, go back to the terminal's:

```sh
set -s theme terminal
```

### Neovim

The repository is also a Neovim plugin: `colors/kings.lua` and `lua/kings/`. With lazy.nvim, as in kickstart.nvim:

```lua
{
  'casguz4/kings-ds',
  tag = 'v0.1.0',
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

Stylus checks that link for updates and offers one when a release raises the version. The link needs the repository to be public, and a release made after v0.1.0, the first with the file attached. From a private clone, paste the file into a new style in Stylus instead, which then doesn't update itself.

The style's Theme setting in Stylus is System by default, which follows the OS like the CSS, or Dark or Light to force one. Set GitHub's own appearance to sync with system too, so the images and icons GitHub picks for each theme match. The style replaces whichever GitHub theme is set, its colourblind and high-contrast themes included, everywhere but the theme previews in GitHub's settings.

## Layout

| Path                                    | What it is                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `tokens/palette.json`                   | Hue ramps in OKLCH. The only file with literal colours.                                                       |
| `tokens/themes/dark.json`, `light.json` | Semantic roles, ANSI 0-15, terminal chrome and syntax roles. Every value aliases the palette or another role. |
| `tokens/kings.resolver.json`            | [DTCG resolver](https://www.designtokens.org/tr/2025.10/resolver/): the palette set plus a `theme` modifier.  |
| `terrazzo.config.ts`                    | [Terrazzo](https://terrazzo.app) build: CSS variables, typed token data, the Ghostty themes and Neovim.       |
| `plugins/ghostty.ts`                    | Terrazzo plugin that writes the Ghostty themes and stops the build if a terminal colour misses its contrast.  |
| `plugins/neovim.ts`                     | Terrazzo plugin that writes the Neovim colorscheme: every highlight group as theme roles, contrast-checked.   |
| `plugins/stylus.ts`                     | Terrazzo plugin that writes the Stylus style for GitHub: theme roles on Primer variables, contrast-checked.   |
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

## Release

A pull request that changes what ships adds a changeset: run `pnpm changeset`, pick the bump and write the line for the changelog. To cut a release, run `pnpm release:version` on a branch, which bumps `package.json`, writes `CHANGELOG.md` from the changesets and rebuilds, so the Stylus style carries the new version, and merge that pull request. Then tag the merge on main and push the tag, and publish a GitHub release for it. Publishing attaches the Stylus style to the release (`.github/workflows/release.yml`):

```sh
git switch main && git pull
pnpm release:tag           # creates vX.Y.Z from package.json
git push --follow-tags
```

## Roadmap

1. Palette and preview (done)
2. Build core, CSS output, CI check (done)
3. Ghostty themes (done)
4. Neovim colorscheme (done)
5. v0.1.0 (done)
6. Stylus UserCSS for GitHub (next release)
