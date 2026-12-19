# kings-ds

## 0.2.0

### Minor Changes

- Add a Stylus UserCSS style that paints GitHub in Kings, light and dark, from GitHub's own colour variables.

## 0.1.0

### Minor Changes

- First release: one token source for Ghostty, Neovim and the web.

    - Tokens: kingfisher hue ramps in OKLCH and dark and light themes with semantic roles, ANSI 0-15, terminal chrome and syntax roles. Every text role passes 4.5:1 and every border, focus ring and cursor 3:1.
    - CSS: `kings-ds/kings.css`, dark by default, light when the OS asks, forced with `data-theme`.
    - Library: typed `resolveTheme` and `checkTheme`.
    - Ghostty: `kings-dark` and `kings-light` themes.
    - Neovim: the `kings` colorscheme, following `'background'`, with a `transparent` option.
