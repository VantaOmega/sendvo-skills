// Card sizes, and what Sendvo accepts in a design.

import { isCatalogPhotoUrl } from "./template-photos.mjs";
import { require_lib } from "./qr-code.mjs";

const NO_INK_ZONE_SEVERITY = {
	barcode: "hard",
	address: "hard",
	indicia: "soft",
	return: "soft"
};
function noInkZoneSeverity(id) {
	return NO_INK_ZONE_SEVERITY[id];
}
const PX_PER_IN = 84;
const DPI = 300;
const BLEED_IN = .125;
const BLEED_PX = BLEED_IN * DPI;
const BLEED_DESIGN_UNITS = BLEED_IN * PX_PER_IN;
function buildFormat(size, widthIn, heightIn, rateClass) {
	return {
		size,
		widthIn,
		heightIn,
		designW: Math.round(widthIn * PX_PER_IN),
		designH: Math.round(heightIn * PX_PER_IN),
		printW: Math.round((widthIn + BLEED_IN * 2) * DPI),
		printH: Math.round((heightIn + BLEED_IN * 2) * DPI),
		bleedPx: BLEED_PX,
		scale: DPI / PX_PER_IN,
		rateClass,
		mailClass: "first_class"
	};
}
const POSTCARD_FORMATS = {
	"4x6": buildFormat("4x6", 6, 4, "card"),
	"6x9": buildFormat("6x9", 9, 6, "card"),
	"6x11": buildFormat("6x11", 11, 6, "letter"),
	"5.5x11": buildFormat("5.5x11", 11, 5.5, "letter"),
	"6.5x9": buildFormat("6.5x9", 9, 6.5, "letter"),
	"6x12": buildFormat("6x12", 12, 6, "letter")
};
const POSTCARD_SIZES = [
	"4x6",
	"6x9",
	"6x11",
	"5.5x11",
	"6.5x9",
	"6x12"
];
const TARGETED_POSTCARD_SIZES = [
	"4x6",
	"6x9",
	"6x11"
];
const EDDM_POSTCARD_SIZES = [
	"5.5x11",
	"6.5x9",
	"6x11",
	"6x12"
];
const OFFERED_EDDM_POSTCARD_SIZES = ["5.5x11"];
function isEddmPostcardSize(size) {
	return EDDM_POSTCARD_SIZES.includes(size);
}
function sizeLabel(size) {
	const format = POSTCARD_FORMATS[size];
	return `${format.heightIn}×${format.widthIn}`;
}
function isPostcardSize(value) {
	return POSTCARD_SIZES.includes(value);
}
function offeredPostcardSizesForDeliveryMethod(deliveryMethod) {
	return deliveryMethod === "eddm" ? OFFERED_EDDM_POSTCARD_SIZES : TARGETED_POSTCARD_SIZES;
}
function formatFor(size) {
	return POSTCARD_FORMATS[size];
}
function printDimensions(size) {
	const f = POSTCARD_FORMATS[size];
	return {
		printW: f.printW,
		printH: f.printH
	};
}
const ZONE_INCHES = {
	barcode: { height: .625 },
	indicia: {
		width: 1.5,
		height: 1
	},
	return: {
		width: 2.5,
		height: .75
	}
};
const ADDRESS_PANEL_IN = {
	"4x6": {
		width: 3.2835,
		height: 2.375
	},
	other: {
		width: 4,
		height: 2.375
	},
	fromRightArtboard: .275,
	fromBottomArtboard: .25
};
const LEGACY_IMPLICIT_EDDM_SIZE = "6.5x9";
function isLegacyImplicitEddmSize(size) {
	return size === "6.5x9" || size === "5.5x11" || size === "6x12";
}
function deliveryMethodForPostcard(size, deliveryMethod) {
	return deliveryMethod ?? (isLegacyImplicitEddmSize(size) ? "eddm" : "targeted");
}
function isEddmPostcard(size, deliveryMethod) {
	return deliveryMethodForPostcard(size, deliveryMethod) === "eddm";
}
const EDDM_INK_FREE_IN = {
	width: 4,
	height: 2.375,
	rightMargin: .125,
	topMargin: .125
};
function addressPanelFor(size) {
	const { designW, designH } = POSTCARD_FORMATS[size];
	const dims = size === "4x6" ? ADDRESS_PANEL_IN["4x6"] : ADDRESS_PANEL_IN.other;
	const fromRightTrim = ADDRESS_PANEL_IN.fromRightArtboard - BLEED_IN;
	const fromBottomTrim = ADDRESS_PANEL_IN.fromBottomArtboard - BLEED_IN;
	const w = dims.width * PX_PER_IN;
	const h = dims.height * PX_PER_IN;
	return {
		x: designW - fromRightTrim * PX_PER_IN - w,
		y: designH - fromBottomTrim * PX_PER_IN - h,
		w,
		h
	};
}
function eddmInkFreeZoneFor(size = LEGACY_IMPLICIT_EDDM_SIZE) {
	if (!isEddmPostcardSize(size)) throw new Error(`eddmInkFreeZoneFor is only defined for ${EDDM_POSTCARD_SIZES.join(", ")}`);
	const { designW, designH } = POSTCARD_FORMATS[size];
	const w = EDDM_INK_FREE_IN.width * PX_PER_IN;
	const h = EDDM_INK_FREE_IN.height * PX_PER_IN;
	const x = designW - EDDM_INK_FREE_IN.rightMargin * PX_PER_IN - w;
	const y = EDDM_INK_FREE_IN.topMargin * PX_PER_IN;
	if (y + h >= designH / 2) throw new Error("EDDM white zone must stay in the top half");
	return {
		x,
		y,
		w,
		h
	};
}
function inkFreeZoneFor(size, deliveryMethod) {
	if (isEddmPostcard(size, deliveryMethod)) return eddmInkFreeZoneFor(size);
	return addressPanelFor(size);
}
function eddmPostalChromeBoxes(size = LEGACY_IMPLICIT_EDDM_SIZE) {
	const white = eddmInkFreeZoneFor(size);
	const addressInset = 12;
	const postageW = 1.5 * PX_PER_IN;
	const postageH = 1.15 * PX_PER_IN;
	return {
		white,
		postage: {
			x: white.x + white.w - postageW,
			y: white.y,
			w: postageW,
			h: postageH
		},
		localPostalCustomer: {
			x: white.x + addressInset,
			y: white.y + white.h - addressInset - .7 * PX_PER_IN,
			w: white.w - addressInset * 2,
			h: .7 * PX_PER_IN
		}
	};
}
function isPostalGuideElementId(id) {
	return id.startsWith("postal-guide-");
}
const FINISHED_ARTWORK_FRONT_ELEMENT_ID = "finished-artwork-front";
const FINISHED_ARTWORK_BACK_ELEMENT_ID = "finished-artwork-back";
function isFinishedArtworkElementId(id) {
	return id === "finished-artwork-front" || id === "finished-artwork-back";
}
function isFinishedArtworkBackBackground(element) {
	return element.id === "finished-artwork-back" && element.kind === "image" && element.removable === false;
}
function isOrphanMailingWhiteShape(element, size, deliveryMethod) {
	if (element.kind !== "shape") return false;
	if (isPostalGuideElementId(element.id)) return false;
	if (element.fill === "outline") return false;
	if (!isSolidWhiteColor(element.color)) return false;
	const { designW, designH } = POSTCARD_FORMATS[size];
	if (isFullBleedRect(element.box, designW, designH)) return false;
	const zone = inkFreeZoneFor(size, deliveryMethod);
	if (isEddmPostcard(size, deliveryMethod)) {
		const formerAddressPanel = addressPanelFor(size);
		if (boxesApproximatelyEqual(element.box, formerAddressPanel)) return true;
	}
	return boxOverlapsZone(element.box, {
		x: Math.max(0, zone.x - Math.round(zone.w * .5)),
		y: zone.y,
		w: Math.round(zone.w * 1.5),
		h: zone.h
	});
}
function boxesApproximatelyEqual(a, b, tolerance = 4) {
	return Math.abs(a.x - b.x) <= tolerance && Math.abs(a.y - b.y) <= tolerance && Math.abs(a.w - b.w) <= tolerance && Math.abs(a.h - b.h) <= tolerance;
}
function isSolidWhiteColor(color) {
	if (color === void 0) return false;
	const normalized = color.trim().toLowerCase();
	return normalized === "#fff" || normalized === "#ffffff" || normalized === "white" || normalized === "rgb(255,255,255)" || normalized === "rgb(255, 255, 255)" || normalized === "rgba(255,255,255,1)" || normalized === "rgba(255, 255, 255, 1)";
}
function isFullBleedRect(box, w, h) {
	return box.x <= 0 && box.y <= 0 && box.w >= w && box.h >= h;
}
function noInkZones(size, side, deliveryMethod) {
	if (side === "front") return [];
	if (isEddmPostcard(size, deliveryMethod)) return eddmNoInkZones(size);
	return addressedNoInkZones(size);
}
function addressedNoInkZones(size) {
	const { designW } = POSTCARD_FORMATS[size];
	const p = (inches) => inches * PX_PER_IN;
	const inkFree = addressPanelFor(size);
	const barcodeH = Math.min(p(ZONE_INCHES.barcode.height), inkFree.h);
	const indiciaW = p(ZONE_INCHES.indicia.width);
	const indiciaH = p(ZONE_INCHES.indicia.height);
	const returnW = p(ZONE_INCHES.return.width);
	const returnH = p(ZONE_INCHES.return.height);
	return [
		{
			id: "barcode",
			x: inkFree.x,
			y: inkFree.y + inkFree.h - barcodeH,
			w: inkFree.w,
			h: barcodeH
		},
		{
			id: "address",
			x: inkFree.x,
			y: inkFree.y,
			w: inkFree.w,
			h: inkFree.h - barcodeH
		},
		{
			id: "indicia",
			x: designW - indiciaW,
			y: 0,
			w: indiciaW,
			h: indiciaH
		},
		{
			id: "return",
			x: 0,
			y: 0,
			w: returnW,
			h: returnH
		}
	];
}
function eddmNoInkZones(size) {
	const { white, postage } = eddmPostalChromeBoxes(size);
	return [{
		id: "address",
		...white
	}, {
		id: "indicia",
		...postage
	}];
}
function rotatedRectBounds(box, rotation = 0, origin = box) {
	if (!Number.isFinite(rotation) || rotation % 360 === 0) return box;
	const radians = rotation * Math.PI / 180;
	const exact = rotation % 90 === 0 ? Math.round : (value) => value;
	const [cos, sin] = [exact(Math.cos(radians)), exact(Math.sin(radians))];
	const [left, top] = [box.x - origin.x, box.y - origin.y];
	const corners = [
		[left, top],
		[left + box.w, top],
		[left, top + box.h],
		[left + box.w, top + box.h]
	].map(([x = 0, y = 0]) => [origin.x + x * cos - y * sin, origin.y + x * sin + y * cos]);
	const xs = corners.map(([x]) => x);
	const ys = corners.map(([, y]) => y);
	const [x, y] = [Math.min(...xs), Math.min(...ys)];
	return {
		x,
		y,
		w: Math.max(...xs) - x,
		h: Math.max(...ys) - y
	};
}
function boxOverlapsZone(a, b) {
	return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
const LEGIBILITY_FLOOR_PT = 8;
function legibilityFloorDesignPx(scale) {
	return 8 * (300 / 72) / scale;
}
function safeStripFor(size, deliveryMethod) {
	const { designW, designH } = POSTCARD_FORMATS[size];
	const address = noInkZones(size, "back", deliveryMethod).find((z) => z.id === "address");
	const margin = 24;
	if (isEddmPostcard(size, deliveryMethod) && address) {
		const top = Math.ceil(address.y + address.h) + 8;
		return {
			x: margin,
			y: top,
			w: Math.round(designW - margin * 2),
			h: Math.max(24, Math.floor(designH - margin) - top)
		};
	}
	const top = margin;
	const bottom = Math.floor(address ? address.y : designH);
	return {
		x: margin,
		y: top,
		w: Math.round(designW - margin * 2),
		h: bottom - top - 8
	};
}
const LETTER_SAFE_INSET_IN = 1 / 16;
const LETTER_FORMAT = {
	format: "letter",
	size: "8.5x11",
	widthIn: 8.5,
	heightIn: 11,
	designW: Math.round(8.5 * PX_PER_IN),
	designH: Math.round(11 * PX_PER_IN),
	printW: Math.round(8.5 * DPI),
	printH: Math.round(11 * DPI),
	bleedPx: 0,
	scale: DPI / PX_PER_IN,
	safeInsetPx: LETTER_SAFE_INSET_IN * PX_PER_IN
};
function isMailFormat(value) {
	return value === "postcard" || value === "letter";
}
const LETTER_MAX_SHEETS = 6;
const LETTER_MAX_SURFACES = 6 * 2;
function chromeRectsFor(size, deliveryMethod) {
	if (isEddmPostcard(size, deliveryMethod)) return eddmChromeRectsFor(size);
	const zones = noInkZones(size, "back", deliveryMethod);
	const address = zones.find((z) => z.id === "address");
	const barcode = zones.find((z) => z.id === "barcode");
	const indicia = zones.find((z) => z.id === "indicia");
	const ret = zones.find((z) => z.id === "return");
	const recipientW = 220;
	const recipientH = 80;
	const imbW = Math.min(200, Math.round(barcode.w - 16));
	const imbH = 24;
	const stampW = 56;
	const stampH = Math.min(70, Math.round(indicia.h - 16));
	return {
		returnBlock: {
			x: Math.round(ret.x + 16),
			y: Math.round(ret.y + 14),
			w: Math.round(ret.w - 16),
			h: Math.round(ret.h)
		},
		stamp: {
			x: Math.round(indicia.x + (indicia.w - stampW) / 2),
			y: Math.round(indicia.y + 8),
			w: stampW,
			h: stampH
		},
		recipient: {
			x: Math.round(address.x + address.w - recipientW),
			y: Math.round(address.y + (address.h - recipientH) / 2),
			w: recipientW,
			h: recipientH
		},
		imb: {
			x: Math.round(barcode.x + 8),
			y: Math.round(barcode.y + (barcode.h - imbH) / 2),
			w: imbW,
			h: imbH
		}
	};
}
function eddmChromeRectsFor(size) {
	const { postage, localPostalCustomer } = eddmPostalChromeBoxes(size);
	return {
		returnBlock: {
			x: 0,
			y: 0,
			w: 0,
			h: 0
		},
		stamp: {
			x: Math.round(postage.x),
			y: Math.round(postage.y),
			w: Math.round(postage.w),
			h: Math.round(postage.h)
		},
		recipient: {
			x: Math.round(localPostalCustomer.x),
			y: Math.round(localPostalCustomer.y),
			w: Math.round(localPostalCustomer.w),
			h: Math.round(localPostalCustomer.h)
		},
		imb: {
			x: 0,
			y: 0,
			w: 0,
			h: 0
		}
	};
}

function surfacesOf(design) {
	if (design.schemaVersion === 3) return Array.isArray(design.pages) ? design.pages : [];
	return [design.front, design.back];
}
function liftToPages(design) {
	return {
		schemaVersion: 3,
		format: "postcard",
		size: design.size,
		...design.deliveryMethod ? { deliveryMethod: design.deliveryMethod } : {},
		mode: design.mode,
		treatment: design.treatment,
		pages: [{
			role: "front",
			elements: design.front.elements
		}, {
			role: "back",
			elements: design.back.elements
		}],
		...design.trackingNumber ? { trackingNumber: design.trackingNumber } : {},
		...design.paletteOverride ? { paletteOverride: design.paletteOverride } : {}
	};
}
function downConvertToV2(design) {
	if (design.format !== "postcard") return null;
	if (design.options !== void 0) return null;
	if (!Array.isArray(design.pages) || design.pages.length !== 2) return null;
	const [front, back] = design.pages;
	if (front?.role !== "front" || back?.role !== "back") return null;
	return {
		schemaVersion: 2,
		size: design.size,
		...design.deliveryMethod ? { deliveryMethod: design.deliveryMethod } : {},
		mode: design.mode,
		treatment: design.treatment,
		front: { elements: front.elements },
		back: { elements: back.elements },
		...design.trackingNumber ? { trackingNumber: design.trackingNumber } : {},
		...design.paletteOverride ? { paletteOverride: design.paletteOverride } : {}
	};
}

const GOOGLE_FONT_FAMILY_RE = /^[A-Za-z0-9 .-]+$/;
const GOOGLE_FONT_WEIGHTS = [400, 600];

const CURATED_HANDWRITTEN_GOOGLE_FONT_FAMILIES = [
	"Alex Brush",
	"Allura",
	"Amatic SC",
	"Architects Daughter",
	"Bad Script",
	"Calligraffitti",
	"Caveat",
	"Caveat Brush",
	"Cedarville Cursive",
	"Coming Soon",
	"Cookie",
	"Courgette",
	"Covered By Your Grace",
	"Dancing Script",
	"Give You Glory",
	"Gloria Hallelujah",
	"Gochi Hand",
	"Great Vibes",
	"Homemade Apple",
	"Indie Flower",
	"Italianno",
	"Just Another Hand",
	"Kalam",
	"Kaushan Script",
	"La Belle Aurore",
	"Lobster",
	"Lobster Two",
	"Loved by the King",
	"Marck Script",
	"Mr Dafoe",
	"Nanum Pen Script",
	"Nothing You Could Do",
	"Over the Rainbow",
	"Pacifico",
	"Parisienne",
	"Patrick Hand",
	"Permanent Marker",
	"Pinyon Script",
	"Reenie Beanie",
	"Rock Salt",
	"Sacramento",
	"Satisfy",
	"Shadows Into Light",
	"Shadows Into Light Two",
	"Tangerine",
	"Waiting for the Sunrise",
	"Yellowtail",
	"Zeyada"
];

const CURATED_HANDWRITTEN_GOOGLE_FONT_FAMILY_SET = new Set(CURATED_HANDWRITTEN_GOOGLE_FONT_FAMILIES.map((family) => family.toLowerCase()));
const HANDWRITTEN_GOOGLE_FONT_HINT_RE = /script|hand|brush|marker|signature|caveat|dancing|pacifico|lobster|comic|calligraffitti|allura|great vibes|yellowtail|sacramento|satisfy|zeyada|tangerine|italianno|pinyon|kaushan|marck|cookie|courgette|parisienne|homemade apple|indie flower|rock salt|gochi|nanum pen|nothing you could do|over the rainbow|waiting for the sunrise|give you glory|covered by your grace|reenie beanie|just another hand|la belle aurore|mr dafoe|cedarville|coming soon|bad script|alex brush|amatic/;
function isValidGoogleFontFamily(family) {
	return family.length > 0 && family.length <= 100 && GOOGLE_FONT_FAMILY_RE.test(family);
}
function isSafeGoogleFontRef(value) {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
	const google = value.google;
	if (typeof google !== "object" || google === null || Array.isArray(google)) return false;
	const keys = Object.keys(google);
	if (keys.length !== 1 || keys[0] !== "family") return false;
	const family = google.family;
	return typeof family === "string" && isValidGoogleFontFamily(family);
}
function normalizeGoogleFontWeight(weight) {
	if (weight === 500) return 400;
	return GOOGLE_FONT_WEIGHTS.includes(weight) ? weight : 400;
}
function googleFontMeasureCategory(family) {
	const lower = family.toLowerCase();
	if (/mono|code|console|courier|jetbrains|source code/.test(lower)) return "mono";
	if (HANDWRITTEN_GOOGLE_FONT_HINT_RE.test(lower) || CURATED_HANDWRITTEN_GOOGLE_FONT_FAMILY_SET.has(lower)) return "handwritten";
	if (/serif|slab|playfair|merriweather|lora|garamond|baskerville|times|georgia|bitter|crimson|libre baskerville|dm serif|source serif|eb garamond|pt serif|frank|noto serif|roboto slab|alegreya|spectral|cardo|vollkorn|bodoni|caslon|fraunces|instrument serif|newsreader|literata|domine|old standard|young serif|arvo|bree serif|crete round|josefin slab|zilla slab|abril|alfa slab|ultra/.test(lower)) return "serif";
	return "sans";
}

const TEXT_SIZE_BOUNDS = [4, 1e3];
const TEXT_SIZE_PRESETS = [
	8,
	9,
	10,
	11,
	12,
	14,
	16,
	18,
	20,
	24,
	30,
	36,
	48,
	60,
	72,
	96,
	120,
	144,
	180,
	240
];
const PRESET_SET = new Set(TEXT_SIZE_PRESETS);

const graphemeSegmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
function analyzeTextGraphemes(text) {
	const boundaries = new Set([0, text.length]);
	let visibleCount = 0;
	for (const segment of graphemeSegmenter.segment(text)) {
		boundaries.add(segment.index);
		boundaries.add(segment.index + segment.segment.length);
		if (!/^\s+$/u.test(segment.segment)) visibleCount += 1;
	}
	return {
		boundaries,
		visibleCount
	};
}
function textGraphemeBoundaries(text) {
	return analyzeTextGraphemes(text).boundaries;
}
function textVisibleGraphemeCount(text) {
	if (typeof text !== "string") return 0;
	return analyzeTextGraphemes(text).visibleCount;
}
function rangeUsesGraphemeBoundarySet(boundaries, start, end) {
	return boundaries.has(start) && boundaries.has(end);
}
const SHAPE_KINDS = new Set([
	"rectangle",
	"rounded-rect",
	"circle",
	"oval",
	"line",
	"arrow",
	"arrow-up",
	"arrow-down",
	"arrow-left",
	"burst",
	"triangle",
	"diamond",
	"hexagon",
	"heart",
	"plus",
	"check",
	"asterisk",
	"freeform"
]);
const SHAPE_FILLS = new Set(["solid", "outline"]);
const FADE_DIRECTIONS = new Set([
	"left",
	"right",
	"up",
	"down"
]);
const SHAPE_STROKE_STYLES = new Set([
	"solid",
	"dotted",
	"dashed"
]);
const LINE_ARROW_MODES = new Set([
	"none",
	"start",
	"end",
	"both"
]);
const TEMPLATE_TREATMENTS = new Set([
	"classic",
	"handwritten",
	"survey",
	"reverent",
	"qr-large",
	"photo",
	"split",
	"formal"
]);
const STYLE_PRESETS = new Set([
	"headline",
	"sub-headline",
	"body",
	"caption",
	"eyebrow"
]);
const TEXT_ROLES = new Set([
	"headline",
	"sub-headline",
	"eyebrow",
	"body",
	"caption",
	"signature"
]);
const TEXT_CASES = new Set(["uppercase", "small-caps"]);
const TEXT_OUTLINE_STYLES = new Set(["even", "offset"]);
const TEXT_EFFECT_PRESETS = new Set([
	"highlight",
	"glitch",
	"echo",
	"curve"
]);
const TEXT_CURVE_AMOUNT_BOUNDS = [-100, 100];
const TEXT_BASELINES = new Set(["superscript", "subscript"]);
const TEXT_COLUMNS = new Set([
	1,
	2,
	3,
	4,
	5,
	6
]);
const TEXT_COLUMN_GUTTER_BOUNDS = [0, 120];
const FONT_TOKENS = new Set([
	"sans",
	"serif",
	"mono",
	"handwritten"
]);
function isFontToken(value) {
	return typeof value === "string" && FONT_TOKENS.has(value);
}
function isGoogleFontRef(value) {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
	const google = value.google;
	if (typeof google !== "object" || google === null || Array.isArray(google)) return false;
	const keys = Object.keys(google);
	if (keys.length !== 1 || keys[0] !== "family") return false;
	return typeof google.family === "string";
}
const UPLOADED_FONT_FAMILY_ID_RE = /^fnf_[A-Za-z0-9_-]+$/;
const UPLOADED_FONT_FACE_ID_RE = /^fna_[A-Za-z0-9_-]+$/;
const UPLOADED_FONT_FORMATS = new Set([
	"woff2",
	"woff",
	"truetype",
	"opentype"
]);
const UPLOADED_FONT_WEIGHTS = new Set([
	100,
	200,
	300,
	400,
	500,
	600,
	700,
	800,
	900
]);
const UPLOADED_FONT_FACE_LIMIT = 24;
function isUploadedFontRef(value) {
	if (!isPlainObject(value) || !isPlainObject(value.uploaded)) return false;
	const uploaded = value.uploaded;
	if (Object.keys(uploaded).sort().join("|") !== "faces|family|id") return false;
	if (typeof uploaded.id !== "string" || !UPLOADED_FONT_FAMILY_ID_RE.test(uploaded.id)) return false;
	if (typeof uploaded.family !== "string" || !isValidGoogleFontFamily(uploaded.family)) return false;
	if (!Array.isArray(uploaded.faces) || uploaded.faces.length === 0 || uploaded.faces.length > 24) return false;
	const seen = /* @__PURE__ */ new Set();
	for (const face of uploaded.faces) {
		if (!isPlainObject(face)) return false;
		if (Object.keys(face).sort().join("|") !== "format|id|style|url|weight") return false;
		if (typeof face.id !== "string" || !UPLOADED_FONT_FACE_ID_RE.test(face.id)) return false;
		if (seen.has(face.id)) return false;
		seen.add(face.id);
		if (typeof face.format !== "string" || !UPLOADED_FONT_FORMATS.has(face.format)) return false;
		if (typeof face.weight !== "number" || !UPLOADED_FONT_WEIGHTS.has(face.weight)) return false;
		if (face.style !== "normal" && face.style !== "italic") return false;
		if (typeof face.url !== "string") return false;
		try {
			const url = new URL(face.url);
			const extension = face.format === "truetype" ? "ttf" : face.format === "opentype" ? "otf" : face.format;
			const licensedRoute = url.hostname.endsWith(".convex.site") && (url.pathname === `/api/design-fonts/${face.id}` || url.pathname === `/api/design-fonts/${face.id}.${extension}`);
			const staticStorageRoute = url.hostname.endsWith(".convex.cloud") && /^\/api\/storage\/[A-Za-z0-9-]+$/.test(url.pathname);
			if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || !licensedRoute && !staticStorageRoute) return false;
		} catch {
			return false;
		}
	}
	return true;
}
function findUploadedFontManifestConflict(value) {
	const families = /* @__PURE__ */ new Map();
	const faces = /* @__PURE__ */ new Map();
	let conflict = null;
	const visit = (entry) => {
		if (conflict) return;
		if (isUploadedFontRef(entry)) {
			const sortedFaces = [...entry.uploaded.faces].sort((a, b) => a.id.localeCompare(b.id));
			const familyManifest = JSON.stringify({
				family: entry.uploaded.family,
				faces: sortedFaces.map((face) => ({
					id: face.id,
					url: face.url,
					format: face.format,
					weight: face.weight,
					style: face.style
				}))
			});
			const previousFamily = families.get(entry.uploaded.id);
			if (previousFamily !== void 0 && previousFamily !== familyManifest) {
				conflict = {
					family: entry.uploaded.family,
					familyId: entry.uploaded.id
				};
				return;
			}
			families.set(entry.uploaded.id, familyManifest);
			for (const face of sortedFaces) {
				const faceManifest = JSON.stringify({
					familyId: entry.uploaded.id,
					id: face.id,
					url: face.url,
					format: face.format,
					weight: face.weight,
					style: face.style
				});
				const previousFace = faces.get(face.id);
				if (previousFace !== void 0 && previousFace !== faceManifest) {
					conflict = {
						family: entry.uploaded.family,
						familyId: entry.uploaded.id
					};
					return;
				}
				faces.set(face.id, faceManifest);
			}
		}
		if (!entry || typeof entry !== "object") return;
		if (Array.isArray(entry)) {
			for (const item of entry) visit(item);
			return;
		}
		for (const child of Object.values(entry)) visit(child);
	};
	visit(value);
	return conflict;
}
function isFontRef(value) {
	return isFontToken(value) || isGoogleFontRef(value) || isUploadedFontRef(value);
}
const COLOR_ROLES = new Set([
	"ink",
	"volt",
	"paper",
	"stone",
	"ash"
]);
const COLOR_ROLE_LIST = [
	"ink",
	"volt",
	"paper",
	"stone",
	"ash"
];
function isPaletteOverride(value) {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
	if (Object.keys(value).length !== COLOR_ROLE_LIST.length) return false;
	return COLOR_ROLE_LIST.every((role) => typeof value[role] === "string");
}
const FONT_WEIGHTS = new Set([
	400,
	500,
	600
]);
const LINE_HEIGHT_BOUNDS = [.5, 4];
const LETTER_SPACING_BOUNDS = [-.5, 2];
const SHADOW_PRESETS = new Set(["soft", "lifted"]);
const OPACITY_BOUNDS = [.05, 1];
const CORNER_RADIUS_BOUNDS = [0, 60];
const CROP_ZOOM_BOUNDS = [1, 3];
const IMAGE_OUTLINE_WIDTH_BOUNDS = [0, 20];
const SHAPE_STROKE_WIDTH_BOUNDS = [0, 20];
const TEXT_ALIGNS = new Set([
	"left",
	"center",
	"right"
]);
const LIST_STYLES = new Set(["bullet", "number"]);
const SAMPLE_FACT_KINDS = new Set([
	"business",
	"phone",
	"person",
	"website",
	"address",
	"place",
	"license",
	"date",
	"offer"
]);
const SAFE_MERGE_KEY_RE = /^[a-z0-9_]+$/;
const ELEMENT_KINDS = new Set([
	"text",
	"image",
	"shape",
	"qr",
	"table"
]);
const EDIT_MODES = new Set(["guided", "advanced"]);
const ADDRESS_PLACEMENTS = new Set(["top_first_page", "insert_blank_page"]);
const BACK_NOTE_ID = "back-note";
const TRACKING_NUMBER_KEY = "__tracking_number";
function inSet(set, value) {
	return set.has(value);
}
function isPlainObject(v) {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}
function isFiniteNumber(v) {
	return typeof v === "number" && Number.isFinite(v);
}

