// Three finished cards from one brief. Each one leads with something different and looks different,
// so people choose between real designs instead of describing the one they have in mind.

import { phrasesFor } from "./phrases.mjs";
import { BriefError, parseBrief, photoOf, sizesFor } from "./brief.mjs";
import { INDUSTRIES, fitNote, industryOf, matchIndustry, samePhoto, searchPhotos, starterTemplate, templatePhoto } from "./photos.mjs";
import { AGENTS, CATS, DOGS, KEYS, anyOf, isOneHome, showsHome, suits, tradeOf } from "./trades.mjs";
import { outlinePoints } from "./outlines.mjs";
import { says } from "./says.mjs";
import { SPECIAL_NAMES, isSpecial, special } from "./special.mjs";
import { showsBoth } from "./starts.mjs";
import { EDITIONS, LAYOUTS, PAIRED, TIGHT, inWords, isEdition, isLayout, looksLike, movedNote, namesAmount, needsWide, orList, printsOf, shapeOf, unheld, whatFits } from "./studio.mjs";
import { compose, drawCard } from "./compose.mjs";
import { wordsOn } from "./backdrop.mjs";
import { withStandIns } from "./compile.mjs";
import { check } from "./check.mjs";

const NAMES = [
	"A",
	"B",
	"C"
];
const LEADS = {
	"big-offer": ["the deal", "the deal is the reason to call"],
	coupons: ["the deals", "you want people to keep the card and bring it in"],
	"price-list": ["the prices", "people hold off because they don't know what it costs"],
	"before-after": ["the results", "the work speaks for itself"],
	letter: ["a personal note", "you know these people, or want to"],
	stats: ["the figures", "people compare you with others"],
	review: ["a customer's words", "people need to trust you before they call"],
	checklist: ["the list", "people don't know they need you yet, or all that you do"],
	steps: ["how it works", "people put it off because it sounds like a hassle"]
};
const VOICES = {
	bold: [
		"broadside",
		"signal",
		"stub",
		"pennant",
		"sleeve",
		"field",
		"ledger",
		"corner"
	],
	editorial: [
		"folio",
		"gallery",
		"frame",
		"souvenir",
		"night",
		"journal",
		"margin"
	],
	personal: [
		"margin",
		"seal",
		"crest",
		"arc",
		"market",
		"current",
		"souvenir"
	]
};
const FOR_ITS_LOOK = {
	bold: "you want it to stand out from the rest of the mail",
	editorial: "you want it to look calm and polished",
	personal: "you want it to feel friendly and local"
};
const FOR_ITS_GROUND = [
	[/^dark/, "you want light words on a dark card"],
	[/^light/, "you want dark words on plain paper, the easiest to read"],
	[/./, "you want your color to be what people see first"]
];
const SPEAKS = {
	"Real estate investing": [
		"personal",
		"bold",
		"editorial"
	],
	"Home services": [
		"bold",
		"personal",
		"editorial"
	],
	"Restaurants & food": [
		"personal",
		"editorial",
		"bold"
	],
	"Personal services & fitness": [
		"personal",
		"bold",
		"editorial"
	],
	Automotive: [
		"bold",
		"editorial",
		"personal"
	],
	"Dental, medical & health": [
		"personal",
		"editorial",
		"bold"
	],
	"Real estate agents": [
		"editorial",
		"personal",
		"bold"
	],
	"Mortgage & lending": [
		"editorial",
		"bold",
		"personal"
	],
	"Financial & insurance": [
		"editorial",
		"personal",
		"bold"
	],
	"Retail & local": [
		"personal",
		"bold",
		"editorial"
	],
	"Nonprofit & community": [
		"personal",
		"editorial",
		"bold"
	],
	"Events & seminars": [
		"editorial",
		"bold",
		"personal"
	],
	"Local B2B": [
		"bold",
		"editorial",
		"personal"
	],
	"E-commerce & reorder": [
		"bold",
		"personal",
		"editorial"
	]
};
const ANY_VOICES = [
	"bold",
	"personal",
	"editorial"
];
const WEARS = {
	"Real estate investing": [
		"bluejay",
		"forest",
		"brick",
		"spruce",
		"sky"
	],
	"Home services": [
		"cobalt",
		"racing",
		"spruce",
		"flame",
		"marina",
		"alpine"
	],
	"Restaurants & food": [
		"paprika",
		"orchard",
		"burgundy",
		"honey",
		"olive"
	],
	"Personal services & fitness": [
		"plum",
		"surf",
		"iris",
		"coral",
		"sage"
	],
	Automotive: [
		"racing",
		"cobalt",
		"ink",
		"oxide",
		"bluejay"
	],
	"Dental, medical & health": [
		"lake",
		"mint",
		"sky",
		"surf",
		"petrol"
	],
	"Real estate agents": [
		"harbor",
		"brick",
		"spruce",
		"twilight",
		"wheat"
	],
	"Mortgage & lending": [
		"cobalt",
		"spruce",
		"twilight",
		"marina",
		"petrol"
	],
	"Financial & insurance": [
		"sky",
		"forest",
		"twilight",
		"harbor",
		"marina"
	],
	"Retail & local": [
		"coral",
		"petrol",
		"iris",
		"orchard",
		"rose"
	],
	"Nonprofit & community": [
		"surf",
		"rust",
		"bluejay",
		"sage",
		"plum"
	],
	"Events & seminars": [
		"orchid",
		"twilight",
		"rose",
		"cobalt",
		"clay"
	],
	"Local B2B": [
		"sky",
		"oxide",
		"petrol",
		"cobalt",
		"ink"
	],
	"E-commerce & reorder": [
		"orchid",
		"coral",
		"surf",
		"flame",
		"lilac"
	]
};
const ANY_INKS = [
	"cobalt",
	"spruce",
	"brick",
	"surf",
	"plum"
];
const CAN_MOVE = [
	"offer",
	"review",
	"items"
];
const OWN = SPECIAL_NAMES.filter((name) => !CAN_MOVE.includes(special(name).needs));
const isFull = (value) => value !== void 0 && value !== "" && !(Array.isArray(value) && value.length === 0);
const isGiven = (value) => typeof value === "object" ? Object.entries(value ?? {}).some(([key, item]) => key[0] !== "_" && isGiven(item)) : value !== void 0 && String(value).trim() !== "";
function readAngles(input, ask) {
	const { angles = [{}], ...rest } = Object(input);
	if (!Array.isArray(angles) || angles.length === 0 || angles.length > NAMES.length) throw new BriefError(`angles must be a list of one to ${NAMES.length} groups of front fields, such as [{ "headline": "..." }].`);
	const front = Object(rest.front);
	return angles.map((angle, i) => {
		if (!angle || typeof angle !== "object" || Array.isArray(angle)) throw new BriefError(`angles[${i}] must be a group of front fields in { }.`);
		const asked = String(angle.layout ?? (i === 0 ? front.layout ?? "" : "")).trim();
		if (asked && !isLayout(asked)) throw new BriefError(`front.layout must be one of: ${LAYOUTS.join(", ")}.`);
		const says = { ...angle };
		const brings = (field) => isGiven(says[field]);
		for (const field of ["photo", "photos"]) if (!brings(field)) delete says[field];
		const merged = {
			...front,
			...says,
			layout: "any"
		};
		if (brings("photo") && !brings("photos")) delete merged.photos;
		if (brings("photos") && !brings("photo")) delete merged.photo;
		const brief = parseBrief({
			...rest,
			front: merged
		}, {
			size: ask.size,
			method: ask.method
		});
		if (ask.industry) brief.business = {
			...brief.business,
			trade: ask.industry
		};
		return {
			brief,
			brings: Object.keys(says),
			layout: asked || void 0
		};
	});
}
const SEASONS = [
	[/holiday|festive|\bgifts?\b/i, /holiday|christmas|december|gift|festive|new year/i],
	[/snow|winter|frost crystals/i, /snow|winter|holiday|christmas|cold|freez|ice\b|plow/i],
	[/autumn|\bfall foliage|pumpkin/i, /autumn|\bfall\b|leaves|gutter|pumpkin|harvest|october/i],
	[/in spring|spring bloom|blooming/i, /spring|bloom|garden|landscap|march|april|\bmay\b/i]
];
function tradeFor(brief, ask, notes) {
	const { front, business } = brief;
	const asked = ask.industry ? matchIndustry(ask.industry) : industryOf(business.trade ?? "");
	const photo = starterTemplate(photoOf(brief)?.templateId ?? "");
	const industry = asked ?? photo?.industry;
	const copy = [front.headline, front.subhead].join(" ");
	const named = [
		business.trade ?? "",
		business.name,
		copy
	].map(tradeOf).find((trade) => trade && (!industry || trade.industry === industry));
	if (industry) return named ?? anyOf(industry);
	if (front.photo !== void 0 || front.photos || ask.find) return named;
	notes.push(named ? `The photos are for ${named.industry}, going by the copy. If that is wrong, set business.trade.` : `For cards with photos, set business.trade to what they do, such as "roofing", or add --find. Kinds of business: ${INDUSTRIES.join(", ")}.`);
	return named;
}
function inItsSize(brief) {
	const { size, deliveryMethod: method, front } = brief;
	const photo = photoOf(brief);
	const shown = starterTemplate(photo?.templateId ?? "");
	if (!shown || shown.size === size && shown.method === method) return { brief };
	const same = samePhoto(shown, size, method);
	if (same) {
		const moved = {
			...photo,
			templateId: same.templateId
		};
		return { brief: {
			...brief,
			front: {
				...front,
				photo: moved
			}
		} };
	}
	const { photo: _, ...rest } = front;
	return {
		brief: {
			...brief,
			front: rest
		},
		note: `The photo on this card doesn't come in ${size}, so these have others like it.`,
		like: shown.alt
	};
}
const SAYS_DOG = /\bdog|\bpup|canine/i;
const SAYS_CAT = /\bcats?\b|kitten|feline/i;
function belongs(alt, { front, back, business }, ask) {
	const said = JSON.stringify([
		ask.find,
		front,
		back
	]);
	const whole = [
		said,
		business.trade,
		business.name
	].join(" ");
	const [dogs, cats] = [SAYS_DOG.test(whole), SAYS_CAT.test(whole)];
	return SEASONS.every(([shows, asks]) => !shows.test(alt) || asks.test(said)) && !(dogs && !cats && (CATS.test(alt) || SAYS_CAT.test(alt))) && !(cats && !dogs && (DOGS.test(alt) || SAYS_DOG.test(alt)));
}
function starters(brief, saying, ask, trade, notes, like = "") {
	const { photos, headline, subhead, letter, offer, items } = brief.front;
	const photo = photoOf(brief);
	if (brief.front.photo === false && !ask.find) return [];
	const { size, deliveryMethod: method } = brief;
	if (photos || photo && !photo.templateId) {
		if (ask.find || ask.industry) notes.push("The brief has its own picture, so no others were looked for.");
		return [];
	}
	const given = photo?.templateId && templatePhoto(photo.templateId, size, method);
	if (!given && !ask.find && !trade) return [];
	const isAgent = trade?.industry === AGENTS;
	const oneHome = saying.every((brief) => isAboutOneHome(brief, isAgent));
	const search = {
		find: ask.find,
		only: oneHome ? ({ alt }) => KEYS.test(alt) : void 0,
		industry: trade?.industry,
		trade,
		about: [
			brief.business.name,
			headline,
			subhead,
			letter?.body,
			offer?.label,
			items?.join(" "),
			like
		].join(" ")
	};
	const look = (at) => {
		const { photos: all, fit } = searchPhotos({
			method,
			...search,
			size: at
		});
		return {
			photos: all.filter(({ alt }) => belongs(alt, brief, ask)),
			fit
		};
	};
	const { photos: found, fit } = look(size);
	const near = ask.find && found.length > 0 ? fitNote(ask.find, fit) : void 0;
	if (near) notes.push(`${near} A photo they take themselves would say it better.`);
	if (saying.some((brief) => isAboutOneHome(brief, isAgent))) notes.push("A card about one home never gets a gallery house: people would take it for that home. A real photo of the home is best, with permission to use it.");
	else if (found.length < NAMES.length && !given) {
		const about = ask.find ? ` for "${ask.find}"` : "";
		const elsewhere = sizesFor(method).filter((other) => other !== size).map((other) => ({
			other,
			...look(other)
		})).filter((other) => other.fit === "all" || fit !== "all").map(({ other, photos: there }) => ({
			other,
			count: there.length
		})).filter(({ count }) => count > found.length);
		const kind = `${size} ${method} starter photo`;
		const none = found.length === 0;
		notes.push([
			none ? `No ${kind}${about} suits this business, so these cards use type alone.` : `Only ${found.length} ${kind}${found.length === 1 ? " suits" : "s suit"} this business${about}, so the other cards use type alone.`,
			...elsewhere.map(({ other, count }) => `At ${other} there ${count === 1 ? "is" : "are"} ${count}.`),
			none ? "Say what a photo could show with --find, or use one they take themselves." : "For more, say what the photo should show with --find."
		].join(" "));
	}
	if (!given) return found;
	return [given, ...found.filter(({ templateId }) => templateId !== given.templateId)];
}
function wordsOf(value) {
	if (typeof value === "string") return value;
	if (typeof value !== "object" || value === null) return "";
	return Object.entries(value).filter(([key]) => ![
		"photo",
		"photos",
		"url",
		"layout"
	].includes(key)).map(([, inside]) => wordsOf(inside)).join(" ");
}
const isAboutOneHome = ({ front, back }, isAgent) => isOneHome(wordsOf([front, back]), isAgent || void 0);
const isQuiet = ({ key }) => key === "quiet";
function asLines(brief) {
	const { prices, steps, stats, source, offers, photos, letter, ...front } = brief.front;
	const back = { ...brief.back };
	const moves = [];
	const list = (field, value) => {
		if (value?.length) moves.push({
			field,
			to: "items",
			value
		});
	};
	const [first, ...others] = offers ?? [];
	const spare = front.offer ? offers ?? [] : others;
	if (first && !front.offer) front.offer = first;
	list("offers", spare.map((offer) => inWords(offer, phrasesFor(brief))));
	list("prices", prices?.map(({ name, price }) => `${name}: ${price}`));
	list("steps", steps?.map(({ title, text }) => [title, text].filter(Boolean).join(": ")));
	list("stats", stats && [...stats.map(({ value, label }) => `${value} ${label}`), ...source ? [phrasesFor(brief).source(source)] : []]);
	if (letter) {
		const { greeting, body, signature, title } = letter;
		const value = [
			greeting,
			body,
			[signature, title].filter(Boolean).join(", ")
		].filter(Boolean).join("\n");
		moves.push({
			field: "letter",
			to: "body",
			value
		});
	}
	const one = withOnePhoto({
		...brief,
		front: {
			...front,
			photos
		},
		back
	});
	return {
		brief: one.brief,
		moves: [...moves, ...one.moves]
	};
}
const isOwn = (photo) => Boolean(photo && !photo.templateId);
function withOnePhoto(brief) {
	const { photos, ...front } = brief.front;
	if (!photos?.length) return {
		brief: {
			...brief,
			front
		},
		moves: []
	};
	const say = phrasesFor(brief);
	const [before, after] = photos.map((photo, i) => ({
		field: `the "${photo.label ?? [say.before, say.after][i]}" photo`,
		value: photo
	}));
	const { label: _, ...finished } = photos[1];
	return {
		brief: {
			...brief,
			front: {
				...front,
				photo: isOwn(front.photo) ? front.photo : finished
			},
			back: {
				...brief.back,
				photo: brief.back.photo ?? false
			}
		},
		moves: isOwn(front.photo) ? [before, after] : [before]
	};
}
const madeFor = (layout, brief) => special(layout).needs === "photos" ? { brief } : withOnePhoto(brief);
function lead(brief, field) {
	if (isFull(brief.front[field])) return brief;
	const { [field]: value, ...back } = brief.back;
	return {
		...brief,
		front: {
			...brief.front,
			[field]: value
		},
		back
	};
}
const names = (headline = "", offer) => Boolean(offer?.value && namesAmount(headline, offer));
const FILLERS = /^(?:an?|the|your|our|my|get|take|now|just|only|and|el|la|los|las|un|una|su|solo|y)$/i;
function saysMore(headline, offer) {
	const told = Object.values(offer).join(" ");
	return headline.split(/\s+/).map((word) => word.replace(/^[^\p{L}\d$]+|[^\p{L}\d%]+$/gu, "")).some((word) => word && !FILLERS.test(word) && !says(told, word));
}
function ideasFor({ brief, brings }, isOnly) {
	const { brief: simple, moves } = asLines(brief);
	const { front, back } = simple;
	const holds = (name, given) => {
		const [fewest, most] = special(name).holds ?? [1, Infinity];
		const count = Array.isArray(given) ? given.length : 1;
		return isFull(given) && count >= fewest && count <= most;
	};
	const message = {
		key: "message",
		brief: simple,
		moves,
		again: true
	};
	const quiet = isOnly && front.offer && front.headline && !names(front.headline, front.offer) ? [{
		key: "quiet",
		brief: simple,
		moves
	}] : [];
	if (front.event) return [message, ...quiet];
	const own = OWN.filter((name) => holds(name, brief.front[special(name).needs])).map((layout) => ({
		key: layout,
		layout,
		...madeFor(layout, brief),
		again: true
	}));
	const made = (layout) => {
		const needs = special(layout).needs;
		if (!holds(layout, front[needs] ?? back[needs])) return [];
		const led = lead(simple, needs);
		const { headline, ...rest } = led.front;
		const { offer } = rest;
		const amount = offer?.value ?? offer?.label;
		if (layout !== "big-offer" || !headline || !amount || !says(headline, amount)) return [{
			key: layout,
			layout,
			brief: led,
			moves
		}];
		if (brings.includes("headline") || saysMore(headline, offer)) return [];
		return [{
			key: layout,
			layout,
			brief: {
				...led,
				front: rest
			},
			moves
		}];
	};
	const [deal, proof, services] = [
		made("big-offer"),
		made("review"),
		made("checklist")
	];
	const ideas = own.length > 0 ? [
		...own,
		...deal,
		...proof,
		{
			...message,
			again: brings.includes("headline")
		},
		...services
	] : front.items ? [
		message,
		...deal,
		...proof,
		...services,
		...quiet
	] : [
		message,
		...deal,
		...proof,
		...quiet,
		...services
	];
	const isAsked = ({ key }) => isSpecial(key) && brings.includes(special(key).needs);
	return [...ideas.filter(isAsked), ...ideas.filter((idea) => !isAsked(idea))];
}
const badge = "your message, with the deal on a badge";
const mention = "your message, with the deal in a line beside it";
function pitchOf({ key, brief: { front } }, photo, isSpoken) {
	if (isSpecial(key)) return LEADS[key];
	if (front.event) return ["the date", "getting people there is what counts"];
	if (key === "quiet") return ["your message, with the deal on the back", "you don't want it to look like a sale"];
	if (names(front.headline, front.offer)) return ["the deal, in your headline", "the deal takes a few words to explain"];
	if (front.offer) return [isSpoken ? mention : badge, "people know the problem, but not you"];
	return [photo ? "the picture and your message" : "your message alone", "people know the problem, but not you"];
}
const isSame = (one, other) => JSON.stringify(one) === JSON.stringify(other);
function sortOut(idea, layout) {
	const { front, back } = idea.brief;
	const hides = isQuiet(idea) ? ["offer"] : [];
	const prints = printsOf(layout).filter((field) => !hides.includes(field));
	const lost = [...unheld(front, layout), ...hides].filter((field) => isFull(front[field]));
	const kept = Object.fromEntries(Object.entries({
		...front,
		layout
	}).filter(([field, value]) => isFull(value) && prints.includes(field)));
	if (!kept.stats) delete kept.source;
	const mine = CAN_MOVE.filter((field) => lost.includes(field)).map((field) => ({
		field,
		to: field,
		value: front[field]
	}));
	const all = [
		...mine.slice(0, 1),
		...idea.moves ?? [],
		...mine.slice(1)
	];
	const moves = all.filter(({ to }, i) => to && !isFull(back[to]) && all.findIndex((other) => other.to === to) === i);
	return {
		front: kept,
		left: [...new Set([...lost, ...all.map(({ field }) => field)])].filter((field) => !moves.some((move) => move.field === field) && !["source", "photos"].includes(field) && !(field === "photo" && !isOwn(front.photo)) && !(isFull(front[field]) && isSame(back[field], front[field]))),
		moves
	};
}
const cost = (findings) => findings.reduce((sum, { level, code }) => sum + {
	stop: 40,
	warning: 4,
	tip: ["picture-unseen", "merge-fields"].includes(code) ? 0 : .5
}[level], 0);
const GOOD = 2.3;
function make(idea, layout) {
	const { front, left, moves } = sortOut(idea, layout);
	const given = idea.brief.back;
	const extras = [...["review", "items"].filter((field) => isFull(given[field])).map((field) => ({
		field,
		to: field,
		value: given[field]
	})), ...moves];
	for (let kept = extras.length; kept >= 0; kept--) {
		const out = extras.slice(kept).map(({ field }) => field);
		if (isQuiet(idea) && out.includes("offer")) break;
		const { review: _, items: __, ...back } = given;
		for (const { to, value } of extras.slice(0, kept)) Object.assign(back, { [to]: value });
		const made = {
			...idea.brief,
			front,
			back
		};
		const card = drawCard(made);
		if (card.fit < .6 || card.lost.length > 0) continue;
		const { findings } = check(withStandIns(card.design));
		const hasLostPhoto = given.photo && !card.design.back.elements.some(({ kind }) => kind === "image");
		const shown = Math.min(1, card.seen / .75);
		const seen = isEdition(layout) ? shown : (1 + shown) / 2;
		return {
			brief: made,
			card: card.design,
			isSpoken: card.isSpoken,
			findings,
			left: [
				...left,
				...out,
				...hasLostPhoto ? ["back.photo"] : []
			],
			moved: [...moves.slice(0, Math.max(0, kept - extras.length + moves.length)).map(({ field }) => field), ...movedNote(made) ? ["subhead"] : []],
			worth: Math.min(.8, card.fit) + Math.min(1, card.sharp / 150) + seen - cost(findings) / 4 - out.length * .4 - (card.isSpoken ? .6 : 0) - outlinePoints(card.design) / 5e3
		};
	}
}
function chance(seed) {
	let hash = 2166136261;
	for (const letter of seed) hash = Math.imul(hash ^ letter.codePointAt(0), 16777619);
	hash = Math.imul(hash ^ hash >>> 15, 2246822507);
	return ((hash ^ hash >>> 13) >>> 0) / 4294967296;
}
function drawConcepts(input, ask = {}) {
	const notes = [];
	const read = readAngles(input, ask);
	const trade = tradeFor(read[0].brief, ask, notes);
	const sized = read.map(({ brief }) => inItsSize(brief));
	const angles = read.map((angle, i) => ({
		...angle,
		brief: sized[i].brief
	}));
	const { brief: first } = angles[0];
	notes.push(...new Set(sized.flatMap(({ note }) => note ?? [])));
	const library = starters(first, angles.map(({ brief }) => brief), ask, trade, notes, sized[0].like);
	const industry = trade?.industry ?? library[0]?.industry ?? "";
	const isPlain = !first.colors && !first.palette;
	if (isPlain) notes.push("The brief names no colors, so each card tries different ones. For the business's own, set colors.primary.");
	const used = {
		layouts: [],
		shapes: [],
		photos: [],
		ideas: []
	};
	const problems = [];
	const page = ask.page ?? 1;
	let concepts = [];
	for (let round = 0; round < page; round++) {
		concepts = [];
		used.ideas = [];
		for (const [i, name] of NAMES.entries()) {
			const turn = {
				turn: round * NAMES.length + i,
				ask,
				library,
				trade,
				voices: SPEAKS[industry] ?? ANY_VOICES,
				inks: isPlain ? WEARS[industry] ?? ANY_INKS : void 0,
				used,
				problems
			};
			const angle = angles[i % angles.length];
			const asked = round === 0 && i < angles.length ? angle.layout : void 0;
			const { idea, made } = choose(angle, asked, turn, angles.length === 1);
			if (!idea || !made) continue;
			if (asked && made.brief.front.layout !== asked) notes.push(`Card ${name} is in another layout than "${asked}". ${problems[0] ?? ""}`.trim());
			const { worth: _, isSpoken, ...concept } = made;
			const { front, style } = concept.brief;
			const { layout } = front;
			const [leads, reason] = pitchOf(idea, front.photo, isSpoken);
			const said = concepts.map((concept) => concept.when);
			const isFirstPlain = !front.photo && concepts.some(({ brief }) => brief.front.photo);
			const ways = [turn.voices[turn.turn % turn.voices.length], ...turn.voices].filter((voice) => VOICES[voice].includes(style ?? layout)).map((voice) => FOR_ITS_LOOK[voice]);
			if (isEdition(layout) && isFirstPlain) ways.unshift("you want the words to do all the work");
			if (isEdition(layout)) {
				const ground = wordsOn(layout, Boolean(front.photo));
				ways.push(FOR_ITS_GROUND.find(([looks]) => looks.test(ground))[1]);
			}
			const when = said.includes(reason) ? ways.find((way) => !said.includes(way)) ?? reason : reason;
			used.ideas.push(idea.key);
			concepts.push({
				name,
				leads,
				when,
				look: isEdition(layout) ? looksLike(layout, Boolean(front.photo)) : style && `in the style of ${style}`,
				...concept
			});
		}
	}
	const shorter = () => {
		const message = ideasFor(angles[0], false).find(({ key }) => key === "message");
		const { front } = sortOut(message, "folio");
		return whatFits({
			...message.brief,
			front
		}, EDITIONS);
	};
	if (concepts.length === 0) throw new BriefError(shorter() ?? problems[0] ?? "This brief fits no layout.");
	if (concepts.length < NAMES.length) notes.push(`Only ${concepts.length} of ${NAMES.length} cards could be made from this brief. ${shorter() ?? problems[0] ?? "Try shorter copy."}`);
	else if (page === 1 && angles.length === 1 && new Set(used.ideas).size < NAMES.length) {
		const { front, back } = first;
		const more = [
			!front.event && !(front.offer ?? back.offer) && "an offer in front.offer",
			!front.event && !(front.review ?? back.review) && "a real review in front.review",
			!front.event && !(front.items ?? back.items) && "three to seven services in front.items",
			"another headline in angles"
		].filter(Boolean);
		notes.push(`Some of these make the same point in another look. For one that leads with something else, add ${orList(more)}.`);
	}
	return {
		concepts,
		notes
	};
}
function choose(angle, asked, given, isOnly) {
	const { turn, used, problems } = given;
	const ideas = ideasFor(angle, isOnly);
	const start = turn % ideas.length;
	const next = angle.brings.length > 0 ? ideas : [...ideas.slice(start), ...ideas.slice(0, start)];
	const rank = ({ key, again }) => used.ideas.includes(key) ? again ? 1 : 2 : 0;
	const order = [...next].sort((a, b) => rank(a) - rank(b));
	if (asked) {
		problems.length = 0;
		order.unshift({
			key: isEdition(asked) ? "message" : asked,
			layout: asked,
			...isSpecial(asked) ? madeFor(asked, angle.brief) : withOnePhoto(angle.brief)
		});
	}
	const isChosen = angle.brings.includes("photo");
	for (const idea of order) {
		const made = pick(idea, given, isChosen);
		if (made) return {
			idea,
			made
		};
	}
	return {};
}
function editionsFor({ front, back, size, business }, given, photo) {
	const { turn, voices, used } = given;
	const pictured = Boolean(photo || front.photo);
	const voice = VOICES[voices[turn % voices.length]];
	return EDITIONS.filter((name) => {
		if (!pictured) return true;
		if (PAIRED.has(name) && !(photo ? showsBoth(photo) : back.photo)) return false;
		return !needsWide(name, size, pictured);
	}).map((name) => ({
		name,
		rank: (voice.includes(name) ? 1.4 : 0) + chance(business.name + name) - used.shapes.filter((shape) => shape === shapeOf(name, pictured)).length * 3 - used.layouts.filter((other) => other === name).length * 6
	})).sort((a, b) => b.rank - a.rank).map(({ name }) => name);
}
function stylesFor(layout, wanted, given) {
	const { turn, voices, used } = given;
	const { like } = special(layout);
	const isNew = (name) => !used.layouts.includes(layout) && !used.shapes.slice(-2).includes(shapeOf(name, true));
	const others = VOICES[voices[turn % voices.length]].filter((name) => !used.shapes.includes(shapeOf(name, true)));
	if (wanted && isNew(wanted)) return [wanted, ...others.slice(0, 2)];
	return isNew(like) || others.length === 0 ? [void 0, ...others.slice(0, 2)] : others.slice(0, 3);
}
function pick(idea, given, isChosen) {
	const { turn, library, trade, inks, used, problems } = given;
	const { brief, layout: only } = idea;
	const own = photoOf(brief);
	const isSet = isChosen || isOwn(brief.front.photo);
	const oneHome = isAboutOneHome(brief, trade?.industry === AGENTS);
	const misleads = (alt) => oneHome && showsHome(alt);
	const wanted = isSet && own?.templateId ? templatePhoto(own.templateId, brief.size, brief.deliveryMethod) : void 0;
	const fresh = isSet ? wanted && !misleads(wanted.alt) ? wanted : void 0 : library.find(({ templateId, alt }) => !used.photos.includes(templateId) && !misleads(alt));
	const start = Math.floor(chance(brief.business.name) * (inks?.length ?? 1));
	const choices = !only ? editionsFor(brief, given, fresh).filter((layout) => !(fresh && PAIRED.has(layout) && misleads(fresh.back.alt))).map((layout) => ({ layout })) : isSpecial(only) ? stylesFor(only, brief.style, given).map((style) => ({
		layout: only,
		style
	})) : [{ layout: only }];
	let best;
	let tried = 0;
	for (const { layout, style } of choices) {
		const front = {
			...brief.front,
			photo: !fresh ? !(wanted && misleads(wanted.alt)) && (isSet || library.length === 0) && (own ?? false) : fresh.templateId === own?.templateId ? own : { templateId: fresh.templateId }
		};
		const back = { ...brief.back };
		if (fresh && back.photo === void 0 && !(isEdition(layout) && PAIRED.has(layout))) {
			const { alt } = fresh.back;
			if (!(alt === fresh.alt || !trade || suits(trade, alt) > 0) || misleads(alt) || !belongs(alt, brief, given.ask)) back.photo = false;
		}
		const whole = {
			...brief,
			...inks ? { palette: inks[(start + turn) % inks.length] } : {},
			style,
			front,
			back
		};
		try {
			const made = make({
				...idea,
				brief: whole
			}, layout);
			if (made) {
				made.worth -= Math.min(tried, 10) * .04;
				if (!best || made.worth > best.worth) best = made;
			} else if (only) {
				const { front: kept } = sortOut({
					...idea,
					brief: whole
				}, layout);
				compose({
					...whole,
					front: kept
				});
			}
		} catch (error) {
			if (!(error instanceof BriefError)) throw error;
			problems.push(error.message);
		}
		tried += 1;
		if (best && (best.worth >= GOOD || isSpecial(layout) || tried >= 8)) break;
	}
	if (!best) return void 0;
	const { layout } = best.brief.front;
	const photo = photoOf(best.brief);
	used.layouts.push(layout);
	if (isEdition(layout)) used.shapes.push(shapeOf(layout, Boolean(photo)));
	else {
		const { like } = special(layout);
		used.shapes.push(shapeOf(best.brief.style ?? like, true));
	}
	if (photo && photo.templateId) used.photos.push(photo.templateId);
	return best;
}

export { drawConcepts };
