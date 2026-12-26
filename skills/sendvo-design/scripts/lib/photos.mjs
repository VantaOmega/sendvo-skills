// The photos inside Sendvo's own starter templates. A draft made from one of those templates
// already holds its photos, in every AI app, so a card can start with real pictures.

import { CATALOG_HERO_PUBLIC_SOURCE_PREFIX } from "./design-rules.mjs";
import { BriefError, sizesFor } from "./brief.mjs";
import { suits, tradeOf } from "./trades.mjs";
import { MEANINGS } from "./meanings.mjs";
import { stems, terms } from "./search.mjs";
import { readFileSync } from "node:fs";

var photo_index_default = JSON.parse(readFileSync(new URL("../data/photo-index.json", import.meta.url), "utf8"));

const TEMPLATE_PHOTO = "f-photo";
const BACK_PHOTO = "r-photo";
const SECOND_PHOTO = "f-photo-2";
function address(code) {
	if (code.includes("://")) return code;
	if (code.startsWith("/")) return `${CATALOG_HERO_PUBLIC_SOURCE_PREFIX}${code.slice(1)}.jpg`;
	const [name, width] = code.split("?");
	return `https://burst.shopifycdn.com/photos/${name}.jpg?width=${width}&format=pjpg&exif=0&iptc=0`;
}
const { photos, templates } = photo_index_default;
const SHOTS = photos.map(([code, alt, width, height, x, y, libraryAlt = alt]) => ({
	url: address(code),
	alt,
	libraryAlt,
	width,
	height,
	x,
	y
}));
const PHOTOS = templates.map(([templateId, size, method, industry, front, back, shown, second, name]) => ({
	...SHOTS[shown],
	templateId,
	name,
	size,
	method,
	industry,
	back: SHOTS[second],
	plan: {
		front,
		back
	}
}));
const INDUSTRIES = [...new Set(PHOTOS.map((photo) => photo.industry))].sort();
const BY_TEMPLATE = new Map(PHOTOS.map((photo) => [photo.templateId, photo]));
const BY_ADDRESS = new Map(SHOTS.map((shot) => [shot.url, shot]));
const starterShot = (url) => BY_ADDRESS.get(url);
const isStarterPhoto = (url) => starterShot(url) !== void 0;
const starterTemplate = (templateId) => BY_TEMPLATE.get(templateId);
function templatePhoto(templateId, size, method) {
	const photo = BY_TEMPLATE.get(templateId);
	if (!photo) throw new BriefError(`No starter photo comes with a template called "${templateId}". Run the photos command to choose one.`);
	if (photo.size !== size || photo.method !== method) throw new BriefError(`"${templateId}" is a ${photo.size} ${photo.method} template, and Sendvo only starts a ${size} ${method} draft from a template of that size and mail type. To make this card in that size, run concepts with --size ${size} --method ${method}. For the photos it has, run photos the same way.`);
	return photo;
}
const samePhoto = ({ url }, size, method) => PHOTOS.find((photo) => photo.url === url && photo.size === size && photo.method === method);
const SETTING = /\b(with|in|on|at|of|for|by|under|near|beside|behind|over|next to)\b/;
const AROUND = /\b(with|in|on|at|for|by|under|near|beside|behind|over|next to)\b/;
function wantsOf(find) {
	const known = [];
	const moods = [];
	let rest = find.toLowerCase();
	for (const [asked, shows, mood] of MEANINGS) {
		if (!asked.test(rest)) continue;
		const before = terms(rest);
		rest = rest.replace(asked, " ");
		const after = terms(rest);
		const own = before.filter((term) => !after.includes(term));
		(mood ? moods : known).push(({ alt, words }) => {
			if (!shows.test(alt)) return 0;
			return own.some((term) => words.includes(term)) ? 1 : .9;
		});
	}
	const showing = (term) => ({ alt, words }) => {
		if (words.includes(term)) return stems(alt.split(AROUND)[0]).includes(term) ? 1 : .9;
		return words.some((word) => word.startsWith(term)) ? .5 : 0;
	};
	const main = rest.split(SETTING).map(terms).find((part) => part.length > 0)?.at(-1);
	const words = terms(rest).map(showing);
	if (known.length === 0 && !main) return {
		known: moods,
		moods: [],
		words
	};
	return {
		known,
		moods,
		words,
		...main ? { main: showing(main) } : {}
	};
}
function searchPhotos(search) {
	const { size, method, industry, find } = search;
	const wanted = industry && matchIndustry(industry);
	const trade = search.trade ?? (industry ? tradeOf(industry) : void 0);
	const about = terms(search.about ?? "");
	const { known, moods, words, main } = wantsOf(find ?? "");
	const wants = [
		...known,
		...moods,
		...words
	];
	const named = wants.length > 0 ? tradeOf(find) : void 0;
	const pool = PHOTOS.filter((photo) => (!size || photo.size === size) && (!method || photo.method === method) && (!search.only || search.only(photo))).map((photo) => {
		const looks = {
			alt: photo.alt,
			words: stems(photo.alt)
		};
		const own = !wanted || photo.industry === wanted;
		return {
			photo,
			own,
			likely: (own ? 5 : 0) + (trade ? suits(trade, photo.alt) * 10 : 0) + (named ? suits(named, photo.alt) * 10 : 0) + about.filter((term) => looks.words.includes(term)).length - (/californ|palm trees?/i.test(photo.alt) ? 120 : 0),
			met: wants.map((want) => want(looks)),
			isOfIt: main !== void 0 && main(looks) > 0,
			named: named ? suits(named, photo.alt) : 0
		};
	});
	const list = (items, score) => {
		const seen = /* @__PURE__ */ new Set();
		return items.map((item) => ({
			photo: item.photo,
			rank: score(item)
		})).sort((a, b) => b.rank - a.rank).map((item) => item.photo).filter(({ url }) => !seen.has(url) && seen.add(url));
	};
	if (wants.length === 0) {
		const fits = ({ photo }) => trade ? suits(trade, photo.alt) : 0;
		const kin = pool.filter((item) => fits(item) > 0);
		return {
			photos: list(kin.length > 0 || search.trade ? kin : pool.filter((item) => item.own), (item) => fits(item) * 100 + item.likely),
			fit: "all"
		};
	}
	const total = ({ met }) => met.reduce((sum, one) => sum + one, 0);
	const full = pool.filter(({ met }) => met.every((one) => one > 0));
	if (full.length > 0) return {
		photos: list(full, (item) => total(item) * 100 + item.likely),
		fit: "all"
	};
	const count = ({ met }) => met.filter((one) => one > 0).length;
	const subject = pool.filter(({ met }) => met.slice(0, known.length).some((one) => one > 0));
	const kin = pool.filter((item) => item.named === 2);
	if (subject.length === 0 && kin.length > 0) return {
		photos: list(kin, (item) => total(item) * 10 + item.likely),
		fit: "trade"
	};
	const ofIt = pool.filter(({ isOfIt }) => isOfIt);
	const most = Math.max(0, ...ofIt.map(count));
	return {
		photos: list(subject.length > 0 ? subject : ofIt.filter((item) => count(item) === most), (item) => total(item) * 100 + item.likely),
		fit: "some"
	};
}
function elsewhere(search) {
	return sizesFor(search.method).filter((size) => size !== search.size).map((size) => ({
		size,
		...searchPhotos({
			...search,
			size
		})
	})).filter(({ fit, photos }) => fit === "all" && photos.length > 0).map(({ size, photos }) => `At ${size} there ${photos.length === 1 ? "is" : "are"} ${photos.length}.`);
}
function fitNote(find, fit) {
	if (fit === "all") return void 0;
	return `No starter photo ${fit === "some" ? "shows all of" : "shows"} "${find}". ${fit === "some" ? "These show part of it." : "These suit that kind of business."}`;
}
function industryOf(wanted) {
	const asked = terms(wanted);
	const [first, second] = INDUSTRIES.map((name) => {
		const own = stems(name);
		return {
			name,
			hits: asked.filter((word) => own.includes(word)).length
		};
	}).sort((a, b) => b.hits - a.hits);
	return first.hits > second.hits ? first.name : tradeOf(wanted)?.industry;
}
function matchIndustry(wanted) {
	const clear = industryOf(wanted);
	if (!clear) throw new BriefError(`--industry must be a kind of business, such as "roofing" or "dentist", or one of: ${INDUSTRIES.join(", ")}.`);
	return clear;
}

export { BACK_PHOTO, INDUSTRIES, PHOTOS, SECOND_PHOTO, TEMPLATE_PHOTO, elsewhere, fitNote, industryOf, isStarterPhoto, matchIndustry, samePhoto, searchPhotos, starterShot, starterTemplate, templatePhoto };