function makeBackNoteElement(text, size) {
	const strip = safeStripFor(size);
	const ret = chromeRectsFor(size).returnBlock;
	const y = Math.min(Math.max(strip.y, Math.round(ret.y + ret.h + 8)), strip.y + strip.h - 24);
	return {
		id: BACK_NOTE_ID,
		kind: "text",
		role: "body",
		font: "handwritten",
		text,
		box: {
			x: strip.x,
			y,
			w: strip.w,
			h: Math.max(24, strip.y + strip.h - y)
		}
	};
}

const US_PHONE_DISPLAY_RE = /^\([0-9]{3}\) [0-9]{3}-[0-9]{4}$/;

const TRACKING_TOKEN_LITERAL = `{{${TRACKING_NUMBER_KEY}}}`;
function countTrackingTokenHosts(design) {
	let n = 0;
	for (const surface of surfacesOf(design)) {
		if (!surface || !Array.isArray(surface.elements)) continue;
		for (const el of surface.elements) {
			if (!el || el.kind !== "text") continue;
			if (!(el.text ?? "").includes(TRACKING_TOKEN_LITERAL)) continue;
			if ((el.tokens ?? []).some((t) => t.key === "__tracking_number")) n += 1;
		}
	}
	return n;
}
function parseTrackingBinding(raw) {
	if (!isPlainObject(raw)) return null;
	if (typeof raw.id !== "string" || raw.id.length === 0) return null;
	if (typeof raw.formatted !== "string" || !US_PHONE_DISPLAY_RE.test(raw.formatted)) return null;
	return {
		id: raw.id,
		formatted: raw.formatted
	};
}
function reconcileTrackingBinding(rawBinding, design) {
	const parsed = parseTrackingBinding(rawBinding);
	if (countTrackingTokenHosts(design) === 1 && parsed) return parsed;
	return null;
}
function isValidTrackingBindingForWrite(binding, design) {
	const hosts = countTrackingTokenHosts(design);
	if (!binding) return hosts === 0;
	if (hosts !== 1) return false;
	return parseTrackingBinding(binding) !== null;
}

