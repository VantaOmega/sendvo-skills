// Fits words to their boxes, and fills in fields such as {{first_name}}.

import { DEFAULT_TEXT_ROLE, DEFAULT_TREATMENT, LETTER_FORMAT, MAX_DOCUMENT_FREEFORM_POINTS, MAX_FREEFORM_POINTS, ROLE_DEFAULT_FONT, TEXT_ALIGNS, TEXT_BASELINES, TEXT_CASES, TEXT_ROLES, downConvertToV2, formatFor, googleFontMeasureCategory, inSet, isGoogleFontRef, isTableLikeElement, legibilityFloorDesignPx, normalizeColumnRatios, normalizeDesign, normalizeGoogleFontWeight, rangeUsesGraphemeBoundarySet, starterFor, surfacesOf, textGraphemeBoundaries, textVisibleGraphemeCount, typographyFor } from "./design-rules.mjs";

const STANDARD_MERGE_FIELDS = [
	{
		key: "first_name",
		label: "First name",
		type: "name",
		column: "first_name",
		measureSample: "Christopher"
	},
	{
		key: "last_name",
		label: "Last name",
		type: "name",
		column: "last_name",
		measureSample: "Worthington"
	},
	{
		key: "mailing_line1",
		label: "Mailing street",
		type: "text",
		column: "mailing_line1",
		measureSample: "12927 Via Del Toro"
	},
	{
		key: "mailing_line2",
		label: "Mailing apt / suite",
		type: "text",
		column: "mailing_line2",
		measureSample: "Apt 2104"
	},
	{
		key: "mailing_city",
		label: "Mailing city",
		type: "text",
		column: "mailing_city",
		measureSample: "Rancho Santa Margarita"
	},
	{
		key: "mailing_state",
		label: "Mailing state",
		type: "text",
		column: "mailing_state"
	},
	{
		key: "mailing_postal_code",
		label: "Mailing ZIP",
		type: "zip",
		column: "mailing_postal_code"
	},
	{
		key: "property_line1",
		label: "Property street",
		type: "text",
		column: "property_line1",
		measureSample: "2200 S Lamar Blvd"
	},
	{
		key: "property_city",
		label: "Property city",
		type: "text",
		column: "property_city",
		measureSample: "Rancho Santa Margarita County"
	},
	{
		key: "property_state",
		label: "Property state",
		type: "text",
		column: "property_state"
	},
	{
		key: "property_postal_code",
		label: "Property ZIP",
		type: "zip",
		column: "property_postal_code"
	},
	{
		key: "avm_cents",
		label: "Estimated value",
		type: "currency",
		column: "avm_cents",
		measureSample: "$1,250,000"
	}
];
const STANDARD_MERGE_FIELD_KEYS = new Set(STANDARD_MERGE_FIELDS.map((field) => field.key));
const MERGE_MEASURE_SAMPLES = Object.fromEntries(STANDARD_MERGE_FIELDS.flatMap((field) => field.measureSample ? [[field.key, field.measureSample]] : []));
function isStandardMergeField(key) {
	return STANDARD_MERGE_FIELD_KEYS.has(key);
}
function mergeMeasureSample(key, fallback) {
	const sample = MERGE_MEASURE_SAMPLES[key];
	if (sample && fallback.length < sample.length) return sample;
	return fallback;
}

function collectDesignTokens(design) {
	const byKey = /* @__PURE__ */ new Map();
	const collect = (tokens) => {
		for (const token of tokens ?? []) if (!byKey.has(token.key)) byKey.set(token.key, token);
	};
	for (const surface of surfacesOf(design)) for (const el of surface.elements) {
		if (el.kind === "text") {
			collect(el.tokens);
			continue;
		}
		if (el.kind === "table") for (const row of el.cells) for (const cell of row) {
			if ("covered" in cell) continue;
			collect(cell.tokens);
		}
	}
	return byKey;
}
function designMergeFallbackValues(design) {
	return new Map(Array.from(collectDesignTokens(design), ([key, token]) => [key, token.fallback ?? ""]));
}
function substituteTokens(text, values) {
	if (!values || values.size === 0) return text;
	return text.replace(/\{\{([^}]*)\}\}/g, (whole, inner) => {
		const key = inner.trim();
		return values.has(key) ? values.get(key) : whole;
	});
}
function hasUnresolvedTokens(text) {
	return /\{\{[^}]*\}\}/.test(text);
}

