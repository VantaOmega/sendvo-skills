// Draws a design as a web page, and checks it for print.

import { BLEED_DESIGN_UNITS, DEFAULT_TREATMENT, LETTER_FORMAT, MAX_FREEFORM_POINTS, ROLE_DEFAULT_FONT, TEXT_BASELINES, TEXT_ROLES, boxOverlapsZone, chromeRectsFor, collectPostcardDesignErrors, downConvertToV2, findUploadedFontManifestConflict, formatFor, inSet, inkFreeZoneFor, isEddmPostcard, isFinishedArtworkBackBackground, isFontToken, isGoogleFontRef, isOrphanMailingWhiteShape, isPostalGuideElementId, isPostcardSize, isSafeGoogleFontRef, isStockImage, isUploadedFontRef, isValidGoogleFontFamily, isValidUnsplashAttribution, legibilityFloorDesignPx, lineLocalEndpoints, noInkZoneSeverity, noInkZones, normalizeDesign, normalizeLineArrows, qrSvgPathFor, rotatedRectBounds, typographyFor } from "./design-rules.mjs";
import { TEXT_COLUMN_GAP_PX, applyListMarkers, baselineShiftEm, baselineShiftPx, boxShadowFor, cropZoomFor, curveGlyphYPositions, curveLineGeometry, curveLineGroups, curvePathForLine, curveStyledChunks, curveTextCanUseEffect, curvedTextLines, dropShadowFilterFor, effectiveFocalFor, effectiveRunShadow, effectiveTextBaseline, fitTextSize, hasUnresolvedTokens, isSchedule, isScriptBaseline, layout, layoutPage, measureTextHeightLowerBound, measureTextHeightUpperBound, objectPositionFor, renderedTextSizePx, runBaselinePaint, runOverridesTextShadow, runsHaveBaselineOverrides, splitTextIntoStyledRuns, substituteTokens, textEffectShadowFor, textFitBasisForStyle, textFontResolver, textHighlightBackgroundFor, textOutlineShadowFor } from "./lettering.mjs";

function uploadedFontCssFamily(font) {
	return `Sendvo Licensed ${font.id}`;
}

const ROLE_TABLE = {
	ink: {
		screenVar: "var(--sv-pitch)",
		printHex: "#0A0A0A"
	},
	volt: {
		screenVar: "var(--sv-volt)",
		printHex: "#FF5722"
	},
	paper: {
		screenVar: "var(--sv-paper)",
		printHex: "#F7F5F0"
	},
	stone: {
		screenVar: "var(--sv-warm-gray)",
		printHex: "#76716F"
	},
	ash: {
		screenVar: "var(--sv-ash)",
		printHex: "#E5E3DD"
	}
};
const ROLE_SCREEN_HEX = {
	ink: "#0A0A0A",
	volt: "#FF5722",
	paper: "#F7F5F0",
	stone: "#76716F",
	ash: "#E5E3DD"
};
const SERIF_STACK = "'Iowan Old Style', Georgia, 'Times New Roman', serif";
const FONT_TABLE = {
	sans: {
		screen: "var(--sv-font-body)",
		print: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
	},
	serif: {
		screen: SERIF_STACK,
		print: SERIF_STACK
	},
	mono: {
		screen: "var(--sv-font-mono)",
		print: "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace"
	},
	handwritten: {
		screen: "var(--sv-font-handwritten)",
		print: "'Caveat', 'Bradley Hand', cursive"
	}
};
function resolveColor(role, surface, override, grayscale = false) {
	const hex = override?.[role];
	if (typeof hex === "string") return grayscale ? luminanceGray(hex) : hex;
	if (grayscale) return luminanceGray(surface === "screen" ? ROLE_SCREEN_HEX[role] : ROLE_TABLE[role].printHex);
	const entry = ROLE_TABLE[role];
	return surface === "screen" ? entry.screenVar : entry.printHex;
}
function resolveFont(ref, surface) {
	if (isFontToken(ref)) {
		const entry = FONT_TABLE[ref];
		return surface === "screen" ? entry.screen : entry.print;
	}
	if (isGoogleFontRef(ref) && isValidGoogleFontFamily(ref.google.family)) return `'${ref.google.family.replace(/'/g, "\\'")}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
	if (isUploadedFontRef(ref)) return `'${uploadedFontCssFamily(ref.uploaded)}'`;
	const fallback = FONT_TABLE.sans;
	return surface === "screen" ? fallback.screen : fallback.print;
}
function parseLiteralColor(color) {
	const hex = /^#([0-9a-fA-F]{3,8})$/.exec(color.trim());
	if (hex) {
		const d = hex[1];
		if (d.length === 3 || d.length === 4) return {
			r: parseInt(d[0] + d[0], 16),
			g: parseInt(d[1] + d[1], 16),
			b: parseInt(d[2] + d[2], 16),
			alpha: d.length === 4 ? d[3] + d[3] : null
		};
		if (d.length === 6 || d.length === 8) return {
			r: parseInt(d.slice(0, 2), 16),
			g: parseInt(d.slice(2, 4), 16),
			b: parseInt(d.slice(4, 6), 16),
			alpha: d.length === 8 ? d.slice(6, 8) : null
		};
		return null;
	}
	const fn = /^(rgb|rgba|hsl|hsla)\(\s*([^)]*?)\s*\)$/i.exec(color.trim());
	if (!fn) return null;
	const kind = fn[1].toLowerCase();
	const parts = fn[2].split(/[,\s/]+/).filter((p) => p.length > 0);
	if (parts.length < 3) return null;
	const alpha = parts.length > 3 ? parts[3] : null;
	if (kind === "rgb" || kind === "rgba") {
		const channel = (p) => {
			const n = parseFloat(p);
			if (!Number.isFinite(n)) return NaN;
			const v = p.endsWith("%") ? n / 100 * 255 : n;
			return Math.min(255, Math.max(0, Math.round(v)));
		};
		const [r, g, b] = [
			channel(parts[0]),
			channel(parts[1]),
			channel(parts[2])
		];
		if ([
			r,
			g,
			b
		].some((v) => Number.isNaN(v))) return null;
		return {
			r,
			g,
			b,
			alpha
		};
	}
	const h = parseFloat(parts[0]);
	const s = parseFloat(parts[1]) / 100;
	const l = parseFloat(parts[2]) / 100;
	if (![
		h,
		s,
		l
	].every(Number.isFinite)) return null;
	const c = (1 - Math.abs(2 * l - 1)) * Math.min(1, Math.max(0, s));
	const hp = (h % 360 + 360) % 360 / 60;
	const x = c * (1 - Math.abs(hp % 2 - 1));
	const [r1, g1, b1] = hp < 1 ? [
		c,
		x,
		0
	] : hp < 2 ? [
		x,
		c,
		0
	] : hp < 3 ? [
		0,
		c,
		x
	] : hp < 4 ? [
		0,
		x,
		c
	] : hp < 5 ? [
		x,
		0,
		c
	] : [
		c,
		0,
		x
	];
	const m = Math.min(1, Math.max(0, l)) - c / 2;
	const to255 = (v) => Math.min(255, Math.max(0, Math.round((v + m) * 255)));
	return {
		r: to255(r1),
		g: to255(g1),
		b: to255(b1),
		alpha
	};
}
function luminanceGray(color) {
	const parsed = parseLiteralColor(color);
	if (!parsed) return color;
	const y = Math.min(255, Math.max(0, Math.round(.2126 * parsed.r + .7152 * parsed.g + .0722 * parsed.b)));
	const yy = y.toString(16).padStart(2, "0");
	if (parsed.alpha === null) return `#${yy}${yy}${yy}`;
	if (/^[0-9a-fA-F]{2}$/.test(parsed.alpha)) return `#${yy}${yy}${yy}${parsed.alpha}`;
	return `rgba(${y}, ${y}, ${y}, ${parsed.alpha})`;
}