function reconcilePaletteOverride(raw) {
	if (!isPaletteOverride(raw)) return null;
	const out = {};
	for (const role of COLOR_ROLE_LIST) out[role] = raw[role];
	return out;
}
function isFiniteBox(v) {
	return isPlainObject(v) && isFiniteNumber(v.x) && isFiniteNumber(v.y) && isFiniteNumber(v.w) && isFiniteNumber(v.h);
}
const LEGACY_TEXT_BOX = {
	eyebrow: {
		x: 36,
		y: 32,
		w: 432,
		h: 20
	},
	headline: {
		x: 36,
		y: 78,
		w: 432,
		h: 96
	},
	body: {
		x: 36,
		y: 232,
		w: 432,
		h: 72
	}
};
const LEGACY_TEXT_ORDER = [
	"eyebrow",
	"headline",
	"body"
];
function asStringOrNull(v) {
	return typeof v === "string" ? v : null;
}
function clampTreatment(v) {
	return typeof v === "string" && TEMPLATE_TREATMENTS.has(v) ? v : null;
}
function roleForLegacyText(field, styleOverrides) {
	if (isPlainObject(styleOverrides)) {
		const override = styleOverrides[field];
		if (inSet(STYLE_PRESETS, override)) return override;
	}
	return field;
}
function coerceV2Surface(raw) {
	if (!isPlainObject(raw) || !Array.isArray(raw.elements)) return { elements: [] };
	return { elements: raw.elements.filter(isPlainObject).map(normalizeStoredElementCompatibility) };
}
function normalizeStoredElementCompatibility(raw) {
	if (raw.kind !== "text") return raw;
	let next = raw;
	const mutable = () => {
		if (next === raw) next = { ...raw };
		return next;
	};
	let graphemeAnalysis;
	const analyze = () => {
		graphemeAnalysis ??= analyzeTextGraphemes(typeof raw.text === "string" ? raw.text : "");
		return graphemeAnalysis;
	};
	if (raw.textEffect === "curve" && (typeof raw.columns === "number" && raw.columns > 1 || typeof raw.text !== "string" || analyze().visibleCount < 3)) {
		delete mutable().textEffect;
		delete mutable().curveAmount;
	}
	if (raw.columns === 1) {
		delete mutable().columns;
		delete mutable().columnGutterPx;
	} else if ((raw.columns === void 0 || raw.columns === 1) && raw.columnGutterPx !== void 0) delete mutable().columnGutterPx;
	if (typeof raw.text !== "string") return next;
	for (const key of ["inlineColorRanges", "inlineStyleRanges"]) {
		if (!Array.isArray(raw[key])) continue;
		const graphemeBoundaries = analyze().boundaries;
		const ranges = raw[key].filter((range) => isPlainObject(range) && Number.isInteger(range.start) && Number.isInteger(range.end) && rangeUsesGraphemeBoundarySet(graphemeBoundaries, range.start, range.end));
		if (ranges.length === raw[key].length) continue;
		if (ranges.length === 0) delete mutable()[key];
		else mutable()[key] = ranges;
	}
	return next;
}
function normalizeDesign(raw) {
	if (isPlainObject(raw) && raw.schemaVersion === 3) {
		const v2 = downConvertToV2(normalizeV3(raw));
		if (v2) return v2;
		return {
			schemaVersion: 2,
			size: "4x6",
			mode: "guided",
			treatment: null,
			front: { elements: [] },
			back: { elements: [] }
		};
	}
	if (isPlainObject(raw) && raw.schemaVersion === 2) {
		const front = coerceV2Surface(raw.front);
		const back = coerceV2Surface(raw.back);
		const base = {
			schemaVersion: 2,
			size: isPostcardSize(raw.size) ? raw.size : "4x6",
			...raw.deliveryMethod === "targeted" || raw.deliveryMethod === "eddm" ? { deliveryMethod: raw.deliveryMethod } : {},
			mode: "guided",
			treatment: clampTreatment(raw.treatment),
			front,
			back
		};
		const trackingNumber = reconcileTrackingBinding(raw.trackingNumber, base);
		const paletteOverride = reconcilePaletteOverride(raw.paletteOverride);
		return {
			...base,
			...trackingNumber ? { trackingNumber } : {},
			...paletteOverride ? { paletteOverride } : {}
		};
	}
	const v1 = isPlainObject(raw) ? raw : {};
	const styleOverrides = v1.styleOverrides;
	const front = [];
	const userShapes = Array.isArray(v1.userShapes) ? v1.userShapes : [];
	for (const s of userShapes) {
		if (!isPlainObject(s)) continue;
		if (typeof s.id !== "string") continue;
		if (!inSet(SHAPE_KINDS, s.kind)) continue;
		if (s.kind === "freeform") continue;
		if (!isFiniteBox({
			x: s.x,
			y: s.y,
			w: s.w,
			h: s.h
		})) continue;
		const shape = {
			id: s.id,
			kind: "shape",
			shapeKind: s.kind,
			box: {
				x: s.x,
				y: s.y,
				w: s.w,
				h: s.h
			},
			...typeof s.color === "string" ? { color: s.color } : {}
		};
		front.push(shape);
	}
	const userImages = Array.isArray(v1.userImages) ? v1.userImages : [];
	for (const img of userImages) {
		if (!isPlainObject(img)) continue;
		if (typeof img.id !== "string" || typeof img.url !== "string") continue;
		if (!isFiniteBox({
			x: img.x,
			y: img.y,
			w: img.w,
			h: img.h
		})) continue;
		const isLegacyUnsplash = "unsplashId" in img && typeof img.unsplashId === "string";
		const image = {
			id: img.id,
			kind: "image",
			url: img.url,
			box: {
				x: img.x,
				y: img.y,
				w: img.w,
				h: img.h
			},
			...typeof img.alt === "string" ? { alt: img.alt } : {},
			...typeof img.storagePath === "string" ? { storagePath: img.storagePath } : {},
			...isLegacyUnsplash ? { unsplashId: img.unsplashId } : {},
			...isLegacyUnsplash && typeof img.photographer === "string" ? { photographer: img.photographer } : {},
			...isLegacyUnsplash && typeof img.photographerUrl === "string" ? { photographerUrl: img.photographerUrl } : {},
			...isLegacyUnsplash && typeof img.photoUrl === "string" ? { photoUrl: img.photoUrl } : {}
		};
		front.push(image);
	}
	for (const field of LEGACY_TEXT_ORDER) {
		const value = asStringOrNull(v1[field]);
		if (value === null) continue;
		const text = {
			id: `legacy-${field}`,
			kind: "text",
			role: roleForLegacyText(field, styleOverrides),
			text: value,
			box: LEGACY_TEXT_BOX[field]
		};
		front.push(text);
	}
	const size = isPostcardSize(v1.size) ? v1.size : "4x6";
	const bodyText = asStringOrNull(v1.body);
	const back = bodyText !== null && bodyText.trim().length > 0 ? [makeBackNoteElement(bodyText, size)] : [];
	return {
		schemaVersion: 2,
		size,
		...v1.deliveryMethod === "targeted" || v1.deliveryMethod === "eddm" ? { deliveryMethod: v1.deliveryMethod } : {},
		mode: "guided",
		treatment: clampTreatment(v1.treatment),
		front: { elements: front },
		back: { elements: back }
	};
}
function coerceLetterPage(raw) {
	if (!isPlainObject(raw) || !Array.isArray(raw.elements)) return { elements: [] };
	return { elements: raw.elements.filter(isPlainObject).map(normalizeStoredElementCompatibility) };
}
function coerceLetterOptions(raw, pageCount) {
	const o = isPlainObject(raw) ? raw : {};
	const envelope = o.envelope === "standard" ? "standard" : isPlainObject(o.envelope) && typeof o.envelope.id === "string" && o.envelope.id.length > 0 && typeof o.envelope.name === "string" ? {
		id: o.envelope.id,
		name: o.envelope.name
	} : "standard";
	const perforatedPage = typeof o.perforatedPage === "number" && Number.isInteger(o.perforatedPage) && o.perforatedPage >= 1 && o.perforatedPage <= pageCount ? o.perforatedPage : null;
	return {
		envelope,
		addressPlacement: inSet(ADDRESS_PLACEMENTS, o.addressPlacement) ? o.addressPlacement : "top_first_page",
		doubleSided: typeof o.doubleSided === "boolean" ? o.doubleSided : true,
		perforatedPage,
		color: typeof o.color === "boolean" ? o.color : false,
		...o.checkOnTop === true && o.addressPlacement === "insert_blank_page" ? { checkOnTop: true } : {}
	};
}
function normalizeV3(raw) {
	const v3 = isPlainObject(raw) ? raw : {};
	const format = isMailFormat(v3.format) ? v3.format : "postcard";
	const rawPages = Array.isArray(v3.pages) ? v3.pages : [];
	if (format === "postcard") {
		const pages = rawPages.filter(isPlainObject);
		const roleless = pages.filter((p) => p.role === void 0);
		const front = pages.find((p) => p.role === "front") ?? roleless[0];
		const back = pages.find((p) => p.role === "back") ?? roleless[1];
		return liftToPages(normalizeDesign({
			schemaVersion: 2,
			size: v3.size,
			deliveryMethod: v3.deliveryMethod,
			mode: "guided",
			treatment: v3.treatment,
			front: { elements: isPlainObject(front) ? front.elements : [] },
			back: { elements: isPlainObject(back) ? back.elements : [] },
			trackingNumber: v3.trackingNumber,
			paletteOverride: v3.paletteOverride
		}));
	}
	const pages = rawPages.map(coerceLetterPage);
	if (pages.length === 0) pages.push({ elements: [] });
	const base = {
		schemaVersion: 3,
		format: "letter",
		size: "8.5x11",
		mode: "guided",
		treatment: clampTreatment(v3.treatment),
		pages,
		options: coerceLetterOptions(v3.options, pages.length)
	};
	const trackingNumber = reconcileTrackingBinding(v3.trackingNumber, base);
	const paletteOverride = reconcilePaletteOverride(v3.paletteOverride);
	return {
		...base,
		...trackingNumber ? { trackingNumber } : {},
		...paletteOverride ? { paletteOverride } : {}
	};
}

