import "culori";
import { ColorTokenNormalized } from "@terrazzo/token-types";
/** "#rrggbb", or "#rrggbbaa" for a translucent colour. */
type Hex = `#${string}`;
/** Flatten a translucent colour onto an opaque ground, the way the browser paints it. */
export declare function composite(foreground: Hex, ground: Hex): Hex;
/** WCAG 2 contrast ratio. A translucent foreground is composited over the background, which must be opaque. */
export declare function contrast(foreground: Hex, background: Hex): number;
/** The contexts of the `theme` modifier in tokens/kings.resolver.json. test/tokens.test.ts checks they match. */
export declare const THEMES: readonly ["dark", "light"];
type ThemeName = (typeof THEMES)[number];
/** `$extensions` key that sets a role's opacity (tints, the selection wash). */
export declare const ALPHA_EXTENSION = "dev.kings.alpha";
/** Palette families in palette.json order, e.g. "cobalt", "orange", "neutral". */
export declare const PALETTE_FAMILIES: readonly string[];
/** Whether a token id is a palette step ("cobalt.500") rather than a theme role ("bg", "ansi.4"). */
export declare function isPaletteStep(id: string): boolean;
/** The CSS custom property for a token: "text-muted" → "--kings-text-muted", "cobalt.500" → "--kings-cobalt-500". */
export declare function cssVariable(id: string): `--kings-${string}`;
type Color = Pick<ColorTokenNormalized, "$type" | "$value" | "$description" | "$extensions" | "$deprecated">;
interface Tokens {
  "accent": Color;
  "accent-text": Color;
  "ansi.0": Color;
  "ansi.1": Color;
  "ansi.2": Color;
  "ansi.3": Color;
  "ansi.4": Color;
  "ansi.5": Color;
  "ansi.6": Color;
  "ansi.7": Color;
  "ansi.8": Color;
  "ansi.9": Color;
  "ansi.10": Color;
  "ansi.11": Color;
  "ansi.12": Color;
  "ansi.13": Color;
  "ansi.14": Color;
  "ansi.15": Color;
  "bg": Color;
  "bg-sunken": Color;
  "border": Color;
  "border-strong": Color;
  "cobalt.50": Color;
  "cobalt.100": Color;
  "cobalt.200": Color;
  "cobalt.300": Color;
  "cobalt.400": Color;
  "cobalt.500": Color;
  "cobalt.600": Color;
  "cobalt.700": Color;
  "cobalt.800": Color;
  "cobalt.900": Color;
  "cobalt.950": Color;
  "cyan.50": Color;
  "cyan.100": Color;
  "cyan.200": Color;
  "cyan.300": Color;
  "cyan.400": Color;
  "cyan.500": Color;
  "cyan.600": Color;
  "cyan.700": Color;
  "cyan.800": Color;
  "cyan.900": Color;
  "cyan.950": Color;
  "danger": Color;
  "danger-tint": Color;
  "focus": Color;
  "gold.50": Color;
  "gold.100": Color;
  "gold.200": Color;
  "gold.300": Color;
  "gold.400": Color;
  "gold.500": Color;
  "gold.600": Color;
  "gold.700": Color;
  "gold.800": Color;
  "gold.900": Color;
  "gold.950": Color;
  "green.50": Color;
  "green.100": Color;
  "green.200": Color;
  "green.300": Color;
  "green.400": Color;
  "green.500": Color;
  "green.600": Color;
  "green.700": Color;
  "green.800": Color;
  "green.900": Color;
  "green.950": Color;
  "highlight": Color;
  "info": Color;
  "info-tint": Color;
  "link": Color;
  "neutral.0": Color;
  "neutral.50": Color;
  "neutral.100": Color;
  "neutral.200": Color;
  "neutral.300": Color;
  "neutral.400": Color;
  "neutral.500": Color;
  "neutral.600": Color;
  "neutral.700": Color;
  "neutral.800": Color;
  "neutral.850": Color;
  "neutral.900": Color;
  "neutral.950": Color;
  "neutral.1000": Color;
  "on-accent": Color;
  "on-primary": Color;
  "orange.50": Color;
  "orange.100": Color;
  "orange.200": Color;
  "orange.300": Color;
  "orange.400": Color;
  "orange.500": Color;
  "orange.600": Color;
  "orange.700": Color;
  "orange.800": Color;
  "orange.900": Color;
  "orange.950": Color;
  "pink.50": Color;
  "pink.100": Color;
  "pink.200": Color;
  "pink.300": Color;
  "pink.400": Color;
  "pink.500": Color;
  "pink.600": Color;
  "pink.700": Color;
  "pink.800": Color;
  "pink.900": Color;
  "pink.950": Color;
  "primary": Color;
  "primary-hover": Color;
  "primary-text": Color;
  "red.50": Color;
  "red.100": Color;
  "red.200": Color;
  "red.300": Color;
  "red.400": Color;
  "red.500": Color;
  "red.600": Color;
  "red.700": Color;
  "red.800": Color;
  "red.900": Color;
  "red.950": Color;
  "selection": Color;
  "success": Color;
  "success-tint": Color;
  "surface": Color;
  "surface-raised": Color;
  "syntax.attribute": Color;
  "syntax.builtin": Color;
  "syntax.comment": Color;
  "syntax.constant": Color;
  "syntax.function": Color;
  "syntax.keyword": Color;
  "syntax.number": Color;
  "syntax.operator": Color;
  "syntax.parameter": Color;
  "syntax.property": Color;
  "syntax.punctuation": Color;
  "syntax.string": Color;
  "syntax.tag": Color;
  "syntax.type": Color;
  "syntax.variable": Color;
  "terminal.background": Color;
  "terminal.cursor": Color;
  "terminal.cursor-text": Color;
  "terminal.foreground": Color;
  "terminal.selection-background": Color;
  "terminal.selection-foreground": Color;
  "text": Color;
  "text-disabled": Color;
  "text-muted": Color;
  "text-subtle": Color;
  "warning": Color;
  "warning-tint": Color;
}
/** Every token id, palette steps and theme roles alike, e.g. "cobalt.500" or "text-muted". */
type TokenName = keyof Tokens;
interface ResolvedColor {
  readonly name: TokenName;
  /** "#rrggbb", or "#rrggbbaa" when alpha < 1. */
  readonly hex: Hex;
  /** [lightness 0-1, chroma, hue in degrees], before gamut mapping. */
  readonly oklch: readonly [l: number, c: number, h: number];
  readonly alpha: number;
  readonly description: string | undefined;
}
type ResolvedTheme = Readonly<Record<TokenName, ResolvedColor>>;
/** Every token of one theme as an sRGB hex, with aliases already followed. */
export declare function resolveTheme(theme: ThemeName): ResolvedTheme;
/** WCAG AA for body text. */
export declare const TEXT_MINIMUM = 4.5;
/** WCAG AA for non-text UI and large text. */
export declare const UI_MINIMUM = 3;
interface ContrastRule {
  readonly foreground: TokenName;
  readonly background: TokenName;
  /** Minimum contrast ratio. */
  readonly minimum: number;
  readonly why: string;
  /** The opaque ground a translucent background is laid over. Defaults to bg. */
  readonly over?: TokenName;
}
interface ContrastResult extends ContrastRule {
  readonly ratio: number;
  readonly pass: boolean;
  readonly foregroundHex: Hex;
  /** The background as it appears on screen, after compositing over its ground. */
  readonly backgroundHex: Hex;
}
/** The rules every theme must pass. `contrastRules` adds the ones that hold for a single theme. */
export declare const CONTRAST_RULES: readonly ContrastRule[];
/** Measure one rule against a resolved theme. A translucent background is composited over its ground (bg) first. */
export declare function checkContrast(theme: ResolvedTheme, r: ContrastRule): ContrastResult;
/** Every rule for one theme: the shared rules, plus the black or white ANSI slots that are text in it. */
export declare function contrastRules(name: ThemeName): readonly ContrastRule[];
/** Measure every rule for one theme against its resolved tokens. */
export declare function checkTheme(theme: ResolvedTheme, name: ThemeName): ContrastResult[];
export type { ContrastResult, ContrastRule, Hex, ResolvedColor, ResolvedTheme, ThemeName, TokenName };