// Applies edits to a design the way Sendvo does.

import { collectPostcardDesignErrors, formatFor } from "./design-rules.mjs";
import { isStandardMergeField } from "./lettering.mjs";
import { contrast, palette, stocks } from "./layout-parts.mjs";
import { applyPaletteOverride } from "./drawing.mjs";

const channels = (hex) => [
	Number.parseInt(hex.slice(1, 3), 16),
	Number.parseInt(hex.slice(3, 5), 16),
	Number.parseInt(hex.slice(5, 7), 16)
];
const hexOf = (rgb) => "#" + rgb.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("").toUpperCase();
const mix = (from, to, share) => {
	const [a, b] = [channels(from), channels(to)];
	return hexOf([
		0,
		1,
		2
	].map((i) => a[i] + (b[i] - a[i]) * share));
};
const white = "#FFFFFF";
const lightness = (hex) => 1.05 / contrast(hex, white) - .05;
function shade(hex, goal) {
	const darker = lightness(hex) > goal;
	let [low, high] = [0, 1];
	for (let step = 0; step < 14; step++) {
		const share = (low + high) / 2;
		const reached = lightness(mix(hex, darker ? "#000000" : white, share));
		if (darker ? reached > goal : reached < goal) low = share;
		else high = share;
	}
	return mix(hex, darker ? "#000000" : white, high);
}
function apart(one, two) {
	const lab = (hex) => {
		const [r, g, b] = channels(hex).map((value) => {
			const share = value / 255;
			return share <= .04045 ? share / 12.92 : ((share + .055) / 1.055) ** 2.4;
		});
		const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
		const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
		const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
		return [
			.2104542553 * l + .793617785 * m - .0040720468 * s,
			1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
			.0259040371 * l + .7827717662 * m - .808675766 * s
		];
	};
	const [a, b] = [lab(one), lab(two)];
	return Math.hypot((a[0] - b[0]) * .6, a[1] - b[1], a[2] - b[2]);
}
function editionPalette(creative, media) {
	const upper = (hex) => hex.toUpperCase();
	const given = (media.brandColors ?? []).map(upper);
	const planned = upper(creative.palette.accent);
	const named = !!media.brief?.toUpperCase().includes(planned);
	if (!given.length && !named) {
		const ranked = stocks.map((name) => {
			const inks = palette(name);
			return {
				inks,
				off: Math.min(apart(planned, inks.volt), apart(planned, inks.stone) + .02)
			};
		}).sort((a, b) => a.off - b.off);
		if (ranked[0].off < .09) return { inks: media.logoId ? {
			...ranked[0].inks,
			paper: white
		} : ranked[0].inks };
	}
	const brand = given[0] ?? planned;
	const pale = lightness(brand) > .8;
	const main = pale ? given.slice(1).find((hex) => lightness(hex) <= .8) ?? shade(planned, .12) : brand;
	const second = given.filter((hex) => hex !== main && hex !== brand).find((hex) => lightness(hex) <= .8 && apart(hex, main) > .06);
	const light = lightness(main);
	const paper = pale && !media.logoId ? brand : media.logoId ? white : mix(main, white, .95);
	const ink = [main, second].find((hex) => hex && contrast(hex, paper) >= 11) ?? shade(main, .024);
	const base = {
		ink,
		paper,
		ash: pale && media.logoId ? brand : shade(main, .62)
	};
	if (light < .035) {
		const bright = second ?? shade(main, .13);
		const deep = contrast(bright, paper) >= 4.5;
		return {
			inks: {
				...base,
				volt: deep ? bright : shade(bright, .13),
				stone: deep ? shade(bright, .4) : bright
			},
			lead: deep ? "volt" : "stone",
			brand
		};
	}
	const deep = contrast(main, paper) >= 4.5;
	const other = second && second !== ink ? second : void 0;
	return {
		inks: {
			...base,
			volt: deep ? main : other && contrast(other, paper) >= 4.5 ? other : shade(main, .13),
			stone: deep ? other ?? shade(main, .4) : main,
			...!deep && contrast(main, ink) < 4.5 ? { ink: shade(main, .004) } : {}
		},
		lead: deep ? "volt" : "stone",
		brand
	};
}

