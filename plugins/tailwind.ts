// Terrazzo plugin for Tailwind CSS 4: writes dist/tailwind/kings.css, a theme that gives every Kings role its
// colour utilities, such as bg-surface and text-text-muted. Tailwind 4 takes its theme from CSS, so there is no
// JavaScript plugin to load. Each colour points at the variable in kings.css, which already switches between dark
// and light, so the file holds no colour of its own and a token edit needs nothing here.
import type { Plugin } from '@terrazzo/parser';
import { THEMES, cssVariable, isPaletteStep } from '../src/source.ts';

/** The theme's path in dist/. It imports kings.css by relative path, so the two move together. */
export const TAILWIND_FILE = 'tailwind/kings.css';

/** The Tailwind theme variable for a role: "text-muted" → "--color-text-muted", "ansi.4" → "--color-ansi-4". */
export function tailwindVariable(id: string): `--color-${string}` {
    return `--color-${id.replaceAll('.', '-')}`;
}

/**
 * `dark:` in step with kings.css: on inside data-theme="dark", and where no theme is forced, on unless the OS asks
 * for light. Tailwind's own variant follows the OS alone, so it would be wrong wherever data-theme is set.
 * :where() keeps the specificity of the utility it wraps. A selector can't ask for the nearest data-theme, so light
 * inside dark is always light: a dark part nested in that light part gets dark roles, but not `dark:`.
 */
const DARK_VARIANT = `@custom-variant dark {
  &:where([data-theme="dark"], [data-theme="dark"] *):not(:where([data-theme="dark"] [data-theme="light"], [data-theme="dark"] [data-theme="light"] *)) {
    @slot;
  }
  @media not (prefers-color-scheme: light) {
    &:not(:where([data-theme="dark"], [data-theme="dark"] *, [data-theme="light"], [data-theme="light"] *)) {
      @slot;
    }
  }
}`;

/** The whole theme file, for these theme roles. */
export function tailwindTheme(roles: readonly string[]): string {
    const colors = roles.map((id) => `  ${tailwindVariable(id)}: var(${cssVariable(id)});`);
    return `/* Kings DS for Tailwind CSS 4. Generated from the kings-ds tokens: edit tokens/, not this file. */
@import "../css/kings.css";

/* inline: utilities use the --kings-* variable itself, so a nested data-theme repaints them. */
@theme inline {
  /* Only Kings colours. Import this file before tailwindcss to keep Tailwind's as well. */
  --color-*: initial;
${colors.join('\n')}
}

/* The roles switch themes by themselves. dark: is for the rest, such as a shadow or an image. */
${DARK_VARIANT}
`;
}

export default function tailwind(): Plugin {
    return {
        name: 'kings-tailwind',
        build({ resolver, outputFile }) {
            // Every theme sets the same roles (test/tailwind.test.ts checks), so any one of them lists them all.
            const roles = Object.keys(resolver.apply({ theme: THEMES[0] })).filter((id) => !isPaletteStep(id));
            outputFile(TAILWIND_FILE, tailwindTheme(roles));
        },
    };
}
