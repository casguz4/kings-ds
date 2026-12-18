import { blend, clampChroma, formatHex, formatHex8, wcagContrast } from "culori";
// src/color.ts
/** Build a culori OKLCH colour from DTCG components ([lightness 0-1, chroma, hue in degrees]). */
function oklch(components, alpha = 1) {
	const [l, c, h] = components;
	return {
		mode: "oklch",
		l: l ?? 0,
		c: c ?? 0,
		h: h ?? 0,
		alpha
	};
}
/** Convert to sRGB hex, reducing chroma until the colour fits the gamut. */
function toHex(color) {
	const mapped = clampChroma(color, "oklch", "rgb");
	return (color.alpha ?? 1) < 1 ? formatHex8(mapped) : formatHex(mapped);
}
/** Flatten a translucent colour onto an opaque ground, the way the browser paints it. */
function composite(foreground, ground) {
	return formatHex(blend([ground, foreground], "normal", "rgb"));
}
/** WCAG 2 contrast ratio. A translucent foreground is composited over the background, which must be opaque. */
function contrast(foreground, background) {
	if (background.length > 7) throw new Error(`${background} is translucent; composite it onto its ground first`);
	return wcagContrast(composite(foreground, background), background);
}
// src/contrast.ts
/** WCAG AA for body text. */
const TEXT_MINIMUM = 4.5;
/** WCAG AA for non-text UI and large text. */
const UI_MINIMUM = 3;
const rule = (foreground, background, minimum, why, over) => ({
	foreground,
	background,
	minimum,
	why,
	...over === void 0 ? {} : { over }
});
const readable = [
	"text",
	"text-muted",
	"text-subtle",
	"primary-text",
	"link",
	"accent-text",
	"highlight",
	"success",
	"warning",
	"info",
	"danger"
];
const grounds = [
	"bg",
	"bg-sunken",
	"surface",
	"surface-raised"
];
const statuses = [
	"success",
	"warning",
	"info",
	"danger"
];
/**
* ANSI slots used as text in every theme: all but black (0), white (7) and bright white (15). Those three sit on the
* ground in one theme and are text in the other, so `contrastRules` adds them per theme.
*/
const ansiText = [
	"ansi.1",
	"ansi.2",
	"ansi.3",
	"ansi.4",
	"ansi.5",
	"ansi.6",
	"ansi.8",
	"ansi.9",
	"ansi.10",
	"ansi.11",
	"ansi.12",
	"ansi.13",
	"ansi.14"
];
/** Syntax roles, read in the editor and in code blocks on any ground. */
const syntax = [
	"syntax.attribute",
	"syntax.builtin",
	"syntax.comment",
	"syntax.constant",
	"syntax.function",
	"syntax.keyword",
	"syntax.number",
	"syntax.operator",
	"syntax.parameter",
	"syntax.property",
	"syntax.punctuation",
	"syntax.string",
	"syntax.tag",
	"syntax.type",
	"syntax.variable"
];
/** The rules every theme must pass. `contrastRules` adds the ones that hold for a single theme. */
const CONTRAST_RULES = [
	...readable.flatMap((fg) => grounds.map((bg) => rule(fg, bg, TEXT_MINIMUM, "text on a ground"))),
	...syntax.flatMap((fg) => grounds.map((bg) => rule(fg, bg, TEXT_MINIMUM, "code on a ground"))),
	...statuses.map((s) => rule(s, `${s}-tint`, TEXT_MINIMUM, "status text on its tint (over bg)")),
	...grounds.map((ground) => rule("text", "selection", TEXT_MINIMUM, `text on selection (over ${ground})`, ground)),
	...syntax.flatMap((fg) => grounds.map((ground) => rule(fg, "selection", TEXT_MINIMUM, `code on selection (over ${ground})`, ground))),
	rule("on-primary", "primary", TEXT_MINIMUM, "label on primary"),
	rule("on-primary", "primary-hover", TEXT_MINIMUM, "label on primary hover"),
	rule("on-accent", "accent", TEXT_MINIMUM, "label on accent"),
	...["bg", "surface"].flatMap((bg) => [
		rule("border-strong", bg, 3, "control outline"),
		rule("focus", bg, 3, "focus ring"),
		rule("primary", bg, 3, "primary fill edge")
	]),
	...ansiText.map((fg) => rule(fg, "terminal.background", TEXT_MINIMUM, "ANSI text on terminal background")),
	rule("terminal.foreground", "terminal.background", TEXT_MINIMUM, "terminal text"),
	rule("terminal.selection-foreground", "terminal.selection-background", TEXT_MINIMUM, "terminal selection"),
	rule("terminal.cursor", "terminal.background", 3, "cursor visible"),
	rule("terminal.cursor-text", "terminal.cursor", TEXT_MINIMUM, "character under cursor")
];
/** Measure one rule against a resolved theme. A translucent background is composited over its ground (bg) first. */
function checkContrast(theme, r) {
	const foregroundHex = theme[r.foreground].hex;
	const backgroundHex = composite(theme[r.background].hex, theme[r.over ?? "bg"].hex);
	const ratio = contrast(foregroundHex, backgroundHex);
	return {
		...r,
		ratio,
		pass: ratio >= r.minimum,
		foregroundHex,
		backgroundHex
	};
}
/** Black is text on a light terminal; white and bright white are text on a dark one. */
const ansiTextIn = {
	dark: ["ansi.7", "ansi.15"],
	light: ["ansi.0"]
};
/** Every rule for one theme: the shared rules, plus the black or white ANSI slots that are text in it. */
function contrastRules(name) {
	return [...CONTRAST_RULES, ...ansiTextIn[name].map((fg) => rule(fg, "terminal.background", TEXT_MINIMUM, "ANSI text on terminal background"))];
}
/** Measure every rule for one theme against its resolved tokens. */
function checkTheme(theme, name) {
	return contrastRules(name).map((r) => checkContrast(theme, r));
}
// tokens/palette.json
var palette_default = {
	$description: "Kings DS palette. The only file with literal colours; every other token aliases these. Values are OKLCH: [lightness 0-1, chroma, hue degrees]. Out-of-gamut chroma is reduced at build time.",
	cobalt: {
		"50": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.97,
				.014,
				265
			]
		} },
		"100": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.94,
				.028,
				265
			]
		} },
		"200": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.89,
				.053,
				265
			]
		} },
		"300": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.82,
				.089,
				265
			]
		} },
		"400": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.74,
				.133,
				265
			]
		} },
		"500": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.65,
				.186,
				265
			]
		} },
		"600": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.56,
				.21,
				265
			]
		} },
		"700": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.47,
				.21,
				265
			]
		} },
		"800": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.39,
				.21,
				265
			]
		} },
		"900": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.31,
				.158,
				265
			]
		} },
		"950": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.24,
				.158,
				265
			]
		} },
		"$type": "color",
		"$description": "Kingfisher head and back. Brand primary."
	},
	orange: {
		"50": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.97,
				.019,
				62
			]
		} },
		"100": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.94,
				.039,
				62
			]
		} },
		"200": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.89,
				.074,
				62
			]
		} },
		"300": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.82,
				.127,
				62
			]
		} },
		"400": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.74,
				.17,
				62
			]
		} },
		"500": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.65,
				.15,
				62
			]
		} },
		"600": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.56,
				.129,
				62
			]
		} },
		"700": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.47,
				.108,
				62
			]
		} },
		"800": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.39,
				.09,
				62
			]
		} },
		"900": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.31,
				.072,
				62
			]
		} },
		"950": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.24,
				.056,
				62
			]
		} },
		"$type": "color",
		"$description": "Kingfisher breast. Accent; terminal cursor."
	},
	pink: {
		"50": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.97,
				.017,
				355
			]
		} },
		"100": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.94,
				.034,
				355
			]
		} },
		"200": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.89,
				.065,
				355
			]
		} },
		"300": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.82,
				.114,
				355
			]
		} },
		"400": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.74,
				.17,
				355
			]
		} },
		"500": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.65,
				.17,
				355
			]
		} },
		"600": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.56,
				.17,
				355
			]
		} },
		"700": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.47,
				.17,
				355
			]
		} },
		"800": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.39,
				.16,
				355
			]
		} },
		"900": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.31,
				.128,
				355
			]
		} },
		"950": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.24,
				.099,
				355
			]
		} },
		"$type": "color",
		"$description": "Kingfisher flank, nudged toward magenta. ANSI magenta, UI accent."
	},
	red: {
		"50": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.97,
				.015,
				28
			]
		} },
		"100": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.94,
				.03,
				28
			]
		} },
		"200": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.89,
				.058,
				28
			]
		} },
		"300": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.82,
				.101,
				28
			]
		} },
		"400": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.74,
				.159,
				28
			]
		} },
		"500": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.65,
				.19,
				28
			]
		} },
		"600": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.56,
				.19,
				28
			]
		} },
		"700": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.47,
				.19,
				28
			]
		} },
		"800": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.39,
				.16,
				28
			]
		} },
		"900": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.31,
				.127,
				28
			]
		} },
		"950": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.24,
				.099,
				28
			]
		} },
		"$type": "color",
		"$description": "Derived. Error and danger."
	},
	gold: {
		"50": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.97,
				.038,
				98
			]
		} },
		"100": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.94,
				.051,
				98
			]
		} },
		"200": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.89,
				.073,
				98
			]
		} },
		"300": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.82,
				.15,
				98
			]
		} },
		"400": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.74,
				.15,
				98
			]
		} },
		"500": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.65,
				.134,
				98
			]
		} },
		"600": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.56,
				.116,
				98
			]
		} },
		"700": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.47,
				.097,
				98
			]
		} },
		"800": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.39,
				.081,
				98
			]
		} },
		"900": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.31,
				.064,
				98
			]
		} },
		"950": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.24,
				.05,
				98
			]
		} },
		"$type": "color",
		"$description": "Derived, kept clear of orange. Warning."
	},
	green: {
		"50": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.97,
				.04,
				148
			]
		} },
		"100": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.94,
				.054,
				148
			]
		} },
		"200": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.89,
				.078,
				148
			]
		} },
		"300": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.82,
				.16,
				148
			]
		} },
		"400": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.74,
				.16,
				148
			]
		} },
		"500": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.65,
				.16,
				148
			]
		} },
		"600": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.56,
				.16,
				148
			]
		} },
		"700": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.47,
				.136,
				148
			]
		} },
		"800": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.39,
				.113,
				148
			]
		} },
		"900": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.31,
				.09,
				148
			]
		} },
		"950": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.24,
				.07,
				148
			]
		} },
		"$type": "color",
		"$description": "Derived. Success."
	},
	cyan: {
		"50": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.97,
				.026,
				210
			]
		} },
		"100": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.94,
				.041,
				210
			]
		} },
		"200": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.89,
				.059,
				210
			]
		} },
		"300": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.82,
				.12,
				210
			]
		} },
		"400": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.74,
				.12,
				210
			]
		} },
		"500": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.65,
				.112,
				210
			]
		} },
		"600": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.56,
				.097,
				210
			]
		} },
		"700": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.47,
				.081,
				210
			]
		} },
		"800": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.39,
				.068,
				210
			]
		} },
		"900": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.31,
				.054,
				210
			]
		} },
		"950": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.24,
				.042,
				210
			]
		} },
		"$type": "color",
		"$description": "Derived. Info."
	},
	neutral: {
		"0": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.99,
				.018,
				100
			]
		} },
		"50": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.97,
				.018,
				96.6
			]
		} },
		"100": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.945,
				.017,
				92.3
			]
		} },
		"200": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.9,
				.016,
				84.5
			]
		} },
		"300": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.83,
				.014,
				72.5
			]
		} },
		"400": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.72,
				.012,
				53.6
			]
		} },
		"500": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.6,
				.009,
				32.9
			]
		} },
		"600": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.5,
				.009,
				15.7
			]
		} },
		"700": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.41,
				.011,
				.3
			]
		} },
		"800": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.33,
				.013,
				346.5
			]
		} },
		"850": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.28,
				.014,
				337.9
			]
		} },
		"900": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.24,
				.015,
				331
			]
		} },
		"950": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.205,
				.015,
				325
			]
		} },
		"1000": { "$value": {
			"colorSpace": "oklch",
			"components": [
				.17,
				.016,
				319
			]
		} },
		"$type": "color",
		"$description": "Warm-to-violet greys: cream at the light end (hue 100), the wing's brown-violet at the dark end (hue 319)."
	}
};
// src/source.ts
/** The contexts of the `theme` modifier in tokens/kings.resolver.json. test/tokens.test.ts checks they match. */
const THEMES = ["dark", "light"];
/** `$extensions` key that sets a role's opacity (tints, the selection wash). */
const ALPHA_EXTENSION = "dev.kings.alpha";
/** Palette families in palette.json order, e.g. "cobalt", "orange", "neutral". */
const PALETTE_FAMILIES = Object.keys(palette_default).filter((key) => !key.startsWith("$"));
const families = new Set(PALETTE_FAMILIES);
/** Whether a token id is a palette step ("cobalt.500") rather than a theme role ("bg", "ansi.4"). */
function isPaletteStep(id) {
	const dot = id.indexOf(".");
	return dot > 0 && families.has(id.slice(0, dot));
}
/** The CSS custom property for a token: "text-muted" → "--kings-text-muted", "cobalt.500" → "--kings-cobalt-500". */
function cssVariable(id) {
	return `--kings-${id.replaceAll(".", "-")}`;
}
// src/generated/tokens.js
/** ------------------------------------------
*  Autogenerated by ⛋ Terrazzo. DO NOT EDIT!
* ------------------------------------------- */
const PERMUTATIONS = {
	"{\"theme\":\"dark\"}": {
		"accent": {
			"$type": "color",
			"$description": "Orange as a fill: the secondary accent.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					62
				],
				"alpha": 1
			}
		},
		"accent-text": {
			"$type": "color",
			"$description": "Orange as text or icon on any ground.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					62
				],
				"alpha": 1
			}
		},
		"ansi.0": {
			"$type": "color",
			"$description": "black",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.28,
					.014,
					337.9
				],
				"alpha": 1
			}
		},
		"ansi.1": {
			"$type": "color",
			"$description": "red",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.159,
					28
				],
				"alpha": 1
			}
		},
		"ansi.2": {
			"$type": "color",
			"$description": "green",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"ansi.3": {
			"$type": "color",
			"$description": "yellow",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.15,
					98
				],
				"alpha": 1
			}
		},
		"ansi.4": {
			"$type": "color",
			"$description": "blue",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.133,
					265
				],
				"alpha": 1
			}
		},
		"ansi.5": {
			"$type": "color",
			"$description": "magenta",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"ansi.6": {
			"$type": "color",
			"$description": "cyan",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.12,
					210
				],
				"alpha": 1
			}
		},
		"ansi.7": {
			"$type": "color",
			"$description": "white",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.9,
					.016,
					84.5
				],
				"alpha": 1
			}
		},
		"ansi.8": {
			"$type": "color",
			"$description": "bright black",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.6,
					.009,
					32.9
				],
				"alpha": 1
			}
		},
		"ansi.9": {
			"$type": "color",
			"$description": "bright red",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.101,
					28
				],
				"alpha": 1
			}
		},
		"ansi.10": {
			"$type": "color",
			"$description": "bright green",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"ansi.11": {
			"$type": "color",
			"$description": "bright yellow",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.15,
					98
				],
				"alpha": 1
			}
		},
		"ansi.12": {
			"$type": "color",
			"$description": "bright blue",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.089,
					265
				],
				"alpha": 1
			}
		},
		"ansi.13": {
			"$type": "color",
			"$description": "bright magenta",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.114,
					355
				],
				"alpha": 1
			}
		},
		"ansi.14": {
			"$type": "color",
			"$description": "bright cyan",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.12,
					210
				],
				"alpha": 1
			}
		},
		"ansi.15": {
			"$type": "color",
			"$description": "bright white",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.018,
					96.6
				],
				"alpha": 1
			}
		},
		"bg": {
			"$type": "color",
			"$description": "Page and editor background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.205,
					.015,
					325
				],
				"alpha": 1
			}
		},
		"bg-sunken": {
			"$type": "color",
			"$description": "Wells: code blocks and sidebars.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.17,
					.016,
					319
				],
				"alpha": 1
			}
		},
		"border": {
			"$type": "color",
			"$description": "Decorative hairlines and dividers. Never the only edge of a control.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.33,
					.013,
					346.5
				],
				"alpha": 1
			}
		},
		"border-strong": {
			"$type": "color",
			"$description": "Control outlines; at least 3:1 on bg and surface.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.6,
					.009,
					32.9
				],
				"alpha": 1
			}
		},
		"cobalt.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.014,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.028,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.053,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.089,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.133,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.186,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.158,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.158,
					265
				],
				"alpha": 1
			}
		},
		"cyan.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.026,
					210
				],
				"alpha": 1
			}
		},
		"cyan.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.041,
					210
				],
				"alpha": 1
			}
		},
		"cyan.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.059,
					210
				],
				"alpha": 1
			}
		},
		"cyan.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.12,
					210
				],
				"alpha": 1
			}
		},
		"cyan.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.12,
					210
				],
				"alpha": 1
			}
		},
		"cyan.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.112,
					210
				],
				"alpha": 1
			}
		},
		"cyan.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.097,
					210
				],
				"alpha": 1
			}
		},
		"cyan.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.081,
					210
				],
				"alpha": 1
			}
		},
		"cyan.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.068,
					210
				],
				"alpha": 1
			}
		},
		"cyan.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.054,
					210
				],
				"alpha": 1
			}
		},
		"cyan.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.042,
					210
				],
				"alpha": 1
			}
		},
		"danger": {
			"$type": "color",
			"$description": "Error and destructive text and icons; always with a word or icon.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.159,
					28
				],
				"alpha": 1
			}
		},
		"danger-tint": {
			"$type": "color",
			"$description": "Error callout and badge background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.19,
					28
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .16 }
		},
		"focus": {
			"$type": "color",
			"$description": "Focus ring: 2px solid, 2px offset.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.133,
					265
				],
				"alpha": 1
			}
		},
		"gold.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.038,
					98
				],
				"alpha": 1
			}
		},
		"gold.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.051,
					98
				],
				"alpha": 1
			}
		},
		"gold.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.073,
					98
				],
				"alpha": 1
			}
		},
		"gold.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.15,
					98
				],
				"alpha": 1
			}
		},
		"gold.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.15,
					98
				],
				"alpha": 1
			}
		},
		"gold.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.134,
					98
				],
				"alpha": 1
			}
		},
		"gold.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.116,
					98
				],
				"alpha": 1
			}
		},
		"gold.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.097,
					98
				],
				"alpha": 1
			}
		},
		"gold.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.081,
					98
				],
				"alpha": 1
			}
		},
		"gold.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.064,
					98
				],
				"alpha": 1
			}
		},
		"gold.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.05,
					98
				],
				"alpha": 1
			}
		},
		"green.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.04,
					148
				],
				"alpha": 1
			}
		},
		"green.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.054,
					148
				],
				"alpha": 1
			}
		},
		"green.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.078,
					148
				],
				"alpha": 1
			}
		},
		"green.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"green.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"green.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"green.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"green.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.136,
					148
				],
				"alpha": 1
			}
		},
		"green.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.113,
					148
				],
				"alpha": 1
			}
		},
		"green.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.09,
					148
				],
				"alpha": 1
			}
		},
		"green.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.07,
					148
				],
				"alpha": 1
			}
		},
		"highlight": {
			"$type": "color",
			"$description": "Pink as text or icon: UI accent for new or featured items.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"info": {
			"$type": "color",
			"$description": "Info text and icons; always with a word or icon.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.12,
					210
				],
				"alpha": 1
			}
		},
		"info-tint": {
			"$type": "color",
			"$description": "Info callout and badge background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.112,
					210
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .16 }
		},
		"link": {
			"$type": "color",
			"$description": "Inline links; always underlined.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.133,
					265
				],
				"alpha": 1
			}
		},
		"neutral.0": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.99,
					.018,
					100
				],
				"alpha": 1
			}
		},
		"neutral.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.018,
					96.6
				],
				"alpha": 1
			}
		},
		"neutral.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"neutral.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.9,
					.016,
					84.5
				],
				"alpha": 1
			}
		},
		"neutral.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.83,
					.014,
					72.5
				],
				"alpha": 1
			}
		},
		"neutral.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.72,
					.012,
					53.6
				],
				"alpha": 1
			}
		},
		"neutral.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.6,
					.009,
					32.9
				],
				"alpha": 1
			}
		},
		"neutral.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.5,
					.009,
					15.7
				],
				"alpha": 1
			}
		},
		"neutral.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.41,
					.011,
					.3
				],
				"alpha": 1
			}
		},
		"neutral.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.33,
					.013,
					346.5
				],
				"alpha": 1
			}
		},
		"neutral.850": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.28,
					.014,
					337.9
				],
				"alpha": 1
			}
		},
		"neutral.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"neutral.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.205,
					.015,
					325
				],
				"alpha": 1
			}
		},
		"neutral.1000": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.17,
					.016,
					319
				],
				"alpha": 1
			}
		},
		"on-accent": {
			"$type": "color",
			"$description": "Text and icons on accent fills.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.17,
					.016,
					319
				],
				"alpha": 1
			}
		},
		"on-primary": {
			"$type": "color",
			"$description": "Text and icons on primary fills.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.17,
					.016,
					319
				],
				"alpha": 1
			}
		},
		"orange.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.019,
					62
				],
				"alpha": 1
			}
		},
		"orange.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.039,
					62
				],
				"alpha": 1
			}
		},
		"orange.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.074,
					62
				],
				"alpha": 1
			}
		},
		"orange.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.127,
					62
				],
				"alpha": 1
			}
		},
		"orange.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					62
				],
				"alpha": 1
			}
		},
		"orange.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.15,
					62
				],
				"alpha": 1
			}
		},
		"orange.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.129,
					62
				],
				"alpha": 1
			}
		},
		"orange.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.108,
					62
				],
				"alpha": 1
			}
		},
		"orange.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.09,
					62
				],
				"alpha": 1
			}
		},
		"orange.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.072,
					62
				],
				"alpha": 1
			}
		},
		"orange.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.056,
					62
				],
				"alpha": 1
			}
		},
		"pink.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.017,
					355
				],
				"alpha": 1
			}
		},
		"pink.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.034,
					355
				],
				"alpha": 1
			}
		},
		"pink.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.065,
					355
				],
				"alpha": 1
			}
		},
		"pink.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.114,
					355
				],
				"alpha": 1
			}
		},
		"pink.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"pink.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"pink.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"pink.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"pink.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.16,
					355
				],
				"alpha": 1
			}
		},
		"pink.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.128,
					355
				],
				"alpha": 1
			}
		},
		"pink.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.099,
					355
				],
				"alpha": 1
			}
		},
		"primary": {
			"$type": "color",
			"$description": "Brand cobalt as a fill: primary buttons, active nav, brand mark.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.186,
					265
				],
				"alpha": 1
			}
		},
		"primary-hover": {
			"$type": "color",
			"$description": "Hover and pressed fill of primary.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.133,
					265
				],
				"alpha": 1
			}
		},
		"primary-text": {
			"$type": "color",
			"$description": "Cobalt as text or icon on any ground.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.133,
					265
				],
				"alpha": 1
			}
		},
		"red.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.015,
					28
				],
				"alpha": 1
			}
		},
		"red.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.03,
					28
				],
				"alpha": 1
			}
		},
		"red.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.058,
					28
				],
				"alpha": 1
			}
		},
		"red.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.101,
					28
				],
				"alpha": 1
			}
		},
		"red.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.159,
					28
				],
				"alpha": 1
			}
		},
		"red.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.19,
					28
				],
				"alpha": 1
			}
		},
		"red.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.19,
					28
				],
				"alpha": 1
			}
		},
		"red.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.19,
					28
				],
				"alpha": 1
			}
		},
		"red.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.16,
					28
				],
				"alpha": 1
			}
		},
		"red.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.127,
					28
				],
				"alpha": 1
			}
		},
		"red.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.099,
					28
				],
				"alpha": 1
			}
		},
		"selection": {
			"$type": "color",
			"$description": "Text and list selection wash.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.21,
					265
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .42 }
		},
		"success": {
			"$type": "color",
			"$description": "Success text and icons; always with a word or icon.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"success-tint": {
			"$type": "color",
			"$description": "Success callout and badge background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.16,
					148
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .16 }
		},
		"surface": {
			"$type": "color",
			"$description": "Cards, panels, inputs, menus.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"surface-raised": {
			"$type": "color",
			"$description": "Popovers, dialogs, menus over a surface.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.28,
					.014,
					337.9
				],
				"alpha": 1
			}
		},
		"syntax.attribute": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					62
				],
				"alpha": 1
			}
		},
		"syntax.builtin": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.12,
					210
				],
				"alpha": 1
			}
		},
		"syntax.comment": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.72,
					.012,
					53.6
				],
				"alpha": 1
			}
		},
		"syntax.constant": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					62
				],
				"alpha": 1
			}
		},
		"syntax.function": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.133,
					265
				],
				"alpha": 1
			}
		},
		"syntax.keyword": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"syntax.number": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					62
				],
				"alpha": 1
			}
		},
		"syntax.operator": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.83,
					.014,
					72.5
				],
				"alpha": 1
			}
		},
		"syntax.parameter": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"syntax.property": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"syntax.punctuation": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.83,
					.014,
					72.5
				],
				"alpha": 1
			}
		},
		"syntax.string": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"syntax.tag": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"syntax.type": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.12,
					210
				],
				"alpha": 1
			}
		},
		"syntax.variable": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"terminal.background": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.205,
					.015,
					325
				],
				"alpha": 1
			}
		},
		"terminal.cursor": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					62
				],
				"alpha": 1
			}
		},
		"terminal.cursor-text": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.205,
					.015,
					325
				],
				"alpha": 1
			}
		},
		"terminal.foreground": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"terminal.selection-background": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"terminal.selection-foreground": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"text": {
			"$type": "color",
			"$description": "Body text and headings.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"text-disabled": {
			"$type": "color",
			"$description": "Disabled labels. Exempt from contrast minimums.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.5,
					.009,
					15.7
				],
				"alpha": 1
			}
		},
		"text-muted": {
			"$type": "color",
			"$description": "Secondary copy, labels, captions.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.83,
					.014,
					72.5
				],
				"alpha": 1
			}
		},
		"text-subtle": {
			"$type": "color",
			"$description": "Editor and terminal only: comments, line numbers, ANSI bright black.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.72,
					.012,
					53.6
				],
				"alpha": 1
			}
		},
		"warning": {
			"$type": "color",
			"$description": "Warning text and icons; always with a word or icon.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.15,
					98
				],
				"alpha": 1
			}
		},
		"warning-tint": {
			"$type": "color",
			"$description": "Warning callout and badge background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.134,
					98
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .16 }
		}
	},
	"{\"theme\":\"light\"}": {
		"accent": {
			"$type": "color",
			"$description": "Orange as a fill: the secondary accent.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.15,
					62
				],
				"alpha": 1
			}
		},
		"accent-text": {
			"$type": "color",
			"$description": "Orange as text or icon on any ground.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.108,
					62
				],
				"alpha": 1
			}
		},
		"ansi.0": {
			"$type": "color",
			"$description": "black",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"ansi.1": {
			"$type": "color",
			"$description": "red",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.19,
					28
				],
				"alpha": 1
			}
		},
		"ansi.2": {
			"$type": "color",
			"$description": "green",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.136,
					148
				],
				"alpha": 1
			}
		},
		"ansi.3": {
			"$type": "color",
			"$description": "yellow",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.097,
					98
				],
				"alpha": 1
			}
		},
		"ansi.4": {
			"$type": "color",
			"$description": "blue",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"ansi.5": {
			"$type": "color",
			"$description": "magenta",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"ansi.6": {
			"$type": "color",
			"$description": "cyan",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.081,
					210
				],
				"alpha": 1
			}
		},
		"ansi.7": {
			"$type": "color",
			"$description": "white",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.83,
					.014,
					72.5
				],
				"alpha": 1
			}
		},
		"ansi.8": {
			"$type": "color",
			"$description": "bright black",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.5,
					.009,
					15.7
				],
				"alpha": 1
			}
		},
		"ansi.9": {
			"$type": "color",
			"$description": "bright red",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.16,
					28
				],
				"alpha": 1
			}
		},
		"ansi.10": {
			"$type": "color",
			"$description": "bright green",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.113,
					148
				],
				"alpha": 1
			}
		},
		"ansi.11": {
			"$type": "color",
			"$description": "bright yellow",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.081,
					98
				],
				"alpha": 1
			}
		},
		"ansi.12": {
			"$type": "color",
			"$description": "bright blue",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"ansi.13": {
			"$type": "color",
			"$description": "bright magenta",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.16,
					355
				],
				"alpha": 1
			}
		},
		"ansi.14": {
			"$type": "color",
			"$description": "bright cyan",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.068,
					210
				],
				"alpha": 1
			}
		},
		"ansi.15": {
			"$type": "color",
			"$description": "bright white",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"bg": {
			"$type": "color",
			"$description": "Page and editor background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.018,
					96.6
				],
				"alpha": 1
			}
		},
		"bg-sunken": {
			"$type": "color",
			"$description": "Wells: code blocks and sidebars.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"border": {
			"$type": "color",
			"$description": "Decorative hairlines and dividers. Never the only edge of a control.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.9,
					.016,
					84.5
				],
				"alpha": 1
			}
		},
		"border-strong": {
			"$type": "color",
			"$description": "Control outlines; at least 3:1 on bg and surface.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.6,
					.009,
					32.9
				],
				"alpha": 1
			}
		},
		"cobalt.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.014,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.028,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.053,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.089,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.133,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.186,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.158,
					265
				],
				"alpha": 1
			}
		},
		"cobalt.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.158,
					265
				],
				"alpha": 1
			}
		},
		"cyan.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.026,
					210
				],
				"alpha": 1
			}
		},
		"cyan.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.041,
					210
				],
				"alpha": 1
			}
		},
		"cyan.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.059,
					210
				],
				"alpha": 1
			}
		},
		"cyan.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.12,
					210
				],
				"alpha": 1
			}
		},
		"cyan.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.12,
					210
				],
				"alpha": 1
			}
		},
		"cyan.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.112,
					210
				],
				"alpha": 1
			}
		},
		"cyan.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.097,
					210
				],
				"alpha": 1
			}
		},
		"cyan.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.081,
					210
				],
				"alpha": 1
			}
		},
		"cyan.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.068,
					210
				],
				"alpha": 1
			}
		},
		"cyan.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.054,
					210
				],
				"alpha": 1
			}
		},
		"cyan.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.042,
					210
				],
				"alpha": 1
			}
		},
		"danger": {
			"$type": "color",
			"$description": "Error and destructive text and icons; always with a word or icon.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.19,
					28
				],
				"alpha": 1
			}
		},
		"danger-tint": {
			"$type": "color",
			"$description": "Error callout and badge background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.19,
					28
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .12 }
		},
		"focus": {
			"$type": "color",
			"$description": "Focus ring: 2px solid, 2px offset.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"gold.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.038,
					98
				],
				"alpha": 1
			}
		},
		"gold.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.051,
					98
				],
				"alpha": 1
			}
		},
		"gold.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.073,
					98
				],
				"alpha": 1
			}
		},
		"gold.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.15,
					98
				],
				"alpha": 1
			}
		},
		"gold.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.15,
					98
				],
				"alpha": 1
			}
		},
		"gold.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.134,
					98
				],
				"alpha": 1
			}
		},
		"gold.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.116,
					98
				],
				"alpha": 1
			}
		},
		"gold.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.097,
					98
				],
				"alpha": 1
			}
		},
		"gold.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.081,
					98
				],
				"alpha": 1
			}
		},
		"gold.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.064,
					98
				],
				"alpha": 1
			}
		},
		"gold.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.05,
					98
				],
				"alpha": 1
			}
		},
		"green.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.04,
					148
				],
				"alpha": 1
			}
		},
		"green.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.054,
					148
				],
				"alpha": 1
			}
		},
		"green.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.078,
					148
				],
				"alpha": 1
			}
		},
		"green.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"green.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"green.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"green.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.16,
					148
				],
				"alpha": 1
			}
		},
		"green.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.136,
					148
				],
				"alpha": 1
			}
		},
		"green.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.113,
					148
				],
				"alpha": 1
			}
		},
		"green.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.09,
					148
				],
				"alpha": 1
			}
		},
		"green.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.07,
					148
				],
				"alpha": 1
			}
		},
		"highlight": {
			"$type": "color",
			"$description": "Pink as text or icon: UI accent for new or featured items.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"info": {
			"$type": "color",
			"$description": "Info text and icons; always with a word or icon.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.081,
					210
				],
				"alpha": 1
			}
		},
		"info-tint": {
			"$type": "color",
			"$description": "Info callout and badge background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.112,
					210
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .12 }
		},
		"link": {
			"$type": "color",
			"$description": "Inline links; always underlined.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"neutral.0": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.99,
					.018,
					100
				],
				"alpha": 1
			}
		},
		"neutral.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.018,
					96.6
				],
				"alpha": 1
			}
		},
		"neutral.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.945,
					.017,
					92.3
				],
				"alpha": 1
			}
		},
		"neutral.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.9,
					.016,
					84.5
				],
				"alpha": 1
			}
		},
		"neutral.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.83,
					.014,
					72.5
				],
				"alpha": 1
			}
		},
		"neutral.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.72,
					.012,
					53.6
				],
				"alpha": 1
			}
		},
		"neutral.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.6,
					.009,
					32.9
				],
				"alpha": 1
			}
		},
		"neutral.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.5,
					.009,
					15.7
				],
				"alpha": 1
			}
		},
		"neutral.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.41,
					.011,
					.3
				],
				"alpha": 1
			}
		},
		"neutral.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.33,
					.013,
					346.5
				],
				"alpha": 1
			}
		},
		"neutral.850": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.28,
					.014,
					337.9
				],
				"alpha": 1
			}
		},
		"neutral.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"neutral.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.205,
					.015,
					325
				],
				"alpha": 1
			}
		},
		"neutral.1000": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.17,
					.016,
					319
				],
				"alpha": 1
			}
		},
		"on-accent": {
			"$type": "color",
			"$description": "Text and icons on accent fills.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.17,
					.016,
					319
				],
				"alpha": 1
			}
		},
		"on-primary": {
			"$type": "color",
			"$description": "Text and icons on primary fills.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.99,
					.018,
					100
				],
				"alpha": 1
			}
		},
		"orange.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.019,
					62
				],
				"alpha": 1
			}
		},
		"orange.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.039,
					62
				],
				"alpha": 1
			}
		},
		"orange.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.074,
					62
				],
				"alpha": 1
			}
		},
		"orange.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.127,
					62
				],
				"alpha": 1
			}
		},
		"orange.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					62
				],
				"alpha": 1
			}
		},
		"orange.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.15,
					62
				],
				"alpha": 1
			}
		},
		"orange.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.129,
					62
				],
				"alpha": 1
			}
		},
		"orange.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.108,
					62
				],
				"alpha": 1
			}
		},
		"orange.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.09,
					62
				],
				"alpha": 1
			}
		},
		"orange.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.072,
					62
				],
				"alpha": 1
			}
		},
		"orange.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.056,
					62
				],
				"alpha": 1
			}
		},
		"pink.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.017,
					355
				],
				"alpha": 1
			}
		},
		"pink.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.034,
					355
				],
				"alpha": 1
			}
		},
		"pink.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.065,
					355
				],
				"alpha": 1
			}
		},
		"pink.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.114,
					355
				],
				"alpha": 1
			}
		},
		"pink.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"pink.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"pink.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"pink.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"pink.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.16,
					355
				],
				"alpha": 1
			}
		},
		"pink.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.128,
					355
				],
				"alpha": 1
			}
		},
		"pink.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.099,
					355
				],
				"alpha": 1
			}
		},
		"primary": {
			"$type": "color",
			"$description": "Brand cobalt as a fill: primary buttons, active nav, brand mark.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"primary-hover": {
			"$type": "color",
			"$description": "Hover and pressed fill of primary.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"primary-text": {
			"$type": "color",
			"$description": "Cobalt as text or icon on any ground.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"red.50": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.015,
					28
				],
				"alpha": 1
			}
		},
		"red.100": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.94,
					.03,
					28
				],
				"alpha": 1
			}
		},
		"red.200": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.058,
					28
				],
				"alpha": 1
			}
		},
		"red.300": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.82,
					.101,
					28
				],
				"alpha": 1
			}
		},
		"red.400": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.74,
					.159,
					28
				],
				"alpha": 1
			}
		},
		"red.500": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.19,
					28
				],
				"alpha": 1
			}
		},
		"red.600": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.56,
					.19,
					28
				],
				"alpha": 1
			}
		},
		"red.700": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.19,
					28
				],
				"alpha": 1
			}
		},
		"red.800": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.39,
					.16,
					28
				],
				"alpha": 1
			}
		},
		"red.900": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.31,
					.127,
					28
				],
				"alpha": 1
			}
		},
		"red.950": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.099,
					28
				],
				"alpha": 1
			}
		},
		"selection": {
			"$type": "color",
			"$description": "Text and list selection wash.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.053,
					265
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .7 }
		},
		"success": {
			"$type": "color",
			"$description": "Success text and icons; always with a word or icon.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.136,
					148
				],
				"alpha": 1
			}
		},
		"success-tint": {
			"$type": "color",
			"$description": "Success callout and badge background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.16,
					148
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .12 }
		},
		"surface": {
			"$type": "color",
			"$description": "Cards, panels, inputs, menus.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.99,
					.018,
					100
				],
				"alpha": 1
			}
		},
		"surface-raised": {
			"$type": "color",
			"$description": "Popovers, dialogs, menus over a surface.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.99,
					.018,
					100
				],
				"alpha": 1
			}
		},
		"syntax.attribute": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.108,
					62
				],
				"alpha": 1
			}
		},
		"syntax.builtin": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.081,
					210
				],
				"alpha": 1
			}
		},
		"syntax.comment": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.5,
					.009,
					15.7
				],
				"alpha": 1
			}
		},
		"syntax.constant": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.108,
					62
				],
				"alpha": 1
			}
		},
		"syntax.function": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.21,
					265
				],
				"alpha": 1
			}
		},
		"syntax.keyword": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"syntax.number": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.108,
					62
				],
				"alpha": 1
			}
		},
		"syntax.operator": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.41,
					.011,
					.3
				],
				"alpha": 1
			}
		},
		"syntax.parameter": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"syntax.property": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"syntax.punctuation": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.41,
					.011,
					.3
				],
				"alpha": 1
			}
		},
		"syntax.string": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.136,
					148
				],
				"alpha": 1
			}
		},
		"syntax.tag": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.17,
					355
				],
				"alpha": 1
			}
		},
		"syntax.type": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.081,
					210
				],
				"alpha": 1
			}
		},
		"syntax.variable": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"terminal.background": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.97,
					.018,
					96.6
				],
				"alpha": 1
			}
		},
		"terminal.cursor": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.15,
					62
				],
				"alpha": 1
			}
		},
		"terminal.cursor-text": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"terminal.foreground": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"terminal.selection-background": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.89,
					.053,
					265
				],
				"alpha": 1
			}
		},
		"terminal.selection-foreground": {
			"$type": "color",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"text": {
			"$type": "color",
			"$description": "Body text and headings.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.24,
					.015,
					331
				],
				"alpha": 1
			}
		},
		"text-disabled": {
			"$type": "color",
			"$description": "Disabled labels. Exempt from contrast minimums.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.72,
					.012,
					53.6
				],
				"alpha": 1
			}
		},
		"text-muted": {
			"$type": "color",
			"$description": "Secondary copy, labels, captions.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.41,
					.011,
					.3
				],
				"alpha": 1
			}
		},
		"text-subtle": {
			"$type": "color",
			"$description": "Editor and terminal only: comments, line numbers, ANSI bright black.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.5,
					.009,
					15.7
				],
				"alpha": 1
			}
		},
		"warning": {
			"$type": "color",
			"$description": "Warning text and icons; always with a word or icon.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.47,
					.097,
					98
				],
				"alpha": 1
			}
		},
		"warning-tint": {
			"$type": "color",
			"$description": "Warning callout and badge background.",
			"$value": {
				"colorSpace": "oklch",
				"components": [
					.65,
					.134,
					98
				],
				"alpha": 1
			},
			"$extensions": { "dev.kings.alpha": .14 }
		}
	}
};
const INPUT_DEFAULTS = { "theme": "dark" };
/** Produce a token set from a given input. */
const resolver = {
	apply(userInput) {
		if (!userInput || typeof userInput !== "object") throw new Error(`invalid input: ${userInput}`);
		const input = {
			...INPUT_DEFAULTS,
			...userInput
		};
		const inputKey = JSON.stringify(Object.fromEntries(Object.entries(input).sort((a, b) => a[0].localeCompare(b[0], "en-us", { numeric: true }))));
		return PERMUTATIONS[inputKey];
	},
	listPermutations() {
		return [{ "theme": "dark" }, { "theme": "light" }];
	}
};
// src/tokens.ts
const tokenNames = (tokens) => Object.keys(tokens);
/** Every token of one theme as an sRGB hex, with aliases already followed. */
function resolveTheme(theme) {
	const tokens = resolver.apply({ theme });
	const entries = tokenNames(tokens).map((name) => {
		const token = tokens[name];
		const { components, alpha: literalAlpha } = token.$value;
		const override = token.$extensions?.[ALPHA_EXTENSION];
		const alpha = typeof override === "number" ? override : literalAlpha;
		const color = oklch(components, alpha);
		return [name, {
			name,
			hex: toHex(color),
			oklch: [
				color.l,
				color.c,
				color.h ?? 0
			],
			alpha,
			description: token.$description
		}];
	});
	return Object.fromEntries(entries);
}
export { ALPHA_EXTENSION, CONTRAST_RULES, PALETTE_FAMILIES, TEXT_MINIMUM, THEMES, UI_MINIMUM, checkContrast, checkTheme, composite, contrast, contrastRules, cssVariable, isPaletteStep, resolveTheme };