const SUPERSCRIPT_SIZE_SCALE = .72;
const SUPERSCRIPT_SHIFT_EM = -.45;
const SUBSCRIPT_SHIFT_EM = .2;
function isScriptBaseline(baseline) {
	return baseline === "superscript" || baseline === "subscript";
}
function effectiveTextBaseline(runBaseline, elementBaseline) {
	if (runBaseline === false) return void 0;
	if (runBaseline !== void 0) return runBaseline;
	return elementBaseline;
}
function renderedTextSizePx(sizePx, baseline) {
	return isScriptBaseline(baseline) ? Math.round(sizePx * SUPERSCRIPT_SIZE_SCALE * 10) / 10 : sizePx;
}
function baselineShiftEm(baseline) {
	if (baseline === "superscript") return SUPERSCRIPT_SHIFT_EM;
	if (baseline === "subscript") return SUBSCRIPT_SHIFT_EM;
	return 0;
}
function baselineShiftPx(sizePx, baseline) {
	if (!isScriptBaseline(baseline)) return 0;
	return renderedTextSizePx(sizePx, baseline) * baselineShiftEm(baseline);
}
function textBaselineTranslate(baseline) {
	const em = baselineShiftEm(baseline);
	return em === 0 ? void 0 : `translateY(${em}em)`;
}
function textFitBasisForStyle(text, textCase) {
	return textCase === "uppercase" ? text.toUpperCase() : text;
}
const BASE_EM = {
	sans: .56,
	serif: .54,
	mono: .64,
	handwritten: .46
};
const BOLD_BONUS = .06;
const CAPS_FACTOR = 1.18;
const NARROW_RE = /[ .,:;'’!|()-]/;
const NARROW_FACTOR = .55;
const SAFETY = 1.04;
function charEm(ch, font, weight) {
	let em = BASE_EM[typeof font === "string" ? font : "google" in font ? googleFontMeasureCategory(font.google.family) : "sans"] + (weight >= 600 ? BOLD_BONUS : 0);
	if (/[A-Z0-9]/.test(ch)) em *= CAPS_FACTOR;
	else if (NARROW_RE.test(ch)) em *= NARROW_FACTOR;
	return em;
}
function lineWidthPx(run, sizePx, font, weight, letterSpacingEm) {
	let em = 0;
	for (const ch of run) em += charEm(ch, font, weight) + letterSpacingEm;
	return em * sizePx * SAFETY;
}
function measureAt(input, sizePx) {
	const { text, font, weight, lineHeight, letterSpacingEm, availW, styledRuns, elementBaseline } = input;
	let wordTooWide = false;
	const glyphs = (styledRuns?.length ? styledRuns : [{ text }]).flatMap((run) => Array.from(run.text, (ch) => ({
		ch,
		font: run.font ?? font,
		weight: run.weight ?? weight,
		sizePx: run.sizePx ?? sizePx,
		baseline: effectiveTextBaseline(run.baseline, elementBaseline)
	})));
	const glyphWidth = (word) => word.reduce((sum, glyph) => {
		const rendered = renderedTextSizePx(glyph.sizePx, glyph.baseline);
		return sum + (charEm(glyph.ch, glyph.font, glyph.weight) + letterSpacingEm) * rendered * SAFETY;
	}, 0);
	let totalHeight = 0;
	let minShift = 0;
	let maxShift = 0;
	const segments = [[]];
	for (const glyph of glyphs) if (glyph.ch === "\n") segments.push([]);
	else segments[segments.length - 1].push(glyph);
	for (const segment of segments) {
		const pieces = [];
		let leading = [];
		let word = [];
		const flushWord = () => {
			if (word.length === 0) return;
			pieces.push({
				leading,
				word
			});
			leading = [];
			word = [];
		};
		for (const glyph of segment) if (/\s/.test(glyph.ch)) {
			if (word.length > 0) flushWord();
			leading.push(glyph);
		} else word.push(glyph);
		flushWord();
		if (pieces.length === 0) {
			totalHeight += sizePx * lineHeight;
			continue;
		}
		let cur = 0;
		let lineMaxSize = 0;
		let lineHasWord = false;
		const considerGlyphMetrics = (glyph) => {
			const rendered = renderedTextSizePx(glyph.sizePx, glyph.baseline);
			lineMaxSize = Math.max(lineMaxSize, rendered);
			const shift = baselineShiftPx(glyph.sizePx, glyph.baseline);
			minShift = Math.min(minShift, shift);
			maxShift = Math.max(maxShift, shift);
		};
		for (const piece of pieces) {
			const w = glyphWidth(piece.word);
			if (w > availW) wordTooWide = true;
			const add = (lineHasWord ? glyphWidth(piece.leading) : 0) + w;
			if (lineHasWord && cur + add > availW) {
				totalHeight += lineMaxSize * lineHeight;
				cur = w;
				lineMaxSize = 0;
				for (const glyph of piece.word) considerGlyphMetrics(glyph);
				lineHasWord = true;
			} else {
				cur += add;
				if (lineHasWord) for (const glyph of piece.leading) considerGlyphMetrics(glyph);
				for (const glyph of piece.word) considerGlyphMetrics(glyph);
				lineMaxSize = Math.max(lineMaxSize, sizePx);
				lineHasWord = true;
			}
		}
		totalHeight += Math.max(lineMaxSize, sizePx) * lineHeight;
	}
	totalHeight += Math.max(0, -minShift) + Math.max(0, maxShift);
	return {
		heightPx: totalHeight,
		wordTooWide
	};
}
function fitsAt(input, sizePx) {
	const measured = measureAt(input, sizePx);
	return !measured.wordTooWide && measured.heightPx <= input.boxH;
}
function measureTextHeight(input) {
	const listIndentPx = input.listIndentPx ?? 0;
	return measureAt({
		text: input.text,
		font: input.font ?? "sans",
		weight: input.weight ?? 500,
		lineHeight: input.lineHeight ?? 1.2,
		letterSpacingEm: input.letterSpacingEm ?? 0,
		listIndentPx,
		availW: Math.max(1, input.boxW - listIndentPx),
		styledRuns: input.styledRuns,
		elementBaseline: input.elementBaseline
	}, input.sizePx);
}
function fitTextSize(input) {
	const font = input.font ?? "sans";
	const weight = input.weight ?? 500;
	const lineHeight = input.lineHeight ?? 1.2;
	const letterSpacingEm = input.letterSpacingEm ?? 0;
	const listIndentPx = input.listIndentPx ?? 0;
	const columns = input.columns === 2 || input.columns === 3 || input.columns === 4 || input.columns === 5 || input.columns === 6 ? input.columns : 1;
	const gutter = columns > 1 && typeof input.columnGutterPx === "number" && Number.isFinite(input.columnGutterPx) ? Math.max(0, input.columnGutterPx) : columns > 1 ? 14 : 0;
	const columnInnerW = Math.max(1, (input.boxW - gutter * Math.max(0, columns - 1)) / columns);
	const availW = Math.max(1, columnInnerW - listIndentPx);
	const flowH = Math.max(1, input.boxH * columns);
	const ceiling = Math.floor(input.ceilingPx);
	const floor = Math.max(1, Math.ceil(input.floorPx));
	const ctx = {
		text: input.text,
		font,
		weight,
		lineHeight,
		letterSpacingEm,
		boxH: flowH,
		listIndentPx,
		availW,
		styledRuns: input.styledRuns,
		elementBaseline: input.elementBaseline
	};
	for (let sizePx = ceiling; sizePx >= floor; sizePx -= 1) if (fitsAt(ctx, sizePx)) return {
		fits: true,
		sizePx
	};
	return {
		fits: false,
		sizePx: null
	};
}
const LOWER_BOUND_CHARS = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...Array.from("\xA0’‘“”•–—…·©®™°€£¢§¶«»¿¡×÷±")];
const LOWER_BOUND_INDEX = new Map(LOWER_BOUND_CHARS.map((ch, i) => [ch, i]));
const LOWER_BOUND_PERMILLE = {
	sans: [
		200,
		219,
		309,
		556,
		544,
		710,
		603,
		159,
		259,
		259,
		352,
		533,
		190,
		268,
		214,
		277,
		544,
		362,
		544,
		544,
		544,
		544,
		544,
		515,
		544,
		544,
		214,
		209,
		493,
		532,
		502,
		458,
		800,
		632,
		604,
		631,
		631,
		546,
		527,
		660,
		686,
		224,
		495,
		600,
		522,
		831,
		686,
		667,
		577,
		667,
		597,
		576,
		574,
		628,
		611,
		851,
		607,
		582,
		581,
		257,
		277,
		257,
		405,
		433,
		222,
		501,
		544,
		500,
		545,
		512,
		277,
		544,
		534,
		206,
		205,
		481,
		204,
		803,
		526,
		530,
		544,
		547,
		308,
		465,
		277,
		526,
		469,
		715,
		468,
		458,
		444,
		296,
		215,
		296,
		583,
		200,
		190,
		190,
		333,
		333,
		327,
		500,
		748,
		591,
		214,
		736,
		621,
		577,
		362,
		544,
		556,
		522,
		537,
		474,
		444,
		444,
		459,
		225,
		515,
		548,
		518
	],
	serif: [
		219,
		310,
		330,
		500,
		500,
		776,
		710,
		169,
		333,
		333,
		454,
		500,
		240,
		307,
		240,
		277,
		500,
		359,
		500,
		500,
		500,
		500,
		500,
		439,
		500,
		500,
		240,
		240,
		563,
		500,
		563,
		410,
		832,
		610,
		602,
		642,
		722,
		581,
		527,
		693,
		722,
		329,
		329,
		662,
		519,
		833,
		666,
		722,
		556,
		722,
		610,
		500,
		556,
		710,
		609,
		833,
		610,
		549,
		556,
		333,
		277,
		333,
		421,
		500,
		333,
		443,
		475,
		360,
		486,
		379,
		277,
		458,
		499,
		274,
		273,
		443,
		269,
		722,
		500,
		454,
		484,
		458,
		333,
		354,
		277,
		500,
		443,
		666,
		443,
		441,
		389,
		348,
		200,
		348,
		520,
		219,
		195,
		195,
		385,
		385,
		350,
		500,
		856,
		807,
		250,
		747,
		430,
		629,
		329,
		500,
		500,
		500,
		500,
		453,
		394,
		394,
		410,
		310,
		563,
		548,
		548
	],
	handwritten: [
		242,
		210,
		237,
		555,
		387,
		600,
		564,
		117,
		330,
		330,
		363,
		446,
		198,
		326,
		198,
		330,
		450,
		430,
		450,
		450,
		450,
		434,
		450,
		446,
		450,
		438,
		198,
		198,
		381,
		446,
		381,
		363,
		643,
		502,
		520,
		472,
		578,
		529,
		454,
		487,
		563,
		279,
		279,
		498,
		426,
		720,
		599,
		496,
		464,
		492,
		537,
		486,
		458,
		482,
		490,
		720,
		524,
		504,
		522,
		315,
		330,
		315,
		446,
		412,
		353,
		437,
		435,
		355,
		393,
		325,
		291,
		355,
		464,
		187,
		204,
		365,
		169,
		560,
		450,
		353,
		378,
		377,
		360,
		341,
		331,
		370,
		331,
		517,
		343,
		341,
		315,
		330,
		204,
		330,
		446,
		242,
		117,
		117,
		267,
		267,
		187,
		429,
		566,
		594,
		187,
		271,
		271,
		292,
		236,
		450,
		450,
		450,
		385,
		424,
		418,
		418,
		363,
		210,
		446,
		446,
		446
	]
};
const MONO_LOWER_BOUND_EM = .6;
const LOWER_BOUND_SLACK = .85;
const SMALL_CAPS_SCALE = .7;
const LOWER_BOUND_WIDTH_TOLERANCE_PX = .5;
function lowerBoundEm(ch, font) {
	if (font !== "sans" && font !== "serif" && font !== "mono" && font !== "handwritten") return 0;
	let index = LOWER_BOUND_INDEX.get(ch);
	if (index === void 0) {
		const base = ch.normalize("NFD")[0];
		if (base !== void 0 && base !== ch) index = LOWER_BOUND_INDEX.get(base);
	}
	if (index === void 0) return 0;
	return font === "mono" ? MONO_LOWER_BOUND_EM : (LOWER_BOUND_PERMILLE[font][index] ?? 0) / 1e3;
}
function isWordChar(ch) {
	const cp = ch.codePointAt(0) ?? 0;
	return cp >= 48 && cp <= 57 || cp >= 65 && cp <= 90 || cp >= 97 && cp <= 122 || cp >= 192 && cp <= 591 && cp !== 215 && cp !== 247 || cp >= 768 && cp <= 879;
}
function isWordLetter(ch) {
	const cp = ch.codePointAt(0) ?? 0;
	return isWordChar(ch) && !(cp >= 768 && cp <= 879);
}
const SAFE_BEFORE_SPACE_BREAK = new Set(Array.from(".,;:!?)]}%*&#@+=|/-’”»…–—"));
function isHangingSpace(ch) {
	return ch === " " || ch === "	";
}
function measureTextHeightLowerBound(input) {
	const { sizePx, lineHeight, boxW } = input;
	const strut = sizePx * lineHeight;
	const spacingPx = input.letterSpacingEm * sizePx;
	const glyphs = [];
	for (const run of input.styledRuns?.length ? input.styledRuns : [{ text: input.text }]) {
		const font = run.font ?? input.font;
		const runSize = run.sizePx ?? sizePx;
		const script = isScriptBaseline(effectiveTextBaseline(run.baseline, input.elementBaseline));
		for (const ch of input.uppercase ? run.text.toUpperCase() : run.text) {
			let em = lowerBoundEm(ch, font);
			if (input.smallCaps && ch !== ch.toUpperCase()) em = Math.min(em, SMALL_CAPS_SCALE * lowerBoundEm(ch.toUpperCase(), font));
			glyphs.push({
				ch,
				width: script ? 0 : em * runSize * LOWER_BOUND_SLACK + spacingPx,
				heightPx: script || /\s/.test(ch) ? 0 : runSize * lineHeight,
				script
			});
		}
	}
	if (glyphs.some((glyph) => glyph.width < 0)) for (const glyph of glyphs) glyph.width = 0;
	const availW = boxW + LOWER_BOUND_WIDTH_TOLERANCE_PX;
	const trailingSpacingPx = Math.max(0, spacingPx);
	let total = 0;
	for (const paragraph of inkParagraphs(glyphs, (ch) => /\s/.test(ch))) total += lowerBoundParagraphHeight(paragraph, strut, availW, trailingSpacingPx);
	return total;
}
function inkParagraphs(glyphs, blank) {
	let inkEnd = glyphs.length;
	while (inkEnd > 0 && blank(glyphs[inkEnd - 1].ch)) inkEnd -= 1;
	if (inkEnd === 0) return [];
	const paragraphs = [[]];
	for (const glyph of glyphs.slice(0, inkEnd)) if (glyph.ch === "\n") paragraphs.push([]);
	else paragraphs[paragraphs.length - 1].push(glyph);
	return paragraphs;
}
function certainBreaks(glyphs) {
	const n = glyphs.length;
	const certain = Array.from({ length: n + 1 }, () => false);
	let lastInk;
	for (let k = 1; k < n; k += 1) {
		const before = glyphs[k - 1];
		if (!isHangingSpace(before.ch)) lastInk = before;
		const after = glyphs[k];
		certain[k] = isHangingSpace(before.ch) && !before.script && !after.script && isWordLetter(after.ch) && lastInk !== void 0 && !lastInk.script && (isWordChar(lastInk.ch) || SAFE_BEFORE_SPACE_BREAK.has(lastInk.ch));
	}
	return certain;
}
function lowerBoundParagraphHeight(glyphs, strut, availW, trailingSpacingPx) {
	const n = glyphs.length;
	if (n === 0) return strut;
	const canBreak = (k) => {
		const before = glyphs[k - 1];
		const after = glyphs[k];
		return !isWordChar(before.ch) || !isWordChar(after.ch) || before.script !== after.script;
	};
	const certain = certainBreaks(glyphs);
	const prevCertain = Array.from({ length: n + 1 }, () => -1);
	for (let k = 1; k <= n; k += 1) prevCertain[k] = certain[k - 1] ? k - 1 : prevCertain[k - 1];
	if (prevCertain[n] <= 0) return glyphs.reduce((h, glyph) => Math.max(h, glyph.heightPx), strut);
	const prefix = Array.from({ length: n + 1 }, () => 0);
	for (let k = 0; k < n; k += 1) prefix[k + 1] = prefix[k] + glyphs[k].width;
	const starts = [0];
	for (let k = 1; k < n; k += 1) if (canBreak(k)) starts.push(k);
	const best = [0];
	for (let e = 1; e <= starts.length; e += 1) {
		const end = e < starts.length ? starts[e] : n;
		let inkEnd = end;
		while (inkEnd > 0 && isHangingSpace(glyphs[inkEnd - 1].ch)) inkEnd -= 1;
		let lineMax = strut;
		let scanned = end;
		let min = Infinity;
		for (let s = e - 1; s >= 0; s -= 1) {
			const start = starts[s];
			for (let k = start; k < scanned; k += 1) lineMax = Math.max(lineMax, glyphs[k].heightPx);
			scanned = start;
			if ((inkEnd > start ? prefix[inkEnd] - prefix[start] - trailingSpacingPx : 0) > availW && prevCertain[end] > start) break;
			min = Math.min(min, best[s] + lineMax);
		}
		best.push(min);
	}
	return best[starts.length];
}
const UPPER_BOUND_PERMILLE = {
	sans: {
		regular: [
			282,
			333,
			495,
			639,
			646,
			1e3,
			690,
			313,
			369,
			369,
			521,
			668,
			304,
			464,
			304,
			413,
			646,
			569,
			617,
			627,
			657,
			604,
			630,
			572,
			630,
			630,
			304,
			316,
			668,
			668,
			668,
			557,
			1016,
			709,
			704,
			734,
			723,
			667,
			611,
			778,
			745,
			284,
			576,
			688,
			574,
			913,
			757,
			778,
			667,
			778,
			723,
			667,
			654,
			745,
			709,
			1003,
			701,
			697,
			642,
			369,
			417,
			370,
			660,
			557,
			500,
			620,
			619,
			578,
			619,
			588,
			386,
			620,
			602,
			255,
			252,
			560,
			255,
			889,
			602,
			605,
			619,
			619,
			388,
			539,
			342,
			603,
			575,
			830,
			558,
			576,
			560,
			442,
			402,
			441,
			686,
			282,
			318,
			318,
			514,
			511,
			563,
			657,
			1001,
			1e3,
			334,
			915,
			802,
			1e3,
			458,
			759,
			621,
			619,
			622,
			650,
			632,
			632,
			611,
			334,
			668,
			668,
			668
		],
		bold: [
			282,
			353,
			523,
			662,
			676,
			1005,
			733,
			326,
			422,
			422,
			540,
			676,
			319,
			466,
			319,
			413,
			696,
			580,
			631,
			656,
			680,
			654,
			685,
			589,
			684,
			685,
			334,
			334,
			676,
			676,
			676,
			611,
			1016,
			730,
			723,
			741,
			741,
			667,
			611,
			778,
			757,
			303,
			600,
			723,
			611,
			923,
			760,
			778,
			667,
			778,
			723,
			667,
			662,
			745,
			728,
			1021,
			720,
			714,
			654,
			422,
			427,
			422,
			676,
			609,
			500,
			625,
			632,
			583,
			632,
			592,
			398,
			626,
			621,
			318,
			278,
			584,
			278,
			907,
			613,
			618,
			628,
			631,
			421,
			557,
			406,
			613,
			587,
			840,
			576,
			589,
			566,
			456,
			402,
			456,
			686,
			282,
			334,
			334,
			563,
			563,
			563,
			657,
			1001,
			1e3,
			334,
			915,
			802,
			1e3,
			482,
			770,
			676,
			676,
			706,
			706,
			686,
			686,
			611,
			353,
			676,
			676,
			676
		]
	},
	serif: {
		regular: [
			311,
			337,
			420,
			644,
			610,
			885,
			832,
			216,
			420,
			420,
			500,
			834,
			278,
			375,
			278,
			471,
			621,
			557,
			559,
			557,
			565,
			557,
			566,
			557,
			597,
			566,
			384,
			384,
			834,
			834,
			834,
			500,
			1e3,
			723,
			667,
			708,
			791,
			654,
			611,
			780,
			815,
			390,
			518,
			723,
			611,
			951,
			811,
			802,
			611,
			802,
			704,
			581,
			631,
			791,
			723,
			1038,
			723,
			723,
			667,
			420,
			469,
			420,
			1e3,
			644,
			500,
			573,
			561,
			455,
			576,
			488,
			334,
			573,
			586,
			298,
			292,
			546,
			292,
			881,
			591,
			551,
			579,
			560,
			462,
			443,
			360,
			588,
			539,
			823,
			530,
			560,
			473,
			480,
			500,
			480,
			834,
			311,
			334,
			334,
			557,
			557,
			590,
			644,
			1e3,
			1e3,
			334,
			942,
			942,
			980,
			420,
			643,
			623,
			561,
			509,
			550,
			582,
			582,
			500,
			390,
			834,
			834,
			834
		],
		bold: [
			330,
			390,
			556,
			713,
			658,
			1e3,
			900,
			278,
			509,
			509,
			584,
			834,
			330,
			408,
			330,
			492,
			702,
			658,
			658,
			658,
			658,
			658,
			658,
			658,
			677,
			658,
			384,
			384,
			834,
			834,
			834,
			549,
			1e3,
			867,
			778,
			767,
			902,
			744,
			690,
			880,
			930,
			455,
			596,
			882,
			709,
			1036,
			902,
			898,
			746,
			898,
			843,
			706,
			786,
			895,
			843,
			1146,
			809,
			756,
			855,
			544,
			492,
			544,
			1e3,
			704,
			500,
			661,
			661,
			540,
			667,
			601,
			424,
			650,
			683,
			366,
			365,
			682,
			367,
			1016,
			690,
			652,
			670,
			658,
			534,
			544,
			455,
			686,
			617,
			934,
			679,
			670,
			575,
			509,
			500,
			509,
			834,
			330,
			334,
			334,
			630,
			630,
			590,
			704,
			1e3,
			1e3,
			338,
			942,
			942,
			1e3,
			420,
			716,
			690,
			658,
			584,
			623,
			611,
			611,
			549,
			390,
			834,
			834,
			834
		]
	},
	handwritten: {
		regular: [
			299,
			312,
			425,
			843,
			694,
			821,
			885,
			389,
			418,
			418,
			553,
			833,
			277,
			417,
			265,
			512,
			611,
			525,
			622,
			611,
			628,
			611,
			636,
			682,
			611,
			611,
			299,
			299,
			833,
			833,
			833,
			524,
			932,
			732,
			722,
			629,
			844,
			731,
			702,
			749,
			847,
			547,
			666,
			802,
			641,
			991,
			883,
			799,
			669,
			877,
			788,
			743,
			762,
			855,
			691,
			1040,
			724,
			681,
			907,
			418,
			550,
			418,
			1e3,
			627,
			557,
			515,
			594,
			514,
			588,
			548,
			509,
			600,
			578,
			328,
			404,
			626,
			327,
			901,
			670,
			526,
			535,
			603,
			481,
			487,
			472,
			618,
			494,
			685,
			591,
			661,
			556,
			412,
			500,
			412,
			833,
			299,
			240,
			240,
			397,
			397,
			556,
			493,
			905,
			859,
			556,
			796,
			796,
			883,
			410,
			745,
			794,
			624,
			635,
			694,
			646,
			708,
			524,
			312,
			833,
			833,
			833
		],
		bold: [
			434,
			312,
			438,
			843,
			694,
			821,
			885,
			434,
			418,
			418,
			553,
			833,
			434,
			611,
			434,
			512,
			611,
			611,
			622,
			611,
			628,
			611,
			636,
			682,
			611,
			611,
			434,
			434,
			833,
			833,
			833,
			566,
			932,
			732,
			722,
			629,
			844,
			731,
			702,
			749,
			847,
			547,
			666,
			802,
			641,
			991,
			883,
			799,
			669,
			877,
			788,
			743,
			762,
			855,
			691,
			1040,
			724,
			681,
			907,
			418,
			550,
			418,
			1e3,
			627,
			557,
			556,
			594,
			514,
			588,
			560,
			509,
			600,
			578,
			328,
			404,
			626,
			327,
			901,
			670,
			526,
			535,
			603,
			481,
			487,
			472,
			618,
			494,
			685,
			591,
			661,
			556,
			412,
			500,
			412,
			833,
			477,
			240,
			240,
			434,
			434,
			611,
			493,
			905,
			859,
			611,
			796,
			796,
			883,
			611,
			745,
			794,
			624,
			635,
			761,
			646,
			708,
			566,
			312,
			833,
			833,
			833
		]
	}
};
const MONO_UPPER_BOUND_EM = .619;
const UNKNOWN_UPPER_BOUND_EM = 1.3;
const UPPER_BOUND_SLACK = 1.05;
const SYNTHETIC_BOLD_PX = .875;
const TAB_SPACES = 8;
const MIN_ASCENT_LESS_DESCENT_EM = .42;
const MAX_ASCENT_LESS_DESCENT_EM = .82;
function measureCategory(font) {
	if (typeof font === "string") return font;
	return "google" in font ? googleFontMeasureCategory(font.google.family) : "sans";
}
function isZeroAdvance(ch) {
	const cp = ch.codePointAt(0) ?? 0;
	return cp >= 768 && cp <= 879 || cp >= 8203 && cp <= 8205 || cp >= 65024 && cp <= 65039 || cp >= 127995 && cp <= 127999;
}
function upperBoundEm(ch, category, bold) {
	if (ch === "	") return TAB_SPACES * upperBoundEm(" ", category, bold);
	if (isZeroAdvance(ch)) return 0;
	let index = LOWER_BOUND_INDEX.get(ch);
	if (index === void 0) {
		const base = ch.normalize("NFD")[0];
		if (base !== void 0 && base !== ch) index = LOWER_BOUND_INDEX.get(base);
	}
	if (index === void 0) return UNKNOWN_UPPER_BOUND_EM;
	if (category === "mono") return MONO_UPPER_BOUND_EM;
	const table = UPPER_BOUND_PERMILLE[category];
	return (bold ? table.bold : table.regular)[index] / 1e3;
}
function isBreakFreeLetter(ch) {
	const cp = ch.codePointAt(0) ?? 0;
	return isWordChar(ch) || cp >= 880 && cp <= 1791 && cp !== 894 && cp !== 903 || cp >= 7680 && cp <= 8191;
}
const BREAK_AFTER_PUNCTUATION = new Set(Array.from("–—…°"));
const BREAK_BEFORE_PUNCTUATION = new Set(Array.from("—¿¡€£([{<"));
function upperBoundCanBreak(before, after) {
	if (before.script || after.script) return before.run !== after.run;
	const a = before.ch;
	const b = after.ch;
	if (isHangingSpace(b)) return false;
	if (isHangingSpace(a)) return true;
	if (a === "\xA0" || b === "\xA0" || isZeroAdvance(b) || a === "‍") return false;
	if (a === "​") return true;
	if (a === "-" || a === "?") return !(b >= "0" && b <= "9");
	if (BREAK_AFTER_PUNCTUATION.has(a) || BREAK_BEFORE_PUNCTUATION.has(b)) return true;
	const glues = (ch) => LOWER_BOUND_INDEX.has(ch) || isBreakFreeLetter(ch);
	return !glues(a) || !glues(b);
}
const IDEOGRAPH = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u;
function dependableBreak(before, after) {
	if (before.script || after.script || !upperBoundCanBreak(before, after)) return false;
	const a = before.ch;
	const b = after.ch;
	if (isHangingSpace(a) || a === "​") return true;
	if (/^[-?–—]$/.test(a)) return isBreakFreeLetter(b);
	const joins = (ch) => IDEOGRAPH.test(ch) || isBreakFreeLetter(ch);
	return joins(a) && joins(b);
}
function widestUnbreakable(glyphs) {
	let widest = 0;
	let width = 0;
	let inkWidth = 0;
	let inked = false;
	glyphs.forEach((glyph, k) => {
		if (inked && k > 0 && dependableBreak(glyphs[k - 1], glyph)) {
			widest = Math.max(widest, inkWidth);
			width = 0;
		}
		width += glyph.width;
		if (!isHangingSpace(glyph.ch)) {
			inkWidth = width;
			inked = true;
		}
	});
	return inked ? Math.max(widest, inkWidth) : 0;
}
function fontKeyOf(font) {
	if (typeof font === "string") return font;
	return "google" in font ? `google:${font.google.family}` : `uploaded:${font.uploaded.id}`;
}
function measureTextHeightUpperBound(input) {
	return measureTextUpperBounds(input).heightPx;
}
function measureTextUpperBounds(input) {
	const { sizePx, lineHeight, boxW } = input;
	const spacingPx = input.letterSpacingEm * sizePx;
	const elementFontKey = fontKeyOf(input.font);
	const glyphs = [];
	let minShift = 0;
	let maxShift = 0;
	(input.styledRuns?.length ? input.styledRuns : [{ text: input.text }]).forEach((run, runIndex) => {
		const font = run.font ?? input.font;
		const category = measureCategory(font);
		const weight = run.weight ?? input.weight ?? 400;
		const runSize = run.sizePx ?? sizePx;
		const baseline = effectiveTextBaseline(run.baseline, input.elementBaseline);
		const script = isScriptBaseline(baseline);
		const rendered = renderedTextSizePx(runSize, baseline);
		const synthetic = weight >= 600 && font !== "sans" && font !== "serif" ? SYNTHETIC_BOLD_PX : 0;
		const shift = baselineShiftPx(runSize, baseline);
		for (const ch of input.uppercase ? run.text.toUpperCase() : run.text) {
			let em = upperBoundEm(ch, category, weight > 500);
			if (input.smallCaps && ch !== ch.toUpperCase()) em = Math.max(em, upperBoundEm(ch.toUpperCase(), category, weight > 500));
			const advance = em * rendered * UPPER_BOUND_SLACK + spacingPx + (em > 0 ? synthetic : 0);
			glyphs.push({
				ch,
				width: Math.max(0, advance),
				sizePx: rendered,
				fontKey: em === UNKNOWN_UPPER_BOUND_EM ? "fallback" : fontKeyOf(font),
				script,
				run: runIndex
			});
			if (script && !/\s/.test(ch)) {
				minShift = Math.min(minShift, shift);
				maxShift = Math.max(maxShift, shift);
			}
		}
	});
	const paragraphs = inkParagraphs(glyphs, (ch) => /^[ \t\n\r]$/.test(ch));
	if (paragraphs.length === 0) return {
		heightPx: 0,
		maxUnbreakableWidthPx: 0
	};
	const strut = {
		sizePx,
		lineHeight,
		fontKey: elementFontKey
	};
	const availW = boxW - LOWER_BOUND_WIDTH_TOLERANCE_PX;
	let total = 0;
	let maxUnbreakableWidthPx = 0;
	for (const paragraph of paragraphs) {
		total += upperBoundParagraphHeight(paragraph, strut, availW);
		maxUnbreakableWidthPx = Math.max(maxUnbreakableWidthPx, widestUnbreakable(paragraph));
	}
	return {
		heightPx: total + Math.max(0, -minShift) + Math.max(0, maxShift),
		maxUnbreakableWidthPx
	};
}
function upperBoundLineHeight(minSize, maxSize, lineHeight, mixed) {
	const extent = (k) => (k >= 0 ? maxSize : minSize) * k / 2;
	const lo = MIN_ASCENT_LESS_DESCENT_EM;
	const hi = MAX_ASCENT_LESS_DESCENT_EM;
	if (mixed) return extent(lineHeight + hi) + extent(lineHeight - lo);
	return Math.max(extent(lineHeight + lo) + extent(lineHeight - lo), extent(lineHeight + hi) + extent(lineHeight - hi));
}
function upperBoundParagraphHeight(glyphs, strut, availW) {
	const n = glyphs.length;
	if (n === 0) return strut.sizePx * strut.lineHeight;
	const certain = certainBreaks(glyphs);
	const nextCertain = Array.from({ length: n + 1 }, () => n);
	for (let k = n - 1; k >= 0; k -= 1) nextCertain[k] = certain[k + 1] ? k + 1 : nextCertain[k + 1];
	const prefix = Array.from({ length: n + 1 }, () => 0);
	for (let k = 0; k < n; k += 1) prefix[k + 1] = prefix[k] + glyphs[k].width;
	const starts = [0];
	for (let k = 1; k < n; k += 1) if (upperBoundCanBreak(glyphs[k - 1], glyphs[k])) starts.push(k);
	const best = [0];
	for (let e = 1; e <= starts.length; e += 1) {
		const end = e < starts.length ? starts[e] : n;
		let fitEnd = end < n ? nextCertain[end] : n;
		while (fitEnd > 0 && isHangingSpace(glyphs[fitEnd - 1].ch)) fitEnd -= 1;
		let minSize = strut.sizePx;
		let maxSize = strut.sizePx;
		let mixed = false;
		let scanned = end;
		let max = -Infinity;
		for (let s = e - 1; s >= 0; s -= 1) {
			const start = starts[s];
			for (let k = start; k < scanned; k += 1) {
				const glyph = glyphs[k];
				minSize = Math.min(minSize, glyph.sizePx);
				maxSize = Math.max(maxSize, glyph.sizePx);
				if (glyph.fontKey !== strut.fontKey) mixed = true;
			}
			scanned = start;
			if (best[s] === -Infinity) continue;
			if (end < n && prefix[Math.max(fitEnd, start)] - prefix[start] <= availW) continue;
			max = Math.max(max, best[s] + upperBoundLineHeight(minSize, maxSize, strut.lineHeight, mixed));
		}
		best.push(max);
	}
	return best[starts.length];
}