function parseHex(hex) {
	const m = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(hex.trim());
	if (!m) throw new Error(`Invalid hex color: ${hex}`);
	const h = m[1];
	const full = h.length === 3 ? h.replace(/(.)/g, "$1$1") : h;
	return {
		r: parseInt(full.slice(0, 2), 16),
		g: parseInt(full.slice(2, 4), 16),
		b: parseInt(full.slice(4, 6), 16)
	};
}
function toHex({ r, g, b }) {
	const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
	const hh = (n) => clamp(n).toString(16).padStart(2, "0");
	return `#${hh(r)}${hh(g)}${hh(b)}`.toUpperCase();
}
function mixHex(a, b, t) {
	const ca = parseHex(a);
	const cb = parseHex(b);
	return toHex({
		r: ca.r + (cb.r - ca.r) * t,
		g: ca.g + (cb.g - ca.g) * t,
		b: ca.b + (cb.b - ca.b) * t
	});
}
function channelLin(c8) {
	const c = c8 / 255;
	return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
}
function relativeLuminance(hex) {
	const { r, g, b } = parseHex(hex);
	return .2126 * channelLin(r) + .7152 * channelLin(g) + .0722 * channelLin(b);
}
function contrastRatio(a, b) {
	const la = relativeLuminance(a);
	const lb = relativeLuminance(b);
	const hi = Math.max(la, lb);
	const lo = Math.min(la, lb);
	return (hi + .05) / (lo + .05);
}
const STONE_T = .45;
const ASH_T = .85;
function derivePaletteOverride(core) {
	const ink = toHex(parseHex(core.dark));
	const paper = toHex(parseHex(core.light));
	return {
		ink,
		volt: toHex(parseHex(core.accent)),
		paper,
		stone: mixHex(ink, paper, STONE_T),
		ash: mixHex(ink, paper, ASH_T)
	};
}
const DEFAULT_MIN_CONTRAST = 4.5;
function adjustTextForContrast(text, background, minRatio) {
	if (contrastRatio(text, background) >= minRatio) return text;
	const black = "#000000";
	const white = "#FFFFFF";
	const extreme = contrastRatio(black, background) >= contrastRatio(white, background) ? black : white;
	const STEPS = 50;
	let candidate = text;
	for (let i = 1; i <= STEPS; i++) {
		candidate = mixHex(text, extreme, i / STEPS);
		if (contrastRatio(candidate, background) >= minRatio) return candidate;
	}
	return candidate;
}
const CSS_NAMED_COLORS = {
	aliceblue: "#F0F8FF",
	antiquewhite: "#FAEBD7",
	aqua: "#00FFFF",
	aquamarine: "#7FFFD4",
	azure: "#F0FFFF",
	beige: "#F5F5DC",
	bisque: "#FFE4C4",
	black: "#000000",
	blanchedalmond: "#FFEBCD",
	blue: "#0000FF",
	blueviolet: "#8A2BE2",
	brown: "#A52A2A",
	burlywood: "#DEB887",
	cadetblue: "#5F9EA0",
	chartreuse: "#7FFF00",
	chocolate: "#D2691E",
	coral: "#FF7F50",
	cornflowerblue: "#6495ED",
	cornsilk: "#FFF8DC",
	crimson: "#DC143C",
	cyan: "#00FFFF",
	darkblue: "#00008B",
	darkcyan: "#008B8B",
	darkgoldenrod: "#B8860B",
	darkgray: "#A9A9A9",
	darkgreen: "#006400",
	darkgrey: "#A9A9A9",
	darkkhaki: "#BDB76B",
	darkmagenta: "#8B008B",
	darkolivegreen: "#556B2F",
	darkorange: "#FF8C00",
	darkorchid: "#9932CC",
	darkred: "#8B0000",
	darksalmon: "#E9967A",
	darkseagreen: "#8FBC8F",
	darkslateblue: "#483D8B",
	darkslategray: "#2F4F4F",
	darkslategrey: "#2F4F4F",
	darkturquoise: "#00CED1",
	darkviolet: "#9400D3",
	deeppink: "#FF1493",
	deepskyblue: "#00BFFF",
	dimgray: "#696969",
	dimgrey: "#696969",
	dodgerblue: "#1E90FF",
	firebrick: "#B22222",
	floralwhite: "#FFFAF0",
	forestgreen: "#228B22",
	fuchsia: "#FF00FF",
	gainsboro: "#DCDCDC",
	ghostwhite: "#F8F8FF",
	gold: "#FFD700",
	goldenrod: "#DAA520",
	gray: "#808080",
	green: "#008000",
	greenyellow: "#ADFF2F",
	grey: "#808080",
	honeydew: "#F0FFF0",
	hotpink: "#FF69B4",
	indianred: "#CD5C5C",
	indigo: "#4B0082",
	ivory: "#FFFFF0",
	khaki: "#F0E68C",
	lavender: "#E6E6FA",
	lavenderblush: "#FFF0F5",
	lawngreen: "#7CFC00",
	lemonchiffon: "#FFFACD",
	lightblue: "#ADD8E6",
	lightcoral: "#F08080",
	lightcyan: "#E0FFFF",
	lightgoldenrodyellow: "#FAFAD2",
	lightgray: "#D3D3D3",
	lightgreen: "#90EE90",
	lightgrey: "#D3D3D3",
	lightpink: "#FFB6C1",
	lightsalmon: "#FFA07A",
	lightseagreen: "#20B2AA",
	lightskyblue: "#87CEFA",
	lightslategray: "#778899",
	lightslategrey: "#778899",
	lightsteelblue: "#B0C4DE",
	lightyellow: "#FFFFE0",
	lime: "#00FF00",
	limegreen: "#32CD32",
	linen: "#FAF0E6",
	magenta: "#FF00FF",
	maroon: "#800000",
	mediumaquamarine: "#66CDAA",
	mediumblue: "#0000CD",
	mediumorchid: "#BA55D3",
	mediumpurple: "#9370DB",
	mediumseagreen: "#3CB371",
	mediumslateblue: "#7B68EE",
	mediumspringgreen: "#00FA9A",
	mediumturquoise: "#48D1CC",
	mediumvioletred: "#C71585",
	midnightblue: "#191970",
	mintcream: "#F5FFFA",
	mistyrose: "#FFE4E1",
	moccasin: "#FFE4B5",
	navajowhite: "#FFDEAD",
	navy: "#000080",
	oldlace: "#FDF5E6",
	olive: "#808000",
	olivedrab: "#6B8E23",
	orange: "#FFA500",
	orangered: "#FF4500",
	orchid: "#DA70D6",
	palegoldenrod: "#EEE8AA",
	palegreen: "#98FB98",
	paleturquoise: "#AFEEEE",
	palevioletred: "#DB7093",
	papayawhip: "#FFEFD5",
	peachpuff: "#FFDAB9",
	peru: "#CD853F",
	pink: "#FFC0CB",
	plum: "#DDA0DD",
	powderblue: "#B0E0E6",
	purple: "#800080",
	rebeccapurple: "#663399",
	red: "#FF0000",
	rosybrown: "#BC8F8F",
	royalblue: "#4169E1",
	saddlebrown: "#8B4513",
	salmon: "#FA8072",
	sandybrown: "#F4A460",
	seagreen: "#2E8B57",
	seashell: "#FFF5EE",
	sienna: "#A0522D",
	silver: "#C0C0C0",
	skyblue: "#87CEEB",
	slateblue: "#6A5ACD",
	slategray: "#708090",
	slategrey: "#708090",
	snow: "#FFFAFA",
	springgreen: "#00FF7F",
	steelblue: "#4682B4",
	tan: "#D2B48C",
	teal: "#008080",
	thistle: "#D8BFD8",
	tomato: "#FF6347",
	turquoise: "#40E0D0",
	violet: "#EE82EE",
	wheat: "#F5DEB3",
	white: "#FFFFFF",
	whitesmoke: "#F5F5F5",
	yellow: "#FFFF00",
	yellowgreen: "#9ACD32"
};
function parseAlpha(raw) {
	if (raw === null) return 1;
	const trimmed = raw.trim();
	if (/^[0-9a-fA-F]{2}$/.test(trimmed)) return parseInt(trimmed, 16) / 255;
	if (trimmed.endsWith("%")) {
		const n = parseFloat(trimmed);
		return Number.isFinite(n) ? Math.max(0, Math.min(1, n / 100)) : null;
	}
	const n = parseFloat(trimmed);
	return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : null;
}
function normalizeCssColorToOpaqueHex(color, underHex) {
	const trimmed = color.trim();
	if (!trimmed) return null;
	const lower = trimmed.toLowerCase();
	if (lower === "transparent") return underHex;
	const named = Object.prototype.hasOwnProperty.call(CSS_NAMED_COLORS, lower) ? CSS_NAMED_COLORS[lower] : void 0;
	if (named) return named;
	const parsed = parseLiteralColor(trimmed);
	if (!parsed) return null;
	const alpha = parseAlpha(parsed.alpha);
	if (alpha === null) return null;
	if (alpha >= 1) return toHex(parsed);
	const under = parseHex(underHex);
	return toHex({
		r: parsed.r * alpha + under.r * (1 - alpha),
		g: parsed.g * alpha + under.g * (1 - alpha),
		b: parsed.b * alpha + under.b * (1 - alpha)
	});
}
function returnAddressColors(override) {
	const rawInk = resolveColor("ink", "print", override);
	const background = normalizeCssColorToOpaqueHex(resolveColor("paper", "print", override), "#FFFFFF") ?? "#FFFFFF";
	const ink = normalizeCssColorToOpaqueHex(rawInk, background);
	if (!ink) return {
		color: contrastRatio("#000000", background) >= contrastRatio("#FFFFFF", background) ? "#000000" : "#FFFFFF",
		background
	};
	return {
		color: adjustTextForContrast(ink, background, DEFAULT_MIN_CONTRAST),
		background
	};
}
function guardPaletteContrast(palette, pairs) {
	const working = { ...palette };
	const moved = /* @__PURE__ */ new Map();
	for (const pair of pairs) {
		const minRatio = pair.minRatio ?? 4.5;
		const before = working[pair.text];
		const background = working[pair.background];
		if (contrastRatio(before, background) >= minRatio) continue;
		const adjusted = adjustTextForContrast(before, background, minRatio);
		const label = `${pair.text}-on-${pair.background}`;
		if (adjusted !== before) working[pair.text] = adjusted;
		const entry = moved.get(pair.text);
		if (entry) {
			if (!entry.pairs.includes(label)) entry.pairs.push(label);
		} else moved.set(pair.text, {
			from: palette[pair.text],
			pairs: [label]
		});
	}
	const changes = [];
	for (const [role, { from, pairs: ps }] of moved) if (working[role] !== from) changes.push({
		role,
		from,
		to: working[role],
		pairs: ps
	});
	return {
		palette: working,
		changes
	};
}

function fitBasisFor(el, values) {
	const runs = fitRunsFor(el, values);
	return textFitBasisForStyle(runs ? runs.map((run) => run.text).join("") : substituteTokens(applyListMarkers(el.text ?? "", el.listStyle), values), el.textCase);
}
function fitRunsFor(el, values) {
	if (!(el.inlineStyleRanges?.length || el.inlineColorRanges?.length)) return void 0;
	return splitTextIntoStyledRuns(el.text ?? "", el.inlineStyleRanges, {
		legacyColorRanges: el.inlineColorRanges,
		listStyle: el.listStyle,
		mergeValues: values
	}).map((run) => ({
		...run,
		text: textFitBasisForStyle(run.text, el.textCase)
	}));
}
function fitTextElement(el, treatment, scale, basis, styledRuns) {
	const { ceilingPx, ...input } = textElementFitInput(el, treatment, basis, styledRuns);
	return fitTextSize({
		...input,
		boxW: el.box.w,
		boxH: el.box.h,
		ceilingPx,
		floorPx: legibilityFloorDesignPx(scale),
		columns: el.columns === 2 || el.columns === 3 || el.columns === 4 || el.columns === 5 || el.columns === 6 ? el.columns : 1,
		columnGutterPx: el.columnGutterPx
	});
}
function textElementPossibleHeight(el, treatment, basis, styledRuns, font) {
	if (typeof el.columns === "number" && el.columns > 1) return null;
	if (el.textEffect === "curve") return null;
	const { input, shiftPx } = textElementBoundInput(el, treatment, basis, styledRuns, font);
	return {
		heightPx: measureTextHeightUpperBound(input),
		shiftPx
	};
}
function textElementCertainHeight(el, treatment, basis, styledRuns, font) {
	if (typeof el.columns === "number" && el.columns > 1) return null;
	if (el.textEffect === "curve") return null;
	const { input, shiftPx } = textElementBoundInput(el, treatment, basis, styledRuns, font);
	return {
		heightPx: measureTextHeightLowerBound(input),
		shiftPx
	};
}
function textElementBoundInput(el, treatment, basis, styledRuns, font) {
	const role = el.role && inSet(TEXT_ROLES, el.role) ? el.role : void 0;
	const { ceilingPx, text, weight, lineHeight, letterSpacingEm, elementBaseline } = textElementFitInput(el, treatment, basis, styledRuns);
	return {
		input: {
			text,
			font,
			weight,
			styledRuns,
			sizePx: ceilingPx,
			lineHeight,
			letterSpacingEm,
			boxW: el.box.w,
			uppercase: el.textCase === "uppercase" || el.textCase !== "small-caps" && typographyFor(role, treatment ?? null).textTransform === "uppercase",
			smallCaps: el.textCase === "small-caps",
			elementBaseline
		},
		shiftPx: isScriptBaseline(el.baseline) && elementBaseline === void 0 ? ceilingPx * baselineShiftEm(el.baseline) : 0
	};
}
function textElementFitInput(el, treatment, basis, styledRuns) {
	const role = el.role && inSet(TEXT_ROLES, el.role) ? el.role : void 0;
	const base = typographyFor(role, treatment ?? null);
	const ceiling = typeof el.sizePx === "number" && Number.isFinite(el.sizePx) ? el.sizePx : base.sizePx;
	const elementBaseline = isScriptBaseline(el.baseline) ? el.baseline : void 0;
	const perRunBaseline = runsHaveBaselineOverrides(styledRuns) || runsHaveBaselineOverrides(el.inlineStyleRanges);
	const ceilingPx = perRunBaseline ? ceiling : renderedTextSizePx(ceiling, elementBaseline);
	const lineHeight = typeof el.lineHeight === "number" && Number.isFinite(el.lineHeight) ? el.lineHeight : base.lineHeight;
	const letterSpacingEm = typeof el.letterSpacingEm === "number" && Number.isFinite(el.letterSpacingEm) ? el.letterSpacingEm : Number.parseFloat(base.letterSpacing) || 0;
	return {
		text: basis,
		font: el.font ?? ROLE_DEFAULT_FONT[role ?? "body"],
		weight: el.weight ?? base.weight,
		styledRuns,
		lineHeight,
		letterSpacingEm,
		ceilingPx,
		...perRunBaseline && elementBaseline ? { elementBaseline } : {}
	};
}