const DEFAULT_CATALOG_HERO_ORIGIN_PREFIX = "https://placeholder.sendvo.design-library/catalog-heroes/";
const CATALOG_HERO_PUBLIC_SOURCE_PREFIX = "https://xeqimkohhuhfihchhnjc.supabase.co/storage/v1/object/public/postcard-assets/templates/";
function catalogHeroOriginFromPrefix(prefix) {
	try {
		return new URL(prefix).origin;
	} catch {
		return;
	}
}

const ROLE_TYPOGRAPHY = {
	headline: {
		sizePx: 28,
		weight: 600,
		lineHeight: 1.12,
		letterSpacing: "-0.025em",
		textTransform: "none"
	},
	"sub-headline": {
		sizePx: 16,
		weight: 500,
		lineHeight: 1.3,
		letterSpacing: "-0.01em",
		textTransform: "none"
	},
	eyebrow: {
		sizePx: 11,
		weight: 600,
		lineHeight: 1,
		letterSpacing: "0.14em",
		textTransform: "uppercase"
	},
	body: {
		sizePx: 13,
		weight: 400,
		lineHeight: 1.5,
		letterSpacing: "0",
		textTransform: "none"
	},
	caption: {
		sizePx: 11,
		weight: 400,
		lineHeight: 1.45,
		letterSpacing: "-0.005em",
		textTransform: "none"
	},
	signature: {
		sizePx: 22,
		weight: 500,
		lineHeight: 1.2,
		letterSpacing: "0",
		textTransform: "none"
	}
};
const ROLE_DEFAULT_FONT = {
	headline: "sans",
	"sub-headline": "sans",
	eyebrow: "mono",
	body: "sans",
	caption: "mono",
	signature: "handwritten"
};
const DEFAULT_TEXT_ROLE = "body";
const TREATMENT_TYPOGRAPHY = {
	classic: {
		headline: {
			sizePx: 30,
			weight: 500
		},
		body: { sizePx: 13 },
		eyebrow: { sizePx: 12 }
	},
	handwritten: {
		headline: {
			sizePx: 36,
			weight: 500
		},
		body: { sizePx: 13 },
		eyebrow: { sizePx: 11 }
	},
	survey: {
		headline: {
			sizePx: 28,
			weight: 500
		},
		body: { sizePx: 14 },
		eyebrow: { sizePx: 12 }
	},
	reverent: {
		headline: {
			sizePx: 36,
			weight: 400
		},
		body: { sizePx: 14 },
		eyebrow: { sizePx: 14 }
	},
	"qr-large": {
		headline: {
			sizePx: 30,
			weight: 500
		},
		body: { sizePx: 12 },
		eyebrow: { sizePx: 12 }
	},
	photo: {
		headline: {
			sizePx: 32,
			weight: 500
		},
		body: { sizePx: 13 },
		eyebrow: { sizePx: 12 }
	},
	split: {
		headline: {
			sizePx: 26,
			weight: 500
		},
		body: { sizePx: 12 },
		eyebrow: { sizePx: 11 }
	},
	formal: {
		headline: {
			sizePx: 30,
			weight: 500
		},
		body: { sizePx: 13 },
		eyebrow: { sizePx: 11 }
	}
};
function typographyFor(role, treatment) {
	const base = ROLE_TYPOGRAPHY[role ?? "body"];
	const override = role && treatment ? TREATMENT_TYPOGRAPHY[treatment]?.[role] : void 0;
	return override ? {
		...base,
		...override
	} : base;
}

var import_lib = require_lib();
const QUIET_ZONE_MODULES = 4;
function createQr(value) {
	return (0, import_lib.create)(value, { errorCorrectionLevel: "M" });
}
function canEncodeQrCodeValue(value) {
	try {
		createQr(value);
		return true;
	} catch {
		return false;
	}
}
function qrSvgPathFor(value) {
	try {
		const qr = createQr(value);
		const size = qr.modules.size;
		const parts = [];
		for (let row = 0; row < size; row += 1) for (let col = 0; col < size; col += 1) if (qr.modules.get(row, col)) parts.push(`M${col + QUIET_ZONE_MODULES} ${row + QUIET_ZONE_MODULES}h1v1h-1z`);
		return {
			path: parts.join(""),
			viewBoxSize: size + QUIET_ZONE_MODULES * 2
		};
	} catch {
		return null;
	}
}

const MAX_QR_CODE_VALUE_LEN = 2048;
const TOKEN_RE = /\{\{[^}]+\}\}/;
function containsTokenSyntax(value) {
	if (TOKEN_RE.test(value)) return true;
	try {
		return TOKEN_RE.test(decodeURIComponent(value));
	} catch {
		return false;
	}
}
function isValidQrCodeValue(input) {
	if (typeof input !== "string") return false;
	if (input.length === 0 || input.length > 2048) return false;
	if (input.trim() !== input) return false;
	try {
		const url = new URL(input);
		if (url.protocol !== "https:" && url.protocol !== "http:") return false;
		if (url.username || url.password) return false;
		if (containsTokenSyntax(input) || containsTokenSyntax(url.toString())) return false;
		return canEncodeQrCodeValue(input);
	} catch {
		return false;
	}
}

const STOCK_ATTRIBUTION_UTM = {
	utm_source: "sendvo",
	utm_medium: "referral"
};
const STOCK_CDN_HOST_SUFFIXES = [
	"images.unsplash.com",
	"plus.unsplash.com",
	"images.unsplash.it"
];
function hasStockPhotoMarker(image) {
	return typeof image.unsplashId === "string" && image.unsplashId.length > 0;
}
function isStockCdnUrl(url) {
	if (typeof url !== "string" || url.length === 0) return false;
	let parsed;
	try {
		parsed = new URL(url);
	} catch {
		return false;
	}
	if (parsed.protocol !== "https:") return false;
	if (parsed.username !== "" || parsed.password !== "") return false;
	const host = parsed.hostname.toLowerCase();
	return STOCK_CDN_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}
function isStockImage(image) {
	return hasStockPhotoMarker(image) || isStockCdnUrl(image.url);
}
function isSafeUnsplashAttributionUrl(value) {
	if (typeof value !== "string" || value.length === 0) return false;
	try {
		const url = new URL(value);
		const host = url.hostname.toLowerCase();
		return url.protocol === "https:" && url.username === "" && url.password === "" && (host === "unsplash.com" || host === "www.unsplash.com") && url.searchParams.get("utm_source") === STOCK_ATTRIBUTION_UTM.utm_source && url.searchParams.get("utm_medium") === STOCK_ATTRIBUTION_UTM.utm_medium;
	} catch {
		return false;
	}
}
function unsplashAttributionOf(image) {
	if (typeof image.photographer !== "string" || image.photographer.trim().length === 0) return null;
	if (!isSafeUnsplashAttributionUrl(image.photographerUrl)) return null;
	if (!isSafeUnsplashAttributionUrl(image.photoUrl)) return null;
	return {
		photographer: image.photographer,
		photographerUrl: image.photographerUrl,
		photoUrl: image.photoUrl
	};
}
function isValidUnsplashAttribution(image) {
	if (!isStockImage(image)) return true;
	return unsplashAttributionOf(image) !== null;
}

const TABLE_COLS_BOUNDS = [1, 12];
const TABLE_ROWS_BOUNDS = [1, 40];
const TABLE_CELL_TEXT_MAX_LEN = 2e3;
const TABLE_COLUMN_RATIO_SUM_EPSILON = 1e-6;
const TABLE_BORDER_STYLES = new Set([
	"grid",
	"rules",
	"none"
]);
function isTableBorderStyle(value) {
	return typeof value === "string" && TABLE_BORDER_STYLES.has(value);
}
function isPositiveRatioList(ratios, cols) {
	if (!Array.isArray(ratios) || ratios.length !== cols) return false;
	if (cols < 1) return false;
	let sum = 0;
	for (const r of ratios) {
		if (!isFiniteNumber(r) || r <= 0) return false;
		sum += r;
	}
	return sum > 0;
}
function isNormalizedColumnRatios(ratios, cols) {
	if (!isPositiveRatioList(ratios, cols)) return false;
	const sum = ratios.reduce((a, b) => a + b, 0);
	return Math.abs(sum - 1) <= TABLE_COLUMN_RATIO_SUM_EPSILON;
}
function normalizeColumnRatios(ratios) {
	if (ratios.length < 1) return null;
	let sum = 0;
	for (const r of ratios) {
		if (!isFiniteNumber(r) || r <= 0) return null;
		sum += r;
	}
	if (!(sum > 0)) return null;
	return ratios.map((r) => r / sum);
}
function tableMergeProblem(cells, rows, cols) {
	if (!Array.isArray(cells) || cells.length !== rows) return "bad-grid";
	const occupied = Array.from({ length: rows }, () => Array.from({ length: cols }, () => null));
	for (let r = 0; r < rows; r++) {
		const row = cells[r];
		if (!Array.isArray(row) || row.length !== cols) return "bad-grid";
		for (let c = 0; c < cols; c++) {
			const cell = row[c];
			if (cell == null || typeof cell !== "object") return "bad-grid";
			if (cell.covered === true) {
				if (cell.text != null || cell.tokens !== void 0 || cell.textAlign !== void 0 || cell.sample !== void 0 || cell.colSpan !== void 0 || cell.rowSpan !== void 0) return "covered-payload";
				continue;
			}
			if (cell.covered !== void 0) return "covered-payload";
			const colSpan = cell.colSpan === void 0 ? 1 : cell.colSpan;
			const rowSpan = cell.rowSpan === void 0 ? 1 : cell.rowSpan;
			if (typeof colSpan !== "number" || typeof rowSpan !== "number" || !Number.isInteger(colSpan) || !Number.isInteger(rowSpan) || colSpan < 1 || rowSpan < 1) return "bad-span";
			if (c + colSpan > cols || r + rowSpan > rows) return "out-of-bounds";
			const anchorId = `${r}:${c}`;
			for (let rr = r; rr < r + rowSpan; rr++) for (let cc = c; cc < c + colSpan; cc++) {
				if (occupied[rr][cc] !== null) return "overlap";
				occupied[rr][cc] = anchorId;
			}
		}
	}
	for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
		const cell = cells[r][c];
		const owner = occupied[r][c];
		if (owner === null) return "uncovered";
		if (owner === `${r}:${c}`) {
			if (cell.covered === true) return "uncovered";
		} else if (cell.covered !== true) return "uncovered";
	}
	return null;
}
function isValidTableStyle(value) {
	if (!isPlainObject(value)) return false;
	if (!isTableBorderStyle(value.borders)) return false;
	if (value.headerRow !== void 0 && typeof value.headerRow !== "boolean") return false;
	if (value.zebra !== void 0 && typeof value.zebra !== "boolean") return false;
	return true;
}
function isTableLikeElement(value) {
	if (!isPlainObject(value)) return false;
	if (value.kind !== "table") return false;
	if (typeof value.id !== "string") return false;
	if (!isPlainObject(value.box)) return false;
	if (!isFiniteNumber(value.box.x) || !isFiniteNumber(value.box.y) || !isFiniteNumber(value.box.w) || !isFiniteNumber(value.box.h)) return false;
	const cols = value.cols;
	const rows = value.rows;
	if (!Number.isInteger(cols) || !Number.isInteger(rows)) return false;
	if (typeof cols !== "number" || typeof rows !== "number") return false;
	if (cols < TABLE_COLS_BOUNDS[0] || cols > TABLE_COLS_BOUNDS[1] || rows < TABLE_ROWS_BOUNDS[0] || rows > TABLE_ROWS_BOUNDS[1]) return false;
	if (!isPositiveRatioList(value.columnRatios, cols)) return false;
	if (!isValidTableStyle(value.style)) return false;
	if (!Array.isArray(value.cells) || value.cells.length !== rows) return false;
	for (const row of value.cells) if (!Array.isArray(row) || row.length !== cols) return false;
	return tableMergeProblem(value.cells, rows, cols) === null;
}
function cellAlignOk(value) {
	return value === void 0 || inSet(TEXT_ALIGNS, value);
}