const VISIBLE_MERGE_TOKEN_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;
function mergeTokenRanges(text) {
	return Array.from(text.matchAll(VISIBLE_MERGE_TOKEN_RE), (match) => {
		const start = match.index ?? 0;
		return {
			start,
			end: start + match[0].length
		};
	});
}
function rangeSplitsMergeToken(text, start, end) {
	for (const token of mergeTokenRanges(text)) {
		const overlaps = start < token.end && end > token.start;
		const covers = start <= token.start && end >= token.end;
		if (overlaps && !covers) return true;
	}
	return false;
}
function fontRefEqual(a, b) {
	if (a === b) return true;
	if (!a || !b || typeof a === "string" || typeof b === "string") return false;
	if ("google" in a || "google" in b) return "google" in a && "google" in b && a.google.family === b.google.family;
	if (!("uploaded" in a) || !("uploaded" in b)) return false;
	return a.uploaded.id === b.uploaded.id;
}
function styleOf(range) {
	const { start: _start, end: _end, ...style } = range;
	return style;
}
function isEmptyStyle(style) {
	return Object.values(style).every((value) => value === void 0);
}
function textRunStylesEqual(a, b) {
	return fontRefEqual(a.font, b.font) && a.sizePx === b.sizePx && a.weight === b.weight && a.italic === b.italic && a.underline === b.underline && a.strikethrough === b.strikethrough && a.color === b.color && a.textOutline === b.textOutline && a.textOutlineColor === b.textOutlineColor && a.textOutlineStyle === b.textOutlineStyle && a.shadow === b.shadow && a.baseline === b.baseline;
}
function normalizeInlineStyleRanges(text, ranges) {
	if (!ranges || ranges.length === 0) return void 0;
	const graphemeBoundaries = textGraphemeBoundaries(text);
	const sorted = ranges.filter((range) => Number.isInteger(range.start) && Number.isInteger(range.end)).filter((range) => range.start >= 0 && range.end > range.start && range.end <= text.length).filter((range) => !rangeSplitsMergeToken(text, range.start, range.end)).filter((range) => rangeUsesGraphemeBoundarySet(graphemeBoundaries, range.start, range.end)).filter((range) => !isEmptyStyle(styleOf(range))).map((range) => ({ ...range })).sort((a, b) => a.start - b.start || a.end - b.end);
	const out = [];
	for (const range of sorted) {
		const previous = out[out.length - 1];
		if (previous && range.start < previous.end) continue;
		if (previous && previous.end === range.start && textRunStylesEqual(styleOf(previous), styleOf(range))) previous.end = range.end;
		else out.push(range);
	}
	return out.length > 0 ? out : void 0;
}
function normalizeInlineColorRanges(text, ranges) {
	return normalizeInlineStyleRanges(text, ranges)?.map(({ start, end, color }) => ({
		start,
		end,
		color: color ?? ""
	}));
}
function styleAt(index, legacy, styled) {
	const legacyRange = legacy.find((range) => range.start <= index && range.end > index);
	const styledRange = styled.find((range) => range.start <= index && range.end > index);
	return {
		...legacyRange ? { color: legacyRange.color } : {},
		...styledRange ? styleOf(styledRange) : {}
	};
}
function splitTextIntoStyledRuns(text, ranges, options = {}) {
	const styled = normalizeInlineStyleRanges(text, ranges) ?? [];
	const legacy = normalizeInlineColorRanges(text, options.legacyColorRanges) ?? [];
	const boundaries = new Set([0, text.length]);
	for (const range of [...legacy, ...styled]) {
		boundaries.add(range.start);
		boundaries.add(range.end);
	}
	for (let index = 0; index < text.length; index += 1) if (text[index] === "\n") {
		boundaries.add(index);
		boundaries.add(index + 1);
	}
	const points = [...boundaries].sort((a, b) => a - b);
	const runs = [];
	const push = (raw, style = {}) => {
		if (raw.length === 0) return;
		const resolved = substituteTokens(raw, options.mergeValues);
		if (resolved.length === 0) return;
		const previous = runs[runs.length - 1];
		if (previous && textRunStylesEqual(previous, style)) previous.text += resolved;
		else runs.push({
			text: resolved,
			...style
		});
	};
	let line = 0;
	let lineStart = true;
	for (let index = 0; index < points.length - 1; index += 1) {
		const start = points[index];
		const end = points[index + 1];
		if (lineStart) {
			if (options.listStyle === "bullet") push("•  ");
			else if (options.listStyle === "number") push(`${line + 1}.  `);
			lineStart = false;
		}
		const raw = text.slice(start, end);
		push(raw, styleAt(start, legacy, styled));
		if (raw === "\n") {
			line += 1;
			lineStart = true;
		}
	}
	return runs;
}

