// Cards drawn in Sendvo's own finished layouts: the ones its template gallery is made of and its
// designer uses for real businesses. This file only carries a brief's words, colors and pictures
// into them, and makes sure that nothing the brief says is lost on the way.

import { isPostalGuideElementId } from "./design-rules.mjs";
import { layout, lineWidthPx } from "./lettering.mjs";
import { phrasesFor } from "./phrases.mjs";
import { BriefError, sizesFor } from "./brief.mjs";
import { TEMPLATE_PHOTO } from "./photos.mjs";
import { cover, looks, replySide, typePlans } from "./layouts.mjs";
import { contrast, editions, fitOf, palette, stocks } from "./layout-parts.mjs";
import { aimPhoto, editionPalette } from "./draft-edits.mjs";
import { LITTLE, breaks } from "./lines.mjs";
import { letteringOf, lineWidth, linesOf } from "./metrics.mjs";
import { shortenOutlines } from "./outlines.mjs";
import { fillPoster } from "./poster.mjs";
import { fillWithMain } from "./recolor.mjs";
import { hostOf, typedPage } from "./web.mjs";
import { markReply, replyOf } from "./reply.mjs";
import { says } from "./says.mjs";
import { SPECIAL_NAMES, isSpecial, special, specialCover } from "./special.mjs";
import { showsBoth } from "./starts.mjs";