const LINE_STROKE_WIDTH_BOUNDS = [1, 20];
function isShapePoint(value) {
	return typeof value === "object" && value !== null && "x" in value && "y" in value && typeof value.x === "number" && typeof value.y === "number" && Number.isFinite(value.x) && Number.isFinite(value.y);
}
function normalizeLineArrows(value) {
	if (value === "start" || value === "end" || value === "both") return value;
	return "none";
}
function lineLocalEndpoints(w, h, lineEnds) {
	if (lineEnds && isShapePoint(lineEnds.start) && isShapePoint(lineEnds.end)) return {
		x1: lineEnds.start.x * w,
		y1: lineEnds.start.y * h,
		x2: lineEnds.end.x * w,
		y2: lineEnds.end.y * h
	};
	return {
		x1: 0,
		y1: h / 2,
		x2: w,
		y2: h / 2
	};
}

function validateEffects(el, what, sink) {
	if (el.shadow !== void 0 && !(typeof el.shadow === "string" && SHADOW_PRESETS.has(el.shadow))) sink(`A ${what} uses a shadow style that isn't available.`);
	if (el.opacity !== void 0 && (!isFiniteNumber(el.opacity) || el.opacity < OPACITY_BOUNDS[0] || el.opacity > OPACITY_BOUNDS[1])) sink(`A ${what} has an invalid transparency.`);
}
function validateVisualFlip(el, what, sink) {
	if (el.flipX !== void 0 && typeof el.flipX !== "boolean" || el.flipY !== void 0 && typeof el.flipY !== "boolean") sink(`A ${what} has an invalid flip setting.`);
}
const MAX_TEXT_LEN = 2e3;
const MAX_ELEMENTS_PER_SURFACE = 60;
const MAX_FREEFORM_POINTS = 5e3;
const MAX_DOCUMENT_FREEFORM_POINTS = MAX_FREEFORM_POINTS * 2;
function designElementArrays(design) {
	if (!isPlainObject(design)) return [];
	if (design.schemaVersion === 3 && Array.isArray(design.pages)) return design.pages.flatMap((page) => isPlainObject(page) && Array.isArray(page.elements) ? [page.elements] : []);
	if (design.schemaVersion === 2) return [design.front, design.back].flatMap((surface) => isPlainObject(surface) && Array.isArray(surface.elements) ? [surface.elements] : []);
	return [];
}
function designPersistenceBudgetViolation(design, budget = {}) {
	let freeformPoints = 0;
	for (const elements of designElementArrays(design)) for (const element of elements) if (isPlainObject(element) && element.kind === "shape" && element.shapeKind === "freeform" && Array.isArray(element.points)) {
		freeformPoints += element.points.length;
		if (freeformPoints > 1e4) return "freeform-points";
	}
	if (budget.maxSerializedUtf8Bytes !== void 0) try {
		const serialized = JSON.stringify(design);
		if (typeof serialized !== "string" || new TextEncoder().encode(serialized).byteLength > budget.maxSerializedUtf8Bytes) return "serialized-bytes";
	} catch {
		return "serialized-bytes";
	}
	return null;
}
function validatePersistenceBudget(design, sink) {
	if (designPersistenceBudgetViolation(design) === "freeform-points") sink("This design has too many freehand drawing points. Remove a freehand line and try again.");
}
const [TEXT_SIZE_MIN, TEXT_SIZE_MAX] = TEXT_SIZE_BOUNDS;
const [LINE_HEIGHT_MIN, LINE_HEIGHT_MAX] = LINE_HEIGHT_BOUNDS;
const [LETTER_SPACING_MIN, LETTER_SPACING_MAX] = LETTER_SPACING_BOUNDS;
const UNRESOLVED_TOKEN_RE = /\{\{[^}]+\}\}/;
const VISIBLE_MERGE_TOKEN_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;
const LITERAL_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const RGB_HSL_RE = /^(rgb|rgba|hsl|hsla)\(\s*[\d.,%\s/]+\)$/i;
const STRICT_HEX_RE = /^#[0-9a-fA-F]{6}$/;
function imageUrlAllowedOrigins() {
	const origins = [];
	for (const key of []) {
		const value = {}[key]?.trim();
		if (!value) continue;
		origins.push(...storageOriginsFromUrl(value));
	}
	const deploymentOrigin = storageOriginFromDeployment(void 0);
	if (deploymentOrigin) origins.push(deploymentOrigin);
	const defaultCatalogOrigin = catalogHeroOriginFromPrefix(DEFAULT_CATALOG_HERO_ORIGIN_PREFIX);
	if (defaultCatalogOrigin) origins.push(defaultCatalogOrigin);
	const publicCatalogSourceOrigin = catalogHeroOriginFromPrefix(CATALOG_HERO_PUBLIC_SOURCE_PREFIX);
	if (publicCatalogSourceOrigin) origins.push(publicCatalogSourceOrigin);
	return [...new Set(origins)];
}
function storageOriginsFromUrl(value) {
	const origin = originFromUrl(value);
	if (!origin) return [];
	const origins = [origin];
	try {
		const url = new URL(origin);
		if (url.hostname.endsWith(".convex.site")) {
			url.hostname = url.hostname.replace(/\.convex\.site$/, ".convex.cloud");
			origins.push(url.origin);
		}
	} catch {}
	return origins;
}
function storageOriginFromDeployment(value) {
	const parts = value?.split(":") ?? [];
	const deployment = parts[parts.length - 1]?.trim();
	if (!deployment || !/^[a-z0-9-]+$/.test(deployment)) return void 0;
	return `https://${deployment}.convex.cloud`;
}
function originFromUrl(value) {
	if (value.length === 0) return void 0;
	try {
		return new URL(value).origin;
	} catch {
		return;
	}
}
function rangeSplitsMergeToken(text, start, end) {
	for (const match of text.matchAll(VISIBLE_MERGE_TOKEN_RE)) {
		const tokenStart = match.index ?? 0;
		const tokenEnd = tokenStart + match[0].length;
		if (start < tokenEnd && end > tokenStart && !(start <= tokenStart && end >= tokenEnd)) return true;
	}
	return false;
}
function assertSafeImageUrl(url) {
	if (typeof url !== "string" || url.length === 0) return {
		ok: false,
		message: "An image is missing required details."
	};
	let parsed;
	try {
		parsed = new URL(url);
	} catch {
		return {
			ok: false,
			message: "An image has an invalid address."
		};
	}
	if (parsed.protocol !== "https:") return {
		ok: false,
		message: "Images must load over a secure connection."
	};
	if (parsed.username !== "" || parsed.password !== "") return {
		ok: false,
		message: "This design references an image that isn't hosted in your account."
	};
	try {
		if (isCatalogPhotoUrl(url) || isRuntimeStorageUrl(parsed) || imageUrlAllowedOrigins().includes(parsed.origin)) return { ok: true };
	} catch {}
	return {
		ok: false,
		message: "This design references an image that isn't hosted in your account."
	};
}
function isRuntimeStorageUrl(url) {
	return url.hostname !== "convex.cloud" && url.hostname.endsWith(".convex.cloud") && /^\/api\/storage\/[A-Za-z0-9:_-]{8,256}$/.test(url.pathname);
}
function validateBox(box, sink) {
	if (!isPlainObject(box) || !isFiniteNumber(box.x) || !isFiniteNumber(box.y) || !isFiniteNumber(box.w) || !isFiniteNumber(box.h)) sink("An item on the design has an invalid position or size.");
}
function validateImage(el, sink) {
	validateVisualFlip(el, "image", sink);
	for (const f of [el.focalX, el.focalY]) if (f !== void 0 && (!isFiniteNumber(f) || f < 0 || f > 1)) sink("An image has an invalid focus point.");
	if (el.cropZoom !== void 0 && (!isFiniteNumber(el.cropZoom) || el.cropZoom < CROP_ZOOM_BOUNDS[0] || el.cropZoom > CROP_ZOOM_BOUNDS[1])) sink("An image has an invalid zoom.");
	if (el.standIn !== void 0 && el.standIn !== true) sink("An image has an invalid stand-in marker.");
	validateEffects(el, "image", sink);
	if (el.cornerRadius !== void 0 && (!isFiniteNumber(el.cornerRadius) || el.cornerRadius < CORNER_RADIUS_BOUNDS[0] || el.cornerRadius > CORNER_RADIUS_BOUNDS[1])) sink("An image has an invalid corner rounding.");
	if (el.outlineColor !== void 0 && (typeof el.outlineColor !== "string" || !(LITERAL_COLOR_RE.test(el.outlineColor) || RGB_HSL_RE.test(el.outlineColor)))) sink("An image uses an outline color value that can't be printed.");
	if (el.outlineWidth !== void 0 && (!isFiniteNumber(el.outlineWidth) || el.outlineWidth < IMAGE_OUTLINE_WIDTH_BOUNDS[0] || el.outlineWidth > IMAGE_OUTLINE_WIDTH_BOUNDS[1])) sink("An image has an invalid outline weight.");
	if (!isStockCdnUrl(el.url)) {
		const urlCheck = assertSafeImageUrl(el.url);
		if (!urlCheck.ok) sink(urlCheck.message);
	}
	if (!isValidUnsplashAttribution(el)) sink("A stock photo is missing required photo credit details.");
	if (el.objectFit !== void 0 && el.objectFit !== "cover" && el.objectFit !== "contain") sink("An image has an unsupported fit setting.");
}
function hasFreeformLength(points) {
	const first = points[0];
	if (!isPlainObject(first) || !isFiniteNumber(first.x) || !isFiniteNumber(first.y)) return false;
	return points.slice(1).some((point) => isPlainObject(point) && isFiniteNumber(point.x) && isFiniteNumber(point.y) && (point.x !== first.x || point.y !== first.y));
}
function hasDenseArrayEntries(points) {
	for (let index = 0; index < points.length; index += 1) if (!Object.prototype.hasOwnProperty.call(points, index)) return false;
	return true;
}
function validateShape(el, sink) {
	validateVisualFlip(el, "shape", sink);
	validateEffects(el, "shape", sink);
	if (!inSet(SHAPE_KINDS, el.shapeKind)) sink(`Unknown shape "${String(el.shapeKind)}".`);
	if (el.shapeKind === "freeform") {
		if (!isPlainObject(el.box) || !isFiniteNumber(el.box.w) || !isFiniteNumber(el.box.h) || el.box.w <= 0 || el.box.h <= 0) sink("A freeform path has an invalid position or size.");
		const points = el.points;
		if (!Array.isArray(points) || points.length < 2 || points.length > 5e3 || !hasDenseArrayEntries(points) || points.some((point) => !isPlainObject(point) || !isFiniteNumber(point.x) || !isFiniteNumber(point.y) || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) || !hasFreeformLength(points)) sink("A freeform path has invalid drawing points.");
	} else if (el.points !== void 0) sink("A shape has drawing points that don't match its type.");
	if (el.lineEnds !== void 0) {
		if (el.shapeKind !== "line") sink("Only a line can use endpoint geometry.");
		else if (!isValidLineEnds(el.lineEnds)) sink("A line has invalid endpoints.");
	}
	if (el.lineArrows !== void 0) {
		if (el.shapeKind !== "line" || el.lineEnds === void 0) sink("Only an endpoint line can use arrowheads.");
		else if (!LINE_ARROW_MODES.has(el.lineArrows)) sink("A line uses an arrow style that isn't available.");
	}
	if (el.colorRole !== void 0 && !COLOR_ROLES.has(el.colorRole)) sink("This design uses a color that isn't available.");
	if (el.color !== void 0) {
		if (typeof el.color !== "string" || !(LITERAL_COLOR_RE.test(el.color) || RGB_HSL_RE.test(el.color))) sink("A shape uses a color value that can't be printed.");
	}
	if (el.fill !== void 0 && !SHAPE_FILLS.has(el.fill)) sink("A shape uses a fill style that isn't available.");
	if (el.fillColor !== void 0) {
		if (el.shapeKind !== "freeform") sink("Only a polygon can use a polygon fill color.");
		else if (typeof el.fillColor !== "string" || !(LITERAL_COLOR_RE.test(el.fillColor) || RGB_HSL_RE.test(el.fillColor))) sink("A polygon uses a fill color value that can't be printed.");
	}
	if (el.fillRole !== void 0) {
		if (el.shapeKind !== "freeform") sink("Only a polygon can use a polygon fill color.");
		else if (!COLOR_ROLES.has(el.fillRole)) sink("This design uses a color that isn't available.");
	}
	if (el.fadeTo !== void 0) {
		if (el.shapeKind !== "rectangle" || el.fill === "outline") sink("Only a solid rectangle can fade out.");
		else if (!FADE_DIRECTIONS.has(el.fadeTo)) sink("A shape fades in a direction that isn't available.");
	}
	if (el.strokeColor !== void 0) {
		if (typeof el.strokeColor !== "string" || !(LITERAL_COLOR_RE.test(el.strokeColor) || RGB_HSL_RE.test(el.strokeColor))) sink("A shape uses an outline color value that can't be printed.");
	}
	if (el.strokeWidth !== void 0) {
		if (el.shapeKind === "line" && el.lineEnds !== void 0) {
			if (typeof el.strokeWidth !== "number" || !Number.isFinite(el.strokeWidth) || el.strokeWidth < LINE_STROKE_WIDTH_BOUNDS[0] || el.strokeWidth > LINE_STROKE_WIDTH_BOUNDS[1]) sink("A line uses a thickness that isn't available.");
		} else if (typeof el.strokeWidth !== "number" || !Number.isFinite(el.strokeWidth) || el.strokeWidth < (el.shapeKind === "freeform" ? 1 : SHAPE_STROKE_WIDTH_BOUNDS[0]) || el.strokeWidth > SHAPE_STROKE_WIDTH_BOUNDS[1]) sink("A shape uses an outline width that isn't available.");
	}
	if (el.strokeStyle !== void 0 && !SHAPE_STROKE_STYLES.has(el.strokeStyle)) sink("A shape uses an outline style that isn't available.");
}
function isValidNormalizedPoint(point) {
	return isShapePoint(point) && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1;
}
function isValidLineEnds(value) {
	if (!isPlainObject(value)) return false;
	const start = value.start;
	const end = value.end;
	if (!isValidNormalizedPoint(start) || !isValidNormalizedPoint(end)) return false;
	return start.x !== end.x || start.y !== end.y;
}
function validateQrCode(el, sink) {
	if (el.flipX !== void 0 || el.flipY !== void 0) sink("A QR code can't be flipped.");
	if (typeof el.value !== "string" || el.value.length > 2048) sink("A QR code has an invalid destination.");
	else if (!isValidQrCodeValue(el.value)) sink("A QR code needs a valid http or https link.");
	if (el.label !== void 0 && (typeof el.label !== "string" || el.label.length > 80)) sink("A QR code has an invalid label.");
}
function validateTableCellTokens(cell, sink) {
	if (cell.tokens === void 0) return;
	if (!Array.isArray(cell.tokens)) {
		sink("This design has invalid personalization fields.");
		return;
	}
	for (const t of cell.tokens) if (!isPlainObject(t) || typeof t.key !== "string" || !SAFE_MERGE_KEY_RE.test(t.key) || t.key.length > 64) sink("This design has an invalid personalization field.");
	else if (t.fallback !== void 0 && typeof t.fallback !== "string") sink("This design has an invalid personalization fallback.");
}
function validateTable(el, sink) {
	if (el.flipX !== void 0 || el.flipY !== void 0) sink("A table can't be flipped.");
	if (!Number.isInteger(el.cols) || el.cols < TABLE_COLS_BOUNDS[0] || el.cols > TABLE_COLS_BOUNDS[1]) sink("A table has an invalid number of columns.");
	if (!Number.isInteger(el.rows) || el.rows < TABLE_ROWS_BOUNDS[0] || el.rows > TABLE_ROWS_BOUNDS[1]) sink("A table has an invalid number of rows.");
	const colsOk = Number.isInteger(el.cols) && el.cols >= TABLE_COLS_BOUNDS[0] && el.cols <= TABLE_COLS_BOUNDS[1];
	const rowsOk = Number.isInteger(el.rows) && el.rows >= TABLE_ROWS_BOUNDS[0] && el.rows <= TABLE_ROWS_BOUNDS[1];
	if (!colsOk || !isNormalizedColumnRatios(el.columnRatios, el.cols)) sink("A table has invalid column widths.");
	if (!isValidTableStyle(el.style)) sink("A table uses a style preset that isn't available.");
	if (!rowsOk || !colsOk || !Array.isArray(el.cells)) {
		sink("A table has invalid cells.");
		return;
	}
	if (tableMergeProblem(el.cells, el.rows, el.cols) !== null) sink("A table has invalid merged cells.");
	for (const row of el.cells) {
		if (!Array.isArray(row)) {
			sink("A table has invalid cells.");
			continue;
		}
		for (const cell of row) {
			if (!isPlainObject(cell)) {
				sink("A table has invalid cells.");
				continue;
			}
			if (cell.covered === true) continue;
			if (cell.text !== void 0 && cell.text !== null && typeof cell.text !== "string") sink("A table cell has invalid text.");
			else if (typeof cell.text === "string" && cell.text.length > 2e3) sink("A table cell has too much text.");
			if (!cellAlignOk(cell.textAlign)) sink("A table cell has an invalid alignment.");
			if (cell.sample !== void 0 && !isSampleFacts(cell.sample)) sink("A table cell has invalid example details.");
			validateTableCellTokens(cell, sink);
		}
	}
}
function isSampleFacts(value) {
	return Array.isArray(value) && value.length <= 8 && value.every((fact) => isPlainObject(fact) && typeof fact.kind === "string" && SAMPLE_FACT_KINDS.has(fact.kind) && typeof fact.text === "string" && fact.text.length > 0 && fact.text.length <= 500 && (fact.of === void 0 || typeof fact.of === "string" && fact.of.length > 0 && fact.of.length <= 500));
}
function validateText(el, sink, maxTextLen, treatment) {
	validateVisualFlip(el, "text element", sink);
	if (el.role !== void 0 && !TEXT_ROLES.has(el.role)) sink(`Unknown text style "${String(el.role)}".`);
	if (el.autoFit !== void 0 && typeof el.autoFit !== "boolean") sink("A text item has an invalid auto-fit setting.");
	if (el.listStyle !== void 0 && !(typeof el.listStyle === "string" && LIST_STYLES.has(el.listStyle))) sink("A text item uses a list style that isn't available.");
	if (el.sample !== void 0 && !isSampleFacts(el.sample)) sink("A text item has invalid example details.");
	if (el.font !== void 0) {
		if (!isFontRef(el.font)) sink("This design uses a font that isn't available.");
		else if (isGoogleFontRef(el.font) && !isValidGoogleFontFamily(el.font.google.family)) sink("This design uses a font that isn't available.");
	}
	if (el.colorRole !== void 0 && !COLOR_ROLES.has(el.colorRole)) sink("This design uses a color that isn't available.");
	if (el.textAlign !== void 0 && !inSet(TEXT_ALIGNS, el.textAlign)) sink("Some text on the design has an invalid alignment.");
	if (el.sizePx !== void 0 && (!isFiniteNumber(el.sizePx) || el.sizePx < TEXT_SIZE_MIN || el.sizePx > TEXT_SIZE_MAX)) sink("Some text has a size that can't be printed.");
	const googleFont = el.font !== void 0 && isGoogleFontRef(el.font);
	const uploadedFont = el.font !== void 0 && isUploadedFontRef(el.font) ? el.font : null;
	if (el.weight !== void 0) {
		if (!(uploadedFont ? UPLOADED_FONT_WEIGHTS.has(el.weight) : googleFont ? el.weight === 400 || el.weight === 600 : FONT_WEIGHTS.has(el.weight))) sink("Some text uses a font weight that isn't available.");
	} else if (googleFont) {
		const effectiveWeight = typographyFor(el.role !== void 0 && TEXT_ROLES.has(el.role) ? el.role : DEFAULT_TEXT_ROLE, treatment).weight;
		if (effectiveWeight !== 400 && effectiveWeight !== 600) sink("Some text uses a font weight that isn't available.");
	}
	if (uploadedFont) {
		const role = el.role !== void 0 && TEXT_ROLES.has(el.role) ? el.role : DEFAULT_TEXT_ROLE;
		const effectiveWeight = el.weight ?? typographyFor(role, treatment).weight;
		const effectiveStyle = el.italic === true ? "italic" : "normal";
		if (!uploadedFont.uploaded.faces.some((face) => face.weight === effectiveWeight && face.style === effectiveStyle)) sink(`The licensed ${uploadedFont.uploaded.family} font is unavailable in the selected weight or style.`);
	}
	if (el.lineHeight !== void 0 && (!isFiniteNumber(el.lineHeight) || el.lineHeight < LINE_HEIGHT_MIN || el.lineHeight > LINE_HEIGHT_MAX)) sink("Some text has an invalid line height.");
	if (el.letterSpacingEm !== void 0 && (!isFiniteNumber(el.letterSpacingEm) || el.letterSpacingEm < LETTER_SPACING_MIN || el.letterSpacingEm > LETTER_SPACING_MAX)) sink("Some text has invalid letter spacing.");
	if (el.italic !== void 0 && typeof el.italic !== "boolean") sink("Some text has an invalid style setting.");
	if (el.underline !== void 0 && typeof el.underline !== "boolean") sink("Some text has an invalid style setting.");
	if (el.strikethrough !== void 0 && typeof el.strikethrough !== "boolean") sink("Some text has an invalid style setting.");
	if (el.textOutline !== void 0 && typeof el.textOutline !== "boolean") sink("Some text has an invalid style setting.");
	if (el.textOutlineColor !== void 0) {
		if (typeof el.textOutlineColor !== "string" || !(LITERAL_COLOR_RE.test(el.textOutlineColor) || RGB_HSL_RE.test(el.textOutlineColor))) sink("Some text has an outline color that can't be printed.");
	}
	if (el.textOutlineStyle !== void 0 && !inSet(TEXT_OUTLINE_STYLES, el.textOutlineStyle)) sink("Some text has an invalid style setting.");
	if (el.textEffect !== void 0 && !inSet(TEXT_EFFECT_PRESETS, el.textEffect)) sink("Some text has an invalid style setting.");
	if (el.textEffect === "curve" && typeof el.columns === "number" && el.columns > 1) sink("Curve cannot be used with multi-column text.");
	if (el.textEffect === "curve" && typeof el.text === "string" && UNRESOLVED_TOKEN_RE.test(el.text)) sink("Curve cannot be used with unresolved personalized text.");
	const rangeText = typeof el.text === "string" ? el.text : "";
	let graphemeAnalysis;
	const analyze = () => {
		graphemeAnalysis ??= analyzeTextGraphemes(rangeText);
		return graphemeAnalysis;
	};
	if (el.textEffect === "curve" && analyze().visibleCount < 3) sink("Curve requires at least three visible characters.");
	if (el.curveAmount !== void 0 && (!isFiniteNumber(el.curveAmount) || el.curveAmount < TEXT_CURVE_AMOUNT_BOUNDS[0] || el.curveAmount > TEXT_CURVE_AMOUNT_BOUNDS[1])) sink("Some text has an invalid curve amount.");
	if (el.curveAmount !== void 0 && el.textEffect !== "curve") sink("Some text has a curve amount without the curve effect.");
	if (el.shadow !== void 0 && !(typeof el.shadow === "string" && SHADOW_PRESETS.has(el.shadow))) sink("Some text uses a shadow style that isn't available.");
	if (el.baseline !== void 0 && !inSet(TEXT_BASELINES, el.baseline)) sink("Some text has an invalid style setting.");
	if (el.textCase !== void 0 && !inSet(TEXT_CASES, el.textCase)) sink("Some text has an invalid style setting.");
	if (el.columns !== void 0 && !inSet(TEXT_COLUMNS, el.columns)) sink("Some text has an invalid column setting.");
	if (el.columnGutterPx !== void 0) {
		if (!isFiniteNumber(el.columnGutterPx) || !Number.isInteger(el.columnGutterPx) || el.columnGutterPx < TEXT_COLUMN_GUTTER_BOUNDS[0] || el.columnGutterPx > TEXT_COLUMN_GUTTER_BOUNDS[1]) sink("Some text has an invalid column gutter.");
	}
	if (el.color !== void 0) {
		if (typeof el.color !== "string" || !(LITERAL_COLOR_RE.test(el.color) || RGB_HSL_RE.test(el.color))) sink("Some text uses a color value that can't be printed.");
	}
	if (el.inlineColorRanges !== void 0) if (!Array.isArray(el.inlineColorRanges)) sink("Some text has invalid color styling.");
	else {
		const text = rangeText;
		let prevEnd = 0;
		for (const range of el.inlineColorRanges) {
			if (!isPlainObject(range) || !Number.isInteger(range.start) || !Number.isInteger(range.end) || range.start < 0 || range.end <= range.start || range.end > text.length || range.start < prevEnd) {
				sink("Some text has invalid color styling.");
				continue;
			}
			if (typeof range.color !== "string" || !(LITERAL_COLOR_RE.test(range.color) || RGB_HSL_RE.test(range.color))) sink("Some text uses a color value that can't be printed.");
			if (rangeSplitsMergeToken(text, range.start, range.end)) sink("Some text color styling cuts through a personalization field.");
			if (!rangeUsesGraphemeBoundarySet(analyze().boundaries, range.start, range.end)) sink("Some text color styling cuts through a visible character.");
			prevEnd = range.end;
		}
	}
	if (el.inlineStyleRanges !== void 0) if (!Array.isArray(el.inlineStyleRanges)) sink("Some text has invalid mixed styling.");
	else {
		const text = rangeText;
		let prevEnd = 0;
		for (const range of el.inlineStyleRanges) {
			if (!isPlainObject(range) || !Number.isInteger(range.start) || !Number.isInteger(range.end) || range.start < 0 || range.end <= range.start || range.end > text.length || range.start < prevEnd) {
				sink("Some text has invalid mixed styling.");
				continue;
			}
			if ([
				"font",
				"sizePx",
				"weight",
				"italic",
				"underline",
				"strikethrough",
				"color",
				"textOutline",
				"textOutlineColor",
				"textOutlineStyle",
				"shadow",
				"baseline"
			].filter((key) => range[key] !== void 0).length === 0) sink("Some text has empty mixed styling.");
			if (range.font !== void 0 && !isFontRef(range.font)) sink("Some text uses a font that isn't available.");
			if (range.font !== void 0 && isGoogleFontRef(range.font) && !isValidGoogleFontFamily(range.font.google.family)) sink("Some text uses a font that isn't available.");
			if (range.sizePx !== void 0 && (!isFiniteNumber(range.sizePx) || range.sizePx < TEXT_SIZE_MIN || range.sizePx > TEXT_SIZE_MAX)) sink("Some text has an invalid mixed font size.");
			const effectiveFontForWeight = range.font !== void 0 && isFontRef(range.font) ? range.font : el.font;
			const rangeWeightOk = range.weight === void 0 || (effectiveFontForWeight !== void 0 && isUploadedFontRef(effectiveFontForWeight) ? UPLOADED_FONT_WEIGHTS.has(range.weight) : FONT_WEIGHTS.has(range.weight));
			if (!rangeWeightOk) sink("Some text has an invalid mixed font weight.");
			for (const key of [
				"italic",
				"underline",
				"strikethrough"
			]) if (range[key] !== void 0 && typeof range[key] !== "boolean") sink("Some text has an invalid mixed style setting.");
			const effectiveFont = range.font !== void 0 && isFontRef(range.font) ? range.font : el.font;
			if (effectiveFont !== void 0 && isUploadedFontRef(effectiveFont)) {
				const role = el.role !== void 0 && TEXT_ROLES.has(el.role) ? el.role : DEFAULT_TEXT_ROLE;
				const effectiveWeight = range.weight !== void 0 && rangeWeightOk ? range.weight : el.weight ?? typographyFor(role, treatment).weight;
				const effectiveStyle = (range.italic ?? el.italic) === true ? "italic" : "normal";
				if (!effectiveFont.uploaded.faces.some((face) => face.weight === effectiveWeight && face.style === effectiveStyle)) sink(`The licensed ${effectiveFont.uploaded.family} font is unavailable in the selected weight or style.`);
			}
			for (const key of ["color", "textOutlineColor"]) {
				const value = range[key];
				if (value !== void 0 && (typeof value !== "string" || !(LITERAL_COLOR_RE.test(value) || RGB_HSL_RE.test(value)))) sink("Some text uses a mixed color value that can't be printed.");
			}
			if (range.textOutline !== void 0 && typeof range.textOutline !== "boolean") sink("Some text has an invalid mixed outline setting.");
			if (range.textOutlineStyle !== void 0 && !inSet(TEXT_OUTLINE_STYLES, range.textOutlineStyle)) sink("Some text has an invalid mixed outline setting.");
			if (range.shadow !== void 0 && range.shadow !== false && !(typeof range.shadow === "string" && SHADOW_PRESETS.has(range.shadow))) sink("Some text has an invalid mixed shadow setting.");
			if (range.baseline !== void 0 && range.baseline !== false && !inSet(TEXT_BASELINES, range.baseline)) sink("Some text has an invalid mixed baseline setting.");
			if (Number.isInteger(range.start) && Number.isInteger(range.end) && rangeSplitsMergeToken(text, range.start, range.end)) sink("Some mixed text styling cuts through a personalization field.");
			if (Number.isInteger(range.start) && Number.isInteger(range.end) && !rangeUsesGraphemeBoundarySet(analyze().boundaries, range.start, range.end)) sink("Some mixed text styling cuts through a visible character.");
			prevEnd = range.end;
		}
	}
	if (el.tokens !== void 0) {
		if (!Array.isArray(el.tokens)) sink("This design has invalid personalization fields.");
		else for (const t of el.tokens) if (!isPlainObject(t) || typeof t.key !== "string" || !SAFE_MERGE_KEY_RE.test(t.key) || t.key.length > 64) sink("This design has an invalid personalization field.");
		else if (t.fallback !== void 0 && typeof t.fallback !== "string") sink("This design has an invalid personalization fallback.");
	}
	if (el.text !== void 0 && el.text !== null) {
		if (typeof el.text !== "string") sink("Some text on the design is malformed.");
		else if (el.text.length > maxTextLen) sink("Some text on the design is too long.");
	}
}
function validateElements(elements, sink, maxTextLen, tooManyMessage, treatment, tablesAllowed = false) {
	if (elements.length > 60) sink(tooManyMessage);
	for (const raw of elements) {
		if (!isPlainObject(raw)) {
			sink("An item on the design is malformed.");
			continue;
		}
		const el = raw;
		if (typeof el.id !== "string") {
			sink("An item on the design is missing its identifier.");
			continue;
		}
		if (!inSet(ELEMENT_KINDS, el.kind)) {
			sink(`Unknown item type "${String(el.kind)}".`);
			continue;
		}
		validateBox(el.box, sink);
		if (el.rotation !== void 0 && !isFiniteNumber(el.rotation)) sink("An item on the design has an invalid rotation.");
		if (el.groupId !== void 0 && (typeof el.groupId !== "string" || el.groupId.length === 0)) sink("An item on the design has an invalid group.");
		if (el.kind === "text") validateText(el, sink, maxTextLen, treatment);
		else if (el.kind === "image") validateImage(el, sink);
		else if (el.kind === "shape") validateShape(el, sink);
		else if (el.kind === "qr") validateQrCode(el, sink);
		else if (el.kind === "table") if (!tablesAllowed) sink("Tables are only available on letters.");
		else validateTable(el, sink);
	}
}
function validateSurface(surface, sink, treatment) {
	if (!isPlainObject(surface) || !Array.isArray(surface.elements)) {
		sink("This design is missing a front or back surface.");
		return;
	}
	validateElements(surface.elements, sink, MAX_TEXT_LEN, "This design has too many items on one side. Remove some and try again.", treatment, false);
}
const TOKEN_GLOBAL_RE = /\{\{([^}]*)\}\}/g;
function extractTokenKeys(text) {
	const keys = [];
	for (const m of text.matchAll(TOKEN_GLOBAL_RE)) {
		const key = m[1];
		if (key !== void 0) keys.push(key.trim());
	}
	return keys;
}
function assertNoUnboundTokens(surfaces, sink) {
	for (const surface of surfaces) {
		if (!isPlainObject(surface) || !Array.isArray(surface.elements)) continue;
		for (const raw of surface.elements) {
			if (!isPlainObject(raw)) continue;
			if (raw.kind === "text") {
				const text = raw.text;
				if (typeof text !== "string" || !UNRESOLVED_TOKEN_RE.test(text)) continue;
				const bound = new Set(Array.isArray(raw.tokens) ? raw.tokens.filter(isPlainObject).map((t) => t.key).filter((k) => typeof k === "string") : []);
				for (const key of extractTokenKeys(text)) if (!bound.has(key)) {
					sink("This design still has placeholders like {{first_name}} that aren't filled in yet. Remove them before sending.");
					return;
				}
			} else if (raw.kind === "table") {
				if (!Array.isArray(raw.cells)) continue;
				for (const row of raw.cells) {
					if (!Array.isArray(row)) continue;
					for (const cell of row) {
						if (!isPlainObject(cell) || cell.covered === true) continue;
						const text = cell.text;
						if (typeof text !== "string" || !UNRESOLVED_TOKEN_RE.test(text)) continue;
						const bound = new Set(Array.isArray(cell.tokens) ? cell.tokens.filter(isPlainObject).map((t) => t.key).filter((k) => typeof k === "string") : []);
						for (const key of extractTokenKeys(text)) if (!bound.has(key)) {
							sink("This design still has placeholders like {{first_name}} that aren't filled in yet. Remove them before sending.");
							return;
						}
					}
				}
			} else {
				const slots = raw.kind === "image" ? [raw.url, raw.alt] : raw.kind === "qr" ? [raw.value, raw.label] : [raw.color];
				for (const slot of slots) if (typeof slot === "string" && UNRESOLVED_TOKEN_RE.test(slot)) {
					sink(raw.kind === "qr" ? "Personalization can only be used in text, not in QR code details." : "Personalization can only be used in text, not in image or shape details.");
					return;
				}
			}
		}
	}
}
function runChecks(design, sink) {
	if (!isPlainObject(design)) {
		sink("This design is malformed.");
		return;
	}
	const d = design;
	if (d.schemaVersion !== 2) {
		sink("This design is missing its version and can't be saved.");
		return;
	}
	if (!isPostcardSize(d.size)) sink("This postcard size isn't supported.");
	if (d.deliveryMethod !== void 0 && d.deliveryMethod !== "targeted" && d.deliveryMethod !== "eddm") sink("This design has an unsupported delivery method.");
	if (d.deliveryMethod === "eddm" && !isEddmPostcardSize(d.size)) sink("This EDDM postcard size isn't supported.");
	if (d.deliveryMethod === "targeted" && isPostcardSize(d.size) && isLegacyImplicitEddmSize(d.size)) sink(`The ${sizeLabel(d.size)} postcard is only available for EDDM.`);
	if (!inSet(EDIT_MODES, d.mode)) sink("This design has an invalid editing mode.");
	if (d.treatment !== null && !inSet(TEMPLATE_TREATMENTS, d.treatment)) sink(typeof d.treatment === "string" ? `Unknown template style "${d.treatment}".` : "This design has an invalid template style.");
	const treatment = typeof d.treatment === "string" && inSet(TEMPLATE_TREATMENTS, d.treatment) ? d.treatment : null;
	validateSurface(d.front, sink, treatment);
	validateSurface(d.back, sink, treatment);
	validatePersistenceBudget(design, sink);
	const trackingBinding = d.trackingNumber === void 0 || d.trackingNumber === null ? null : parseTrackingBinding(d.trackingNumber);
	if (d.trackingNumber != null && !trackingBinding) sink("This design has an invalid tracking number.");
	else if (!isValidTrackingBindingForWrite(trackingBinding, d)) sink("The tracking number on this design doesn't match the card text.");
	validatePaletteOverride(d.paletteOverride, sink);
	assertNoUnboundTokens([d.front, d.back], sink);
	assertSingleBackNote(d, sink);
	assertConsistentUploadedFontManifests(d, sink);
}
function assertConsistentUploadedFontManifests(value, sink) {
	const conflict = findUploadedFontManifestConflict(value);
	if (conflict) sink(`The licensed ${conflict.family} font manifest is inconsistent.`);
}
function validatePaletteOverride(value, sink) {
	if (value === void 0 || value === null) return;
	if (!isPlainObject(value)) {
		sink("This design has an invalid palette override.");
		return;
	}
	if (Object.keys(value).filter((k) => !inSet(COLOR_ROLES, k)).length > 0) sink("This design's palette override has an unexpected color.");
	for (const role of COLOR_ROLE_LIST) {
		const hex = value[role];
		if (typeof hex !== "string" || !STRICT_HEX_RE.test(hex)) sink(`The palette override color for "${role}" isn't a valid hex value.`);
	}
}
function assertSingleBackNote(d, sink) {
	let count = 0;
	for (const surface of [d.front, d.back]) {
		if (!isPlainObject(surface) || !Array.isArray(surface.elements)) continue;
		for (const el of surface.elements) if (isPlainObject(el) && el.id === "back-note") count += 1;
	}
	if (count > 1) sink("This design has more than one personal note on the back.");
}
function collectPostcardDesignErrors(design) {
	const errors = [];
	runChecks(design, (message) => {
		errors.push(message);
	});
	return errors;
}