const TEXT_OUTLINE_WIDTH = "0.04em";
const TEXT_OUTLINE_DIAGONAL_WIDTH = "0.028em";
const TEXT_OUTLINE_OFFSET_SHADOW = "0.055em 0.055em 0";
const TEXT_OUTLINE_OFFSET_SHADOW_HEAVY = "0.085em 0.085em 0";
const TEXT_COLUMN_GAP_PX = 14;
function textColumnCount(columns) {
	if (columns === 2 || columns === 3 || columns === 4 || columns === 5 || columns === 6) return columns;
	if (columns === 1) return 1;
	return 1;
}
function textColumnGutterPx(columns, gutterPx) {
	if (textColumnCount(columns) <= 1) return 0;
	if (typeof gutterPx === "number" && Number.isFinite(gutterPx)) return gutterPx;
	return TEXT_COLUMN_GAP_PX;
}
function isMultiColumnText(columns) {
	return textColumnCount(columns) > 1;
}
const graphemeSegmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
function curveTextUnits(text) {
	const units = [];
	const tokenPattern = /{{[^{}]+}}/g;
	let cursor = 0;
	for (const match of text.matchAll(tokenPattern)) {
		const index = match.index ?? cursor;
		units.push(...Array.from(graphemeSegmenter.segment(text.slice(cursor, index)), ({ segment }) => segment));
		units.push(match[0]);
		cursor = index + match[0].length;
	}
	units.push(...Array.from(graphemeSegmenter.segment(text.slice(cursor)), ({ segment }) => segment));
	return units;
}
function curveTextCanUseEffect(text, columns) {
	return typeof text === "string" && !isMultiColumnText(columns) && !hasUnresolvedTokens(text) && textVisibleGraphemeCount(text) >= 3;
}
function curveStyledChunks(group) {
	return group.units.map((unit) => ({
		text: unit.text,
		...unit.run ? { run: unit.run } : {},
		unitCount: 1
	}));
}
function curveLineGroups(line) {
	const groups = [];
	for (const unit of line) {
		const whitespace = /^\s+$/.test(unit.text);
		const previous = groups[groups.length - 1];
		if (!whitespace && previous && !previous.whitespace) previous.units.push(unit);
		else groups.push({
			whitespace,
			units: [unit]
		});
	}
	return groups;
}
function curvedTextLines(node) {
	const runs = node.inlineStyleRuns ?? node.inlineColorRuns;
	const lines = [[]];
	const runEnds = [];
	let runEnd = 0;
	for (const run of runs ?? []) {
		runEnd += run.text.length;
		runEnds.push(runEnd);
	}
	let cursor = 0;
	let runIndex = 0;
	for (const grapheme of curveTextUnits(node.text)) {
		while (runIndex < runEnds.length && cursor >= runEnds[runIndex]) runIndex += 1;
		const run = runs?.[runIndex];
		if (grapheme === "\n") lines.push([]);
		else lines[lines.length - 1].push({
			text: grapheme,
			...run ? { run } : {}
		});
		cursor += grapheme.length;
	}
	return lines;
}
function curvePathForLine({ amount, box, pathWidth = box.w, pathX = 0, lineCount, lineIndex }) {
	const bandHeight = box.h / Math.max(1, lineCount);
	const baseline = bandHeight * lineIndex + bandHeight * .62;
	const controlY = baseline - Math.max(-100, Math.min(100, amount)) / 100 * Math.min(bandHeight * .28, pathWidth * .12) * 2;
	return `M ${pathX} ${baseline} Q ${pathX + pathWidth / 2} ${controlY} ${pathX + pathWidth} ${baseline}`;
}
function curveLineGeometry(node, line, lineIndex) {
	const columns = textColumnCount(node.columns);
	const columnGap = textColumnGutterPx(node.columns, node.columnGutterPx);
	const columnWidth = (node.box.w - columnGap * Math.max(0, columns - 1)) / columns;
	const columnIndex = columns > 1 ? lineIndex % columns : 0;
	const rowIndex = columns > 1 ? Math.floor(lineIndex / columns) : lineIndex;
	const rowCount = columns > 1 ? Math.ceil(curvedTextLines(node).length / columns) : curvedTextLines(node).length;
	const measuredRunWidth = line.reduce((total, fragment) => total + lineWidthPx(textFitBasisForStyle(fragment.text, node.textCase), fragment.run?.sizePx ?? node.typography.sizePx, fragment.run?.font ?? node.fontRef, fragment.run?.weight ?? node.typography.weight, Number.parseFloat(node.typography.letterSpacing) || 0), 0);
	const measuredWidth = Math.max(node.typography.sizePx, Math.min(columnWidth, measuredRunWidth));
	const columnX = columnIndex * (columnWidth + columnGap);
	const alignedX = node.textAlign === "center" ? (columnWidth - measuredWidth) / 2 : node.textAlign === "right" ? columnWidth - measuredWidth : 0;
	return {
		lineCount: Math.max(1, rowCount),
		lineIndex: rowIndex,
		pathWidth: measuredWidth,
		pathX: columnX + alignedX
	};
}
function curveGlyphYPositions({ amount, box, glyphCount, lineCount, lineIndex }) {
	const bandHeight = box.h / Math.max(1, lineCount);
	const baseline = bandHeight * lineIndex + bandHeight * .62;
	const controlY = baseline - Math.max(-100, Math.min(100, amount)) / 100 * Math.min(bandHeight * .28, box.w * .12) * 2;
	const count = Math.max(1, glyphCount);
	return Array.from({ length: count }, (_, index) => {
		const t = (index + .5) / count;
		const inverse = 1 - t;
		return inverse * inverse * baseline + 2 * inverse * t * controlY + t * t * baseline;
	});
}
function isFiniteElementBox(value) {
	if (typeof value !== "object" || value === null) return false;
	const box = value;
	return isFiniteNum(box.x) && isFiniteNum(box.y) && isFiniteNum(box.w) && isFiniteNum(box.h);
}
function isRenderableElement(value) {
	if (typeof value !== "object" || value === null) return false;
	const candidate = value;
	return (candidate.kind === "text" || candidate.kind === "image" || candidate.kind === "shape" || candidate.kind === "qr" || candidate.kind === "table") && isFiniteElementBox(candidate.box);
}
function renderableElementsWithinDocumentBudget(design, targetSurface) {
	let freeformPointWork = 0;
	const renderableTarget = [];
	for (const surface of surfacesOf(design)) {
		const elements = typeof surface === "object" && surface !== null && Array.isArray(surface.elements) ? surface.elements : [];
		for (const candidate of elements) {
			if (!isRenderableElement(candidate)) continue;
			const element = candidate;
			let renderable = true;
			if (element.kind === "shape" && element.shapeKind === "freeform" && Array.isArray(element.points)) {
				const pointWork = element.points.length;
				renderable = pointWork <= 5e3 && freeformPointWork + pointWork <= 1e4;
				if (renderable) freeformPointWork += pointWork;
			}
			if (surface === targetSurface && renderable) renderableTarget.push(element);
		}
	}
	return renderableTarget;
}
const BASE_W = 504;
const BASE_H = 336;
function isFullBleed(box, w, h) {
	return box.x <= 0 && box.y <= 0 && box.w >= w && box.h >= h;
}
function isFiniteNum(v) {
	return typeof v === "number" && Number.isFinite(v);
}
function starterTextByRole(starter, surface) {
	const map = /* @__PURE__ */ new Map();
	for (const el of starter[surface].elements) if (el.kind === "text" && el.role && !map.has(el.role)) map.set(el.role, el);
	return map;
}
function textFontResolver(treatment, surface) {
	const defaultsByRole = starterTextByRole(starterFor(treatment ?? "classic"), surface);
	return (el) => {
		const defaults = el.role ? defaultsByRole.get(el.role) : void 0;
		const rawRole = el.role ?? defaults?.role;
		const role = rawRole && inSet(TEXT_ROLES, rawRole) ? rawRole : DEFAULT_TEXT_ROLE;
		return el.font ?? defaults?.font ?? ROLE_DEFAULT_FONT[role];
	};
}
function starterBackground(starter, surface) {
	const bg = starter[surface].elements.find((e) => e.kind === "shape" && isFullBleed(e.box, BASE_W, BASE_H));
	if (!bg) return null;
	return {
		colorRole: bg.colorRole,
		color: bg.color
	};
}
function resolveText(el, defaults, treatment, mergeValues, fitFloorPx) {
	const rawRole = el.role ?? defaults?.role;
	const role = rawRole && inSet(TEXT_ROLES, rawRole) ? rawRole : DEFAULT_TEXT_ROLE;
	const rawAlign = el.textAlign ?? defaults?.textAlign;
	const textAlign = rawAlign && inSet(TEXT_ALIGNS, rawAlign) ? rawAlign : "left";
	let typography = {
		...typographyFor(role, treatment),
		...isFiniteNum(el.sizePx) ? { sizePx: el.sizePx } : {},
		...isFiniteNum(el.weight) ? { weight: el.weight } : {},
		...isFiniteNum(el.lineHeight) ? { lineHeight: el.lineHeight } : {},
		...isFiniteNum(el.letterSpacingEm) ? { letterSpacing: `${el.letterSpacingEm}em` } : {}
	};
	const textCase = inSet(TEXT_CASES, el.textCase) ? el.textCase : void 0;
	if (textCase === "uppercase") typography.textTransform = "uppercase";
	else if (textCase === "small-caps") typography.textTransform = "none";
	const baseline = inSet(TEXT_BASELINES, el.baseline) ? el.baseline : void 0;
	const rawText = el.text ?? "";
	const inlineStyleRuns = (el.inlineColorRanges?.length ?? 0) > 0 || (el.inlineStyleRanges?.length ?? 0) > 0 ? splitTextIntoStyledRuns(rawText, el.inlineStyleRanges, {
		legacyColorRanges: el.inlineColorRanges,
		listStyle: el.listStyle,
		mergeValues
	}) : void 0;
	const perRunBaseline = runsHaveBaselineOverrides(inlineStyleRuns);
	if (baseline && !perRunBaseline) typography.sizePx = renderedTextSizePx(typography.sizePx, baseline);
	const text = inlineStyleRuns ? inlineStyleRuns.map((run) => run.text).join("") : substituteTokens(applyListMarkers(rawText, el.listStyle), mergeValues);
	const fontRef = el.font ?? defaults?.font ?? ROLE_DEFAULT_FONT[role];
	if (isGoogleFontRef(fontRef)) typography = {
		...typography,
		weight: normalizeGoogleFontWeight(typography.weight)
	};
	if (el.autoFit === true && fitFloorPx !== void 0 && !hasUnresolvedTokens(text)) {
		const fitted = fitTextSize({
			text: textFitBasisForStyle(text, textCase),
			font: fontRef,
			weight: typography.weight,
			styledRuns: inlineStyleRuns?.map((run) => ({
				...run,
				text: textFitBasisForStyle(run.text, textCase)
			})),
			lineHeight: typography.lineHeight,
			letterSpacingEm: Number.parseFloat(typography.letterSpacing) || 0,
			boxW: el.box.w,
			boxH: el.box.h,
			ceilingPx: typography.sizePx,
			floorPx: fitFloorPx,
			...perRunBaseline && baseline ? { elementBaseline: baseline } : {},
			columns: textColumnCount(el.columns),
			columnGutterPx: textColumnGutterPx(el.columns, el.columnGutterPx)
		});
		typography = {
			...typography,
			sizePx: fitted.fits ? fitted.sizePx : Math.ceil(fitFloorPx)
		};
	}
	return {
		kind: "text",
		id: el.id,
		box: el.box,
		rotation: el.rotation ?? 0,
		...el.flipX === true ? { flipX: true } : {},
		...el.flipY === true ? { flipY: true } : {},
		text,
		...inlineStyleRuns ? {
			inlineStyleRuns,
			inlineColorRuns: inlineStyleRuns
		} : {},
		fontRef,
		colorRole: el.colorRole ?? defaults?.colorRole ?? "ink",
		textAlign,
		typography,
		...typeof el.color === "string" ? { color: el.color } : {},
		...typeof el.textOutlineColor === "string" ? { textOutlineColor: el.textOutlineColor } : {},
		...el.textOutlineStyle === "even" || el.textOutlineStyle === "offset" ? { textOutlineStyle: el.textOutlineStyle } : {},
		...el.italic === true ? { italic: true } : {},
		...el.underline === true ? { underline: true } : {},
		...el.strikethrough === true ? { strikethrough: true } : {},
		...el.textOutline === true ? { textOutline: true } : {},
		...el.shadow !== void 0 ? { shadow: el.shadow } : {},
		...el.textEffect === "highlight" || el.textEffect === "glitch" || el.textEffect === "echo" || el.textEffect === "curve" ? { textEffect: el.textEffect } : {},
		...el.textEffect === "curve" && isFiniteNum(el.curveAmount) ? { curveAmount: el.curveAmount } : {},
		...baseline ? { baseline } : {},
		...textCase ? { textCase } : {},
		...(() => {
			const count = textColumnCount(el.columns);
			if (count <= 1) return {};
			return {
				columns: count,
				columnGutterPx: textColumnGutterPx(count, el.columnGutterPx)
			};
		})(),
		...el.autoFit === true ? { autoFit: true } : {}
	};
}
function resolveShape(el) {
	return {
		kind: "shape",
		id: el.id,
		box: el.box,
		rotation: el.rotation ?? 0,
		...el.flipX === true ? { flipX: true } : {},
		...el.flipY === true ? { flipY: true } : {},
		shapeKind: el.shapeKind,
		...el.points !== void 0 ? { points: el.points } : {},
		...el.lineEnds !== void 0 ? { lineEnds: el.lineEnds } : {},
		...el.lineArrows === "start" || el.lineArrows === "end" || el.lineArrows === "both" ? { lineArrows: el.lineArrows } : {},
		...el.colorRole !== void 0 ? { colorRole: el.colorRole } : {},
		...el.color !== void 0 ? { color: el.color } : {},
		...el.shapeKind === "freeform" && typeof el.fillColor === "string" ? { fillColor: el.fillColor } : {},
		...el.shapeKind === "freeform" && el.fillRole !== void 0 ? { fillRole: el.fillRole } : {},
		...el.shapeKind === "rectangle" && el.fill !== "outline" && el.fadeTo !== void 0 ? { fadeTo: el.fadeTo } : {},
		...el.fill === "outline" ? { fill: "outline" } : {},
		...el.strokeColor !== void 0 ? { strokeColor: el.strokeColor } : {},
		...typeof el.strokeWidth === "number" && Number.isFinite(el.strokeWidth) && el.strokeWidth > 0 ? { strokeWidth: el.strokeWidth } : {},
		...el.strokeStyle === "dotted" || el.strokeStyle === "dashed" ? { strokeStyle: el.strokeStyle } : {},
		...el.shadow !== void 0 ? { shadow: el.shadow } : {},
		...el.opacity !== void 0 ? { opacity: el.opacity } : {}
	};
}
function resolveImage(el) {
	return {
		kind: "image",
		id: el.id,
		box: el.box,
		rotation: el.rotation ?? 0,
		...el.flipX === true ? { flipX: true } : {},
		...el.flipY === true ? { flipY: true } : {},
		url: el.url,
		...el.storagePath !== void 0 ? { storagePath: el.storagePath } : {},
		alt: el.alt ?? "",
		...el.unsplashId !== void 0 ? { unsplashId: el.unsplashId } : {},
		...el.photographer !== void 0 ? { photographer: el.photographer } : {},
		...el.photographerUrl !== void 0 ? { photographerUrl: el.photographerUrl } : {},
		...el.photoUrl !== void 0 ? { photoUrl: el.photoUrl } : {},
		objectFit: el.objectFit ?? "contain",
		...el.focalX !== void 0 ? { focalX: el.focalX } : {},
		...el.focalY !== void 0 ? { focalY: el.focalY } : {},
		...el.cropZoom !== void 0 ? { cropZoom: el.cropZoom } : {},
		...el.shadow !== void 0 ? { shadow: el.shadow } : {},
		...el.opacity !== void 0 ? { opacity: el.opacity } : {},
		...el.cornerRadius !== void 0 ? { cornerRadius: el.cornerRadius } : {},
		...el.outlineColor !== void 0 ? { outlineColor: el.outlineColor } : {},
		...typeof el.outlineWidth === "number" && Number.isFinite(el.outlineWidth) && el.outlineWidth > 0 ? { outlineWidth: el.outlineWidth } : {}
	};
}
function resolveQrCode(el) {
	return {
		kind: "qr",
		id: el.id,
		box: el.box,
		rotation: el.rotation ?? 0,
		value: el.value,
		...el.label !== void 0 ? { label: el.label } : {}
	};
}
function resolveTable(el, mergeValues) {
	if (!isTableLikeElement(el)) return null;
	const ratios = normalizeColumnRatios(el.columnRatios);
	if (!ratios) return null;
	const { w, h } = el.box;
	const columnWidths = ratios.map((r, i) => {
		if (i === ratios.length - 1) return w - ratios.slice(0, -1).reduce((sum, rr) => sum + rr * w, 0);
		return r * w;
	});
	const rowHeight = el.rows > 0 ? h / el.rows : h;
	const headerRow = el.style.headerRow === true;
	const zebra = el.style.zebra === true;
	const cells = [];
	const colOffset = (col) => {
		let x = 0;
		for (let i = 0; i < col; i++) x += columnWidths[i] ?? 0;
		return x;
	};
	const spanWidth = (col, colSpan) => {
		let width = 0;
		for (let i = col; i < col + colSpan; i++) width += columnWidths[i] ?? 0;
		return width;
	};
	for (let r = 0; r < el.rows; r++) {
		const row = el.cells[r];
		if (!row) continue;
		for (let c = 0; c < el.cols; c++) {
			const cell = row[c];
			if (!cell || cell.covered === true) continue;
			const colSpan = cell.colSpan ?? 1;
			const rowSpan = cell.rowSpan ?? 1;
			const withMarkers = applyListMarkers(typeof cell.text === "string" ? cell.text : "", void 0);
			const text = mergeValues && mergeValues.size > 0 ? substituteTokens(withMarkers, mergeValues) : withMarkers;
			const textAlign = cell.textAlign === "center" || cell.textAlign === "right" ? cell.textAlign : "left";
			cells.push({
				row: r,
				col: c,
				rowSpan,
				colSpan,
				x: colOffset(c),
				y: r * rowHeight,
				w: spanWidth(c, colSpan),
				h: rowSpan * rowHeight,
				text,
				textAlign,
				isHeader: headerRow && r === 0,
				zebra: zebra && !headerRow ? r % 2 === 1 : zebra && headerRow ? r > 0 && r % 2 === 0 : false
			});
		}
	}
	return {
		kind: "table",
		id: el.id,
		box: el.box,
		rotation: el.rotation ?? 0,
		borders: el.style.borders,
		headerRow,
		zebra,
		columnWidths,
		rowHeight,
		cells
	};
}
function applyListMarkers(text, listStyle) {
	if (listStyle !== "bullet" && listStyle !== "number") return text;
	return text.split("\n").map((line, i) => listStyle === "bullet" ? `•  ${line}` : `${i + 1}.  ${line}`).join("\n");
}
function effectiveFocalFor(value) {
	if (typeof value !== "number" || !Number.isFinite(value)) return .5;
	return Math.min(1, Math.max(0, value));
}
function focalPercentFor(value) {
	return `${Math.round(effectiveFocalFor(value) * 1e3) / 10}%`;
}
function objectPositionFor(node) {
	if (node.objectFit !== "cover") return void 0;
	if (node.focalX === void 0 && node.focalY === void 0) return void 0;
	return `${focalPercentFor(node.focalX)} ${focalPercentFor(node.focalY)}`;
}
function cropZoomFor(node) {
	if (node.objectFit !== "cover") return 1;
	const zoom = node.cropZoom;
	if (zoom === void 0 || !Number.isFinite(zoom)) return 1;
	return zoom;
}
const SHADOW_GEOMETRY = {
	soft: "0 2px 6px rgba(10,10,10,0.25)",
	lifted: "0 6px 16px rgba(10,10,10,0.30)"
};
function boxShadowFor(preset) {
	return preset ? SHADOW_GEOMETRY[preset] : void 0;
}
function effectiveRunShadow(runShadow, nodeShadow) {
	if (runShadow === false) return void 0;
	if (runShadow !== void 0) return runShadow;
	return nodeShadow;
}
function runOverridesTextShadow(run, nodeHasOutline) {
	return run.shadow !== void 0 || run.textOutline !== void 0 || run.textOutlineColor !== void 0 || run.textOutlineStyle !== void 0 || run.color !== void 0 && nodeHasOutline === true;
}
function runsHaveBaselineOverrides(runs) {
	return Boolean(runs?.some((run) => run.baseline !== void 0));
}
function runBaselinePaint(run, node, options) {
	if (!(options?.perRunBaseline === true || run.baseline !== void 0)) return run.sizePx !== void 0 ? { fontSize: run.sizePx } : {};
	const designSize = run.sizePx ?? node.typography.sizePx;
	const baseline = run.baseline === false ? void 0 : run.baseline !== void 0 ? run.baseline : node.baseline;
	if (!baseline) return { fontSize: designSize };
	const transform = textBaselineTranslate(baseline);
	return {
		fontSize: renderedTextSizePx(designSize, baseline),
		...transform ? {
			transform,
			display: "inline-block"
		} : {}
	};
}
const TEXT_EFFECT_SHADOWS = {
	glitch: "-1px 0 #00d9ff, 1px 0 #ff3158",
	echo: "1px 1px 0 rgba(10,10,10,0.20), 2px 2px 0 rgba(10,10,10,0.14), 3px 3px 0 rgba(10,10,10,0.08)"
};
const GRAY_TEXT_EFFECT_SHADOWS = {
	glitch: "-1px 0 #aeaeae, 1px 0 #606060",
	echo: TEXT_EFFECT_SHADOWS.echo
};
function textEffectShadowFor(preset, gray = false) {
	return preset ? gray ? GRAY_TEXT_EFFECT_SHADOWS[preset] : TEXT_EFFECT_SHADOWS[preset] : void 0;
}
function textHighlightBackgroundFor(preset, gray = false) {
	return preset === "highlight" ? gray ? "linear-gradient(transparent 55%, rgba(201,201,201,0.72) 55%, rgba(201,201,201,0.72) 90%, transparent 90%)" : "linear-gradient(transparent 55%, rgba(250,204,21,0.72) 55%, rgba(250,204,21,0.72) 90%, transparent 90%)" : void 0;
}
function textOutlineShadowFor(outlineColor, style) {
	const evenOutline = [
		`${TEXT_OUTLINE_WIDTH} 0 0 ${outlineColor}`,
		`-${TEXT_OUTLINE_WIDTH} 0 0 ${outlineColor}`,
		`0 ${TEXT_OUTLINE_WIDTH} 0 ${outlineColor}`,
		`0 -${TEXT_OUTLINE_WIDTH} 0 ${outlineColor}`,
		`${TEXT_OUTLINE_DIAGONAL_WIDTH} ${TEXT_OUTLINE_DIAGONAL_WIDTH} 0 ${outlineColor}`,
		`-${TEXT_OUTLINE_DIAGONAL_WIDTH} ${TEXT_OUTLINE_DIAGONAL_WIDTH} 0 ${outlineColor}`,
		`${TEXT_OUTLINE_DIAGONAL_WIDTH} -${TEXT_OUTLINE_DIAGONAL_WIDTH} 0 ${outlineColor}`,
		`-${TEXT_OUTLINE_DIAGONAL_WIDTH} -${TEXT_OUTLINE_DIAGONAL_WIDTH} 0 ${outlineColor}`
	];
	if (style !== "offset") return evenOutline.join(", ");
	return [
		...evenOutline,
		`${TEXT_OUTLINE_OFFSET_SHADOW} ${outlineColor}`,
		`${TEXT_OUTLINE_OFFSET_SHADOW_HEAVY} ${outlineColor}`
	].join(", ");
}
function dropShadowFilterFor(preset) {
	return preset ? `drop-shadow(${SHADOW_GEOMETRY[preset]})` : void 0;
}
function layout(design, surface, size, mergeValues) {
	const fmt = formatFor(size);
	const treatment = design.treatment ?? "classic";
	const starter = starterFor(treatment);
	const defaultsByRole = starterTextByRole(starter, surface);
	const elements = renderableElementsWithinDocumentBudget(design, design[surface]);
	const nodes = [];
	const designHasBg = elements.some((e) => e.kind === "shape" && e.shapeKind !== "freeform" && isFullBleed(e.box, fmt.designW, fmt.designH));
	if (surface === "front" && !designHasBg) {
		const bg = starterBackground(starter, surface);
		if (bg) nodes.push({
			kind: "shape",
			id: "__bg",
			box: {
				x: 0,
				y: 0,
				w: fmt.designW,
				h: fmt.designH
			},
			rotation: 0,
			shapeKind: "rectangle",
			...bg.colorRole !== void 0 ? { colorRole: bg.colorRole } : {},
			...bg.color !== void 0 ? { color: bg.color } : {}
		});
	}
	for (const el of elements) if (el.kind === "text") nodes.push(resolveText(el, el.role ? defaultsByRole.get(el.role) : void 0, treatment, mergeValues, legibilityFloorDesignPx(fmt.scale)));
	else if (el.kind === "image") nodes.push(resolveImage(el));
	else if (el.kind === "shape") nodes.push(resolveShape(el));
	else if (el.kind === "qr") nodes.push(resolveQrCode(el));
	else if (el.kind === "table") {
		const table = resolveTable(el, mergeValues);
		if (table) nodes.push(table);
	}
	return {
		nodes,
		designW: fmt.designW,
		designH: fmt.designH
	};
}
function layoutPage(design, pageIndex, mergeValues) {
	if (design.format !== "letter") {
		const v2 = downConvertToV2(design) ?? normalizeDesign(design);
		const fmt = formatFor(v2.size);
		if (pageIndex !== 0 && pageIndex !== 1) return {
			nodes: [],
			designW: fmt.designW,
			designH: fmt.designH
		};
		return layout(v2, pageIndex === 0 ? "front" : "back", v2.size, mergeValues);
	}
	const fmt = LETTER_FORMAT;
	const page = (Array.isArray(design.pages) ? design.pages : [])[pageIndex];
	const elements = renderableElementsWithinDocumentBudget(design, page);
	const treatment = design.treatment ?? null;
	const nodes = [];
	for (const el of elements) if (el.kind === "text") nodes.push(resolveText(el, void 0, treatment, mergeValues, legibilityFloorDesignPx(fmt.scale)));
	else if (el.kind === "image") nodes.push(resolveImage(el));
	else if (el.kind === "shape") nodes.push(resolveShape(el));
	else if (el.kind === "qr") nodes.push(resolveQrCode(el));
	else if (el.kind === "table") {
		const table = resolveTable(el, mergeValues);
		if (table) nodes.push(table);
	}
	return {
		nodes,
		designW: fmt.designW,
		designH: fmt.designH
	};
}

