// Terrazzo plugin for Tailwind CSS 4: writes dist/tailwind/kings.css, a theme that gives every Kings role its
// colour utility, such as bg-surface and text-muted. Tailwind 4 takes its theme from CSS, so there is no
// JavaScript plugin to load. Each colour points at the variable in kings.css, which already switches between dark
// and light, so the file holds no colour of its own and a token edit needs nothing here.
import type { Plugin } from '@terrazzo/parser';
import { THEMES, cssVariable, isPaletteStep } from '../src/source.ts';

/** The theme's path in dist/. It imports kings.css by relative path, so the two move together. */
export const TAILWIND_FILE = 'tailwind/kings.css';

/**
 * The role families named after a Tailwind prefix, and the theme namespace each one takes. Tailwind reads these
 * before --color-*, but its docs don't list them, so test/tailwind.test.ts compiles every utility.
 */
const FAMILIES = {
    bg: '--background-color',
    text: '--text-color',
    border: '--border-color',
} as const;

/**
 * The Tailwind theme variable for a role, named so that no utility says its prefix twice. A bg, text or border role
 * is a utility already: "text-muted" gives text-muted, and "text" itself gives text-default. "primary-text" gives
 * text-primary, so the text utility takes the colour made for text and not the fill. The rest work with any prefix.
 */
export function tailwindVariable(id: string): `--${string}` {
    for (const [family, namespace] of Object.entries(FAMILIES)) {
        if (id === family) return `${namespace}-default`;
        if (id.startsWith(`${family}-`)) return `${namespace}-${id.slice(family.length + 1)}`;
    }
    const color = /^([a-z]+)-text$/.exec(id)?.[1];
    return color === undefined ? `--color-${id.replaceAll('.', '-')}` : `${FAMILIES.text}-${color}`;
}

/** Elements at or inside a match of `selector`. */
const within = (selector: string): string => `${selector}, ${selector} *`;
const DARK = '[data-theme="dark"]';
const LIGHT = '[data-theme="light"]';
/** Where no theme is forced, so the OS decides. */
const UNFORCED = `&:not(:where(${within(DARK)}, ${within(LIGHT)}))`;
/** Where dark is forced. A selector can't ask for the nearest data-theme, so light inside dark always counts as light. */
const FORCED_DARK = `:where(${within(DARK)}):not(:where(${within(`${DARK} ${LIGHT}`)}))`;

/**
 * `dark:` in step with kings.css: on inside data-theme="dark", and where no theme is forced, on unless the OS asks
 * for light. Tailwind's own variant follows the OS alone, so it would be wrong wherever data-theme is set.
 * :where() keeps the specificity of the utility it wraps. A dark part nested in a light part of a dark one gets dark
 * roles, but not `dark:`.
 *
 * `not-dark:` is its exact opposite. Tailwind can't negate a variant with two rules, and drops the utility without a
 * warning, so it has to be written out.
 */
const VARIANTS = `@custom-variant dark {
  &${FORCED_DARK} {
    @slot;
  }
  @media not (prefers-color-scheme: light) {
    ${UNFORCED} {
      @slot;
    }
  }
}
@custom-variant not-dark {
  &:where(${within(LIGHT)}):not(${FORCED_DARK}) {
    @slot;
  }
  @media (prefers-color-scheme: light) {
    ${UNFORCED} {
      @slot;
    }
  }
}`;

/** Groups the namespaces, and keeps ansi-2 before ansi-10. */
const byName = new Intl.Collator('en', { numeric: true }).compare;

/** The whole theme file, for these theme roles. */
export function tailwindTheme(roles: readonly string[]): string {
    const colors = roles.map((id) => `  ${tailwindVariable(id)}: var(${cssVariable(id)});`).toSorted(byName);
    return `/* Kings DS for Tailwind CSS 4. Generated from the kings-ds tokens: edit tokens/, not this file. */
@import "../css/kings.css";

/* inline: utilities use the --kings-* variable itself, so a nested data-theme repaints them. */
@theme inline {
  /* Only Kings colours. Import this file before tailwindcss to keep Tailwind's as well. */
  --color-*: initial;
${colors.join('\n')}
}

/*
 * The roles switch themes by themselves. dark: and not-dark: are for the rest, such as a shadow or an image.
 * Put them before a pseudo-element, as in dark:before:hidden. before:dark:hidden does nothing.
 */
${VARIANTS}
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
