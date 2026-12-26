// Turns "make the draft look like this" into the exact edits edit_campaign_design takes.
// The plan is replayed here with Sendvo's own edit rules before anyone sends it.

import { deliveryMethodForPostcard } from "./design-rules.mjs";
import { BriefError } from "./brief.mjs";
import { starterShot } from "./photos.mjs";
import { applyDesignOperations, stableJson } from "./draft-edits.mjs";
import { starterFor } from "./starts.mjs";

const SIDES = ["front", "back"];
const FIXED_KEYS = new Set([
	"id",
	"kind",
	"removable",
	"contentEditable",
	"sample"
]);
const SOURCE_KEYS = new Set([
	"url",
	"storagePath",
	"unsplashId",
	"photographer",
	"photographerUrl",
	"photoUrl",
	"standIn",
	"stockPhotoId",
	"uploadId",
	"onDraft"
]);
const RESET_KEYS = [
	"alt",
	"focalX",
	"focalY",
	"cropZoom"
];
const LIBRARY = "https://sample.convex.cloud/api/storage/library-picture-";
const UNNAMED = ":unnamed";
const libraryPicture = (uploadId) => `${LIBRARY}${typeof uploadId === "string" ? encodeURIComponent(uploadId) : UNNAMED}`;
const isLibraryPicture = (url) => typeof url === "string" && url.startsWith(LIBRARY);
function pictureId(url) {
	const name = isLibraryPicture(url) ? String(url).slice(56) : UNNAMED;
	return name === UNNAMED ? "" : decodeURIComponent(name);
}
function withStandIns(design, saved = false) {
	const standIn = (element) => {
		const { uploadId, onDraft, ...rest } = element;
		if (element.kind !== "image" || element.url || element.storagePath) return element;
		if (saved && !uploadId && !onDraft) return element;
		return {
			...rest,
			url: libraryPicture(uploadId)
		};
	};
	return {
		...design,
		front: {
			...design.front,
			elements: design.front.elements.map(standIn)
		},
		back: {
			...design.back,
			elements: design.back.elements.map(standIn)
		}
	};
}
function withoutStandIns(design) {
	const named = (element) => {
		if (element.kind !== "image" || !isLibraryPicture(element.url)) return element;
		const { url, ...rest } = element;
		const uploadId = pictureId(url);
		return {
			...rest,
			...uploadId ? { uploadId } : { onDraft: true }
		};
	};
	return {
		...design,
		front: {
			...design.front,
			elements: design.front.elements.map(named)
		},
		back: {
			...design.back,
			elements: design.back.elements.map(named)
		}
	};
}
const managed = (id) => id.startsWith("postal-guide-");
const FROM_A_FILE = ["finished-artwork-", "pdfimport-bg-"];
const same = (a, b) => stableJson(a ?? null) === stableJson(b ?? null);
function replayable(operation) {
	if (operation.op === "set_image") {
		const { uploadId, ...rest } = operation;
		return {
			...rest,
			imageUrl: libraryPicture(uploadId)
		};
	}
	const element = operation.element;
	if (operation.op !== "add_element" || element?.kind !== "image") return operation;
	const { uploadId, ...rest } = element;
	return {
		...operation,
		element: rest,
		imageSource: { url: libraryPicture(uploadId) }
	};
}
const NEEDED = {
	box: {
		x: 0,
		y: 0,
		w: 9,
		h: 9
	},
	points: [
		0,
		1,
		2
	].map((n) => ({
		x: n / 2,
		y: n % 2
	})),
	value: "https://sendvo.io",
	text: "?",
	sizePx: 12
};
function withoutGaps(design) {
	const fill = (whole) => Object.fromEntries(Object.entries(whole).flatMap(([key, value]) => {
		if (key === "sample" && typeof value === "boolean") return [];
		if (value !== "?") return [[key, value]];
		return key in NEEDED ? [[key, NEEDED[key]]] : [];
	}));
	const side = (name) => ({
		...design[name],
		elements: design[name].elements.map(fill)
	});
	return structuredClone({
		...fill(design),
		front: side("front"),
		back: side("back")
	});
}
function remember(result, before) {
	const marks = new Map(SIDES.flatMap((side) => before[side].elements.map((it) => [it.id, it.sample])));
	const mark = (element) => typeof marks.get(element.id) === "boolean" ? {
		...element,
		sample: marks.get(element.id)
	} : element;
	const side = (name) => ({
		...result[name],
		elements: result[name].elements.map(mark)
	});
	return {
		...result,
		front: side("front"),
		back: side("back")
	};
}
function compile(draft, target, named) {
	checkDraft(draft, target);
	const current = withStandIns(draft, true);
	const pictures = [];
	const makeRoom = [];
	const removals = [];
	const edits = [];
	const notes = [];
	const pairs = /* @__PURE__ */ new Map();
	const ids = new Set(SIDES.flatMap((side) => current[side].elements.map(({ id }) => id)));
	const freed = /* @__PURE__ */ new Set();
	const setDesign = designChanges(current, target);
	if (setDesign) removals.push(setDesign);
	for (const side of SIDES) {
		const own = [];
		planSide(side, current, target, {
			pictures,
			removals: own,
			edits,
			notes,
			pairs,
			ids,
			freed,
			named
		});
		const added = pictures.filter((it) => it.op === "add_element" && it.side === side).length;
		const over = added && current[side].elements.length + added - 60;
		makeRoom.push(...own.splice(0, lengthOf(own, over)));
		removals.push(...own);
	}
	const all = [
		...pictures,
		...makeRoom,
		...removals,
		...edits
	];
	const batches = [];
	let result = withoutGaps(current);
	for (let i = 0; i < all.length; i += 40) {
		const batch = all.slice(i, i + 40);
		result = applyDesignOperations(result, batch.map(replayable));
		batches.push(batch);
	}
	proveMatch(result, target, pairs);
	return {
		batches,
		notes,
		result,
		saved: withoutStandIns(remember(result, current)),
		mayBeDone: batches.length > 0 && sameButForPictures(withoutGaps(current), result)
	};
}
function lengthOf(removals, count) {
	let left = count;
	let length = 0;
	while (left > 0 && length < removals.length) if (removals[length++].op === "remove") left--;
	return length;
}
function sameButForPictures(a, b) {
	const rest = (design) => SIDES.map((side) => design[side].elements.map((element) => Object.fromEntries(Object.entries(element).filter(([key]) => !SOURCE_KEYS.has(key)))));
	return designChanges(a, b) === void 0 && same(rest(a), rest(b));
}
function checkDraft(current, target) {
	if (!Array.isArray(current?.front?.elements) || !Array.isArray(current?.back?.elements)) throw new BriefError("That isn't a postcard design. Save the whole get_campaign_design answer and pass that file.");
	const method = deliveryMethodForPostcard(current.size, current.deliveryMethod);
	if (current.size !== target.size || method !== target.deliveryMethod) {
		const wanted = `${target.deliveryMethod === "eddm" ? "EDDM" : "Targeted"} ${target.size}`;
		throw new BriefError(`The draft is ${method === "eddm" ? "EDDM" : "Targeted"} ${current.size} and the brief is ${wanted}. Create the draft from a template marked ${wanted}, or change the brief.`);
	}
	if (current.trackingNumber) {
		const { formatted } = current.trackingNumber;
		throw new BriefError(`This draft prints the Sendvo tracking number ${formatted}, which edits from here can't move or take off. Ask the user to take it off in Sendvo's designer, then read the draft again. They can put it back there once the new card is in.`);
	}
	if ([...current.front.elements, ...current.back.elements].some((element) => FROM_A_FILE.some((start) => element.id.startsWith(start)))) throw new BriefError("This draft was made from an uploaded file. That artwork stays on top and would cover the new card. Create a new draft from a regular starter template.");
}
function designChanges(current, target) {
	const set = {};
	if (!same(current.paletteOverride, target.paletteOverride)) set.paletteOverride = target.paletteOverride;
	if (!same(current.treatment, target.treatment)) set.treatment = target.treatment ?? null;
	return Object.keys(set).length > 0 ? {
		op: "set_design",
		set
	} : void 0;
}
function planSide(side, current, target, book) {
	const have = [...current[side].elements];
	const want = target[side].elements;
	const { pairs } = book;
	checkPictures(side, have, target, book);
	const asked = new Set(want.filter(({ kind, uploadId }) => kind === "image" && !uploadId).map(({ id }) => id));
	const canPlay = (existing, wanted) => couldPlay(existing, wanted) && (existing.kind !== "image" || !wanted.uploadId || !asked.has(existing.id));
	const usable = have.filter((element) => !managed(element.id) && canReuse(element));
	for (const [wanted, existing] of lineUp(want, usable, canPlay)) pairs.set(wanted.id, existing.id);
	const taken = new Set(pairs.values());
	const take = (wanted, existing) => {
		taken.delete(pairs.get(wanted.id) ?? "");
		pairs.set(wanted.id, existing.id);
		taken.add(existing.id);
	};
	const open = () => want.filter((element) => !pairs.has(element.id));
	const stuck = have.filter((element) => !managed(element.id) && isStuck(element));
	const isFixed = new Set(stuck.map((element) => element.id));
	const giveUp = () => want.filter(({ id }) => pairs.has(id) && !isFixed.has(pairs.get(id)));
	for (const [group, match] of [
		[usable, (a, b) => a.id === b.id || a.kind === "image"],
		[stuck, (a, b) => a.text === b.text],
		[stuck, (a, b) => a.role === b.role && a.shapeKind === b.shapeKind],
		[stuck, () => true]
	]) for (const existing of group) {
		if (taken.has(existing.id) || !canReuse(existing)) continue;
		const wanted = (group === stuck ? [...open(), ...giveUp()] : open()).find((element) => canPlay(existing, element) && match(element, existing));
		if (wanted) take(wanted, existing);
	}
	const spare = stuck.filter((element) => !taken.has(element.id));
	for (const id of addPictures(side, have, want, book)) taken.add(id);
	for (const element of have) {
		if (managed(element.id) || taken.has(element.id) || spare.includes(element)) continue;
		if (element.locked === true) book.removals.push(unlock(element.id));
		book.removals.push({
			op: "remove",
			elementId: element.id
		});
		book.ids.delete(element.id);
		book.freed.add(element.id);
	}
	for (const element of spare) if (element.locked === true) book.edits.push(unlock(element.id));
	for (const wanted of want) {
		const existing = have.find((element) => element.id === pairs.get(wanted.id));
		if (!existing) continue;
		let before = existing;
		const isSwapped = wanted.kind === "image" && Boolean(wanted.uploadId) && existing.url !== libraryPicture(wanted.uploadId);
		if (existing.locked === true && (wanted.locked !== true || changes(existing, wanted))) {
			(isSwapped ? book.pictures : book.edits).push(unlock(existing.id));
			before = {
				...existing,
				locked: false
			};
		}
		if (isSwapped) {
			book.pictures.push({
				op: "set_image",
				elementId: existing.id,
				uploadId: wanted.uploadId
			});
			before = { ...before };
			for (const key of RESET_KEYS) delete before[key];
		}
		const change = changes(before, wanted);
		if (change) book.edits.push({
			op: "update_element",
			elementId: existing.id,
			...change
		});
	}
	hideSpares(side, spare, target, book);
	order(have, want, spare, side, book);
}
const couldPlay = (existing, wanted) => existing.kind === wanted.kind && (existing.kind !== "image" || existing.id === wanted.id || Boolean(wanted.uploadId) && isNameOf(existing.id, wanted.id)) && !staysAnExample(existing, wanted);
function staysAnExample({ sample }, { text }) {
	if (!Array.isArray(sample)) return sample === true;
	const words = String(text ?? "").toLowerCase();
	return sample.some((mark) => words.includes(mark.text.toLowerCase()));
}
function fit(existing, wanted, canPlay) {
	if (!canPlay(existing, wanted) || existing.kind === "table") return 0;
	let worth = 1;
	if (!changes(existing, wanted)) worth += 200;
	if (existing.id === wanted.id) worth += 100;
	if (isStuck(existing)) worth += 1e3;
	if (existing.text !== void 0 && existing.text === wanted.text) worth += 20;
	if (existing.shapeKind === wanted.shapeKind) worth += 2;
	if (existing.role === wanted.role) worth += 2;
	return worth;
}
function lineUp(want, have, canPlay) {
	const best = [...want, void 0].map(() => [...have, void 0].map(() => 0));
	const worth = want.map((wanted) => have.map((existing) => fit(existing, wanted, canPlay)));
	for (let i = want.length - 1; i >= 0; i--) for (let j = have.length - 1; j >= 0; j--) {
		const pair = worth[i][j] > 0 ? worth[i][j] + best[i + 1][j + 1] : 0;
		best[i][j] = Math.max(pair, best[i + 1][j], best[i][j + 1]);
	}
	const pairs = [];
	let [i, j] = [0, 0];
	while (i < want.length && j < have.length) if (best[i][j] === best[i + 1][j]) i++;
	else if (best[i][j] === best[i][j + 1]) j++;
	else pairs.push([want[i++], have[j++]]);
	return pairs;
}
function addPictures(side, have, want, book) {
	const { pairs } = book;
	const placeOf = ({ id }) => have.findIndex((element) => element.id === pairs.get(id));
	const added = [];
	want.forEach((wanted, i) => {
		if (wanted.kind !== "image" || !wanted.uploadId || pairs.has(wanted.id)) return;
		const below = want.slice(0, i).findLast((element) => pairs.has(element.id));
		const above = want.slice(i + 1).find((element) => pairs.has(element.id));
		const index = below ? placeOf(below) + 1 : above ? placeOf(above) : have.length;
		const element = {
			...wanted,
			id: unusedId(wanted.id, book.ids, book.freed)
		};
		book.pictures.push({
			op: "add_element",
			side,
			element,
			...index === have.length ? {} : { index }
		});
		have.splice(index, 0, {
			...element,
			url: libraryPicture(wanted.uploadId)
		});
		pairs.set(wanted.id, element.id);
		added.push(element.id);
	});
	return added;
}
const isStuck = (element) => element.removable === false || element.id === "back-note";
const canReuse = (element) => element.kind !== "text" || element.contentEditable !== false;
const unlock = (elementId) => ({
	op: "update_element",
	elementId,
	set: { locked: false }
});
function checkPictures(side, have, target, book) {
	const want = target[side].elements;
	for (const wanted of want) {
		if (wanted.kind !== "image" || wanted.uploadId) continue;
		const kept = have.find((element) => element.id === wanted.id && element.kind === "image");
		const starter = starterShot(wanted.url);
		const isKnown = starterShot(kept?.url) !== void 0;
		if (starter && kept && !isKnown && kept.alt === starter.libraryAlt) book.notes.push(`The photo already on the ${side} is described as "${starter.libraryAlt}", so it was taken for the starter photo. A picture swapped in Sendvo can keep the old description, so look at it on the draft.`);
		else if (starter && (!isKnown || kept?.url !== wanted.url)) throw new BriefError(`The brief wants the starter photo "${starter.alt}", and this draft ${kept ? `holds "${String(kept.alt || "a picture with no description")}"` : "has no photo"}. Photos can't be moved between templates. Create the draft from templateId "${starterFor(target, book.named)}"${kept && side === "front" ? `, or set front.photo to { "elementId": "${kept.id}" } to keep the picture it has` : ""}.`);
		if (kept) continue;
		const pictures = have.filter((element) => element.kind === "image").map((element) => element.id);
		throw new BriefError(pictures.length > 0 ? `The draft has no picture "${wanted.id}" on the ${side}. Pictures there: ${pictures.join(", ")}.` : `The draft has no picture on the ${side} to keep. Start from a template with a photo, add one in the Sendvo designer first, or use a layout without a photo.`);
	}
}
function changes(existing, wanted) {
	const set = {};
	for (const [key, value] of Object.entries(wanted)) {
		if (FIXED_KEYS.has(key) || SOURCE_KEYS.has(key) || value === void 0) continue;
		if (!same(existing[key], value)) set[key] = value;
	}
	if ("text" in set) {
		for (const key of ["inlineStyleRanges", "inlineColorRanges"]) if (wanted[key] !== void 0) set[key] = wanted[key];
	}
	const unset = Object.keys(existing).filter((key) => !FIXED_KEYS.has(key) && !SOURCE_KEYS.has(key) && key !== "locked" && existing[key] !== void 0 && wanted[key] === void 0);
	if (Object.keys(set).length === 0 && unset.length === 0) return void 0;
	return {
		...Object.keys(set).length > 0 ? { set } : {},
		...unset.length > 0 ? { unset } : {}
	};
}
function hideSpares(side, spare, target, book) {
	if (spare.length === 0) return;
	const cover = target[side].elements[0];
	if (side === "back" || cover?.kind !== "shape" || spare.some((element) => !canReuse(element))) throw new BriefError(`This starter template has parts on the ${side} that can't be replaced. Create the draft from a different template of the same size.`);
	const name = target.back.elements.find((element) => /bizname|r-brand/.test(element.id));
	const text = typeof name?.text === "string" ? name.text : "Thank you";
	for (const element of spare) {
		if (element.kind !== "text") continue;
		const change = changes(element, {
			id: element.id,
			kind: "text",
			role: "body",
			text,
			sizePx: 12,
			box: {
				x: cover.box.x + 60,
				y: cover.box.y + 60,
				w: 300,
				h: 40
			}
		});
		if (change) book.edits.push({
			op: "update_element",
			elementId: element.id,
			...change
		});
	}
	const count = (number, one, many) => number > 0 ? [`${number} ${number === 1 ? one : many}`] : [];
	const texts = spare.filter(({ kind }) => kind === "text").length;
	const images = spare.filter(({ kind }) => kind === "image").length;
	const parts = [
		...count(texts, "text box", "text boxes"),
		...count(images, "picture", "pictures"),
		...count(spare.length - texts - images, "other part", "other parts")
	].join(" and ");
	book.notes.push(`The starter template has ${parts} on the ${side} that can't be deleted. ${spare.length === 1 ? "It is" : "They are"} tucked behind the background, where nothing shows.`);
}
function order(have, want, spare, side, book) {
	const { edits, pairs } = book;
	const spares = new Set(spare.map((element) => element.id));
	const kept = new Set(want.flatMap((element) => pairs.get(element.id) ?? []));
	let line = have.map((element) => element.id).filter((id) => managed(id) || kept.has(id) || spares.has(id));
	const toFront = (id) => {
		edits.push({
			op: "reorder_element",
			elementId: id,
			position: "front"
		});
		line = [...line.filter((other) => other !== id), id];
	};
	const staying = want.flatMap((element) => pairs.get(element.id) ?? []);
	const first = staying[0];
	for (const id of spares) {
		if (first === void 0 || line.indexOf(id) < line.indexOf(first)) continue;
		edits.push({
			op: "reorder_element",
			elementId: id,
			position: "back"
		});
		line = [id, ...line.filter((other) => other !== id)];
	}
	let last = -1;
	let sorted = true;
	for (const id of staying) if (sorted && line.indexOf(id) > last) last = line.indexOf(id);
	else {
		sorted = false;
		toFront(id);
	}
	let previous;
	for (const wanted of want) {
		const existing = pairs.get(wanted.id);
		if (existing) {
			previous = existing;
			continue;
		}
		const index = previous ? line.indexOf(previous) + 1 : line.filter((id) => spares.has(id)).length;
		const id = unusedId(wanted.id, book.ids);
		pairs.set(wanted.id, id);
		edits.push({
			op: "add_element",
			side,
			element: {
				...wanted,
				id
			},
			...index === line.length ? {} : { index }
		});
		line.splice(index, 0, id);
		previous = id;
	}
}
function draftName(name) {
	if (/^el_[a-z0-9]{6,16}$/.test(name)) return name;
	return `el_${name.replaceAll(/[^a-z0-9]/g, "").padEnd(6, "0").slice(0, 13)}`;
}
function unusedId(name, ids, freed) {
	const wanted = draftName(name);
	let id = wanted;
	for (let i = 2; ids.has(id) || freed?.has(id); i++) id = `${wanted.slice(0, 15)}z${i}`;
	ids.add(id);
	return id;
}
function isNameOf(id, name) {
	const wanted = draftName(name);
	const start = wanted.slice(0, 15);
	return id === wanted || id.startsWith(start) && /^z\d+$/.test(id.slice(start.length));
}
function proveMatch(result, target, pairs) {
	const strip = (element) => {
		const rest = {};
		for (const [key, value] of Object.entries(element)) if (!FIXED_KEYS.has(key) && !SOURCE_KEYS.has(key) && key !== "locked" && value !== void 0) rest[key] = value;
		return stableJson(rest);
	};
	for (const side of SIDES) {
		const made = result[side].elements;
		const wants = new Set(target[side].elements.map(({ id }) => pairs.get(id) ?? id));
		const lowest = made.findIndex((element) => wants.has(element.id));
		const over = made.find(({ id }, i) => i > lowest && !wants.has(id) && !managed(id));
		if (over) throw new Error(`The edit plan left ${over.id} on top of the ${side}. Please report this.`);
		let last = -1;
		for (const wanted of target[side].elements) {
			const index = made.findIndex((element) => element.id === (pairs.get(wanted.id) ?? wanted.id));
			const found = made[index];
			const wrongPicture = wanted.kind === "image" && Boolean(wanted.uploadId) && found?.url !== libraryPicture(wanted.uploadId);
			if (!found || strip(found) !== strip(wanted) || wrongPicture || index <= last) throw new Error(`The edit plan did not reproduce ${wanted.id} on the ${side}. Please report this.`);
			last = index;
		}
	}
}

export { compile, isLibraryPicture, pictureId, withStandIns };
