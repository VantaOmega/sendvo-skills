// The brief is the small JSON file an agent writes. Everything else is worked out from it.

import { offeredPostcardSizesForDeliveryMethod } from "./design-rules.mjs";
import { columnField, neverPrints } from "./fields.mjs";
import { LANGUAGES } from "./phrases.mjs";

var BriefError = class extends Error {};
const WAYS = [
	"call",
	"visit",
	"online"
];
const photoOf = ({ front }) => front.photo || void 0;
const METHODS = ["targeted", "eddm"];
function sizesFor(method) {
	return [...offeredPostcardSizesForDeliveryMethod(method)];
}
function assertSize(size, method) {
	if (!METHODS.includes(method)) throw new BriefError(`deliveryMethod must be "targeted" (named addresses) or "eddm" (whole mail routes).`);
	const allowed = sizesFor(method);
	const normalized = String(size).toLowerCase().replaceAll("×", "x").replaceAll(" ", "");
	if (!allowed.includes(normalized)) throw new BriefError(`${method === "eddm" ? "EDDM" : "Targeted"} postcards come in ${allowed.join(", ")}. "${String(size)}" isn't one of them.`);
	return {
		size: normalized,
		method
	};
}
const text = (value, where) => {
	if (typeof value === "number") return String(value);
	if (typeof value !== "string") throw new BriefError(`${where} must be text in quotes.`);
	return within(2e3)(value.trim(), where);
};
const within = (most, read) => (value, where) => {
	const words = read ? read(value, where) : value;
	if (words.length <= most) return words;
	throw new BriefError(`${where} is ${words.length.toLocaleString("en-US")} characters long, and the most is ${most.toLocaleString("en-US")}. Shorten it to what the card needs.`);
};
const line = (value, where) => {
	const words = text(value, where);
	if (words === "") throw new BriefError(`${where} is empty. Fill it in or take it out.`);
	return words;
};
const columns = (value, where) => {
	if (!value || typeof value !== "object") throw new BriefError(`${where} must name columns of the list with a sample of each, such as { "Dog name": "Biscuit" }.`);
	const given = Array.isArray(value) ? value.map((name, i) => [line(name, `${where}[${i}]`), ""]) : Object.entries(value).map(([name, sample]) => [name, text(sample, `${where}.${name}`)]);
	return Object.fromEntries(given.map(([name, sample]) => {
		const field = columnField(name);
		if (field === "") throw new BriefError(`"${name}" in ${where} must be the name of a column in the list.`);
		const trouble = neverPrints(field);
		if (trouble) throw new BriefError(`"${name}" in ${where}: ${trouble}`);
		return [field, sample];
	}));
};
const share = (value, where) => {
	if (typeof value !== "number" || !(value >= 0 && value <= 1)) throw new BriefError(`${where} must be a number from 0 to 1. 0.5 is the middle.`);
	return value;
};
const color = (value, where) => {
	if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value.trim())) throw new BriefError(`${where} must look like #1A2B3C.`);
	return value.trim();
};
const orNone = (read) => (value, where) => value === false ? false : read(value, where);
const list = (read) => (value, where) => {
	if (!Array.isArray(value)) throw new BriefError(`${where} must be a list in [ ].`);
	return value.map((item, i) => read(item, `${where}[${i}]`));
};
const MEANT = {
	price: "value",
	amount: "value",
	discount: "value",
	title: "headline",
	text: "body",
	button: "cta",
	services: "items",
	template: "templateId"
};
function placesOf(key, { shape } = BRIEF, at = "") {
	return Object.entries(shape ?? {}).flatMap(([name, read]) => [...name === key ? [at ? `in ${at}` : "at the top level of the brief"] : [], ...placesOf(key, read, at ? `${at}.${name}` : name)]);
}
function hintFor(key, shape) {
	const meant = MEANT[key];
	if (meant && Object.hasOwn(shape, meant)) return ` For "${key}", use "${meant}".`;
	const places = placesOf(key);
	return places.length > 0 ? ` "${key}" goes ${places.slice(0, 3).join(" or ")}.` : "";
}
const isEmpty = (value) => value === "" || typeof value === "object" && value !== null && Object.keys(value).length === 0;
function fields(shape, needed = [], whole = THE_BRIEF) {
	const reader = (value, where) => {
		if (!value || typeof value !== "object" || Array.isArray(value)) throw new BriefError(`${where} must be a group of fields in { }${Object.hasOwn(shape, "value") ? ", such as { \"value\": \"$50 OFF\" }" : ""}.`);
		const given = Object.entries(value).filter(([key, item]) => key[0] !== "_" && item != null);
		const unknown = given.map(([key]) => key).filter((key) => !Object.hasOwn(shape, key));
		if (unknown.length > 0) throw new BriefError(`${where} doesn't use ${unknown.map((key) => `"${key}"`).join(", ")}.${unknown.map((key) => hintFor(key, shape)).join("")} It can hold: ${Object.keys(shape).join(", ")}.`);
		const path = where === whole ? "" : `${where}.`;
		const isSaid = ([key, item]) => needed.includes(key) || !isEmpty(item);
		const made = Object.fromEntries(given.filter(isSaid).map(([key, item]) => [key, shape[key](item, `${path}${key}`)]).filter(isSaid));
		const missing = needed.find((key) => made[key] === void 0 || made[key] === "");
		if (missing) throw new BriefError(`${path}${missing} is needed.`);
		return made;
	};
	return Object.assign(reader, { shape });
}
const THE_BRIEF = "The brief";
const picture = (extra = {}) => (value, where) => {
	const shape = {
		elementId: text,
		uploadId: text,
		alt: within(200, text),
		...extra
	};
	const photo = fields(shape)(value, where);
	const given = [
		"templateId",
		"elementId",
		"uploadId"
	].filter((key) => photo[key]);
	if (given.length > 1) throw new BriefError(`${where} has both ${given.join(" and ")}. Keep one: templateId for the starter photo the draft came with, uploadId for a new picture, or elementId for another one already in the draft.`);
	if (given.length === 0 && !isEmpty(photo)) throw new BriefError(`${where} doesn't say which picture it is. Give it one of ${Object.keys(shape).filter((key) => key.endsWith("Id")).join(", ")}, or leave all of it out.`);
	return photo;
};
const FOCUS = {
	focalX: share,
	focalY: share
};
const photo = picture({
	...FOCUS,
	label: text
});
const photos = (value, where) => {
	const all = list(photo)(value, where);
	if (all.every(isEmpty)) return [];
	const blank = all.findIndex(isEmpty);
	if (blank === -1 && all.length === 2) return all;
	if (blank === -1) throw new BriefError(`${where} takes two pictures of the same place, the one before the work first. It has ${all.length}. For one picture, use front.photo.`);
	throw new BriefError(`${where}[${blank}] is empty, so nothing says which picture goes there. Give it an uploadId or an elementId.`);
};
const TERMS = fields({
	value: within(80, text),
	label: text,
	detail: text,
	expires: text,
	code: text,
	terms: text
});
const OFFER = Object.assign((value, where) => {
	const offer = TERMS(value, where);
	if (isEmpty(offer) || offer.value || offer.label) return offer;
	throw new BriefError(`${where} has no value, such as "$50 OFF", and no label, such as "Free estimates". It needs one of them.`);
}, { shape: TERMS.shape });
const headline = within(200, text);
const way = (value, where) => {
	if (WAYS.includes(value)) return value;
	throw new BriefError(`${where} must be one of: ${WAYS.join(", ")}.`);
};
const language = (value, where) => {
	if (LANGUAGES.includes(value)) return value;
	throw new BriefError(`${where} must be one of: ${LANGUAGES.join(", ")}. It sets the words the card adds by itself, such as "Expires"; all the others come from the brief.`);
};
const yes = (value, where) => {
	if (typeof value === "boolean") return value;
	throw new BriefError(`${where} must be true or false.`);
};
const site = (value, where) => text(value, where).replace(/^https?:\/\//i, "").replace(/\/$/, "");
const LONGEST_LINK = 500;
function linkTrouble(address) {
	if (/\s/.test(address.trim())) return "The web address in this QR code has a space in it, so it opens nothing. Copy the address again from the browser.";
	if (!/^https?:\/\/[^/\s]+\.[^/\s]+/i.test(address)) return "This QR code needs a web address, such as https://example.com/offer.";
	return address.length > LONGEST_LINK ? `The web address in this QR code has ${address.length} characters, and Sendvo takes ${LONGEST_LINK}. Use a shorter link to the same page.` : void 0;
}
const link = (value, where) => {
	const written = text(value, where).trim();
	if (BLANK.test(written) || /[{}]/.test(written)) return written;
	const address = /^[a-z][a-z\d+.-]*:/i.test(written) ? written : `https://${written}`;
	const trouble = linkTrouble(address);
	if (trouble) throw new BriefError(`${where}: ${trouble}`);
	return address;
};
const REVIEW = fields({
	quote: text,
	by: text
}, ["quote", "by"]);
const LOOKS = {
	colors: fields({
		primary: color,
		dark: color,
		light: color,
		accent: color
	}, ["primary"]),
	business: fields({
		name: text,
		trade: text,
		phone: text,
		website: site,
		address: text,
		hours: text,
		license: text,
		logo: picture()
	}, ["name"])
};
const BRIEF = fields({
	size: text,
	deliveryMethod: text,
	palette: line,
	...LOOKS,
	style: line,
	language,
	listColumns: columns,
	front: fields({
		layout: text,
		headline,
		subhead: text,
		cta: text,
		reply: way,
		moreColor: yes,
		offer: OFFER,
		items: list(line),
		steps: list(fields({
			title: text,
			text
		}, ["title"])),
		stats: list(fields({
			value: text,
			label: text
		}, ["value", "label"])),
		prices: list(fields({
			name: text,
			price: text
		}, ["name", "price"])),
		offers: list(OFFER),
		review: REVIEW,
		event: fields({
			month: text,
			day: text,
			weekday: text,
			time: text,
			place: text
		}),
		letter: fields({
			greeting: text,
			body: text,
			signature: text,
			title: text
		}, ["body"]),
		source: text,
		photo: orNone(picture({
			templateId: text,
			...FOCUS
		})),
		photos
	}, ["layout"]),
	back: fields({
		headline,
		body: text,
		items: list(line),
		offer: OFFER,
		qr: fields({
			url: link,
			label: text
		}, ["url"]),
		review: REVIEW,
		signature: text,
		disclosure: text,
		photo: orNone(picture(FOCUS))
	})
}, [
	"business",
	"front",
	"back"
]);
const BLANK = /\[[^\]]+\]|\bTODO\s*[:(-]|^\s*TODO\s*$|\b[Ll](?:orem|OREM)\s+[Ii](?:psum|PSUM)\b|\b[Xx]{3,}\b/;
function findBlanks(value, path = "") {
	if (typeof value === "string") return BLANK.test(value) ? [`${path}: ${value}`] : [];
	if (Array.isArray(value)) return value.flatMap((item, i) => findBlanks(item, `${path}[${i}]`));
	if (value && typeof value === "object") return Object.entries(value).filter(([key]) => key[0] !== "_").flatMap(([key, item]) => findBlanks(item, path ? `${path}.${key}` : key));
	return [];
}
function parseBrief(input, override = {}) {
	const brief = BRIEF(input, THE_BRIEF);
	if (brief.palette && brief.colors) throw new BriefError("Set palette or colors, not both. colors is for the business's own colors, palette for a ready-made set.");
	const { size, method } = assertSize(override.size ?? brief.size, override.method ?? brief.deliveryMethod);
	return {
		...brief,
		size,
		deliveryMethod: method
	};
}

export { BriefError, LOOKS, METHODS, REVIEW, assertSize, fields, findBlanks, line, linkTrouble, list, parseBrief, photoOf, sizesFor, text };