const BUSINESS = new RegExp(`^your (?:(?:[a-z]+ ){1,2}co\\.|(?:${[
	"advisory|agency|auto shop|bakery|barbershop|bike collective|bike shop|birth center",
	"blood center|boutique|boxing gym|brand|brokerage|build lender|burger bar|business|café",
	"car wash|career center|caterers|charity run|chiro clinic|community closet|community group",
	"company|dance studio|dental office|detail shop|dojo|eatery|ev shop|eye center|fish house",
	"fitness club|food bank|garden club|garden show|green team|grill|gym|holiday helpers",
	"install shop|kitchen shop|lender team|lending team|library friends|loan office|loan team",
	"nail studio|neighborhood org|noodle bar|outfitter|parks group|pet shop|pizzeria",
	"property group|realty group|realty team|record shop|rei group|shop|smokehouse",
	"sports clinic|store|strength club|studio|tax office|tire shop|toy shop|trattoria|vet clinic"
].join("|")}))$`, "i");
const SIGNERS = new Set([
	"Avery Quinn",
	"Jordan Avery",
	"Riley Marsh",
	"Sam Calder"
]);
const EVENTS = new Set([
	"Dec 6–7 · Town Square · 40+ local makers",
	"First Sun · 8 AM · Main St lot",
	"Fridays · 7 PM · City Park · bring a blanket",
	"Sat · 10 AM · Town Square · free admission",
	"Saturdays · sundown · Riverside Park · free",
	"Sun · 1–4 PM · Elm St"
]);
const PHONES = [
	"(555) 201-4477",
	"(555) 204-8821",
	"(555) 208-3145",
	"(555) 209-6650"
];
function historicalSampleKinds(el) {
	if (el.kind !== "text" || !el.text) return [];
	const text = el.text.trim();
	if (PHONES.some((phone) => text.includes(phone))) return ["phone"];
	if (SIGNERS.has(text)) return ["person"];
	if (EVENTS.has(text)) return ["date"];
	return BUSINESS.test(text) ? ["business"] : [];
}

const SPACE = "[\\s.\\-\\u2010-\\u2013]";
const SAMPLE_PHONE = new RegExp(`(?<![\\d+])(?:\\+?1${SPACE}?)?(?:\\((\\d{3})\\)\\s?|(\\d{3})${SPACE}?)?555${SPACE}?0([0-4])\\d{2}(?!\\d)`, "g");
const TOLL_FREE = /^8(?:00|33|44|55|66|77|88)$/;
const isMadeUp = (paren, plain, block) => block === "1" || !TOLL_FREE.test(paren ?? plain ?? "");
function samplePhones(text) {
	return [...text.matchAll(SAMPLE_PHONE)].filter((m) => isMadeUp(m[1], m[2], m[3])).map((m) => m[0]);
}
function isSampleWebsite(value) {
	try {
		return /(?:^|\.)(?:example\.(?:com|net|org)|[^.]+\.example)$/i.test(new URL(value).hostname);
	} catch {
		return false;
	}
}
function placesOf(text, { kind, text: words }) {
	const found = [];
	const strict = kind === "offer" || kind === "date";
	for (let at = text.indexOf(words); at >= 0 && words; at = text.indexOf(words, at + 1)) {
		const end = at + words.length;
		const joined = /^[\p{L}\p{N}$]/u.test(words) && /[\p{L}\p{N}$]$/u.test(text.slice(0, at)) || /[\p{L}\p{N}]$/u.test(words) && /^(?:[\p{L}\p{N}%]|[.,]\d)/u.test(text.slice(end));
		if (!strict || !joined) found.push({
			start: at,
			end
		});
	}
	return found;
}
function factsInCopy({ text, sample = [] }) {
	if (!text) return [];
	const marked = sample.filter((fact) => placesOf(text, fact).length);
	const phones = samplePhones(text).filter((phone) => !marked.some((fact) => fact.kind === "phone" && fact.text === phone)).map((phone) => ({
		kind: "phone",
		text: phone
	}));
	return [...marked, ...phones];
}
function sampleFactsIn(el) {
	if (el.kind === "qr") return isSampleWebsite(el.value) ? [{
		kind: "website",
		text: el.value
	}] : [];
	if (el.kind === "table") return el.cells.flat().flatMap(factsInCopy);
	return el.kind === "text" ? factsInCopy(el) : [];
}

const TEMPLATE_QUALITY_EXEMPT_CODES = new Set([
	"autofit-overflow",
	"autofit-pending",
	"sample-offer",
	"sample-schedule",
	"starter-placeholder",
	"stock-stand-in",
	"table-overflow",
	"text-overflow-zone",
	"tiny-text"
]);
const TEMPLATE_SAVE_EXEMPT_CODES = new Set([
	...TEMPLATE_QUALITY_EXEMPT_CODES,
	"off-bounds",
	"check-on-top-address-missing"
]);
const LEGIBILITY_FLOOR_PT = 8;
const PX_TO_PT = 72 / 300;
const ZONE_MESSAGE = {
	barcode: "An item overlaps the mailing barcode area on the address side.",
	address: "An item overlaps the recipient address area on the address side.",
	indicia: "An item sits in the postage corner on the address side.",
	return: "An item sits in the return-address corner on the address side."
};
function finiteBox(box) {
	if (typeof box !== "object" || box === null) return false;
	const b = box;
	return Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.w) && Number.isFinite(b.h);
}
function textDesignUnitSize(el, role, treatment) {
	return typeof el.sizePx === "number" && Number.isFinite(el.sizePx) ? el.sizePx : typographyFor(role, treatment ?? null).sizePx;
}
function renderedTextSizeForPreflight(el, role, treatment) {
	const designSize = textDesignUnitSize(el, role, treatment);
	const elementBaseline = inSet(TEXT_BASELINES, el.baseline) ? el.baseline : void 0;
	let minRendered = renderedTextSizePx(designSize, elementBaseline);
	for (const range of el.inlineStyleRanges ?? []) {
		const rangeSize = typeof range.sizePx === "number" && Number.isFinite(range.sizePx) ? range.sizePx : designSize;
		const baseline = effectiveTextBaseline(range.baseline, elementBaseline);
		minRendered = Math.min(minRendered, renderedTextSizePx(rangeSize, baseline));
	}
	return minRendered;
}
function preflightBoxForElement(el, role, treatment) {
	if (el.kind !== "text") return el.box;
	const designSize = textDesignUnitSize(el, role, treatment);
	const elementBaseline = inSet(TEXT_BASELINES, el.baseline) ? el.baseline : void 0;
	let minShift = baselineShiftPx(designSize, elementBaseline);
	let maxShift = minShift;
	for (const range of el.inlineStyleRanges ?? []) {
		const shift = baselineShiftPx(typeof range.sizePx === "number" && Number.isFinite(range.sizePx) ? range.sizePx : designSize, effectiveTextBaseline(range.baseline, elementBaseline));
		minShift = Math.min(minShift, shift);
		maxShift = Math.max(maxShift, shift);
	}
	if (minShift === 0 && maxShift === 0) return el.box;
	return {
		...el.box,
		y: el.box.y + minShift,
		h: el.box.h + (maxShift - minShift)
	};
}
function preflightGeometryForElement(el, treatment) {
	const role = el.kind === "text" && inSet(TEXT_ROLES, el.role) ? el.role : void 0;
	return {
		box: rotatedRectBounds(preflightBoxForElement(el, role, treatment), el.rotation, el.box),
		role
	};
}
const STRESS_FIT_VALUE = "Higginbotham-Worthington";
function stressFitSource(el) {
	const values = new Map((el.tokens ?? []).map((t) => [t.key, STRESS_FIT_VALUE]));
	return {
		basis: fitBasisFor(el, values),
		runs: fitRunsFor(el, values)
	};
}
function fitSourceFor(opts) {
	const fitBasis = opts?.fitBasis;
	if (!fitBasis) return stressFitSource;
	return (el) => ({
		basis: fitBasis(el),
		runs: opts?.fitRuns?.(el)
	});
}
const MERGE_TOKEN_RE = /\{\{[^}]*\}\}/g;
function shortestFitSource(el, opts) {
	const source = opts?.fitBasis ? fitSourceFor(opts)(el) : {
		basis: fitBasisFor(el, void 0),
		runs: fitRunsFor(el, void 0)
	};
	return {
		basis: source.basis.replace(MERGE_TOKEN_RE, ""),
		runs: source.runs?.map((run) => ({
			...run,
			text: run.text.replace(MERGE_TOKEN_RE, "")
		}))
	};
}
function autoFitIssues(el, treatment, scale, fitSource) {
	if (el.autoFit !== true) return [];
	const issues = [];
	issues.push({
		code: "autofit-pending",
		message: "Per-person text sizing isn't ready to mail yet — turn off auto-fit on this text to send.",
		severity: "hard",
		elementId: el.id
	});
	const { basis, runs } = fitSource(el);
	if (!hasUnresolvedTokens(basis) && !fitTextElement(el, treatment, scale, basis, runs).fits) issues.push({
		code: "autofit-overflow",
		message: "Some text is too long to fit even at the smallest readable size — make its box bigger, raise its size, or shorten the text.",
		severity: "hard",
		elementId: el.id
	});
	return issues;
}
function textSpillHeights(el, treatment, font, opts) {
	const source = fitSourceFor(opts)(el);
	if (source.basis.trim() === "") return null;
	const printTreatment = treatment ?? "classic";
	const possible = textElementPossibleHeight(el, printTreatment, source.basis, source.runs, font);
	if (!possible) return null;
	const shortest = shortestFitSource(el, opts);
	const certain = shortest.basis.trim() === "" ? null : textElementCertainHeight(el, printTreatment, shortest.basis, shortest.runs, font);
	return {
		possible: {
			...possible,
			heightPx: Math.max(possible.heightPx, certain?.heightPx ?? 0)
		},
		certain
	};
}
const TEXT_SPILL_MESSAGE = {
	barcode: "Some text is taller than its box and runs into the mailing barcode area on the address side — make the box bigger, shrink the text, or shorten it.",
	address: "Some text is taller than its box and runs into the recipient address area on the address side — make the box bigger, shrink the text, or shorten it."
};
const TEXT_SPILL_RISK_MESSAGE = {
	barcode: "Some text may be taller than its box and could run into the mailing barcode area on the address side — make the box bigger, shrink the text, or shorten it.",
	address: "Some text may be taller than its box and could run into the recipient address area on the address side — make the box bigger, shrink the text, or shorten it."
};
function printedContentFootprint(el, content) {
	const y = el.flipY === true ? el.box.y + el.box.h - content.heightPx : el.box.y;
	const footprint = rotatedRectBounds({
		...el.box,
		y,
		h: content.heightPx
	}, el.rotation, el.box);
	return {
		...footprint,
		y: footprint.y + content.shiftPx
	};
}
function textSpillIssues(el, storedFootprint, zones, treatment, font, opts) {
	if (el.autoFit === true) return [];
	const hard = zones.filter((zone) => noInkZoneSeverity(zone.id) === "hard");
	if (hard.length === 0) return [];
	const heights = textSpillHeights(el, treatment, font, opts);
	if (heights === null || heights.possible.heightPx <= el.box.h + .5) return [];
	const possibleInk = printedContentFootprint(el, heights.possible);
	const certainInk = heights.certain && heights.certain.heightPx > el.box.h + .5 ? printedContentFootprint(el, heights.certain) : null;
	const issues = [];
	for (const zone of hard) {
		if (boxOverlapsZone(storedFootprint, zone)) continue;
		if (certainInk && boxOverlapsZone(certainInk, zone)) issues.push({
			code: "text-overflow-zone",
			message: TEXT_SPILL_MESSAGE[zone.id] ?? ZONE_MESSAGE[zone.id],
			severity: "soft",
			elementId: el.id
		});
		else if (boxOverlapsZone(possibleInk, zone)) issues.push({
			code: "text-overflow-zone",
			message: TEXT_SPILL_RISK_MESSAGE[zone.id] ?? ZONE_MESSAGE[zone.id],
			severity: "soft",
			elementId: el.id
		});
	}
	return issues;
}
const BLANK_STARTER_COPY = {
	headline: "Your headline here",
	body: "Add a short message or special offer. Tell neighbors what you do and why they should call.",
	imageLabel: "Add your image",
	logoLabel: "Your logo",
	offer: "Your offer or headline here",
	contact: "Your Business Name\n(555) 555-0123\nyourwebsite.com"
};
const STARTER_PLACEHOLDER_TEXT = new Set(Object.values(BLANK_STARTER_COPY));
function isStarterPlaceholderText(text) {
	return STARTER_PLACEHOLDER_TEXT.has(text.trim());
}
const LETTER_SAMPLE_RETURN_ADDRESS = "123 Main Street\nYour City, ST 00000";
const SAMPLE_FACT_MESSAGE = {
	business: "This still shows the example business name. Add yours.",
	phone: "This still shows a made-up phone number. Add yours.",
	person: "This is still signed by a made-up person. Add the sender’s name.",
	website: "This QR code still opens an example page. Add your web address or delete the code.",
	address: "This still shows an example address. Add yours.",
	place: "This still shows an example address. Add the one your mail is about.",
	license: "This still shows a made-up license number. Add yours or delete the line.",
	date: "This still shows an example date. Add yours.",
	offer: "This offer came with the template. Change it, or confirm that you make it.",
	schedule: "This day or time came with the template. Change it, or confirm it."
};
function sampleFactIssues(el, opts) {
	if (opts?.copyApproved) return [];
	const kinds = new Set([...sampleFactsIn(el).map(({ kind, of, text }) => kind === "offer" && isSchedule(of ?? text) ? "schedule" : kind), ...historicalSampleKinds(el)]);
	if (el.kind === "text" && el.text?.trim() === "123 Main Street\nYour City, ST 00000") kinds.delete("address");
	return [...kinds].map((kind) => ({
		code: kind === "offer" || kind === "schedule" ? `sample-${kind}` : "starter-placeholder",
		message: SAMPLE_FACT_MESSAGE[kind],
		severity: "hard",
		elementId: el.id
	}));
}
function standInIssues(el, opts) {
	if (el.kind !== "image" || !el.standIn || opts?.copyApproved) return [];
	return [{
		code: "stock-stand-in",
		message: "This is a stock photo. Show the home, place, vehicle or person your mail is about, or confirm the stock photo.",
		severity: "hard",
		elementId: el.id
	}];
}
function preflightDesign(design, opts) {
	const hardBlocks = [];
	const softWarnings = [];
	for (const message of collectPostcardDesignErrors(design)) hardBlocks.push({
		code: "structural",
		message,
		severity: "hard"
	});
	if (!isPostcardSize(design.size)) return toResult(hardBlocks, softWarnings);
	const fmt = formatFor(design.size);
	const bleed = BLEED_DESIGN_UNITS;
	for (const side of ["front", "back"]) {
		const surface = design[side];
		if (!surface || !Array.isArray(surface.elements)) continue;
		const zones = noInkZones(design.size, side, design.deliveryMethod);
		const fontFor = textFontResolver(design.treatment, side);
		for (const el of surface.elements) {
			if (!el) continue;
			if (side === "back" && isPostalGuideElementId(el.id)) continue;
			if (!finiteBox(el.box)) continue;
			const { box, role } = preflightGeometryForElement(el, design.treatment);
			const partnerMaskedPanel = side === "back" && isFinishedArtworkBackBackground(el) ? inkFreeZoneFor(design.size, design.deliveryMethod) : null;
			if (box.x < -bleed || box.y < -bleed || box.x + box.w > fmt.designW + bleed || box.y + box.h > fmt.designH + bleed) hardBlocks.push({
				code: "off-bounds",
				message: "An item extends past the printable area and would be cut off.",
				severity: "hard",
				side,
				elementId: el.id
			});
			for (const zone of zones) {
				if (!boxOverlapsZone(box, zone)) continue;
				if (partnerMaskedPanel && rectContains(partnerMaskedPanel, zone)) continue;
				const issue = {
					code: `zone-${zone.id}`,
					message: ZONE_MESSAGE[zone.id],
					severity: noInkZoneSeverity(zone.id),
					side,
					elementId: el.id
				};
				(issue.severity === "hard" ? hardBlocks : softWarnings).push(issue);
			}
			for (const issue of [...sampleFactIssues(el, opts), ...standInIssues(el, opts)]) (issue.severity === "hard" ? hardBlocks : softWarnings).push({
				...issue,
				side
			});
			if (el.kind === "text") {
				if (renderedTextSizeForPreflight(el, role, design.treatment) * fmt.scale * PX_TO_PT < LEGIBILITY_FLOOR_PT) hardBlocks.push({
					code: "tiny-text",
					message: "Some text is too small to print clearly.",
					severity: "hard",
					side,
					elementId: el.id
				});
				if (typeof el.text === "string" && isStarterPlaceholderText(el.text) && !samplePhones(el.text).length) hardBlocks.push({
					code: "starter-placeholder",
					message: "This box still shows sample text, which would print on every card.",
					severity: "hard",
					side,
					elementId: el.id
				});
				for (const issue of autoFitIssues(el, design.treatment, fmt.scale, fitSourceFor(opts))) hardBlocks.push({
					...issue,
					side
				});
				for (const issue of textSpillIssues(el, box, zones, design.treatment, fontFor(el), opts)) (issue.severity === "hard" ? hardBlocks : softWarnings).push({
					...issue,
					side
				});
			}
		}
	}
	return toResult(hardBlocks, softWarnings);
}
function rectContains(outer, inner) {
	return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;
}
function toResult(hardBlocks, softWarnings) {
	return {
		hardBlocks,
		softWarnings,
		ok: hardBlocks.length === 0
	};
}