const SUBJECT = .17;
const SUBJECT_SPOTS = [{
	x: 0,
	y: 0
}, ...[
	0,
	1,
	2,
	3,
	4,
	5,
	6,
	7
].flatMap((turn) => [.5, 1].map((reach) => ({
	x: Math.cos(turn * Math.PI / 4) * reach,
	y: Math.sin(turn * Math.PI / 4) * reach
})))];
const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);
function within(points, x, y) {
	let inside = false;
	points.forEach((a, i) => {
		const b = points[(i || points.length) - 1];
		if (a.y > y !== b.y > y && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
	});
	return inside;
}
function hides(item, at) {
	if (item.kind !== "shape" && item.kind !== "image" && item.kind !== "qr") return false;
	const { x, y, w, h } = item.box;
	const turn = -(item.rotation ?? 0) * Math.PI / 180;
	const dx = at.x - x;
	const dy = at.y - y;
	const px = (dx * Math.cos(turn) - dy * Math.sin(turn)) / w;
	const py = (dx * Math.sin(turn) + dy * Math.cos(turn)) / h;
	if (px < 0 || px > 1 || py < 0 || py > 1) return false;
	if (item.kind !== "shape") return true;
	if (item.fill === "outline" || (item.opacity ?? 1) < .5 || item.shapeKind === "line") return false;
	const clear = {
		left: 1 - px,
		right: px,
		up: 1 - py,
		down: py
	};
	if (item.fadeTo && clear[item.fadeTo] > .35) return false;
	if (item.shapeKind === "oval") return (px - .5) ** 2 + (py - .5) ** 2 <= .25;
	return item.points?.length ? within(item.points, px, py) : true;
}
function shown(photo, over, subject, size) {
	const { box } = photo;
	const focal = {
		x: photo.focalX ?? .5,
		y: photo.focalY ?? .5
	};
	const scale = size ? Math.max(box.w / size.width, box.h / size.height) * (photo.cropZoom ?? 1) : 0;
	const w = size ? size.width * scale : box.w;
	const h = size ? size.height * scale : box.h;
	const middle = {
		x: box.x + (box.w - w) * focal.x + subject.x * w,
		y: box.y + (box.h - h) * focal.y + subject.y * h
	};
	const reach = Math.min(w, h) * SUBJECT;
	return SUBJECT_SPOTS.filter((spot) => {
		const at = {
			x: middle.x + spot.x * reach,
			y: middle.y + spot.y * reach
		};
		return at.x >= box.x && at.x <= box.x + box.w && at.y >= box.y && at.y <= box.y + box.h && !over.some((item) => hides(item, at));
	}).length / SUBJECT_SPOTS.length;
}
function aimPhoto(photo, over, subject, size) {
	const seen = shown(photo, over, subject, size);
	let best = {
		photo,
		seen
	};
	if (!size || seen > .9) return best;
	const wide = size.width / size.height > photo.box.w / photo.box.h;
	const start = (wide ? photo.focalX : photo.focalY) ?? .5;
	for (const step of [...STEPS].sort((a, b) => Math.abs(a - start) - Math.abs(b - start))) {
		const moved = {
			...photo,
			...wide ? { focalX: step } : { focalY: step }
		};
		const share = shown(moved, over, subject, size);
		if (share > best.seen + .01) best = {
			photo: moved,
			seen: share
		};
	}
	return best;
}

const MAX_DESIGN_OPERATIONS = 40;
const MAX_TEXT_LENGTH = 2e3;
const literalColor = /^#[0-9a-fA-F]{6}$/;
const tokenPattern = /\{\{\s*([a-z0-9_]+)\s*\}\}/g;
var DesignOperationError = class extends Error {};
function applyDesignOperations(design, operations, dims = designDimensions(design)) {
	if (operations.length === 0) throw new DesignOperationError("Provide at least one edit.");
	if (operations.length > 40) throw new DesignOperationError(`Send at most ${40} edits at a time.`);
	let next = structuredClone(design);
	for (const operation of operations) {
		if (isGenericOperation(operation)) {
			applyGenericOperation(next, operation);
			continue;
		}
		if (operation.op === "set_brand_colors") {
			next = applyPaletteOverride(next, {
				accent: requireColor(operation.accent),
				dark: requireColor(operation.dark),
				light: requireColor(operation.light)
			}).design;
			continue;
		}
		if (operation.op === "add_text") {
			const text = requireText(operation.text);
			const box = clampBox({
				x: operation.x,
				y: operation.y,
				w: operation.w,
				h: operation.h
			}, dims);
			next[operation.side].elements.push({
				id: newElementId(next),
				kind: "text",
				role: operation.role ?? "body",
				text,
				box,
				...operation.color ? { color: requireColor(operation.color) } : {},
				...tokensFor(text, [])
			});
			continue;
		}
		const { element, side, index } = findElement(next, operation.elementId);
		if (element.locked === true && operation.op !== "set_text") throw new DesignOperationError(`Element ${element.id} is locked in this template.`);
		switch (operation.op) {
			case "set_text": {
				if (element.kind !== "text") throw wrongKind(element, "text");
				if (element.contentEditable === false) throw new DesignOperationError(`The text in ${element.id} can't be changed.`);
				const text = requireText(operation.text);
				element.text = text;
				delete element.inlineColorRanges;
				delete element.inlineStyleRanges;
				const tokens = tokensFor(text, element.tokens ?? []);
				if (tokens.tokens) element.tokens = tokens.tokens;
				else delete element.tokens;
				break;
			}
			case "style_text":
				if (element.kind !== "text") throw wrongKind(element, "text");
				if (operation.color !== void 0) {
					element.color = requireColor(operation.color);
					delete element.colorRole;
				}
				if (operation.sizePx !== void 0) element.sizePx = clamp(operation.sizePx, 6, 200);
				if (operation.weight !== void 0) element.weight = operation.weight;
				if (operation.textAlign !== void 0) element.textAlign = operation.textAlign;
				if (operation.italic !== void 0) setFlag(element, "italic", operation.italic);
				if (operation.underline !== void 0) setFlag(element, "underline", operation.underline);
				break;
			case "set_color":
				if (element.kind !== "shape" && element.kind !== "text") throw wrongKind(element, "shape");
				element.color = requireColor(operation.color);
				delete element.colorRole;
				break;
			case "set_image": {
				if (element.kind !== "image") throw wrongKind(element, "image");
				if (!operation.imageUrl.startsWith("https://")) throw new DesignOperationError("Images must be uploaded to Sendvo first.");
				element.url = operation.imageUrl;
				if (operation.storagePath) element.storagePath = operation.storagePath;
				else delete element.storagePath;
				delete element.unsplashId;
				delete element.stockPhotoId;
				delete element.photographer;
				delete element.photographerUrl;
				delete element.photoUrl;
				delete element.standIn;
				delete element.focalX;
				delete element.focalY;
				delete element.cropZoom;
				const alt = operation.alt?.trim().slice(0, 200).trimEnd();
				if (alt) element.alt = alt;
				else delete element.alt;
				if (operation.fit !== void 0) element.objectFit = operation.fit;
				break;
			}
			case "set_qr": {
				if (element.kind !== "qr") throw wrongKind(element, "qr");
				const url = operation.url.trim();
				if (!/^https?:\/\/\S+$/.test(url) || url.length > 500) throw new DesignOperationError("QR codes need a full web address (https://...).");
				element.value = url;
				break;
			}
			case "move":
				element.box = clampBox({
					x: operation.x ?? element.box.x,
					y: operation.y ?? element.box.y,
					w: operation.w ?? element.box.w,
					h: operation.h ?? element.box.h
				}, dims);
				break;
			case "remove":
				if (element.removable === false) throw new DesignOperationError(`Element ${element.id} can't be removed from this template.`);
				next[side].elements.splice(index, 1);
				break;
		}
	}
	if (hasBackNote(design) && !hasBackNote(next)) throw new DesignOperationError("The back note can be edited or moved, but not removed.");
	const problems = collectPostcardDesignErrors(next);
	if (problems.length > 0) throw new DesignOperationError(`Sendvo's design rules rejected this edit: ${problems.slice(0, 6).join(" ")}`);
	return next;
}
function stableJson(value) {
	if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
	if (value && typeof value === "object") return `{${Object.entries(value).filter(([, entry]) => entry !== void 0).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, entry]) => `${JSON.stringify(key)}:${stableJson(entry)}`).join(",")}}`;
	return JSON.stringify(value);
}
const BACK_NOTE_ID = "back-note";
function hasBackNote(design) {
	return design.back.elements.some((element) => element.id === BACK_NOTE_ID);
}
const EDITABLE_DESIGN_KEYS = new Set(["paletteOverride", "treatment"]);
const PROTECTED_ELEMENT_KEYS = new Set([
	"id",
	"kind",
	"removable",
	"contentEditable"
]);
const LOCKED_EDITABLE_KEYS = new Set([
	"text",
	"tokens",
	"locked"
]);
function isReservedElementId(id) {
	return id.startsWith("postal-guide-") || id.startsWith("pdfimport-bg-") || id.startsWith("finished-artwork-");
}
function requireMutable(element) {
	if (isReservedElementId(element.id)) throw new DesignOperationError(`Element ${element.id} is managed by Sendvo and can't be edited here.`);
}
const ELEMENT_KINDS = new Set([
	"text",
	"image",
	"shape",
	"qr"
]);
const BASE_KEYS = [
	"id",
	"kind",
	"box",
	"rotation",
	"flipX",
	"flipY",
	"groupId",
	"locked",
	"contentEditable",
	"removable"
];
const ELEMENT_KEYS = {
	text: new Set([
		...BASE_KEYS,
		"role",
		"text",
		"font",
		"colorRole",
		"textAlign",
		"sizePx",
		"weight",
		"lineHeight",
		"letterSpacingEm",
		"italic",
		"underline",
		"strikethrough",
		"textOutline",
		"textOutlineColor",
		"textOutlineStyle",
		"shadow",
		"textEffect",
		"curveAmount",
		"baseline",
		"textCase",
		"columns",
		"columnGutterPx",
		"color",
		"inlineStyleRanges",
		"inlineColorRanges",
		"tokens",
		"listStyle",
		"autoFit"
	]),
	image: new Set([
		...BASE_KEYS,
		"storagePath",
		"url",
		"alt",
		"objectFit",
		"focalX",
		"focalY",
		"cropZoom",
		"shadow",
		"opacity",
		"cornerRadius",
		"outlineColor",
		"outlineWidth",
		"unsplashId",
		"photographer",
		"photographerUrl",
		"photoUrl",
		"standIn",
		"stockPhotoId"
	]),
	shape: new Set([
		...BASE_KEYS,
		"shapeKind",
		"points",
		"lineEnds",
		"lineArrows",
		"colorRole",
		"color",
		"fillColor",
		"fillRole",
		"fill",
		"fadeTo",
		"strokeColor",
		"strokeWidth",
		"strokeStyle",
		"shadow",
		"opacity"
	]),
	qr: new Set([
		...BASE_KEYS,
		"value",
		"label"
	])
};
function requireKnownKeys(kind, keys) {
	const allowed = ELEMENT_KEYS[kind];
	if (!allowed) throw new DesignOperationError("New elements must be text, image, shape, or qr.");
	for (const key of keys) if (!allowed.has(key)) throw new DesignOperationError(`${kind} elements have no "${key}" property. See get_design_reference.`);
}
const IMAGE_SOURCE_KEYS = [
	"url",
	"storagePath",
	"unsplashId",
	"photographer",
	"photographerUrl",
	"photoUrl",
	"standIn",
	"stockPhotoId"
];
const GENERIC_OPS = new Set([
	"update_element",
	"add_element",
	"duplicate_element",
	"reorder_element",
	"group_elements",
	"ungroup_elements",
	"set_design"
]);
function isGenericOperation(operation) {
	return GENERIC_OPS.has(operation.op);
}
const GENERIC_HANDLERS = {
	update_element: updateElement,
	add_element: addElement,
	duplicate_element: duplicateElement,
	reorder_element: reorderElement,
	group_elements: groupElements,
	ungroup_elements: ungroupElements,
	set_design: setDesign
};
function applyGenericOperation(design, operation) {
	GENERIC_HANDLERS[operation.op](design, operation);
}
function requireUnlocked(element) {
	requireMutable(element);
	if (element.locked === true) throw new DesignOperationError(`Element ${element.id} is locked by its template.`);
}
function requireEditableKey(element, key) {
	if (PROTECTED_ELEMENT_KEYS.has(key)) throw new DesignOperationError(`An element's ${key} can't be changed.`);
	if (element.kind === "image" && IMAGE_SOURCE_KEYS.includes(key)) throw new DesignOperationError("Change a photo with set_image and a library uploadId.");
	if (element.locked === true && !LOCKED_EDITABLE_KEYS.has(key)) throw new DesignOperationError(`Element ${element.id} is locked by its template.`);
	if (element.kind === "text" && element.contentEditable === false && key === "text") throw new DesignOperationError(`The text in ${element.id} can't be changed.`);
}
function rebindText(element, set) {
	if (element.kind !== "text" || typeof set.text !== "string") return;
	requireText(set.text);
	if (!("inlineStyleRanges" in set)) delete element.inlineStyleRanges;
	if (!("inlineColorRanges" in set)) delete element.inlineColorRanges;
	if ("tokens" in set) return;
	const tokens = tokensFor(set.text, element.tokens ?? []);
	if (tokens.tokens) element.tokens = tokens.tokens;
	else delete element.tokens;
}
function updateElement(design, operation) {
	const { element } = findElement(design, operation.elementId);
	requireMutable(element);
	const set = operation.set ?? {};
	const unset = operation.unset ?? [];
	const keys = [...Object.keys(set), ...unset];
	requireKnownKeys(element.kind, keys);
	for (const key of keys) requireEditableKey(element, key);
	requireKnownFont(design, set.font);
	const record = element;
	for (const key of unset) delete record[key];
	Object.assign(record, structuredClone(set));
	rebindText(element, set);
}
function addElement(design, operation) {
	const kind = operation.element.kind;
	if (typeof kind !== "string" || !ELEMENT_KINDS.has(kind)) throw new DesignOperationError("New elements must be text, image, shape, or qr.");
	requireKnownKeys(kind, Object.keys(operation.element));
	const raw = structuredClone(operation.element);
	const proposedId = raw.id;
	for (const key of [
		"id",
		"locked",
		"removable",
		"contentEditable",
		...IMAGE_SOURCE_KEYS
	]) delete raw[key];
	requireKnownFont(design, raw.font);
	if (kind === "image") Object.assign(raw, imageSourceFields(operation.imageSource));
	const element = {
		...raw,
		id: claimElementId(design, proposedId)
	};
	if (element.kind === "text" && typeof element.text === "string" && !element.tokens) {
		const tokens = tokensFor(element.text, []);
		if (tokens.tokens) element.tokens = tokens.tokens;
	}
	const elements = design[operation.side].elements;
	const index = Math.max(0, Math.min(elements.length, Math.trunc(operation.index ?? elements.length)));
	elements.splice(index, 0, element);
}
function imageSourceFields(source) {
	if (!source?.url.startsWith("https://")) throw new DesignOperationError("New photos need an uploadId from import_image.");
	return {
		url: source.url,
		...source.storagePath ? { storagePath: source.storagePath } : {}
	};
}
function duplicateElement(design, operation) {
	const { element, side, index } = findElement(design, operation.elementId);
	requireUnlocked(element);
	const copy = structuredClone(element);
	copy.id = claimElementId(design, operation.newId);
	delete copy.groupId;
	delete copy.locked;
	copy.box = {
		...copy.box,
		x: copy.box.x + (operation.offsetX ?? 12),
		y: copy.box.y + (operation.offsetY ?? 12)
	};
	design[side].elements.splice(index + 1, 0, copy);
}
const REORDER_TARGET = {
	front: (_index, length) => length,
	back: () => 0,
	forward: (index, length) => Math.min(length, index + 1),
	backward: (index) => Math.max(0, index - 1)
};
function reorderElement(design, operation) {
	const { element, side, index } = findElement(design, operation.elementId);
	requireUnlocked(element);
	const elements = design[side].elements;
	elements.splice(index, 1);
	elements.splice(REORDER_TARGET[operation.position](index, elements.length), 0, element);
}
function groupElements(design, operation) {
	if (operation.elementIds.length < 2) throw new DesignOperationError("Group at least two elements.");
	const located = operation.elementIds.map((id) => findElement(design, id));
	for (const { element } of located) requireMutable(element);
	if (new Set(located.map((entry) => entry.side)).size > 1) throw new DesignOperationError("Grouped elements must be on the same side of the card.");
	const groupId = operation.groupId ?? `grp_${Math.random().toString(36).slice(2, 10)}`;
	for (const { element } of located) element.groupId = groupId;
}
function ungroupElements(design, operation) {
	const members = [...design.front.elements, ...design.back.elements].filter((element) => element.groupId === operation.groupId);
	if (members.length === 0) throw new DesignOperationError(`No group ${operation.groupId} on this design.`);
	for (const element of members) delete element.groupId;
}
function setDesign(design, operation) {
	const record = design;
	for (const key of [...Object.keys(operation.set ?? {}), ...operation.unset ?? []]) if (!EDITABLE_DESIGN_KEYS.has(key)) throw new DesignOperationError(`The card's ${key} can't be changed here. Editable: ${[...EDITABLE_DESIGN_KEYS].join(", ")}.`);
	for (const key of operation.unset ?? []) delete record[key];
	Object.assign(record, structuredClone(operation.set ?? {}));
}
function requireKnownFont(design, font) {
	if (!font || typeof font !== "object" || !("uploaded" in font)) return;
	const wanted = JSON.stringify(font);
	if (![...design.front.elements, ...design.back.elements].some((element) => element.kind === "text" && JSON.stringify(element.font) === wanted)) throw new DesignOperationError("Uploaded brand fonts can only be reused from this design. Use sans, serif, mono, handwritten, or a Google font.");
}
const CLIENT_ELEMENT_ID = /^el_[a-z0-9]{6,16}$/;
function claimElementId(design, proposed) {
	if (typeof proposed === "string" && CLIENT_ELEMENT_ID.test(proposed)) {
		if (![...design.front.elements, ...design.back.elements].some((element) => element.id === proposed)) return proposed;
	}
	return newElementId(design);
}
function newElementId(design) {
	const taken = new Set([...design.front.elements, ...design.back.elements].map((element) => element.id));
	for (;;) {
		const id = `el_${Math.random().toString(36).slice(2, 10)}`;
		if (!taken.has(id)) return id;
	}
}
function designDimensions(design) {
	const format = formatFor(design.size);
	return {
		w: format.designW,
		h: format.designH
	};
}
function findElement(design, elementId) {
	for (const side of ["front", "back"]) {
		const index = design[side].elements.findIndex((element) => element.id === elementId);
		if (index >= 0) return {
			element: design[side].elements[index],
			side,
			index
		};
	}
	throw new DesignOperationError(`No element ${elementId} on this design. Read the design first.`);
}
function tokensFor(text, existing) {
	const keys = /* @__PURE__ */ new Set();
	for (const match of text.matchAll(tokenPattern)) keys.add(match[1]);
	if (keys.size === 0) return {};
	const tokens = [];
	for (const key of keys) {
		const current = existing.find((token) => token.key === key);
		if (current) {
			tokens.push(current);
			continue;
		}
		if (!isStandardMergeField(key)) throw new DesignOperationError(`{{${key}}} isn't a Sendvo merge field. Use fields like {{first_name}} or plain text.`);
		tokens.push({
			key,
			fallback: key === "first_name" ? "Neighbor" : ""
		});
	}
	return { tokens };
}
function requireText(value) {
	const text = value.replace(/\r\n/g, "\n");
	if (!text.trim()) throw new DesignOperationError("Text can't be empty; remove the element instead.");
	if (text.length > MAX_TEXT_LENGTH) throw new DesignOperationError(`Keep each text block under ${MAX_TEXT_LENGTH} characters.`);
	return text;
}
function requireColor(value) {
	const color = value.trim();
	if (!literalColor.test(color)) throw new DesignOperationError(`Colors must be hex values like #1A2B3C (got ${value}).`);
	return color.toUpperCase();
}
function clampBox(box, dims) {
	for (const value of [
		box.x,
		box.y,
		box.w,
		box.h
	]) if (!Number.isFinite(value)) throw new DesignOperationError("Positions must be numbers.");
	const w = clamp(box.w, 8, dims.w);
	const h = clamp(box.h, 8, dims.h);
	return {
		x: clamp(box.x, 0, dims.w - w),
		y: clamp(box.y, 0, dims.h - h),
		w,
		h
	};
}
function clamp(value, min, max) {
	return Math.min(max, Math.max(min, Math.round(value)));
}
function setFlag(element, key, on) {
	if (on) element[key] = true;
	else delete element[key];
}
function wrongKind(element, expected) {
	return new DesignOperationError(`Element ${element.id} is ${element.kind}, not ${expected}.`);
}

export { aimPhoto, applyDesignOperations, editionPalette, stableJson };