const DAY = "(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day";
const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?";
const FIGURE = "(?:\\$\\d+(?:,\\d{3})*(?:\\.\\d+)?[KM]?|\\d+(?:,\\d{3})*(?:\\.\\d+)?%)";
const TIME = "(?:\\d{1,2}(?::\\d\\d)? ?[ap]m|noon|midnight)";
const pieces = {
	figure: new RegExp(`${FIGURE}(?![\\d%])`, "g"),
	date: new RegExp(`\\b${MONTH} \\d{1,2}\\b`, "g"),
	day: new RegExp(`\\b${DAY}s?\\b`, "g"),
	time: new RegExp(`\\b${TIME}\\b`, "g")
};
const all = (text, piece) => [...text.matchAll(piece)].map((m) => m[0]);
function piecesIn(text, piece) {
	return [...text.matchAll(pieces[piece])].map((m) => ({
		text: m[0],
		start: m.index,
		end: m.index + m[0].length
	}));
}
const isCalendarDate = (text) => all(text, pieces.date).length > 0;
const oneLine = (text) => text.replace(/\s+/g, " ").trim();
const sameWords = (a, b) => oneLine(a).toLowerCase() === oneLine(b).toLowerCase();
const samePiece = (a, b) => sameWords(a.replace(/days$/, "day"), b.replace(/days$/, "day"));
function splitOffer(offer) {
	const [, from, figure, off] = /^(from (?=[$\d]))?(.+?)((?<=^half|[\d%KM]) off)?$/i.exec(oneLine(offer)) ?? [
		void 0,
		void 0,
		offer,
		void 0
	];
	return {
		...from ? { from: "FROM" } : {},
		figure,
		...off ? { off: "OFF" } : {}
	};
}
const FREE = /(?<![\w-])(?:free|complimentary)(?![\w-])|\b(?:no charge|no cost|on us|on the house)\b/gi;
const NOT_AN_OFFER = /free (?:weights|afternoon|library)|(?:oven is|if it[’']s|you have) free|(?:count|rely|depend) on us/gi;
function freeIn(text) {
	const line = text.replaceAll("\n", " ");
	const idle = [...line.matchAll(NOT_AN_OFFER)].map((m) => [m.index, m.index + m[0].length]);
	return [...line.matchAll(FREE)].map((m) => ({
		start: m.index,
		end: m.index + m[0].length
	})).filter(({ start, end }) => !idle.some(([a, b]) => a <= start && end <= b));
}
const DAYS = new RegExp(`^(?:(?:, |,? and | & )?(?:${DAY}s|week(?:day|end)s))+$`, "i");
const WHEN = new RegExp([
	`\\b(?:${DAY}s?|${MONTH}|week(?:day|end)s?|(?:game )?days?|weeks?|nights?|mornings?|afternoons?|evenings?)\\b`,
	"\\b(?:daily|doors|opens?|all|every|each|first|second|third|last|and|or|to|through|until|from|after|at|on|in|the|of)\\b",
	TIME,
	"\\d{1,2}(?::\\d\\d)?(?= ?(?:to|or|and|[-–]))",
	"[\\s,.:&·–-]"
].join("|"), "gi");
const isSchedule = (offer) => /[a-z]/i.test(offer) && !oneLine(offer).replace(WHEN, "");
const RANGE = new RegExp(`\\d{1,2}(?::\\d\\d)?(?: ?[ap]m)? ?(?:to|until|[-–]) ?${TIME}`, "i");
const JOINERS = /\s+(?:and|or|on|at|by|with|from|for|in|to|of|the|an?)$/i;
function sentenceAround(text, span, avoid = []) {
	const line = text.replace(/(?<!\n)\n(?!\n)/g, " ");
	let start = 0;
	let end = line.length;
	for (const stop of line.matchAll(/[.!?](?=\s|$)|\n\n|\s*\{\{\w+\}\}\s*/g)) {
		const after = stop.index + stop[0].length;
		if (after <= span.start) start = after;
		else if (stop.index >= span.end) {
			end = stop.index;
			break;
		}
	}
	for (const other of avoid) if (other.end <= span.start) start = Math.max(start, other.end);
	else if (other.start >= span.end) end = Math.min(end, other.start);
	const words = line.slice(start, end);
	const lead = /^[\s,;:]*/.exec(words)[0].length;
	let kept = words.slice(lead).replace(/[\s,;:]+$/, "");
	if (end < line.length) while (start + lead + kept.replace(JOINERS, "").length >= span.end && JOINERS.test(kept)) kept = kept.replace(JOINERS, "");
	return {
		start: start + lead,
		end: start + lead + kept.length
	};
}

export { STANDARD_MERGE_FIELDS, TEXT_COLUMN_GAP_PX, applyListMarkers, baselineShiftEm, baselineShiftPx, boxShadowFor, cropZoomFor, curveGlyphYPositions, curveLineGeometry, curveLineGroups, curvePathForLine, curveStyledChunks, curveTextCanUseEffect, curvedTextLines, designMergeFallbackValues, dropShadowFilterFor, effectiveFocalFor, effectiveRunShadow, effectiveTextBaseline, fitTextSize, freeIn, hasUnresolvedTokens, isCalendarDate, isSchedule, isScriptBaseline, isStandardMergeField, layout, layoutPage, lineWidthPx, measureTextHeight, measureTextHeightLowerBound, measureTextHeightUpperBound, mergeMeasureSample, objectPositionFor, oneLine, piecesIn, renderedTextSizePx, runBaselinePaint, runOverridesTextShadow, runsHaveBaselineOverrides, samePiece, sameWords, sentenceAround, splitOffer, splitTextIntoStyledRuns, substituteTokens, textEffectShadowFor, textFitBasisForStyle, textFontResolver, textHighlightBackgroundFor, textOutlineShadowFor };
