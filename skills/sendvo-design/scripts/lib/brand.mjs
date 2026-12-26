// The facts one business prints on every card, kept in one file and filled into each brief.

import { BriefError, LOOKS, REVIEW, fields, line, list, text } from "./brief.mjs";
import { hostOf, pageOf } from "./web.mjs";

const sized = (fewest, most) => (value, where) => {
	const words = line(value, where);
	if (words.length >= fewest && words.length <= most) return words;
	throw new BriefError(`${where} must have ${fewest} to ${most} characters.`);
};
const orEmpty = (read) => (value, where) => typeof value === "string" && value.trim() === "" ? "" : read(value, where);
const state = (value, where) => {
	const words = line(value, where).toUpperCase();
	if (/^[A-Z]{2}$/.test(words)) return words;
	throw new BriefError(`${where} must be the state's two letters, such as FL.`);
};
const zip = (value, where) => {
	const words = line(value, where);
	if (/^\d{5}(?:-\d{4})?$/.test(words)) return words;
	throw new BriefError(`${where} must be a five-digit ZIP code in quotes, such as "02134", or one with four more digits after a hyphen.`);
};
const BRAND = fields({
	...LOOKS,
	disclosure: text,
	sender: fields({
		name: sized(2, 80),
		returnAddress: fields({
			line1: sized(1, 120),
			line2: orEmpty(sized(1, 120)),
			city: sized(1, 80),
			region: state,
			postalCode: zip
		}, [
			"line1",
			"city",
			"region",
			"postalCode"
		])
	}, ["name", "returnAddress"]),
	reviews: list(REVIEW),
	notes: list(line)
}, ["business"], "The brand file");
function parseBrand(input) {
	const brand = BRAND(input, "The brand file");
	if (brand.sender?.returnAddress.line2 === "") delete brand.sender.returnAddress.line2;
	return brand;
}
const isGroup = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
function textsIn(value, path) {
	if (typeof value === "string") return [[path, value]];
	if (Array.isArray(value)) return value.flatMap((item, i) => textsIn(item, `${path}[${i}]`));
	if (!isGroup(value)) return [];
	return Object.entries(value).flatMap(([key, item]) => key[0] === "_" ? [] : textsIn(item, `${path}.${key}`));
}
const plain = (words) => ` ${words.toLowerCase().replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
const digits = (words) => words.replace(/\D/g, "");
const phoneOf = (words) => digits(words).slice(-10);
const literal = (words) => words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TRACES = {
	name: {
		tidy: plain,
		inText: plain,
		find: whole
	},
	website: {
		tidy: pageOf,
		inText: (words) => words,
		find: (page) => new RegExp(`(?<![\\w-])${literal(page)}(?![\\w-])`, "gi")
	},
	phone: {
		tidy: phoneOf,
		inText: digits,
		find: (number) => new RegExp(number, "g")
	},
	address: {
		tidy: plain,
		inText: plain,
		find: whole
	},
	license: {
		tidy: plain,
		inText: plain,
		find: whole
	}
};
const DETAILS = Object.keys(TRACES);
function whole(words) {
	return new RegExp(`(?<= )${words.trim()}(?= )`, "g");
}
function hasOld(key, line, old, now) {
	const { tidy, inText, find } = TRACES[key];
	const [was, is] = [tidy(old), tidy(now)];
	const words = inText(line);
	const rest = is.trim() && is.includes(was.trim()) ? words.replace(find(is), "|") : words;
	return find(was).test(rest);
}
const isSamePage = (one, other) => one === other || isWithin(one, other) || isWithin(other, one);
const isWithin = (page, site) => site !== "" && page.startsWith(site) && /^[/?#]/.test(page.slice(site.length));
const PHONE = /(?:\+?1[\s.-]*)?\(?\b\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}\b/g;
const SITE = /(?<![@\w.-])(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|net|org|co|us|biz|info|io)\b[^\s,;)]*/gi;
function strangers(texts, { phone, website }) {
	return texts.flatMap(([path, words]) => {
		const numbers = (words.match(PHONE) ?? []).filter((number) => phoneOf(number) !== phoneOf(phone ?? ""));
		const sites = (words.match(SITE) ?? []).filter((site) => hostOf(site) !== hostOf(website ?? ""));
		return [...numbers, ...sites].map((found) => `"${found.trim()}" in ${path}`);
	});
}
const unique = (words) => [...new Set(words.filter((each) => typeof each === "string"))];
const sentences = (words) => words.split(/(?<=[.!?])\s+/).filter((each) => each.trim());
function bothLines(brief, brand) {
	const kept = sentences(brand);
	for (const line of sentences(brief)) {
		if (kept.some((each) => plain(each) === plain(line))) continue;
		const near = kept.find((each) => plain(each).includes(plain(line)) || plain(line).includes(plain(each)));
		if (near) throw new BriefError(`The brand file's legal line says "${near}" and the brief's says "${line}". Only one of them can be right. Ask which, and take the other out.`);
		kept.push(line);
	}
	return kept.join(" ");
}
function withBrand(input, brand) {
	if (!isGroup(input)) return {
		input,
		notes: []
	};
	const old = isGroup(input.business) ? input.business : {};
	const wasOf = typeof old.name === "string" ? old.name.trim() : "";
	const isSame = wasOf !== "" && plain(wasOf) === plain(brand.business.name);
	const isOther = wasOf !== "" && !isSame;
	const business = isSame ? {
		...old,
		...brand.business
	} : brand.business;
	const changed = DETAILS.flatMap((key) => {
		const was = old[key];
		if (typeof was !== "string" && typeof was !== "number") return [];
		const words = String(was).trim();
		const { tidy } = TRACES[key];
		const [before, now] = [tidy(words), tidy(business[key] ?? "")];
		if (before.trim().length < 3 || before === now) return [];
		if (key === "website" && isSame && isSamePage(before, now)) return [];
		return [{
			key,
			words
		}];
	});
	const back = isGroup(input.back) ? { ...input.back } : input.back;
	const given = isGroup(back) ? back.disclosure : void 0;
	const legal = typeof given === "string" && given.trim() ? given : void 0;
	const own = [
		...DETAILS,
		"hours",
		"logo"
	].filter((key) => old[key] && !brand.business[key]);
	if (legal && plain(legal) !== plain(brand.disclosure ?? "")) own.push("legal line like the brief's");
	if (isSame && changed.length > 0 && own.length > 0) {
		const differs = changed.map(({ key }) => key).join(" and ");
		throw new BriefError(`The brief's ${differs} ${changed.length > 1 ? "aren't the ones" : "isn't the one"} in the brand file, and the brand file has no ${own.join(" or ")}. If this is another location of ${business.name}, give it a brand file of its own. If it's the same one, take the brief's ${differs} out.`);
	}
	if (isGroup(back)) {
		if (brand.disclosure) back.disclosure = isOther || !legal ? brand.disclosure : bothLines(legal, brand.disclosure);
		else if (isOther) delete back.disclosure;
	}
	const made = {
		...input,
		business,
		back
	};
	if (brand.colors) {
		made.colors = brand.colors;
		delete made.palette;
	} else if (isOther) delete made.colors;
	const texts = Object.entries({
		front: made.front,
		back: made.back,
		angles: made.angles
	}).flatMap(([part, value]) => textsIn(value, part));
	const left = texts.flatMap(([path, words]) => {
		const found = changed.find((each) => hasOld(each.key, words, each.words, business[each.key] ?? ""));
		return found ? [`${path} has "${found.words}"`] : [];
	});
	if (left.length > 0) throw new BriefError(`The brief still has details that aren't ${business.name}'s: ${left.join("; ")}. Change those lines in the brief.`);
	const notes = [];
	if (isOther) {
		notes.push(`The brief was for ${wasOf}. The card is now ${business.name}'s.`);
		if (!brand.colors && input.colors) notes.push(`The brand file has no colors, so ${wasOf}'s were taken out.`);
		if (legal && !brand.disclosure) notes.push(`${wasOf}'s legal line "${legal}" was taken out. If ${business.name} needs one, put it in the brand file as disclosure.`);
		const angles = Array.isArray(made.angles) ? made.angles : [];
		const sides = [
			made.front,
			made.back,
			...angles
		].filter(isGroup);
		for (const by of unique(sides.map(({ review }) => isGroup(review) && review.by))) notes.push(`The review by ${String(by)} came with the brief. Keep it only if it's about ${business.name}.`);
		if (sides.some(({ offer, offers, prices }) => offer || offers || prices)) notes.push(`The offer, with its prices, code, dates and terms, is still ${wasOf}'s. Keep it only if ${business.name} is making the same one.`);
		if (sides.some((side) => /"(?:uploadId|elementId)"/.test(JSON.stringify(side)))) notes.push(`The brief brings a picture of its own. Check that ${business.name} may use it, and that it isn't ${wasOf}'s work or team.`);
	} else if (changed.length > 0) {
		const names = changed.map(({ key }) => key).join(", ");
		notes.push(`From the brand file, instead of the brief: ${names}.`);
	}
	if (wasOf === "") notes.push(`The brief has no business name, so nothing could be checked against the business it was first written for. If it started as somebody else's card, put their name back as business.name and run this again.`);
	if (!isOther && legal && brand.disclosure && back && isGroup(back)) {
		if (sentences(String(back.disclosure)).length > sentences(brand.disclosure).length) notes.push(`The brief adds to the brand file's legal line: "${String(back.disclosure)}". Read both parts together.`);
	}
	const code = isGroup(back) && isGroup(back.qr) ? String(back.qr.url ?? "") : "";
	if (code && !isSamePage(pageOf(code), pageOf(business.website ?? ""))) notes.push(`The QR code opens ${code}, which isn't a page of ${business.website ?? `any website in ${business.name}'s brand file`}. Open it and check that it's ${business.name}'s.`);
	const odd = strangers(texts.filter(([path]) => path !== "back.qr.url"), business);
	if (odd.length > 0) notes.push(`Not in ${business.name}'s brand file: ${odd.join("; ")}. Check that it's theirs.`);
	return {
		input: made,
		notes
	};
}

export { parseBrand, withBrand };
