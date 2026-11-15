# Kings DS

One set of design tokens for the terminal (Ghostty), the editor (Neovim) and the web (CSS). The palette comes from a kingfisher: cobalt leads, orange accents, and the neutrals run from the wing's brown-violet to the throat's cream.

## Layout

| Path | What it is |
| --- | --- |
| `tokens/palette.json` | Hue ramps in OKLCH. The only file with literal colours. |
| `tokens/themes/dark.json`, `light.json` | Semantic roles, ANSI 0-15, terminal chrome and syntax roles. Every value aliases the palette or another role. |
| `scripts/` | TypeScript, run with [tsx](https://tsx.is). Token loader, OKLCH maths and contrast rules live in `scripts/lib/`. No runtime dependencies. |
| `preview/index.html` | Generated swatch, terminal and code preview with every contrast result. |

Tokens use the [W3C Design Tokens format](https://www.designtokens.org/tr/drafts/format/): `$value`, `$type`, `$description` and `{alias}` references. A translucent role (a tint or the selection wash) sets its opacity with `$extensions["dev.kings.alpha"]`.

## Commands

Node 20 or newer.

```sh
npm install
npm run check       # resolve both themes and fail on any contrast miss
npm run preview     # regenerate preview/index.html
npm run typecheck   # strict tsc over scripts/
```

Text roles need 4.5:1 on every ground, and borders, focus rings and the cursor need 3:1. In the terminal, orange appears only as the cursor.

## Roadmap

1. Palette and preview (this release)
2. Build core, CSS output, CI check
3. Ghostty themes
4. Neovim colorscheme
5. v0.1.0