const EMPTY_DESIGNER_EDITOR_METADATA = Object.freeze({ layerLabels: Object.freeze({}) });

const DESIGN_W = 504;
const DESIGN_H = 336;
const FULL_BLEED = {
	x: 0,
	y: 0,
	w: DESIGN_W,
	h: DESIGN_H
};
const STD_EYEBROW = {
	x: 36,
	y: 32,
	w: 432,
	h: 20
};
const STD_HEADLINE = {
	x: 36,
	y: 78,
	w: 432,
	h: 96
};
function txt(id, role, text, box, opts = {}) {
	return {
		id,
		kind: "text",
		role,
		text,
		box,
		font: opts.font ?? "sans",
		colorRole: opts.colorRole ?? "ink",
		...opts.textAlign ? { textAlign: opts.textAlign } : {},
		locked: false,
		removable: false,
		contentEditable: opts.editable ?? true
	};
}
function roleRect(id, box, colorRole) {
	return {
		id,
		kind: "shape",
		shapeKind: "rectangle",
		box,
		colorRole,
		locked: true,
		removable: false
	};
}
function litRect(id, box, color) {
	return {
		id,
		kind: "shape",
		shapeKind: "rectangle",
		box,
		color,
		locked: true,
		removable: false
	};
}
const classic = {
	schemaVersion: 2,
	size: "4x6",
	mode: "guided",
	treatment: "classic",
	front: { elements: [
		roleRect("bg", FULL_BLEED, "paper"),
		txt("eyebrow", "eyebrow", "A FAIR CASH OFFER", STD_EYEBROW, {
			font: "mono",
			colorRole: "volt"
		}),
		txt("headline", "headline", "A fair cash offer on your home.", STD_HEADLINE, {
			font: "sans",
			colorRole: "ink"
		}),
		txt("body", "body", "No agents, listings, or repairs. Reply within 7 days.", {
			x: 36,
			y: 212,
			w: 392,
			h: 64
		}, {
			font: "sans",
			colorRole: "stone"
		}),
		txt("footer", "caption", "Reply · (415) 555-0184\nrivervalleyhomes.com/2847", {
			x: 36,
			y: 288,
			w: 300,
			h: 36
		}, {
			font: "mono",
			colorRole: "stone"
		}),
		litRect("qr", {
			x: 420,
			y: 280,
			w: 48,
			h: 48
		}, "#0A0A0A")
	] },
	back: { elements: [] }
};
const handwritten = {
	schemaVersion: 2,
	size: "4x6",
	mode: "guided",
	treatment: "handwritten",
	front: { elements: [
		roleRect("bg", FULL_BLEED, "paper"),
		txt("eyebrow", "eyebrow", "A QUICK NOTE", STD_EYEBROW, {
			font: "mono",
			colorRole: "stone"
		}),
		txt("headline", "headline", "A no-pressure note about your home.", {
			x: 36,
			y: 78,
			w: 432,
			h: 110
		}, {
			font: "handwritten",
			colorRole: "ink"
		}),
		txt("body", "body", "We buy houses without listing them. Just exploring? So are plenty of people.", {
			x: 36,
			y: 200,
			w: 432,
			h: 72
		}, {
			font: "sans",
			colorRole: "stone"
		}),
		txt("signature", "signature", "— Marisol", {
			x: 268,
			y: 290,
			w: 200,
			h: 30
		}, {
			font: "handwritten",
			colorRole: "ink",
			editable: false
		})
	] },
	back: { elements: [] }
};
const survey = {
	schemaVersion: 2,
	size: "4x6",
	mode: "guided",
	treatment: "survey",
	front: { elements: [
		litRect("bg", FULL_BLEED, "#FFFFFF"),
		txt("eyebrow", "eyebrow", "TWO QUESTIONS", STD_EYEBROW, {
			font: "mono",
			colorRole: "volt"
		}),
		txt("headline", "headline", "Would you sell your home for the right number?", STD_HEADLINE, {
			font: "sans",
			colorRole: "ink"
		}),
		txt("q1", "body", "1. What number? ______________", {
			x: 36,
			y: 188,
			w: 432,
			h: 28
		}, {
			font: "sans",
			colorRole: "ink",
			editable: false
		}),
		txt("q2", "body", "2. When? ______________", {
			x: 36,
			y: 224,
			w: 432,
			h: 28
		}, {
			font: "sans",
			colorRole: "ink",
			editable: false
		}),
		txt("footer", "caption", "Reply postage-paid", {
			x: 36,
			y: 296,
			w: 300,
			h: 24
		}, {
			font: "mono",
			colorRole: "stone"
		})
	] },
	back: { elements: [] }
};
const reverent = {
	schemaVersion: 2,
	size: "4x6",
	mode: "guided",
	treatment: "reverent",
	front: { elements: [
		roleRect("bg", FULL_BLEED, "ink"),
		txt("eyebrow", "eyebrow", "FOR THE FAMILY", {
			x: 52,
			y: 56,
			w: 400,
			h: 20
		}, {
			font: "sans",
			colorRole: "volt",
			textAlign: "center"
		}),
		txt("headline", "headline", "For your family.", {
			x: 52,
			y: 110,
			w: 400,
			h: 80
		}, {
			font: "sans",
			colorRole: "paper",
			textAlign: "center"
		}),
		txt("body", "body", "When you're ready, we're here. No timeline. No pressure.", {
			x: 72,
			y: 220,
			w: 360,
			h: 64
		}, {
			font: "sans",
			colorRole: "paper",
			textAlign: "center"
		})
	] },
	back: { elements: [] }
};
const qrLarge = {
	schemaVersion: 2,
	size: "4x6",
	mode: "guided",
	treatment: "qr-large",
	front: { elements: [
		roleRect("bg", FULL_BLEED, "paper"),
		txt("eyebrow", "eyebrow", "SCAN →", {
			x: 28,
			y: 32,
			w: 260,
			h: 20
		}, {
			font: "mono",
			colorRole: "volt"
		}),
		txt("headline", "headline", "See what we're offering on your home.", {
			x: 28,
			y: 96,
			w: 260,
			h: 140
		}, {
			font: "sans",
			colorRole: "ink"
		}),
		txt("url", "caption", "rivervalleyhomes.com/2847", {
			x: 28,
			y: 296,
			w: 260,
			h: 20
		}, {
			font: "mono",
			colorRole: "stone"
		}),
		litRect("qr", {
			x: 308,
			y: 93,
			w: 150,
			h: 150
		}, "#0A0A0A")
	] },
	back: { elements: [] }
};
const photo = {
	schemaVersion: 2,
	size: "4x6",
	mode: "guided",
	treatment: "photo",
	front: { elements: [
		litRect("bg", FULL_BLEED, "#2A2018"),
		txt("eyebrow", "eyebrow", "CLOSED LAST WEEK", {
			x: 28,
			y: 28,
			w: 440,
			h: 20
		}, {
			font: "mono",
			colorRole: "volt"
		}),
		txt("headline", "headline", "We just closed three homes in your neighborhood.", {
			x: 28,
			y: 150,
			w: 360,
			h: 110
		}, {
			font: "sans",
			colorRole: "paper"
		}),
		txt("body", "body", "\"They closed in 9 days, no inspections.\" — S. Mehta, 12 Oak", {
			x: 28,
			y: 268,
			w: 340,
			h: 48
		}, {
			font: "sans",
			colorRole: "paper"
		})
	] },
	back: { elements: [] }
};
const split = {
	schemaVersion: 2,
	size: "4x6",
	mode: "guided",
	treatment: "split",
	front: { elements: [
		roleRect("bg", FULL_BLEED, "paper"),
		roleRect("bg-left", {
			x: 0,
			y: 0,
			w: 252,
			h: DESIGN_H
		}, "paper"),
		litRect("bg-right", {
			x: 252,
			y: 0,
			w: 252,
			h: DESIGN_H
		}, "#0A0A0A"),
		txt("eyebrow-en", "eyebrow", "CASH OFFER", {
			x: 20,
			y: 28,
			w: 212,
			h: 18
		}, {
			font: "mono",
			colorRole: "volt",
			editable: false
		}),
		txt("headline-en", "headline", "Fair cash offer on 287 Pine Ridge.", {
			x: 20,
			y: 120,
			w: 212,
			h: 110
		}, {
			font: "sans",
			colorRole: "ink"
		}),
		txt("phone-en", "caption", "(415) 555-0184", {
			x: 20,
			y: 300,
			w: 212,
			h: 18
		}, {
			font: "mono",
			colorRole: "stone"
		}),
		txt("eyebrow-es", "eyebrow", "OFERTA", {
			x: 272,
			y: 28,
			w: 212,
			h: 18
		}, {
			font: "mono",
			colorRole: "volt",
			editable: false
		}),
		txt("headline-es", "headline", "Una oferta justa por 287 Pine Ridge.", {
			x: 272,
			y: 120,
			w: 212,
			h: 110
		}, {
			font: "sans",
			colorRole: "paper"
		}),
		txt("phone-es", "caption", "Llamar (415) 555-0184", {
			x: 272,
			y: 300,
			w: 212,
			h: 18
		}, {
			font: "mono",
			colorRole: "paper"
		})
	] },
	back: { elements: [] }
};
const formal = {
	schemaVersion: 2,
	size: "4x6",
	mode: "guided",
	treatment: "formal",
	front: { elements: [
		litRect("bg", FULL_BLEED, "#FFFFFF"),
		roleRect("frame-top", {
			x: 0,
			y: 0,
			w: DESIGN_W,
			h: 4
		}, "ink"),
		roleRect("frame-bottom", {
			x: 0,
			y: DESIGN_H - 4,
			w: DESIGN_W,
			h: 4
		}, "ink"),
		roleRect("frame-left", {
			x: 0,
			y: 0,
			w: 4,
			h: DESIGN_H
		}, "ink"),
		roleRect("frame-right", {
			x: DESIGN_W - 4,
			y: 0,
			w: 4,
			h: DESIGN_H
		}, "ink"),
		txt("eyebrow", "eyebrow", "PROBATE NOTICE", {
			x: 36,
			y: 36,
			w: 432,
			h: 20
		}, {
			font: "mono",
			colorRole: "ink"
		}),
		roleRect("eyebrow-rule", {
			x: 36,
			y: 66,
			w: 432,
			h: 1
		}, "ash"),
		txt("headline", "headline", "Are you a named heir?", {
			x: 36,
			y: 88,
			w: 432,
			h: 90
		}, {
			font: "sans",
			colorRole: "ink"
		}),
		txt("body", "body", "We help families settle inherited real estate. Free consult.", {
			x: 36,
			y: 236,
			w: 432,
			h: 48
		}, {
			font: "sans",
			colorRole: "stone"
		}),
		txt("footer", "caption", "rivervalleyhomes.com · (415) 555-0184", {
			x: 36,
			y: 296,
			w: 432,
			h: 20
		}, {
			font: "mono",
			colorRole: "stone"
		})
	] },
	back: { elements: [] }
};
function withBackNote(design) {
	const body = design.front.elements.find((e) => e.kind === "text" && e.id === "body");
	return {
		...design,
		back: { elements: [makeBackNoteElement(body?.text ?? "", design.size)] }
	};
}
const STARTER_LAYOUTS = {
	classic: withBackNote(classic),
	handwritten: withBackNote(handwritten),
	survey: withBackNote(survey),
	reverent: withBackNote(reverent),
	"qr-large": withBackNote(qrLarge),
	photo: withBackNote(photo),
	split: withBackNote(split),
	formal: withBackNote(formal)
};
const DEFAULT_TREATMENT = "classic";
function starterFor(treatment) {
	return STARTER_LAYOUTS[treatment ?? "classic"] ?? STARTER_LAYOUTS["classic"];
}