function isFullBleed(node, designW, designH) {
	const { x, y, w, h } = node.box;
	return x <= 1 && y <= 1 && w >= designW - 1 && h >= designH - 1;
}
function backgroundRole(nodes, designW, designH) {
	for (const n of nodes) if (n.kind === "shape" && isFullBleed(n, designW, designH)) return n.colorRole ?? null;
	return null;
}
function usedRolePairs(design) {
	if (design.schemaVersion === 3) {
		const v2 = downConvertToV2(design);
		return v2 ? usedRolePairs(v2) : [];
	}
	const seen = /* @__PURE__ */ new Set();
	const pairs = [];
	for (const surface of ["front", "back"]) {
		const { nodes, designW, designH } = layout(design, surface, design.size);
		const bg = backgroundRole(nodes, designW, designH);
		if (!bg) continue;
		for (const n of nodes) {
			if (n.kind !== "text") continue;
			if (n.color) continue;
			if (n.id === "__bg") continue;
			const text = n.colorRole;
			if (text === bg) continue;
			const key = `${text}-on-${bg}`;
			if (seen.has(key)) continue;
			seen.add(key);
			pairs.push({
				text,
				background: bg
			});
		}
	}
	return pairs;
}
function applyPaletteOverride(design, core) {
	const { palette, changes } = guardPaletteContrast(derivePaletteOverride(core), usedRolePairs(design));
	return {
		design: {
			...design,
			paletteOverride: palette
		},
		warnings: changes
	};
}

const TOKEN_WEBFONT = {
	sans: "Inter",
	mono: "JetBrains Mono",
	handwritten: "Caveat",
	serif: null
};
const LEGACY_TOKEN_WEIGHTS = {
	sans: [
		400,
		500,
		600
	],
	handwritten: [400, 500],
	mono: [400]
};
const GOOGLE_BASE_WEIGHTS = [400, 600];
const CSS2_BASE = "https://fonts.googleapis.com/css2?";
const MAX_URL_LEN = 2e3;
function familyForRef(ref) {
	if (isFontToken(ref)) return TOKEN_WEBFONT[ref];
	if (isSafeGoogleFontRef(ref)) return ref.google.family;
	return null;
}
function mergeEntry(map, family, weights, italic) {
	let entry = map.get(family);
	if (!entry) {
		entry = {
			family,
			weights: [],
			italic: false
		};
		map.set(family, entry);
	}
	for (const w of weights) if (!entry.weights.includes(w)) entry.weights.push(w);
	if (italic) entry.italic = true;
}
function ingestTextNode(map, node, legacyRunFonts) {
	if (node.kind !== "text") return;
	ingestFontRef(map, node.fontRef, node.typography.weight ?? 400, node.italic === true);
	for (const run of node.inlineStyleRuns ?? []) {
		if (legacyRunFonts && !run.font) continue;
		ingestFontRef(map, run.font ?? node.fontRef, run.weight ?? node.typography.weight ?? 400, (run.italic ?? node.italic) === true);
	}
}
function ingestFontRef(map, ref, weight, italic) {
	const family = familyForRef(ref);
	if (!family) return;
	if (isFontToken(ref)) {
		const legacyWeights = LEGACY_TOKEN_WEIGHTS[ref];
		if (legacyWeights) mergeEntry(map, family, legacyWeights, italic);
		return;
	}
	const weights = new Set(GOOGLE_BASE_WEIGHTS);
	if (weight === 500 || weight === 600) weights.add(weight);
	else if (weight !== 400) weights.add(weight);
	mergeEntry(map, family, [...weights], italic);
}
function ingestNodes(map, nodes, legacyRunFonts) {
	for (const node of nodes) ingestTextNode(map, node, legacyRunFonts);
}
function ingestUploadedFontNodes(map, nodes) {
	for (const node of nodes) {
		if (node.kind !== "text") continue;
		const uses = [{
			ref: node.fontRef,
			weight: node.typography.weight ?? 400,
			style: node.italic === true ? "italic" : "normal"
		}, ...(node.inlineStyleRuns ?? []).map((run) => ({
			ref: run.font ?? node.fontRef,
			weight: run.weight ?? node.typography.weight ?? 400,
			style: (run.italic ?? node.italic) === true ? "italic" : "normal"
		}))];
		for (const { ref, style, weight } of uses) {
			if (!isUploadedFontRef(ref)) continue;
			const key = `${ref.uploaded.id}:${weight}:${style}`;
			if (map.has(key)) continue;
			const approvedFace = ref.uploaded.faces.find((face) => face.weight === weight && face.style === style);
			map.set(key, {
				family: ref.uploaded.family,
				familyId: ref.uploaded.id,
				weight,
				style,
				face: approvedFace ? {
					...approvedFace,
					family: uploadedFontCssFamily(ref.uploaded)
				} : null
			});
		}
	}
}
function collectUploadedFontRequirements(design) {
	const manifestConflict = findUploadedFontManifestConflict(design);
	if (manifestConflict) return [{
		family: manifestConflict.family,
		familyId: manifestConflict.familyId,
		weight: 400,
		style: "normal",
		face: null,
		failure: "inconsistent-manifest"
	}];
	const map = /* @__PURE__ */ new Map();
	if (design.schemaVersion === 3) {
		const pageCount = Array.isArray(design.pages) ? design.pages.length : 0;
		for (let index = 0; index < pageCount; index++) ingestUploadedFontNodes(map, layoutPage(design, index).nodes);
	} else {
		ingestUploadedFontNodes(map, layout(design, "front", design.size).nodes);
		ingestUploadedFontNodes(map, layout(design, "back", design.size).nodes);
	}
	return [...map.values()];
}
function collectFontRefs(design, legacyRunFonts = false) {
	const map = /* @__PURE__ */ new Map();
	if (design.schemaVersion === 3) {
		const pageCount = Array.isArray(design.pages) ? design.pages.length : 0;
		for (let i = 0; i < pageCount; i++) ingestNodes(map, layoutPage(design, i).nodes, legacyRunFonts);
	} else {
		const v2 = design;
		ingestNodes(map, layout(v2, "front", v2.size).nodes, legacyRunFonts);
		ingestNodes(map, layout(v2, "back", v2.size).nodes, legacyRunFonts);
	}
	return [...map.values()].map((e) => ({
		...e,
		weights: [...e.weights].sort((a, b) => a - b)
	}));
}
function collectUploadedFontRefs(design) {
	const map = /* @__PURE__ */ new Map();
	for (const requirement of collectUploadedFontRequirements(design)) if (requirement.face) map.set(requirement.face.id, requirement.face);
	return [...map.values()];
}
function encodeFamily(name) {
	return encodeURIComponent(name).replace(/%20/g, "+");
}
function entryToQueryParam(entry) {
	const fam = encodeFamily(entry.family);
	if (!entry.italic) return `family=${fam}:wght@${entry.weights.join(";")}`;
	const tuples = [];
	for (const w of entry.weights) tuples.push(`0,${w}`, `1,${w}`);
	return `family=${fam}:ital,wght@${tuples.join(";")}`;
}
function buildGoogleFontsLinkUrl(entries) {
	if (entries.length === 0) return "";
	return `${CSS2_BASE}${entries.map(entryToQueryParam).join("&")}&display=swap`;
}
function splitOversizedEntry(entry) {
	if (buildGoogleFontsLinkUrl([entry]).length <= MAX_URL_LEN) return [entry];
	if (entry.weights.length > 1) {
		const mid = Math.ceil(entry.weights.length / 2);
		return [{
			...entry,
			weights: entry.weights.slice(0, mid)
		}, {
			...entry,
			weights: entry.weights.slice(mid)
		}];
	}
	if (entry.italic) return [{
		...entry,
		italic: false
	}, {
		...entry,
		weights: [entry.weights[0] ?? 400],
		italic: true
	}];
	return [entry];
}
function buildGoogleFontsLinkUrls(entries) {
	if (entries.length === 0) return [];
	const urls = [];
	let batch = [];
	for (const entry of entries) {
		const candidate = [...batch, entry];
		if (buildGoogleFontsLinkUrl(candidate).length > MAX_URL_LEN && batch.length > 0) {
			urls.push(...expandEntriesToUrls(batch));
			batch = [entry];
		} else batch = candidate;
	}
	if (batch.length > 0) urls.push(...expandEntriesToUrls(batch));
	return urls;
}
function expandEntriesToUrls(entries) {
	const out = [];
	for (const entry of entries) {
		const queue = [entry];
		while (queue.length > 0) {
			const current = queue.shift();
			const url = buildGoogleFontsLinkUrl([current]);
			if (url.length <= MAX_URL_LEN) {
				out.push(url);
				continue;
			}
			const split = splitOversizedEntry(current);
			if (split.length === 1 && split[0].weights.length === current.weights.length) {
				out.push(url);
				continue;
			}
			queue.unshift(...split);
		}
	}
	return out;
}
function escapeHref(url) {
	return url.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}