const EDITIONS = Object.keys(editions);
const isEdition = (name) => Object.hasOwn(editions, name);
const LAYOUTS = [...EDITIONS, ...SPECIAL_NAMES];
const isLayout = (name) => isEdition(name) || isSpecial(name);
const shapeOf = (name, pictured) => pictured ? FRONTS[name] ?? looks[name].picture : typePlans[name];
const FRONTS = {
	sleeve: "disc",
	corner: "sweep"
};
const CUTS = {
	bow: "cut with a bowed edge",
	dome: "in an arch",
	disc: "in a big circle",
	sweep: "cut with one sweeping curve",
	wave: "cut with a wave",
	scallops: "with a scalloped edge",
	torn: "with a torn-paper edge",
	slant: "cut on a slant",
	chevron: "cut to a point",
	fade: "filling the card and fading into the color",
	ticket: "on a ticket stub",
	print: "as printed snapshots",
	tiles: "in tiles",
	plaque: "behind a framed plaque"
};
const PLANS = {
	ticket: "a ticket",
	poster: "a poster",
	framed: "a framed notice",
	split: "two panels",
	sun: "a big round shape"
};
const looksLike = (name, pictured) => pictured ? `the photo ${CUTS[shapeOf(name, true)] ?? "large"}` : `type alone, set as ${PLANS[typePlans[name]] ?? "a poster"}`;
const PAIRED = new Set([
	"souvenir",
	"ledger",
	"journal"
]);
const WITH_ONE = {
	souvenir: "frame",
	ledger: "stub",
	journal: "margin"
};
const needsTwo = (name) => `The "${name}" layout needs a second photo in back.photo. For one photo, "${WITH_ONE[name]}" looks the most like it.`;
const needsWide = (name, size, pictured) => name === "journal" && pictured && !size.endsWith("x11");
const EVERY = [
	"layout",
	"headline",
	"subhead",
	"cta",
	"reply",
	"photo",
	"moreColor"
];
function printsOf(name) {
	if (isEdition(name)) return [
		...EVERY,
		"offer",
		"items",
		"event"
	];
	const { needs } = special(name);
	if (name === "coupons" || needs === "offer") return [...EVERY, needs];
	if (name === "before-after") return [
		...EVERY.filter((key) => key !== "photo"),
		needs,
		"offer"
	];
	return [
		...EVERY,
		needs,
		"offer",
		...name === "stats" ? ["source"] : []
	];
}
const unheld = (front, name) => Object.entries(front).flatMap(([key, value]) => value == null || printsOf(name).includes(key) ? [] : [key]);
function refuse(brief, name) {
	const { front, back, style } = brief;
	const [extra] = unheld(front, name);
	if (extra) {
		const other = SPECIAL_NAMES.find((each) => special(each).needs === extra);
		throw new BriefError(`The "${name}" layout has no place for front.${extra}. Take it out${other ? `, or use the "${other}" layout, which is made for it` : ""}.`);
	}
	if (isSpecial(name)) {
		const { needs, holds } = special(name);
		const given = front[needs];
		if (!given) throw new BriefError(`The "${name}" layout needs front.${needs}.`);
		if (holds && Array.isArray(given)) {
			const [fewest, most] = holds;
			if (given.length < fewest || given.length > most) throw new BriefError(`The "${name}" layout holds ${fewest === most ? fewest : `${fewest} to ${most}`} of front.${needs}, not ${given.length}.`);
		}
	}
	if (style && isEdition(name)) throw new BriefError(`The "${name}" layout has its own type, so style does nothing. Take it out, or choose another layout.`);
	if (style && !isEdition(style)) throw new BriefError(`style must be one of: ${EDITIONS.join(", ")}.`);
	if (needsWide(name, brief.size, Boolean(front.photo))) throw new BriefError(`The "${name}" layout needs a 6x11 or 5.5x11 card for its two photos. Choose another layout, use a larger card, or leave the photos out.`);
	if (front.offer && back.offer && JSON.stringify(front.offer) !== JSON.stringify(back.offer)) throw new BriefError(`The "${name}" layout prints one offer on both sides. Leave back.offer out.`);
}
const joined = (parts, by) => parts.filter(Boolean).join(by);
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const sentence = (text) => text && (/[.!?…:"”]$/.test(text) ? text : `${text}.`);
const EASY = .75;
const TIGHT = .6;
const EDGE = 10.5;
const HEADER = 56;
function largest(options, id, drawSide) {
	let best = {
		side: [],
		fit: 0,
		worth: -1
	};
	for (const option of options) {
		const { drawn: side, fit } = fitOf(() => drawSide(option));
		const type = side.find((item) => item.id === id);
		const size = type ? type.box.h / option.split("\n").length : 0;
		const isChoppy = option.split("\n").some((line) => LITTLE.test(line));
		const worth = size * Math.min(1, fit / EASY) ** 2 * (isChoppy ? .8 : 1);
		if (worth > best.worth) best = {
			side,
			fit,
			worth
		};
	}
	return best;
}
const PALETTES = stocks;
const inksOf = (name) => palette(name);
const channels = (hex) => [
	1,
	3,
	5
].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
const mix = (from, to, share) => {
	const end = channels(to);
	return `#${channels(from).map((value, i) => Math.round(value + (end[i] - value) * share)).map((value) => value.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
};
const lightness = (hex) => 1.05 / contrast(hex, "#FFFFFF") - .05;
function isYellow(hex) {
	const [red, green, blue] = channels(hex);
	return blue < Math.max(red, green) * .6 && green > red * .78 && red > green * .7;
}
function inksFor({ business, colors, palette: named = "harbor" }) {
	if (!PALETTES.includes(named)) throw new BriefError(`palette must be one of: ${PALETTES.join(", ")}.`);
	if (!colors) return { palette: palette(named) };
	const { primary, accent, dark, light } = colors;
	const brandColors = [
		primary,
		accent,
		dark
	].filter(Boolean);
	const { inks, lead } = editionPalette({ palette: { accent: primary } }, {
		brandColors,
		logoId: business.logo ? "logo" : void 0
	});
	const palette$1 = { ...inks };
	if (dark && contrast(dark, palette$1.paper) >= 7) palette$1.ink = dark;
	if (lead === "stone" && isYellow(palette$1.stone) && isYellow(palette$1.volt)) {
		if (isYellow(palette$1.ink)) palette$1.ink = mix(palette$1.ink, "#111111", .75);
		palette$1.volt = palette$1.ink;
		if (lightness(palette$1.stone) > .6) palette$1.ash = mix(palette$1.stone, "#FFFFFF", .55);
	}
	if (light && !business.logo && contrast(light, palette$1.ink) >= 10) palette$1.paper = light;
	return {
		palette: palette$1,
		lead
	};
}
const licenseOf = ({ license }, say) => license && /^(?!.*(?:lic|nmls|dre))[a-z]{0,6}[-#. ]?\d[\w-]*$/i.test(license) ? say.license(license) : license;
const terms = (offer, say) => offer && joined([
	offer.expires && `${say.expires(offer.expires)}.`,
	offer.code && `${say.code(offer.code)}.`,
	sentence(offer.terms)
], " ");
const heldOffer = ({ front, back }) => front.offer ? void 0 : back.offer;
const softly = (text) => text.replace(/\b(?:OFF|FREE|SAVE|HALF)\b/g, (word) => word.toLowerCase());
const OPENS = /^(?:An?|All|Any|Breakfast|Brunch|Dinner|Each|Every|First|Full|Lunch|New|Next|One|The|Your)(?= [a-z])/;
const after = (value, label = "") => joined([value, value ? label.replace(OPENS, (word) => word.toLowerCase()) : label], " ");
const onItsOwn = (offer, badge, about) => {
	const isOff = /\boff$/i.test(offer) && /^(?:an?|any|your|the|all|every|each)\b/i.test(about);
	if (!isOff && !JOINS.test(about.toLowerCase())) return about;
	return badge ? softly(after(badge, about)) : isOff ? `on ${about}` : about;
};
const withOff = (offer) => {
	const [, rest] = /^off(?:$|[\s,.:]+)(.*)$/i.exec(offer?.label ?? "") ?? [];
	return rest === void 0 || !/[\d%]$/.test(offer?.value ?? "") ? offer : {
		...offer,
		value: `${offer.value} off`,
		label: rest || void 0
	};
};
const namesAmount = (headline, { value = "", label = "" }) => says(headline, value) && (/\d/.test(value) || says(headline, label));
const JOINS = /^(?:with|when|if|for|on|after|before|at|and|over|under|up to|per|from|in|through|until|to)\b/;
const followed = (first, next = "") => JOINS.test(next) ? `${first} ${next}` : joined([first, capital(next)], ". ");
const inWords = (offer, say) => joined([sentence(followed(capital(softly(after(offer.value, offer.label))), offer.detail)), terms(offer, say)], " ");
const conditionsOf = (offer, say) => [
	withOff(offer).label,
	offer.detail,
	...(terms(offer, say) ?? "").split(/(?<=\.) /)
].filter((each) => Boolean(each));
function messageOf(brief, name, inks, shown) {
	const { business, front, back, size } = brief;
	const say = phrasesFor(brief);
	const own = isSpecial(name) ? special(name) : void 0;
	const offer = withOff(front.offer ?? back.offer);
	const isHeld = Boolean(heldOffer(brief));
	const named = own || isHeld ? "" : joined([offer?.value, offer?.label], " ");
	const headline = front.headline ?? named;
	if (!headline && ![
		"big-offer",
		"letter",
		"review"
	].includes(name)) throw new BriefError(`The "${name}" layout needs front.headline.`);
	if (!headline && !back.headline && name !== "big-offer") throw new BriefError(`The "${name}" layout needs front.headline or back.headline.`);
	if (name === "big-offer" && front.offer?.value && says(headline, front.offer.value)) throw new BriefError(`The "big-offer" layout already prints "${front.offer.value}" as large as it goes. Say something else in front.headline, or leave it out.`);
	const value = offer?.value && !namesAmount(headline, offer) ? offer.value : "";
	const about = offer?.label && !says(headline, offer.label) ? offer.label : "";
	const detail = about ? followed(capital(onItsOwn(offer?.value ?? "", value, about)), offer?.detail) : joined([offer?.detail ? sentence(front.subhead) : front.subhead, offer?.detail], " ");
	const spoken = about ? followed(capital(joined([value, about], " ")), offer?.detail) : joined([sentence(value), detail], " ");
	const { weekday, month, day, time, place } = front.event ?? {};
	const date = joined([weekday, joined([month, day], " ")], ", ");
	const { way, goal, ask } = replyOf(brief);
	const isOnBack = Boolean(place && says(business.address ?? "", place));
	const where = way === "visit" && isOnBack ? void 0 : place;
	const reply = back.headline ?? (headline || joined([offer?.value, offer?.label], " "));
	const isListed = own?.needs === "items";
	const items = isListed ? back.items ?? front.items ?? [] : [...new Set([...back.items ?? [], ...front.items ?? []])];
	const points = items.slice(0, 3);
	const spare = isListed && !back.items ? [] : items.slice(3);
	const body = back.body ?? "";
	const small = terms(offer, say) ?? "";
	const license = licenseOf(business, say);
	const noteWith = (more) => joined([
		joined([body, about && front.subhead && !isHeld ? sentence(front.subhead) : ""], " "),
		more,
		back.review && `“${back.review.quote.replace(/^["“]|["”]$/g, "")}” ${back.review.by}`,
		back.signature,
		business.hours && say.times.test(business.hours) ? say.open(business.hours) : business.hours,
		way === "call" ? void 0 : business.phone && say.call(business.phone),
		business.address ? license : void 0,
		back.disclosure
	], "\n");
	const note = noteWith(spare.join(" · "));
	const page = typedPage(back.qr, business.website);
	const beside = [
		back.qr?.label,
		page,
		business.website,
		say.scan
	].find((words) => words && !(way === "online" && [goal, business.website].includes(words)));
	const site = back.qr || way !== "online" && business.website ? {
		label: beside,
		url: back.qr?.url
	} : void 0;
	const message = {
		brand: business.name,
		layout: isEdition(name) ? name : brief.style ?? special(name).like,
		stock: inks.palette,
		title: headline,
		detail: detail ?? "",
		offer: value || void 0,
		terms: small || void 0,
		day: date || void 0,
		hours: time,
		where,
		coupon: /\b(?:bring|mention|show|present)\b[^.]{0,40}\b(?:card|postcard|mailer|flyer)\b/i.test(joined([
			body,
			small,
			back.disclosure
		], " ")),
		points,
		action: front.cta ?? ask,
		reply,
		note,
		phone: shown.goal,
		license: business.address ? void 0 : license,
		sender: {
			address: shown.address,
			lead: inks.lead,
			online: way === "call" ? void 0 : true,
			site,
			logo: business.logo ? {
				url: LOGO,
				alt: `${business.name} logo`
			} : void 0
		}
	};
	if (size === "4x6" && (message.day?.length ?? 0) > 10) {
		message.where = joined([joined([message.day, message.hours], " · "), message.where], "\n");
		message.day = void 0;
		message.hours = void 0;
	}
	return {
		message,
		opening: {
			...message,
			...isHeld ? {
				offer: void 0,
				terms: void 0,
				detail: front.subhead ?? ""
			} : {}
		},
		spoken,
		facts: [
			...business.logo ? [] : [business.name],
			headline,
			...isHeld ? [front.subhead] : [],
			...about ? [about, offer?.detail] : [detail],
			...value ? value.split(" ") : [],
			...small.split(/(?<=\.) /),
			weekday,
			month,
			day,
			time,
			where,
			goal,
			business.phone,
			business.address ?? license,
			site?.label,
			back.headline,
			...points,
			...spare,
			...noteWith("").split("\n"),
			...own ? own.says(front, say) : []
		].filter((fact) => Boolean(fact)),
		whole: spare.length > 0 ? {
			points: [...points, ...spare],
			note: noteWith("")
		} : void 0
	};
}
const [FRONT, AFTER, BACK, LOGO] = [
	"asset:front",
	"asset:after",
	"asset:back",
	"asset:logo"
];
function sourcesOf(brief, name) {
	const { photo, photos } = brief.front;
	const second = brief.back.photo;
	if (photos) {
		const [front, after] = photos.map((each) => ({ photo: each }));
		return {
			front,
			after,
			back: second ? { photo: second } : second === false || after.photo.elementId ? void 0 : after
		};
	}
	if (!photo) {
		if (second) throw new BriefError("back.photo needs a front.photo to go with.");
		return {};
	}
	const library = photo.library;
	const front = {
		photo,
		shot: library
	};
	const paired = isEdition(name) && PAIRED.has(name);
	if (library) {
		if (paired && !showsBoth(library)) throw new BriefError(`The "${name}" layout shows two photos on the front, and "${library.templateId}" brings one there. For one photo, "${WITH_ONE[name]}" looks the most like it. For templates with two, run photos --pairs.`);
		const back = {
			photo: { alt: library.back.libraryAlt },
			shot: library.back
		};
		if (second === false) return paired ? {
			front,
			after: back
		} : { front };
		if (second) return {
			front,
			after: { photo: second },
			back: { photo: second }
		};
		return {
			front,
			after: back,
			back
		};
	}
	if (second === false) {
		if (paired) throw new BriefError(needsTwo(name));
		return { front };
	}
	if (second) return {
		front,
		after: { photo: second },
		back: { photo: second }
	};
	if (paired) throw new BriefError(needsTwo(name));
	return photo.elementId ? { front } : {
		front,
		back: front
	};
}
const pictureOf = (url, { photo, shot }) => ({
	url,
	alt: photo.alt ?? shot?.libraryAlt ?? "",
	focalX: photo.focalX ?? shot?.x,
	focalY: photo.focalY ?? shot?.y
});
function besideNumber(asks, phone) {
	const number = lineWidthPx(phone, 14, "sans", 600, -.026);
	return asks.find((ask) => lineWidthPx(ask, 11, "sans", 500, 0) + number <= 250) ?? "";
}
const wordsOn = (elements) => elements.map((item) => item.kind === "text" ? item.text : "").join("\n");
const SMALLEST_GOAL = 10;
const TWO_LINES = 40;
function draw(brief, name) {
	const { way, goal } = replyOf(brief);
	const { address } = brief.business;
	const card = drawAround(brief, name, {
		goal,
		address
	});
	if (card.fit >= .6) return card;
	const isLong = brief.size === "4x6" && (address?.length ?? 0) > TWO_LINES;
	const start = isLong ? address?.slice(0, TWO_LINES).replace(/\s+\S*$/, "") : address;
	for (const share of [
		1,
		.85,
		.75,
		.65,
		.55
	]) {
		if (share === 1 ? !isLong : way === "call") continue;
		const shorter = drawAround(brief, name, {
			goal: share === 1 ? goal : "0".repeat(Math.ceil(goal.length * share)),
			address: start
		});
		if (shorter.fit >= .6) return shorter;
	}
	return card;
}
function drawAround(brief, name, shown) {
	refuse(brief, name);
	const say = phrasesFor(brief);
	const inks = inksFor(brief);
	const { message, opening, spoken, facts, whole } = messageOf(brief, name, inks, shown);
	const sources = sourcesOf(brief, name);
	const lead = sources.front && pictureOf(FRONT, sources.front);
	const after = sources.after && pictureOf(AFTER, sources.after);
	const other = sources.back && pictureOf(BACK, sources.back);
	const size = brief.size;
	const photos = lead && {
		postcard: lead,
		letter: after ?? lead
	};
	const open = (words) => largest(breaks(message.title, 4), "f-title", (title) => {
		const said = {
			...words,
			title,
			photos
		};
		return isSpecial(name) ? specialCover(name, said, brief.front, size, say) : cover(said, size);
	});
	let top = open(opening);
	let isSpoken = false;
	const aloud = message.offer?.includes(" ") && {
		offer: void 0,
		detail: spoken
	};
	if (top.fit < .6 && aloud && opening.offer) {
		const said = open({
			...opening,
			...aloud
		});
		if (said.fit > top.fit) [top, isSpoken] = [said, true];
	}
	const said = wordsOn(top.side);
	const nearby = `${message.note}\n${message.reply}`;
	const once = (text = "") => text.split("\n").filter((line) => !line || !(says(said, line) && says(nearby, line))).join("\n");
	const answered = replyOf(brief);
	const { goal, short } = answered;
	let reverse = {
		...message,
		detail: once(message.detail),
		where: once(message.where) || void 0,
		terms: once(message.terms) || void 0,
		...size === "4x6" && { action: besideNumber([message.action, short], message.phone) },
		photos: other && {
			postcard: other,
			letter: other
		}
	};
	const answer = (headline, said = reverse) => largest(breaks(headline, 3), "r-title", (reply) => replySide({
		...said,
		reply
	}, size, brief.deliveryMethod));
	let under = answer(message.reply);
	const listed = whole && answer(message.reply, {
		...reverse,
		...whole
	});
	if (listed && listed.fit >= Math.min(under.fit, EASY)) [under, reverse] = [listed, {
		...reverse,
		...whole
	}];
	if (under.fit < .6 && aloud) {
		const said = answer(message.reply, {
			...reverse,
			...aloud
		});
		if (said.fit > under.fit) under = said;
	}
	const { cta } = brief.front;
	if (under.fit < .6 && !brief.back.headline && cta) {
		const shorter = answer(cta, {
			...reverse,
			action: short
		});
		if (shorter.fit > under.fit) under = shorter;
	}
	const held = heldOffer(brief);
	const noteWith = (deal) => {
		const [body, ...rest] = reverse.note.split("\n");
		return joined([
			body,
			inWords(deal, say),
			...rest
		], "\n");
	};
	if (held && [
		...held.value?.split(" ") ?? [],
		held.label,
		held.detail,
		...(terms(held, say) ?? "").split(". ")
	].some((words) => words && !says(wordsOn([...top.side, ...under.side]), words))) under = answer(message.reply, {
		...reverse,
		detail: "",
		terms: void 0,
		note: noteWith(held)
	});
	const { offer } = brief.front;
	const isPartial = ({ side }) => {
		const words = wordsOn(side);
		return offer?.value && says(words, offer.value) && !conditionsOf(offer, say).every((each) => says(words, each));
	};
	if (offer && isPartial(under)) {
		const bare = {
			...reverse,
			offer: void 0,
			detail: "",
			terms: void 0
		};
		const note = noteWith(offer);
		const ways = [
			{
				...reverse,
				note
			},
			{
				...bare,
				note
			},
			bare
		].map((words) => answer(message.reply, words));
		if (!brief.back.headline && cta) ways.push(answer(cta, {
			...bare,
			action: short
		}));
		const enough = Math.min(under.fit, EASY);
		under = ways.find((each) => each.fit >= enough && !isPartial(each)) ?? under;
	}
	for (const item of [...top.side, ...under.side]) if (item.kind === "text") item.text = item.text?.replaceAll(shown.goal, () => goal);
	let fit = Math.min(top.fit, under.fit);
	let [seen, sharp] = [1, Infinity];
	const place = (side) => side.map((item, i) => {
		if (item.kind !== "image") return item;
		if (item.url === LOGO) return sourced(item, { photo: brief.business.logo });
		const source = {
			[FRONT]: sources.front,
			[AFTER]: sources.after
		}[item.url] ?? sources.back;
		const { photo, shot } = source;
		const subject = {
			x: photo.focalX ?? shot?.x ?? .5,
			y: photo.focalY ?? shot?.y ?? .5
		};
		const aimed = aimPhoto(item, side.slice(i + 1), subject, shot);
		if (item.id === "f-photo") seen = aimed.seen;
		if (shot) {
			const { box, cropZoom = 1 } = aimed.photo;
			sharp = Math.min(sharp, 84 * shot.width / (box.w * cropZoom), 84 * shot.height / (box.h * cropZoom));
		}
		return sourced(aimed.photo, source);
	});
	const [front, back] = JSON.parse(JSON.stringify([top.side, under.side])).map((side) => place(side.filter(({ id }) => !isPostalGuideElementId(id))));
	yieldNames([...front, ...back]);
	const ids = [...front, ...back].map(({ id }) => id);
	const twice = ids.find((id, i) => ids.indexOf(id) !== i);
	if (twice) throw new BriefError(`The card uses "${twice}" more than once. Use each picture's elementId only once.`);
	const design = {
		schemaVersion: 2,
		size,
		deliveryMethod: brief.deliveryMethod,
		mode: "guided",
		treatment: null,
		front: { elements: front },
		back: { elements: back },
		paletteOverride: inks.palette
	};
	if (brief.front.moreColor) fillWithMain(design, inks.lead ?? "volt");
	if (brief.deliveryMethod === "targeted") {
		darkenReturnAddress(design);
		if (size === "4x6") settleName(design);
	}
	const { address } = brief.business;
	if (address && address !== shown.address && !fitAddress(design, address)) fit = 0;
	const printed = wordsOn([...front, ...back]);
	markReply(design, answered, cta);
	if (name === "broadside") {
		const isOnPhoto = top.side.some(({ id }) => id === TEMPLATE_PHOTO);
		fillPoster(design, opening.title, isOnPhoto);
	}
	settleLines(design);
	shortenOutlines(design);
	const isTiny = [...front, ...back].some((item) => item.kind === "text" && item.text === goal && (item.sizePx ?? 0) < SMALLEST_GOAL);
	if (shown.goal !== goal && isTiny) fit = 0;
	const lost = [...new Set(facts)].filter((fact) => !says(printed, fact));
	if (brief.back.qr && !back.some((item) => item.kind === "qr")) lost.push("the QR code");
	const tightest = top.fit < under.fit ? "front" : "back";
	return {
		name,
		design,
		fit,
		tightest,
		seen,
		sharp,
		lost,
		isSpoken
	};
}
function fitAddress(design, address) {
	const find = (id) => design.back.elements.find((item) => item.id === id);
	const [name, place] = [find("r-brand"), find("r-address")];
	if (name?.kind !== "text" || place?.kind !== "text" || !place.lineHeight) return false;
	if (place.box.y > 2 * HEADER) return false;
	const middle = (name.box.y + place.box.y + place.box.h) / 2;
	place.text = address;
	place.box = {
		...place.box,
		x: name.box.x,
		w: name.box.w
	};
	for (const sizePx of [
		11,
		10.5,
		10,
		9.5
	]) {
		place.sizePx = sizePx;
		const node = layout(design, "back", design.size).nodes.find(({ id }) => id === place.id);
		if (node?.kind !== "text") return false;
		const lines = linesOf(node, letteringOf(node))?.length ?? Infinity;
		place.box.h = Math.ceil(lines * sizePx * place.lineHeight);
		const total = name.box.h + 3 + place.box.h;
		if (total > HEADER) continue;
		name.box.y = Math.max(EDGE, middle - total / 2);
		place.box.y = name.box.y + name.box.h + 3;
		return true;
	}
	return false;
}
function settleName({ back }) {
	const find = (...ids) => {
		const item = back.elements.find(({ id }) => ids.includes(id));
		if (item?.kind !== "text" || !item.sizePx || !item.lineHeight) return void 0;
		return {
			item,
			sizePx: item.sizePx,
			rows: Math.round(item.box.h / (item.sizePx * item.lineHeight))
		};
	};
	const [name, place] = [find("r-brand"), find("r-address", "r-license")];
	if (!name || name.item.box.y >= EDGE || name.rows < 2 && (place?.rows ?? 0) < 3) return;
	const { item, sizePx } = name;
	const { box } = item;
	const [top, bottom] = [box.y, place ? place.item.box.y + place.item.box.h : box.y + box.h];
	const tracking = [
		.115,
		.08,
		.05
	].find((spacing) => lineWidth(item.text ?? "", {
		font: "sans",
		weight: 600,
		tracking: spacing,
		sizePx
	}) <= box.w);
	if (name.rows < 2 || tracking === void 0) {
		if (name.rows > 1) {
			item.lineHeight = 1;
			box.h = Math.ceil(sizePx * name.rows);
		}
		if (place) {
			place.item.lineHeight = 1.1;
			place.item.box.h = Math.ceil(place.sizePx * 1.1 * place.rows);
		}
	} else {
		item.letterSpacingEm = tracking;
		box.h /= name.rows;
	}
	const total = box.h + (place ? 3 + place.item.box.h : 0);
	box.y = Math.max(EDGE - 1, top + (bottom - top - total) / 2);
	if (place) place.item.box.y = box.y + box.h + 3;
}
function darkenReturnAddress(design) {
	const palette = design.paletteOverride;
	const [stone, ink] = [palette.stone, palette.ink];
	if (contrast(stone, palette.paper) >= 4.5) return;
	for (const item of [...design.front.elements, ...design.back.elements]) {
		if (item.kind !== "text" && item.kind !== "shape") continue;
		if (item.colorRole === "stone") {
			delete item.colorRole;
			item.color = stone;
		}
		if (item.kind === "shape" && item.fillRole === "stone") {
			delete item.fillRole;
			item.fillColor = stone;
		}
	}
	design.paletteOverride = {
		...palette,
		stone: ink
	};
}
const CUT = /(^|\s)\p{L}-$/u;
const UNBROKEN = /-(web|phone)$/;
const SMALLEST = 9.4;
const HOUR = "\\d{1,2}(?::\\d\\d)? ?[ap]\\.?m\\b\\.?";
const TOGETHER = new RegExp([
	`\\b(?:\\d{1,2}(?::\\d\\d)? ?(?:to|-|–) ?)?${HOUR}(?: ?(?:to|until|-|–) ?${HOUR})?`,
	"\\b(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\\.? \\d{1,2}\\b",
	"\\b(?:suite|ste\\.?|unit|apt\\.?) [\\w-]+",
	"\\b[a-z]{2} \\d{5}\\b"
].join("|"), "gi");
function raggedness(paragraph, lines) {
	const cuts = lines.filter((line) => CUT.test(line)).length;
	const isWhole = (phrase) => lines.some((line) => line.toLowerCase().includes(phrase.toLowerCase()));
	const splits = [...paragraph.matchAll(TOGETHER)].filter(([phrase]) => !isWhole(phrase)).length;
	const isAlone = lines.length > 1 && !lines.at(-1).trim().includes(" ");
	return cuts * 9 + splits * 3 + (isAlone ? 1 : 0);
}
const TUCKED = 1.025;
function evenly(paragraph, linesFor) {
	if (paragraph.includes("{{")) return paragraph;
	let best = paragraph;
	const most = linesFor(paragraph).length;
	const worst = (text, lines) => Math.max(raggedness(paragraph, lines), raggedness(paragraph, linesFor(text, TUCKED)));
	for (let least = worst(best, linesFor(best)); most > 1 && least > 0;) {
		const tries = [...best.matchAll(/ /g)].reverse().map(({ index }) => {
			const text = `${best.slice(0, index)}\n${best.slice(index + 1)}`;
			const broken = linesFor(text);
			return {
				text,
				score: broken.length === 0 || broken.length > most ? Infinity : worst(text, broken)
			};
		});
		const score = Math.min(...tries.map((made) => made.score));
		if (score >= least) break;
		[best, least] = [tries.find((made) => made.score === score).text, score];
	}
	return best;
}
function sizeForWords(node, how, isOneLine) {
	const isOver = (sizePx) => {
		const lines = linesOf(node, {
			...how,
			sizePx
		});
		const line = sizePx * node.typography.lineHeight;
		return !lines || !isOneLine && lines.length * line > node.box.h + line / 3;
	};
	if (!isOver(how.sizePx)) return how.sizePx;
	let size = how.sizePx;
	while (size > SMALLEST && isOver(size)) size *= .98;
	return Math.max(SMALLEST, Math.floor(size * 10) / 10);
}
function settleLines(design) {
	for (const side of ["front", "back"]) {
		const items = new Map(design[side].elements.map((item) => [item.id, item]));
		for (const node of layout(design, side, design.size).nodes) {
			const item = items.get(node.id);
			const how = node.kind === "text" ? letteringOf(node) : void 0;
			if (!how || node.kind !== "text" || item?.kind !== "text" || !item.text) continue;
			const isOneLine = UNBROKEN.test(item.id) && !item.text.includes("\n");
			const size = sizeForWords(node, how, isOneLine);
			if (size < how.sizePx) item.sizePx = how.sizePx = size;
			const linesFor = (text, slack = 1) => linesOf({
				...node,
				text,
				box: {
					...node.box,
					w: node.box.w * slack
				}
			}, how) ?? [];
			if (isOneLine && linesFor(item.text).length > 1) {
				const width = lineWidth(item.text, how);
				item.sizePx = Math.max(SMALLEST, Math.floor(how.sizePx * node.box.w * 10 / width) / 10);
				item.box.y += (how.sizePx - item.sizePx) * (item.lineHeight ?? 1) / 2;
				continue;
			}
			item.text = item.text.split("\n").map((paragraph) => evenly(paragraph, linesFor)).join("\n");
		}
	}
}
function sourced(item, { photo, shot }) {
	const { url: _, ...rest } = item;
	return {
		...rest,
		...photo.elementId ? { id: photo.elementId } : {},
		...photo.alt !== void 0 ? { alt: photo.alt } : {},
		...shot ? { url: shot.url } : {},
		...photo.uploadId ? { uploadId: photo.uploadId } : {},
		...photo.uploadId || shot ? {} : { onDraft: true }
	};
}
function yieldNames(elements) {
	const isUpload = (element) => "uploadId" in element;
	const names = new Set(elements.filter((element) => !isUpload(element)).map(({ id }) => id));
	for (const element of elements.filter(isUpload)) {
		while (names.has(element.id)) element.id += "-new";
		names.add(element.id);
	}
}
function movedNote({ front }) {
	const { headline = "", subhead, offer } = front;
	if (!subhead || !offer?.label || says(headline, offer.label)) return void 0;
	return `front.subhead prints on the back, because the offer's label takes its line on the front. To keep it on the front, say it in front.headline or take the label out.`;
}
const fits = ({ fit, lost }) => fit >= .6 && lost.length === 0;
function attempt(brief, name) {
	try {
		return draw(brief, name);
	} catch (error) {
		if (error instanceof BriefError) return void 0;
		throw error;
	}
}
const KEPT = {
	"back.disclosure": "if the required wording allows",
	"back.offer.terms": "without dropping a condition",
	"front.offer.terms": "without dropping a condition",
	"front.offer.detail": "without dropping a condition",
	"front.offer.label": "without changing what it's for"
};
const SPARE = [
	"back.signature",
	"back.review",
	"back.items",
	"front.items",
	"back.disclosure",
	"back.offer.terms",
	"front.offer.terms",
	"front.offer.detail",
	"front.subhead",
	"back.body",
	"back.qr.label",
	"back.qr",
	"business.hours",
	"business.address",
	"back.headline",
	"back.photo",
	"front.photo",
	"front.offer.label",
	"back.offer",
	"front.offer",
	"front.cta",
	"front.headline"
];
const read = (from, path) => path.reduce((value, name) => value?.[name], from);
const put = (from, [name, ...rest], value) => ({
	...from,
	[name]: rest.length > 0 ? put(from[name], rest, value) : value
});
function most(count, passes) {
	let [low, high] = [0, count];
	while (high - low > 1) {
		const middle = low + high >> 1;
		if (passes(middle)) low = middle;
		else high = middle;
	}
	return low;
}
function cutsFor(brief, name) {
	const holdsWith = (path, value) => {
		const card = attempt(put(brief, path.split("."), value), name);
		return card !== void 0 && fits(card);
	};
	const { phone = "", name: owner } = brief.business;
	const dialed = phone.replace(/^\+?1[\s.-]*(?=\(?\d{3})/, "");
	const { way, goal } = replyOf(brief);
	const isCall = way === "call";
	if (isCall && dialed !== phone && holdsWith("business.phone", dialed)) return [`write business.phone as ${dialed}, which reaches the same line`];
	if (way === "online" && brief.back.qr && goal.includes("/")) {
		const site = `${hostOf(goal)}/`;
		const typed = (n) => site.padEnd(site.length + n, "0");
		const room = most(goal.length - site.length, (n) => holdsWith("back.qr.label", typed(n)));
		if (room > 0) return [`set back.qr.label to a shorter address that opens the same page, up to about ${typed(room).length} characters, such as ${site}${"go".slice(0, room)}`];
	}
	const canCall = !isCall && phone && holdsWith("front.reply", "call");
	const cuts = SPARE.flatMap((path) => {
		if (!isCall && ["business.address", "front.cta"].includes(path)) return [];
		if (way === "online" && path === "back.qr") return [];
		const given = read(brief, path.split("."));
		if (given === void 0 || given === false) return [];
		const holds = (value) => holdsWith(path, value);
		if (Array.isArray(given)) {
			const count = most(given.length, (n) => holds(given.slice(0, n)));
			if (count > 0) return [`keep ${count} of the ${given.length} in ${path}`];
		}
		if (typeof given === "string") {
			const ends = [...given.matchAll(/\S(?=\s|$)/g)].map(({ index }) => index + 1);
			if (!holds(given.slice(0, ends[0]))) return [];
			const length = ends[most(ends.length, (n) => holds(given.slice(0, ends[n - 1]))) - 1] ?? 0;
			if (length >= 12) {
				const about = length > 60 ? Math.floor(length / 10) * 10 : length;
				const only = KEPT[path] ? `, ${KEPT[path]}` : "";
				return [`shorten ${path} from ${given.length} to about ${about} characters${only}`];
			}
		}
		return !KEPT[path] && holds(void 0) ? [`leave out ${path}`] : [];
	});
	const [, short] = /^(.{8,24}\S)\s/.exec(owner) ?? [];
	if (short && holdsWith("business.name", short)) cuts.push(`use the short form of business.name, up to about ${short.length} characters`);
	if (canCall) cuts.push("set front.reply to \"call\", because the phone number is shorter");
	return cuts;
}
const USUAL = {
	"front.headline": 45,
	"front.subhead": 80,
	"front.offer.detail": 60,
	"front.offer.terms": 90,
	"back.headline": 35,
	"back.body": 180
};
function trimsFor(brief, name) {
	const lengths = /* @__PURE__ */ new Map();
	let shorter = brief;
	for (let turn = 0; turn < 16; turn += 1) {
		const [path, text, over] = Object.entries(USUAL).map(([field, usual]) => {
			const line = read(shorter, field.split("."));
			const words = typeof line === "string" ? line : "";
			return [
				field,
				words,
				words.length / usual
			];
		}).reduce((a, b) => b[2] > a[2] ? b : a);
		if (over < .7) return [];
		const cut = text.slice(0, Math.ceil(text.length * .75)).replace(/\s+\S*$/, "");
		if (cut.length === text.length) return [];
		shorter = put(shorter, path.split("."), cut);
		lengths.set(path, [lengths.get(path)?.[0] ?? text.length, cut.length]);
		const card = attempt(shorter, name);
		if (!card || !fits(card)) continue;
		for (const [field, [from]] of [...lengths].slice(0, -1)) {
			const at = field.split(".");
			const restored = put(shorter, at, String(read(brief, at)).slice(0, from));
			const whole = attempt(restored, name);
			if (!whole || !fits(whole)) continue;
			shorter = restored;
			lengths.delete(field);
		}
		const each = [...lengths].map(([field, [from, to]]) => `${field} from ${from} to about ${to}`);
		const only = [...lengths.keys()].some((field) => KEPT[field]) ? ", with every condition" : "";
		return [`shorten ${listed(each, "and")} characters${only}`];
	}
	return [];
}
const listed = (names, by) => names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${by} ${names.at(-1)}`;
const orList = (names) => listed(names, "or");
const largerThan = ({ size, deliveryMethod: method }) => {
	const sizes = sizesFor(method);
	return sizes.slice(sizes.indexOf(size) + 1);
};
const wayOut = (brief, cuts, others) => {
	const larger = largerThan(brief);
	const ways = [
		...cuts.slice(0, 4),
		...others.length > 0 ? [`use a layout that holds it (${others.join(", ")})`] : [],
		...larger.length > 0 ? [`use a ${orList([...larger])} card`] : []
	];
	return ways.length > 1 ? `Do one of these: ${ways.join("; ")}` : capital(ways.join(""));
};
function whatFits(brief, names) {
	const near = names.map((name) => attempt(brief, name)).filter((card) => card !== void 0).sort((a, b) => a.lost.length - b.lost.length || b.fit - a.fit);
	if (near.length === 0 || fits(near[0])) return void 0;
	const best = near.slice(0, 4).map(({ name }) => cutsFor(brief, name)).reduce((a, b) => b.length > a.length ? b : a);
	const { lost, tightest } = near[0];
	const problem = lost.length > 0 ? `there is no room for ${quoted(lost)}` : `the ${tightest} is too full`;
	const all = best.length > 0 ? best : trimsFor(brief, near[0].name);
	if (all.length === 0) all.push("shorten two or more fields");
	return `No layout holds all of this at ${brief.size}: ${problem}. ${wayOut(brief, all, [])}.`;
}
const quoted = (facts) => facts.map((fact) => `"${fact}"`).join(" and ");
function refuseMisfit(brief, card) {
	const { name, lost, tightest } = card;
	if (fits(card)) return;
	const problem = lost.length > 0 ? `has no room for ${quoted(lost)}` : `can't fit everything on the ${tightest} in type people can read`;
	const cuts = cutsFor(brief, name);
	if (cuts.length === 0) cuts.push(...trimsFor(brief, name));
	if (cuts.length === 0) cuts.push(`shorten the words on the ${tightest}`);
	const others = [];
	for (const other of isSpecial(name) ? [] : EDITIONS) {
		if (others.length === 4) break;
		const made = other === name ? void 0 : attempt(brief, other);
		if (made && fits(made)) others.push(other);
	}
	throw new BriefError(`The "${name}" layout ${problem} at ${brief.size}. ${wayOut(brief, cuts, others)}.`);
}

export { EDITIONS, LAYOUTS, PAIRED, PALETTES, TIGHT, draw, inWords, inksOf, isEdition, isLayout, looksLike, movedNote, namesAmount, needsWide, orList, printsOf, refuseMisfit, shapeOf, unheld, whatFits };