export { BLEED_DESIGN_UNITS, CATALOG_HERO_PUBLIC_SOURCE_PREFIX, DEFAULT_TEXT_ROLE, DEFAULT_TREATMENT, LETTER_FORMAT, MAX_DOCUMENT_FREEFORM_POINTS, MAX_FREEFORM_POINTS, ROLE_DEFAULT_FONT, TEXT_ALIGNS, TEXT_BASELINES, TEXT_CASES, TEXT_ROLES, TRACKING_NUMBER_KEY, boxOverlapsZone, chromeRectsFor, collectPostcardDesignErrors, deliveryMethodForPostcard, downConvertToV2, eddmPostalChromeBoxes, findUploadedFontManifestConflict, formatFor, googleFontMeasureCategory, inSet, inkFreeZoneFor, isEddmPostcard, isFinishedArtworkBackBackground, isFinishedArtworkElementId, isFontToken, isGoogleFontRef, isLegacyImplicitEddmSize, isOrphanMailingWhiteShape, isPostalGuideElementId, isPostcardSize, isSafeGoogleFontRef, isStockImage, isTableLikeElement, isUploadedFontRef, isValidGoogleFontFamily, isValidUnsplashAttribution, legibilityFloorDesignPx, lineLocalEndpoints, noInkZoneSeverity, noInkZones, normalizeColumnRatios, normalizeDesign, normalizeGoogleFontWeight, normalizeLineArrows, offeredPostcardSizesForDeliveryMethod, printDimensions, qrSvgPathFor, rangeUsesGraphemeBoundarySet, rotatedRectBounds, starterFor, surfacesOf, textGraphemeBoundaries, textVisibleGraphemeCount, typographyFor };