function googleFontsHeadLinks(design, legacyRunFonts = false) {
	const urls = buildGoogleFontsLinkUrls(collectFontRefs(design, legacyRunFonts));
	const preconnect = `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />`;
	if (urls.length === 0) return preconnect;
	return `${preconnect}\n${urls.map((url) => `<link rel="stylesheet" href="${escapeHref(url)}" />`).join("\n")}`;
}
function escapeCssString(value) {
	return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}
function escapeCssUrl$1(value) {
	return value.replace(/\\/g, "\\\\").replace(/"/g, "\\\"");
}
function uploadedFontsHeadStyles(design) {
	const faces = collectUploadedFontRefs(design);
	if (faces.length === 0) return "";
	return `<style data-sendvo-uploaded-fonts>\n${faces.map((face) => `@font-face { font-family: '${escapeCssString(face.family)}'; src: url("${escapeCssUrl$1(face.url)}") format('${face.format}'); font-style: ${face.style}; font-weight: ${face.weight}; font-display: block; }`).join("\n")}\n</style>`;
}

function star(cx, cy, r, points) {
	const innerR = r * .4;
	const step = Math.PI / points;
	const coords = [];
	for (let i = 0; i < points * 2; i++) {
		const radius = i % 2 === 0 ? r : innerR;
		const angle = i * step - Math.PI / 2;
		coords.push(`${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`);
	}
	return coords.join(" ");
}
const OUTLINE_STROKE_WIDTH = 3;
function strokePattern(style, width) {
	if (style === "dotted") return {
		strokeDasharray: `0 ${Math.max(2, width * 2)}`,
		strokeLinecap: "round"
	};
	if (style === "dashed") return { strokeDasharray: `${Math.max(2, width * 3)} ${Math.max(2, width * 2)}` };
	return {};
}
function primitivePaint(p, fill, color, outline) {
	if (p.paint === "stroke") {
		const width = p.strokeWidth ?? 3;
		return {
			fill: p.strokeRound ? "none" : void 0,
			stroke: color,
			strokeWidth: width,
			roundCaps: p.strokeRound,
			...strokePattern(outline?.style, width)
		};
	}
	if (fill === "outline") {
		const width = outline && outline.width > 0 ? outline.width : 3;
		return {
			fill: "none",
			stroke: color,
			strokeWidth: width,
			...strokePattern(outline?.style, width)
		};
	}
	if (outline && outline.width > 0 && !p.separateStroke) return {
		fill: color,
		stroke: outline.color,
		strokeWidth: outline.width,
		...strokePattern(outline.style, outline.width)
	};
	return { fill: color };
}
const FADE_STOPS = [
	[0, 1],
	[.2, .94],
	[.4, .75],
	[.6, .45],
	[.8, .16],
	[1, 0]
];
function fadeGradient(to, color) {
	const [x1, y1, x2, y2] = {
		left: [
			1,
			0,
			0,
			0
		],
		right: [
			0,
			0,
			1,
			0
		],
		up: [
			0,
			1,
			0,
			0
		],
		down: [
			0,
			0,
			0,
			1
		]
	}[to];
	return {
		id: `fade-${to}-${color.replace(/[^\w]+/g, "-")}`,
		vector: {
			x1,
			y1,
			x2,
			y2
		},
		stops: FADE_STOPS.map(([offset, opacity]) => ({
			offset,
			opacity
		}))
	};
}
function shapePrimitives(kind, w, h, freeform) {
	const cx = w / 2;
	const cy = h / 2;
	const r = Math.min(w, h) / 2;
	const fill = (tag, attrs) => ({
		tag,
		attrs,
		paint: "fill"
	});
	switch (kind) {
		case "freeform": {
			const points = freeform?.points;
			if (!Array.isArray(points) || points.length < 2 || points.length > 5e3 || !Number.isFinite(w) || !Number.isFinite(h)) return [];
			for (let index = 0; index < points.length; index += 1) {
				if (!Object.prototype.hasOwnProperty.call(points, index)) return [];
				const point = points[index];
				if (point === null || typeof point !== "object" || !("x" in point) || !("y" in point) || !Number.isFinite(point.x) || !Number.isFinite(point.y) || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return [];
			}
			const d = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x * w} ${point.y * h}`).join(" ");
			const closedPath = `${d} Z`;
			const stroke = {
				tag: "path",
				attrs: { d: freeform?.filled ? closedPath : d },
				paint: "stroke",
				strokeWidth: freeform?.strokeWidth ?? 4,
				strokeRound: true
			};
			return freeform?.filled ? [{
				...fill("path", { d: closedPath }),
				separateStroke: true
			}, stroke] : [stroke];
		}
		case "rectangle": return [fill("rect", {
			width: w,
			height: h
		})];
		case "rounded-rect": return [fill("rect", {
			width: w,
			height: h,
			rx: Math.min(w, h) * .12
		})];
		case "circle": return [fill("circle", {
			cx,
			cy,
			r
		})];
		case "oval": return [fill("ellipse", {
			cx,
			cy,
			rx: w / 2,
			ry: h / 2
		})];
		case "line": return linePrimitives(w, h, freeform);
		case "arrow": return [fill("polygon", { points: `0,${h * .3} ${w * .7},${h * .3} ${w * .7},0 ${w},${cy} ${w * .7},${h} ${w * .7},${h * .7} 0,${h * .7}` })];
		case "arrow-up": return [fill("polygon", { points: `${cx},0 ${w},${h * .4} ${w * .7},${h * .4} ${w * .7},${h} ${w * .3},${h} ${w * .3},${h * .4} 0,${h * .4}` })];
		case "arrow-down": return [fill("polygon", { points: `${cx},${h} ${w},${h * .6} ${w * .7},${h * .6} ${w * .7},0 ${w * .3},0 ${w * .3},${h * .6} 0,${h * .6}` })];
		case "arrow-left": return [fill("polygon", { points: `0,${cy} ${w * .3},0 ${w * .3},${h * .3} ${w},${h * .3} ${w},${h * .7} ${w * .3},${h * .7} ${w * .3},${h}` })];
		case "burst": return [fill("polygon", { points: star(cx, cy, r, 12) })];
		case "triangle": return [fill("polygon", { points: `${cx},0 ${w},${h} 0,${h}` })];
		case "diamond": return [fill("polygon", { points: `${cx},0 ${w},${cy} ${cx},${h} 0,${cy}` })];
		case "hexagon": {
			const sx = w * .25;
			const ex = w * .75;
			return [fill("polygon", { points: `${sx},0 ${ex},0 ${w},${cy} ${ex},${h} ${sx},${h} 0,${cy}` })];
		}
		case "heart": return [fill("path", { d: `M ${cx} ${h * .85} C ${w * .1} ${h * .55}, 0 ${h * .25}, ${cx * .5} ${h * .18} C ${cx} ${h * .05}, ${cx} ${h * .35}, ${cx} ${h * .4} C ${cx} ${h * .35}, ${cx} ${h * .05}, ${w * .75} ${h * .18} C ${w} ${h * .25}, ${w * .9} ${h * .55}, ${cx} ${h * .85} Z` })];
		case "plus": return [fill("rect", {
			x: w * .4,
			y: 0,
			width: w * .2,
			height: h
		}), fill("rect", {
			x: 0,
			y: h * .4,
			width: w,
			height: h * .2
		})];
		case "check": return [{
			tag: "polyline",
			attrs: { points: `${w * .15},${h * .55} ${w * .4},${h * .8} ${w * .85},${h * .2}` },
			paint: "stroke",
			strokeWidth: Math.max(2, w * .08),
			strokeRound: true
		}];
		case "asterisk": return [fill("polygon", { points: star(cx, cy, r, 8) })];
		default: return [];
	}
}
function linePrimitives(w, h, options) {
	const hasEnds = options?.lineEnds !== void 0;
	const local = lineLocalEndpoints(w, h, options?.lineEnds);
	const strokeWidth = hasEnds ? Math.max(1, typeof options?.strokeWidth === "number" && Number.isFinite(options.strokeWidth) ? options.strokeWidth : 2) : Math.max(1, h);
	const shaft = {
		tag: "line",
		attrs: {
			x1: local.x1,
			y1: local.y1,
			x2: local.x2,
			y2: local.y2
		},
		paint: "stroke",
		strokeWidth,
		...hasEnds ? { strokeRound: true } : {}
	};
	if (!hasEnds) return [shaft];
	const arrows = normalizeLineArrows(options?.lineArrows);
	if (arrows === "none") return [shaft];
	const heads = [];
	if (arrows === "start" || arrows === "both") heads.push(arrowHeadPolygon(local.x1, local.y1, local.x2, local.y2, strokeWidth));
	if (arrows === "end" || arrows === "both") heads.push(arrowHeadPolygon(local.x2, local.y2, local.x1, local.y1, strokeWidth));
	return [shaft, ...heads];
}
function arrowHeadPolygon(tipX, tipY, fromX, fromY, strokeWidth) {
	const dx = tipX - fromX;
	const dy = tipY - fromY;
	const length = Math.hypot(dx, dy) || 1;
	const ux = dx / length;
	const uy = dy / length;
	const headLen = Math.max(4, strokeWidth * 3.2);
	const headHalf = Math.max(2.5, strokeWidth * 2.2);
	const baseX = tipX - ux * headLen;
	const baseY = tipY - uy * headLen;
	const px = -uy * headHalf;
	const py = ux * headHalf;
	return {
		tag: "polygon",
		attrs: { points: `${tipX},${tipY} ${baseX + px},${baseY + py} ${baseX - px},${baseY - py}` },
		paint: "fill"
	};
}

const IDENTITY_GEOMETRY = {
	scale: 1,
	offsetX: 0,
	offsetY: 0,
	unit: "px"
};
const PRINT_DPI = 300;
function renderPostcardHtml(design, side, options) {
	const v2 = normalizeDesign(design);
	const size = options.size ?? v2.size ?? "4x6";
	const fmt = formatFor(size);
	const outerW = fmt.printW / PRINT_DPI;
	const outerH = fmt.printH / PRINT_DPI;
	const geometry = {
		scale: fmt.widthIn / fmt.designW,
		offsetX: (outerW - fmt.widthIn) / 2,
		offsetY: (outerH - fmt.heightIn) / 2,
		unit: "in"
	};
	const inner = side === "front" ? renderFront(v2, size, options.mergeValues, options.fitTokens, geometry) : renderBack(v2, options.sender, size, options.mergeValues, options.recipient, options.fitTokens, geometry, options.postalChrome === "preview");
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Postcard ${side}</title>
${googleFontsHeadLinks(v2, options.legacyRunFonts)}
${uploadedFontsHeadStyles(v2)}
<style>
  html, body { margin: 0; padding: 0; background: #ffffff; }
  body { width: ${px(outerW)}in; height: ${px(outerH)}in; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif; }
  * { box-sizing: border-box; }
</style>
</head>
<body>
<div style="width: ${px(outerW)}in; height: ${px(outerH)}in; position: relative; overflow: hidden; background: #ffffff;">
      ${inner}
</div>
</body>
</html>`;
}
function renderFront(design, size, mergeValues, fitTokens, geometry = IDENTITY_GEOMETRY) {
	return renderSurface(design, "front", size, mergeValues, fitTokens, geometry);
}
function renderSurface(design, surface, size, mergeValues, fitTokens, geometry = IDENTITY_GEOMETRY) {
	const { nodes } = layout(design, surface, size, mergeValues);
	const override = design.paletteOverride ?? null;
	return nodes.map((n) => nodeToHtml(n, override, false, fitTokens, geometry)).join("\n      ");
}
function nodeToHtml(node, override, gray = false, fitTokens, geometry = IDENTITY_GEOMETRY) {
	switch (node.kind) {
		case "text": return renderTextNode(node, override, gray, fitTokens, geometry);
		case "image": return renderImageNode(node, gray, geometry);
		case "shape": return renderShapeNode(node, override, gray, geometry);
		case "qr": return renderQrCodeNode(node, geometry);
		case "table": return renderTableNode(node, override, gray, geometry);
	}
}
function px(value) {
	const rounded = Number(value.toFixed(4));
	return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}
function gx(value, geometry) {
	return `${px(geometry.offsetX + value * geometry.scale)}${geometry.unit}`;
}
function gy(value, geometry) {
	return `${px(geometry.offsetY + value * geometry.scale)}${geometry.unit}`;
}
function gl(value, geometry) {
	return `${px(value * geometry.scale)}${geometry.unit}`;
}
function textFontSizeDecl(node, typography, fitTokens, geometry) {
	const fitKey = node.autoFit === true ? fitTokens?.get(node.id) : void 0;
	if (!fitKey) return gl(typography.sizePx, geometry);
	if (geometry.scale === 1) return `{{${fitKey}}}px`;
	return `calc({{${fitKey}}} * ${px(geometry.scale)}${geometry.unit})`;
}
function textColorDecl(node, override, gray) {
	const color = node.color ? escapeAttr(gray ? luminanceGray(node.color) : node.color) : resolveColor(node.colorRole, "print", override, gray);
	if (!node.textOutline) return `color: ${color};`;
	return `color: ${color}; -webkit-text-fill-color: ${color};`;
}
function optionalTextDecls(node, typography, override, gray, geometry) {
	const decls = [];
	if (node.italic) decls.push(" font-style: italic;");
	const decoration = [node.underline ? "underline" : null, node.strikethrough ? "line-through" : null].filter(Boolean).join(" ");
	if (decoration) decls.push(` text-decoration: ${decoration};`);
	if (typography.textTransform !== "none") decls.push(` text-transform: ${typography.textTransform};`);
	if (node.textCase === "small-caps") decls.push(" font-variant-caps: small-caps;");
	if (node.textAlign !== "left") decls.push(` text-align: ${node.textAlign};`);
	const color = node.color ? escapeAttr(gray ? luminanceGray(node.color) : node.color) : resolveColor(node.colorRole, "print", override, gray);
	const outlineColor = node.textOutlineColor ? escapeAttr(gray ? luminanceGray(node.textOutlineColor) : node.textOutlineColor) : color;
	const textShadows = [
		node.textOutline ? textOutlineShadowFor(outlineColor, node.textOutlineStyle) : void 0,
		boxShadowFor(node.shadow),
		textEffectShadowFor(node.textEffect, gray)
	].filter(Boolean);
	if (textShadows.length > 0) decls.push(` text-shadow: ${textShadows.join(", ")};`);
	const positionTransform = textHtmlTransformFor(node, geometry, { skipBaseline: runsHaveBaselineOverrides(node.inlineStyleRuns ?? node.inlineColorRuns) });
	if (positionTransform) decls.push(cssTransformDecls(positionTransform));
	if (node.columns && node.columns > 1) {
		const gap = node.columnGutterPx ?? TEXT_COLUMN_GAP_PX;
		decls.push(` height: ${gl(node.box.h, geometry)}; column-count: ${node.columns}; column-fill: auto; column-gap: ${gl(gap, geometry)}; overflow: hidden;`);
	}
	return decls.join("");
}
function textBodyHtml(node, override, gray, geometry) {
	const runs = node.inlineStyleRuns ?? node.inlineColorRuns;
	if (!runs || runs.length === 0) return escapeHtml(node.text);
	const perRunBaseline = runsHaveBaselineOverrides(runs);
	return runs.map((run) => {
		const text = escapeHtml(run.text);
		const declarations = [];
		const runColor = run.color ? gray ? luminanceGray(run.color) : run.color : void 0;
		if (runColor) declarations.push(`color: ${escapeAttr(runColor)}`);
		if (run.font) declarations.push(`font-family: ${escapeAttr(resolveFont(run.font, "print"))}`);
		const baselinePaint = runBaselinePaint(run, node, { perRunBaseline });
		if (baselinePaint.fontSize !== void 0) declarations.push(`font-size: ${gl(baselinePaint.fontSize, geometry)}`);
		if (baselinePaint.display) declarations.push(`display: ${baselinePaint.display}`);
		if (baselinePaint.transform) {
			declarations.push(`transform: ${baselinePaint.transform}`);
			declarations.push(`-webkit-transform: ${baselinePaint.transform}`);
		}
		if (run.weight !== void 0) declarations.push(`font-weight: ${run.weight}`);
		if (run.italic !== void 0) declarations.push(`font-style: ${run.italic ? "italic" : "normal"}`);
		if (run.underline !== void 0 || run.strikethrough !== void 0) {
			const underline = run.underline ?? node.underline;
			const strikethrough = run.strikethrough ?? node.strikethrough;
			const decoration = [underline ? "underline" : null, strikethrough ? "line-through" : null].filter(Boolean).join(" ");
			declarations.push(`text-decoration: ${decoration || "none"}`);
		}
		const outline = run.textOutline ?? node.textOutline;
		if (runOverridesTextShadow(run, node.textOutline)) {
			const baseColor = runColor ?? (node.color ? gray ? luminanceGray(node.color) : node.color : resolveColor(node.colorRole, "print", override, gray));
			const outlineColor = run.textOutlineColor ? gray ? luminanceGray(run.textOutlineColor) : run.textOutlineColor : node.textOutlineColor ? gray ? luminanceGray(node.textOutlineColor) : node.textOutlineColor : baseColor;
			const shadows = [
				outline ? textOutlineShadowFor(outlineColor, run.textOutlineStyle ?? node.textOutlineStyle) : void 0,
				boxShadowFor(effectiveRunShadow(run.shadow, node.shadow)),
				textEffectShadowFor(node.textEffect, gray)
			].filter(Boolean);
			declarations.push(`text-shadow: ${escapeAttr(shadows.join(", ") || "none")}`);
			declarations.push(`-webkit-text-fill-color: ${escapeAttr(baseColor)}`);
		}
		return declarations.length > 0 ? `<span style="${declarations.join("; ")};">${text}</span>` : text;
	}).join("");
}
function renderTextNode(node, override, gray, fitTokens, geometry = IDENTITY_GEOMETRY) {
	const t = node.typography;
	if (node.textEffect === "curve") return renderCurvedTextNode(node, override, gray, fitTokens, geometry);
	const fontSizeDecl = textFontSizeDecl(node, t, fitTokens, geometry);
	const family = resolveFont(node.fontRef, "print");
	const colorDecl = textColorDecl(node, override, gray);
	const optionalDecls = optionalTextDecls(node, t, override, gray, geometry);
	const body = textBodyHtml(node, override, gray, geometry);
	const highlight = textHighlightBackgroundFor(node.textEffect, gray);
	const decoratedBody = highlight ? `<span style="background-image: ${escapeAttr(highlight)}; box-decoration-break: clone; -webkit-box-decoration-break: clone;">${body}</span>` : body;
	return `<div style="position: absolute; left: ${gx(node.box.x, geometry)}; top: ${gy(node.box.y, geometry)}; width: ${gl(node.box.w, geometry)}; white-space: pre-wrap; font-family: ${family}; font-size: ${fontSizeDecl}; font-weight: ${t.weight}; line-height: ${t.lineHeight}; letter-spacing: ${t.letterSpacing}; ${colorDecl}${optionalDecls}">${decoratedBody}</div>`;
}
function renderCurvedTextNode(node, override, gray, fitTokens, geometry) {
	if (!curveTextCanUseEffect(node.text, node.columns)) throw new Error("Curve text must be resolved before rendering.");
	const family = resolveFont(node.fontRef, "print");
	const fontSizeDecl = textFontSizeDecl(node, node.typography, fitTokens, geometry);
	const optionalDecls = optionalTextDecls(node, node.typography, override, gray, geometry);
	const lines = curvedTextLines(node);
	const body = lines.map((line, lineIndex) => {
		const lineGeometry = curveLineGeometry(node, line, lineIndex);
		const yPositions = curveGlyphYPositions({
			amount: node.curveAmount ?? 40,
			box: node.box,
			glyphCount: Math.max(1, line.length),
			lineCount: lineGeometry.lineCount,
			lineIndex: lineGeometry.lineIndex
		});
		const baseline = curveGlyphYPositions({
			amount: 0,
			box: node.box,
			glyphCount: 1,
			lineCount: lineGeometry.lineCount,
			lineIndex: lineGeometry.lineIndex
		})[0] ?? 0;
		let unitIndex = 0;
		const groups = curveLineGroups(line).map((group) => {
			const units = curveStyledChunks(group).map((chunk) => {
				const run = chunk.run;
				const declarations = [];
				const runColor = run?.color ? gray ? luminanceGray(run.color) : run.color : void 0;
				if (runColor) declarations.push(`color: ${escapeAttr(runColor)}`);
				if (run?.font) declarations.push(`font-family: ${escapeAttr(resolveFont(run.font, "print"))}`);
				if (run?.sizePx !== void 0) declarations.push(`font-size: ${gl(run.sizePx, geometry)}`);
				if (run?.weight !== void 0) declarations.push(`font-weight: ${run.weight}`);
				if (run?.italic !== void 0) declarations.push(`font-style: ${run.italic ? "italic" : "normal"}`);
				if (run?.underline !== void 0 || run?.strikethrough !== void 0) {
					const decoration = [run.underline ?? node.underline ? "underline" : null, run.strikethrough ?? node.strikethrough ? "line-through" : null].filter(Boolean).join(" ");
					declarations.push(`text-decoration: ${decoration || "none"}`);
				}
				const outline = run?.textOutline ?? node.textOutline;
				if ((run ? runOverridesTextShadow(run, node.textOutline) : false) && run) {
					const baseColor = runColor ?? (node.color ? gray ? luminanceGray(node.color) : node.color : resolveColor(node.colorRole, "print", override, gray));
					const outlineColor = run.textOutlineColor ? gray ? luminanceGray(run.textOutlineColor) : run.textOutlineColor : node.textOutlineColor ? gray ? luminanceGray(node.textOutlineColor) : node.textOutlineColor : baseColor;
					const shadows = [
						outline ? textOutlineShadowFor(outlineColor, run.textOutlineStyle ?? node.textOutlineStyle) : void 0,
						boxShadowFor(effectiveRunShadow(run.shadow, node.shadow)),
						textEffectShadowFor(node.textEffect, gray)
					].filter(Boolean);
					declarations.push(`text-shadow: ${escapeAttr(shadows.join(", ") || "none")}`);
					declarations.push(`-webkit-text-fill-color: ${escapeAttr(baseColor)}`);
				}
				const chunkIndex = unitIndex;
				const chunkPositions = yPositions.slice(unitIndex, unitIndex + chunk.unitCount);
				unitIndex += chunk.unitCount;
				const top = (chunkPositions.length > 0 ? chunkPositions.reduce((sum, position) => sum + position, 0) / chunkPositions.length : baseline) - baseline;
				return `<span data-curve-unit-index="${chunkIndex}" style="${declarations.join("; ")}${declarations.length ? "; " : ""}position: relative; top: ${gl(top, geometry)};">${escapeHtml(chunk.text)}</span>`;
			}).join("");
			return group.whitespace ? units : `<span data-curve-word style="white-space: nowrap;">${units}</span>`;
		}).join("");
		return `<span data-curve-line="${lineIndex}" style="display: ${lines.length === 1 ? "inline" : "block"}; break-inside: avoid;">${line.length === 0 ? "<br />" : groups}</span>`;
	}).join("");
	const paths = lines.map((line, lineIndex) => {
		const path = curvePathForLine({
			amount: node.curveAmount ?? 40,
			box: node.box,
			...curveLineGeometry(node, line, lineIndex)
		});
		return `<path id="${escapeAttr(`sv-curve-${node.id.replace(/[^A-Za-z0-9_-]/g, "-")}`)}-${lineIndex}" d="${escapeAttr(path)}" fill="none" />`;
	}).join("");
	const glyphAlignment = node.textAlign === "right" ? " margin-left: auto;" : node.textAlign === "center" ? " margin-left: auto; margin-right: auto;" : "";
	return `<div data-design-node-id="${escapeAttr(node.id)}" data-text-effect="curve" style="position: absolute; left: ${gx(node.box.x, geometry)}; top: ${gy(node.box.y, geometry)}; width: ${gl(node.box.w, geometry)}; white-space: pre-wrap; ${textColorDecl(node, override, gray)} font-family: ${family}; font-size: ${fontSizeDecl}; font-weight: ${node.typography.weight}; line-height: ${node.typography.lineHeight}; letter-spacing: ${node.typography.letterSpacing};${node.italic ? " font-style: italic;" : ""}${optionalDecls}"><svg aria-hidden="true" data-curve-path="" width="0" height="0" viewBox="0 0 ${node.box.w} ${node.box.h}" style="position: absolute; width: 0; height: 0; overflow: visible;"><defs>${paths}</defs></svg><span data-curve-glyphs="" style="display: block; width: fit-content; max-width: 100%;${glyphAlignment}">${body}</span></div>`;
}
function renderImageNode(node, gray, geometry = IDENTITY_GEOMETRY) {
	if (isStockImage(node) && !isValidUnsplashAttribution(node)) return `<div data-design-node-id="${escapeAttr(node.id)}" aria-label="Stock photo hidden because attribution is unavailable" style="position: absolute; left: ${gx(node.box.x, geometry)}; top: ${gy(node.box.y, geometry)}; width: ${gl(node.box.w, geometry)}; height: ${gl(node.box.h, geometry)}; display: flex; align-items: center; justify-content: center; background: #f5f5f4; color: #57534e; font-size: 12px; padding: 12px; text-align: center; box-sizing: border-box;">Stock photo hidden — replace it to continue.</div>`;
	const grayFilter = gray ? " filter: grayscale(1);" : "";
	const focal = objectPositionFor(node) ?? "50% 50%";
	const zoom = cropZoomFor(node);
	const shadow = boxShadowFor(node.shadow);
	const effectDecls = (node.cornerRadius !== void 0 ? ` border-radius: ${gl(node.cornerRadius, geometry)};` : "") + (shadow ? ` box-shadow: ${shadow};` : "") + (node.opacity !== void 0 ? ` opacity: ${node.opacity};` : "");
	const cssUrl = escapeCssUrl(node.url);
	const attrUrl = escapeAttr(node.url);
	const label = escapeAttr(node.alt || "Image");
	const isSvg = /\.svg(?:$|[?#])/i.test(node.url) || /\.svg$/i.test(node.alt.trim());
	const transform = htmlElementTransformFor(node, geometry);
	const rotate = transform ? cssTransformDecls(transform) : "";
	const outline = node.outlineWidth !== void 0 ? `<div aria-hidden="true" data-design-image-outline style="position: absolute; inset: 0; border: ${gl(node.outlineWidth, geometry)} solid ${escapeAttr(gray ? luminanceGray(node.outlineColor ?? "#0A0A0A") : node.outlineColor ?? "#0A0A0A")}; border-radius: inherit; box-sizing: border-box; pointer-events: none;"></div>` : "";
	const image = node.objectFit === "contain" && isSvg ? `<object role="img" aria-label="${label}" data="${attrUrl}" type="image/svg+xml" style="display: block; width: 100%; height: 100%;${grayFilter}"></object>` : node.objectFit === "contain" ? `<div role="img" aria-label="${label}" style="width: 100%; height: 100%; background-image: url('${cssUrl}'); background-repeat: no-repeat; background-size: contain; background-position: 50% 50%;${grayFilter}"></div>` : (() => {
		const focalX = effectiveFocalFor(node.focalX);
		const focalY = effectiveFocalFor(node.focalY);
		const left = zoom > 1 ? (1 - zoom) * focalX * 100 : 0;
		const top = zoom > 1 ? (1 - zoom) * focalY * 100 : 0;
		const percent = (value) => `${Math.round(value * 1e3) / 1e3}%`;
		return `<div role="img" aria-label="${label}" style="position: absolute; left: ${percent(left)}; top: ${percent(top)}; width: ${percent(zoom * 100)}; height: ${percent(zoom * 100)}; background-image: url('${cssUrl}'); background-repeat: no-repeat; background-size: cover; background-position: ${focal};${grayFilter}"></div>`;
	})();
	return `<div style="position: absolute; left: ${gx(node.box.x, geometry)}; top: ${gy(node.box.y, geometry)}; width: ${gl(node.box.w, geometry)}; height: ${gl(node.box.h, geometry)}; overflow: hidden;${effectDecls}${rotate}">${image}${outline}</div>`;
}
function renderQrCodeNode(node, geometry = IDENTITY_GEOMETRY) {
	const qr = qrSvgPathFor(node.value);
	if (!qr) return "";
	const transform = htmlElementTransformFor(node, geometry);
	const rotate = transform ? cssTransformDecls(transform) : "";
	return `<svg viewBox="0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}" width="${gl(node.box.w, geometry)}" height="${gl(node.box.h, geometry)}" role="img" aria-label="${escapeAttr(node.label ?? "QR code")}" xmlns="http://www.w3.org/2000/svg" style="position: absolute; left: ${gx(node.box.x, geometry)}; top: ${gy(node.box.y, geometry)}; background: #ffffff;${rotate}" shape-rendering="crispEdges"><rect width="${qr.viewBoxSize}" height="${qr.viewBoxSize}" fill="#ffffff" /><path d="${qr.path}" fill="#0A0A0A" /></svg>`;
}
function tableChromeColors(override, gray) {
	return {
		ink: resolveColor("ink", "print", override, gray),
		ash: resolveColor("ash", "print", override, gray),
		stone: resolveColor("stone", "print", override, gray),
		paper: resolveColor("paper", "print", override, gray)
	};
}
function tableCellBorderCss(borders, ink) {
	if (borders === "none") return {
		borderTop: "none",
		borderRight: "none",
		borderBottom: "none",
		borderLeft: "none"
	};
	if (borders === "rules") return {
		borderTop: "none",
		borderRight: "none",
		borderBottom: `1px solid ${ink}`,
		borderLeft: "none"
	};
	return {
		borderTop: `1px solid ${ink}`,
		borderRight: `1px solid ${ink}`,
		borderBottom: `1px solid ${ink}`,
		borderLeft: `1px solid ${ink}`
	};
}
function renderTableNode(node, override, gray, geometry = IDENTITY_GEOMETRY) {
	const chrome = tableChromeColors(override, gray);
	const border = tableCellBorderCss(node.borders, chrome.ink);
	const transform = htmlElementTransformFor(node, geometry);
	const rotate = transform ? cssTransformDecls(transform) : "";
	const cellHtml = node.cells.map((cell) => {
		const bg = cell.isHeader ? chrome.stone : cell.zebra ? chrome.ash : chrome.paper;
		const weight = cell.isHeader ? 600 : 400;
		const align = cell.textAlign === "left" ? "" : ` text-align: ${cell.textAlign};`;
		return `<div data-table-cell="${cell.row}:${cell.col}" style="position: absolute; left: ${gl(cell.x, geometry)}; top: ${gl(cell.y, geometry)}; width: ${gl(cell.w, geometry)}; height: ${gl(cell.h, geometry)}; box-sizing: border-box; padding: ${gl(6, geometry)}; overflow: hidden; white-space: pre-wrap; font-family: 'Inter', ui-sans-serif, system-ui, sans-serif; font-size: ${gl(14, geometry)}; font-weight: ${weight}; line-height: 1.3; color: ${escapeAttr(chrome.ink)}; background: ${escapeAttr(bg)}; border-top: ${border.borderTop}; border-right: ${border.borderRight}; border-bottom: ${border.borderBottom}; border-left: ${border.borderLeft};${align}">${escapeHtml(cell.text)}</div>`;
	}).join("");
	return `<div data-design-node-id="${escapeAttr(node.id)}" data-table-borders="${node.borders}" style="position: absolute; left: ${gx(node.box.x, geometry)}; top: ${gy(node.box.y, geometry)}; width: ${gl(node.box.w, geometry)}; height: ${gl(node.box.h, geometry)};${rotate}">${cellHtml}</div>`;
}
function renderShapeNode(node, override, gray, geometry = IDENTITY_GEOMETRY) {
	const literal = node.color ?? "#0A0A0A";
	const color = escapeAttr(node.colorRole ? resolveColor(node.colorRole, "print", override, gray) : gray ? luminanceGray(literal) : literal);
	const fillMode = node.fill ?? "solid";
	const polygonFillColor = node.fillColor ? escapeAttr(gray ? luminanceGray(node.fillColor) : node.fillColor) : node.fillRole ? escapeAttr(resolveColor(node.fillRole, "print", override, gray)) : void 0;
	const fade = node.fadeTo ? fadeGradient(node.fadeTo, color) : void 0;
	const { x1, y1, x2, y2 } = fade?.vector ?? {};
	const defs = fade ? `<defs><linearGradient id="${fade.id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${fade.stops.map((stop) => `<stop offset="${stop.offset}" stop-color="${color}" stop-opacity="${stop.opacity}" />`).join("")}</linearGradient></defs>` : "";
	const strokeColor = escapeAttr(node.strokeColor ?? "#0A0A0A");
	const strokeWidth = node.strokeWidth;
	const strokeStyle = node.strokeStyle;
	const { x, y, w, h } = node.box;
	const body = shapePrimitives(node.shapeKind, w, h, {
		filled: polygonFillColor !== void 0,
		points: node.points,
		strokeWidth: node.strokeWidth,
		lineEnds: node.lineEnds,
		lineArrows: node.lineArrows
	}).map((p) => {
		const attrs = Object.entries(p.attrs).map(([k, v]) => `${k}="${v}"`).join(" ");
		const paint = primitivePaint(p, p.paint === "fill" && polygonFillColor ? "solid" : fillMode, p.paint === "fill" && polygonFillColor ? polygonFillColor : fade ? `url(#${fade.id})` : color, strokeWidth !== void 0 || strokeStyle !== void 0 ? {
			color: strokeColor,
			width: strokeWidth ?? 0,
			style: strokeStyle
		} : void 0);
		const paintAttrs = [
			paint.fill !== void 0 ? `fill="${paint.fill}"` : "",
			paint.stroke !== void 0 ? `stroke="${paint.stroke}"` : "",
			paint.strokeWidth !== void 0 ? `stroke-width="${paint.strokeWidth}"` : "",
			paint.strokeDasharray !== void 0 ? `stroke-dasharray="${paint.strokeDasharray}"` : "",
			paint.strokeLinecap !== void 0 ? `stroke-linecap="${paint.strokeLinecap}"` : "",
			paint.roundCaps ? `stroke-linecap="round" stroke-linejoin="round"` : ""
		].filter(Boolean).join(" ");
		return `<${p.tag} ${attrs} ${paintAttrs} />`;
	}).join("");
	const overflow = fillMode === "outline" || strokeWidth !== void 0 ? " overflow: visible;" : "";
	const drop = dropShadowFilterFor(node.shadow);
	const effectDecls = (drop ? ` filter: ${drop};` : "") + (node.opacity !== void 0 ? ` opacity: ${node.opacity};` : "");
	const overflowDecl = drop && !overflow ? " overflow: visible;" : overflow;
	const transform = htmlElementTransformFor(node, geometry);
	const rotate = transform ? cssTransformDecls(transform) : "";
	return `<svg viewBox="0 0 ${w} ${h}" width="${gl(w, geometry)}" height="${gl(h, geometry)}" xmlns="http://www.w3.org/2000/svg" style="position: absolute; left: ${gx(x, geometry)}; top: ${gy(y, geometry)};${overflowDecl}${effectDecls}${rotate} pointer-events: none;">${defs}${body}</svg>`;
}
function cssTransformDecls(transform) {
	return ` -webkit-transform: ${transform}; transform: ${transform}; -webkit-transform-origin: top left; transform-origin: top left;`;
}
function htmlElementTransformFor(node, geometry) {
	const transforms = [];
	if (node.rotation) transforms.push(`rotate(${node.rotation}deg)`);
	if (node.flipX || node.flipY) {
		transforms.push(`translate(${node.flipX ? gl(node.box.w, geometry) : "0"}, ${node.flipY ? gl(node.box.h, geometry) : "0"})`);
		transforms.push(`scale(${node.flipX ? -1 : 1}, ${node.flipY ? -1 : 1})`);
	}
	return transforms.length > 0 ? transforms.join(" ") : void 0;
}
function textHtmlTransformFor(node, geometry, options) {
	const visual = htmlElementTransformFor(node, geometry);
	if (options?.skipBaseline) return visual;
	const baselineShift = node.baseline === "superscript" ? "translateY(-0.45em)" : node.baseline === "subscript" ? "translateY(0.2em)" : void 0;
	if (!baselineShift) return visual;
	return visual ? `${baselineShift} ${visual}` : baselineShift;
}
function renderBack(design, sender, size, mergeValues, recipient, fitTokens, geometry = IDENTITY_GEOMETRY, includePostalChrome = true) {
	const override = design.paletteOverride ?? null;
	const pitch = resolveColor("ink", "print", override);
	const ash = resolveColor("ash", "print", override);
	const paper = resolveColor("paper", "print", override);
	const sans = resolveFont("sans", "print");
	const chrome = chromeRectsFor(size, design.deliveryMethod);
	const isEddm = isEddmPostcard(size, design.deliveryMethod);
	const { nodes } = layout(design, "back", size, mergeValues);
	const backElements = nodes.filter((n) => !isPostalGuideElementId(n.id) && !(n.kind === "shape" && isOrphanMailingWhiteShape({
		id: n.id,
		kind: n.kind,
		box: n.box,
		color: n.color,
		fill: n.fill
	}, size, design.deliveryMethod))).map((n) => nodeToHtml(n, override, false, fitTokens, geometry)).join("\n      ");
	const returnLine2 = sender.returnAddressLine2 ? `<div>${escapeHtml(sender.returnAddressLine2)}</div>` : "";
	const ret = chrome.returnBlock;
	const retColors = includePostalChrome && ret.w > 0 && ret.h > 0 ? returnAddressColors(override) : null;
	const returnBlock = retColors ? `
    <div style="position: absolute; left: ${gx(ret.x, geometry)}; top: ${gy(ret.y, geometry)}; margin: -${gl(2, geometry)} -${gl(4, geometry)}; padding: ${gl(2, geometry)} ${gl(4, geometry)}; border-radius: ${gl(2, geometry)}; background: ${retColors.background}; font-family: ${sans}; font-size: ${gl(9, geometry)}; line-height: 1.4; color: ${retColors.color};">
      <div style="font-weight: 600;">${escapeHtml(sender.senderName)}</div>
      <div>${escapeHtml(sender.returnAddressLine1)}</div>
      ${returnLine2}
      <div>${escapeHtml(sender.returnCity)}, ${escapeHtml(sender.returnState)} ${escapeHtml(sender.returnPostalCode)}</div>
    </div>
  ` : "";
	const r = chrome.recipient;
	const recipientLine2 = recipient?.addressLine2 ? `<div>${escapeHtml(recipient.addressLine2)}</div>` : "";
	const recipientBlock = recipient ? `
    <div style="position: absolute; left: ${gx(r.x, geometry)}; top: ${gy(r.y, geometry)}; width: ${gl(r.w, geometry)}; height: ${gl(r.h, geometry)}; overflow: hidden; font-family: ${sans}; font-size: ${gl(11, geometry)}; line-height: 1.4; color: ${pitch};">
      <div style="font-weight: 600;">${escapeHtml(recipient.name)}</div>
      <div>${escapeHtml(recipient.addressLine1)}</div>
      ${recipientLine2}
      <div>${escapeHtml(recipient.city)}, ${escapeHtml(recipient.state)} ${escapeHtml(recipient.postalCode)}</div>
    </div>
  ` : `
    <div style="position: absolute; left: ${gx(r.x, geometry)}; top: ${gy(r.y, geometry)}; width: ${gl(r.w, geometry)}; height: ${gl(r.h, geometry)}; border: ${gl(1, geometry)} dashed ${ash}; border-radius: ${gl(2, geometry)}; display: flex; align-items: center; justify-content: center; font-family: ${sans}; font-size: ${gl(8, geometry)}; color: ${ash}; text-transform: uppercase; letter-spacing: 0.1em;">
      ${isEddm ? "Local Postal Customer" : "Recipient address"}
    </div>
  `;
	const imb = chrome.imb;
	const imbPlaceholder = imb.w > 0 && imb.h > 0 ? `
    <div style="position: absolute; left: ${gx(imb.x, geometry)}; top: ${gy(imb.y, geometry)}; width: ${gl(imb.w, geometry)}; height: ${gl(imb.h, geometry)}; border: ${gl(1, geometry)} dashed ${ash}; border-radius: ${gl(2, geometry)}; display: flex; align-items: center; justify-content: center; font-family: ${sans}; font-size: ${gl(7, geometry)}; color: ${ash}; text-transform: uppercase; letter-spacing: 0.1em;">
      IMb tracking barcode
    </div>
  ` : "";
	const s = chrome.stamp;
	const stamp = `
    <div style="position: absolute; left: ${gx(s.x, geometry)}; top: ${gy(s.y, geometry)}; width: ${gl(s.w, geometry)}; height: ${gl(s.h, geometry)}; border: ${gl(1, geometry)} solid ${ash}; border-radius: ${gl(2, geometry)}; display: flex; align-items: center; justify-content: center; font-family: ${sans}; font-size: ${gl(7, geometry)}; color: ${ash}; text-transform: uppercase; letter-spacing: 0.08em; text-align: center;">
      ${isEddm ? "EDDM Retail" : "Postage<br/>here"}
    </div>
  `;
	return `
    <div style="position: absolute; inset: 0; background: ${paper};"></div>
      ${backElements}
    ${includePostalChrome ? `${returnBlock}${stamp}${recipientBlock}${imbPlaceholder}` : ""}
  `;
}
function escapeHtml(s) {
	return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function escapeAttr(s) {
	return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function escapeCssUrl(s) {
	return s.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\)/g, "\\)").replace(/\n/g, "");
}

const CSS_PX_PER_IN = 96;
const PAGE_SCALE = 96 / (LETTER_FORMAT.designW / LETTER_FORMAT.widthIn);

export { applyPaletteOverride, contrastRatio, preflightDesign, renderPostcardHtml, resolveColor, samplePhones };
