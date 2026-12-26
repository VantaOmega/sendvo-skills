// sendvo-card: the command that ships inside the skills. No install and no account. The one
// thing that goes online is the browser drawing a picture, for the card's lettering and photos.

import { deliveryMethodForPostcard, isFontToken } from "./design-rules.mjs";
import { BriefError, METHODS, assertSize, parseBrief, photoOf, sizesFor } from "./brief.mjs";
import { guideSvg, sizeFacts } from "./guide.mjs";
import { readPicture } from "./pictures.mjs";
import { buildArtwork } from "./artwork.mjs";
import { INDUSTRIES, elsewhere, fitNote, isStarterPhoto, searchPhotos, starterTemplate } from "./photos.mjs";
import { SPECIAL_NAMES, special } from "./special.mjs";
import { newDraft, showsBoth, starterFor } from "./starts.mjs";
import { EDITIONS, PAIRED, PALETTES, inksOf, looksLike, movedNote, printsOf } from "./studio.mjs";
import { compose, photoNote } from "./compose.mjs";
import { letteringOf, wordsOn } from "./backdrop.mjs";
import { parseBrand, withBrand } from "./brand.mjs";
import { compile, isLibraryPicture, pictureId, withStandIns } from "./compile.mjs";
import { check } from "./check.mjs";
import { findChrome, withChrome } from "./chrome.mjs";
import { drawConcepts } from "./concepts.mjs";
import { filesNamed, forgetFiles, keep, makeRoom, otherFolder, readBytes, readJson, write } from "./files.mjs";
import { COUNT_LOST, INSPECT_CARDS, conceptSheet, photoSheet, previewPage, previewSheet, valuesFor } from "./preview.mjs";
import { GOALS, pickRoutes, whyRoute } from "./routes.mjs";
import { smallPrint } from "./small-print.mjs";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const HELP = `sendvo-card: design postcards that fit Sendvo and check them before you send edits

  photos   --size 4x6 --find "roof"         starter photos that come with a Sendvo template
  concepts <brief.json> --out dir           three different finished cards to choose from
  layouts                                   card layouts, what each one prints, and named colors
  sizes                                     every size: canvas, artwork pixels, areas to keep empty
  compose  <brief.json> --out design.json   draw the card a brief describes
  check    <brief|design|draft.json>        find what would stop or spoil the print
  preview  <brief|design|draft.json> --out dir   see both sides (a page, plus a PNG if Chrome is here)
  compile  <brief.json> --campaign id --out dir   ready-made edit_campaign_design inputs for a new
                                            draft. For one that was edited: --draft draft.json
  routes   <find_eddm_routes answer.json> --goal homeowners   choose carrier routes to a budget
  guide    --size 6x9 --method targeted --out dir   artwork guides to design on top of
  artwork  <front> <back> --size 6x9 --method targeted --out card.pdf   print-ready PDF to upload

Options
  --size --method        4x6, 6x9 and 6x11 are targeted. 5.5x11 is eddm.
                         With a brief, these override the size and method inside it.
  --brand                with a brief: a brand.json with one business's name, phone, colors
                         and return address. It replaces those details in the brief. A design or
                         draft already has its words, so there it only fills in the return address.
  --campaign --template  compile: the campaignId of a draft nobody has edited yet, and the template
                         it was created from when that isn't the one the brief's photo comes with
  --photo [uploadId=]file   picture to show in place of an upload. Name each one if there are more.
  --find --industry      photos, concepts: what the photo shows, and the kind of business
  --page                 photos, concepts: 2 for the next ones, 3 for the ones after that
  --pairs                photos: only templates that bring two photos for the front
  --plain                preview PNG without the cut line and mail areas
  --blank                preview: what a home prints when its {{fields}} have nothing in them
  --enlarge              artwork: grow a card with no bleed to cover the bleed
  --pieces --credits     routes: the most cards or credits to use
  --type                 routes: all (the default), residential or business
  --state                routes: two letters, when the file holds more than one state
  --regulated            routes: housing, lending, insurance or job ads. Skips income and family data
  --json                 machine-readable answer

"draft.json" is the whole saved answer from the get_campaign_design tool, or the after.json an
earlier compile saved, once Sendvo has accepted all of its edits. When compile says to save a fresh
get_campaign_design answer after them, use that one.
Files are only ever saved over ones this tool made and nobody has edited since.
Nothing here signs in, sends anything to Sendvo or spends credits. Pictures are made in your
browser, which downloads the card's lettering, starter photos and any pictures the draft has.

Exit code: 0 ready, 1 something to fix, 2 the command couldn't run.`;
const OPTIONS = {
	size: { type: "string" },
	method: { type: "string" },
	out: { type: "string" },
	draft: { type: "string" },
	brand: { type: "string" },
	campaign: { type: "string" },
	template: { type: "string" },
	photo: {
		type: "string",
		multiple: true
	},
	find: { type: "string" },
	industry: { type: "string" },
	page: { type: "string" },
	pairs: { type: "boolean" },
	goal: { type: "string" },
	type: { type: "string" },
	state: { type: "string" },
	pieces: { type: "string" },
	credits: { type: "string" },
	regulated: { type: "boolean" },
	enlarge: { type: "boolean" },
	plain: { type: "boolean" },
	blank: { type: "boolean" },
	json: { type: "boolean" },
	help: {
		type: "boolean",
		short: "h"
	}
};
const say = (text) => process.stdout.write(`${text}\n`);
function need(value, what) {
	if (!value) throw new BriefError(`${what} is missing. Run with --help to see how to use each command.`);
	return value;
}
function unwrap(value, wanted, depth = 0) {
	if (depth > 6 || value === null || value === void 0) return void 0;
	if (typeof value === "string") {
		if (!/^\s*[[{]/.test(value)) return void 0;
		try {
			return unwrap(JSON.parse(value), wanted, depth + 1);
		} catch {
			return;
		}
	}
	if (typeof value !== "object") return void 0;
	if (wanted(value)) return value;
	const inside = Array.isArray(value) ? value : [
		value.structuredContent,
		value.data,
		value.result,
		value.content,
		value.text
	];
	for (const part of inside) {
		const found = unwrap(part, wanted, depth + 1);
		if (found) return found;
	}
}
const isCard = (value) => Array.isArray(value?.front?.elements) && Array.isArray(value?.back?.elements);
const KINDS = [
	"text",
	"image",
	"shape",
	"qr",
	"table"
];
const isGroup = (value) => value !== null && typeof value === "object";
const hasWords = (value) => typeof (value.text ?? "") === "string" && (value.tokens === void 0 || Array.isArray(value.tokens) && value.tokens.every(isGroup)) && (value.font === void 0 || isFontToken(value.font) || typeof value.font?.google?.family === "string" || typeof value.font?.uploaded?.id === "string");
const isSound = (element) => isGroup(element) && hasWords(element) && (element.sample === void 0 || typeof element.sample === "boolean" || Array.isArray(element.sample) && element.sample.every((mark) => typeof mark?.text === "string")) && typeof element.id === "string" && KINDS.includes(element.kind) && [
	"x",
	"y",
	"w",
	"h"
].every((key) => Number.isFinite(element.box?.[key])) && (element.kind !== "table" || Array.isArray(element.cells) && element.cells.every((row) => Array.isArray(row) && row.every((cell) => isGroup(cell) && hasWords(cell))));
function readDraft(path, input = readJson(path)) {
	const answer = unwrap(input, (value) => isCard(value.design));
	const design = answer?.design ?? unwrap(input, isCard);
	if (!design) return void 0;
	for (const side of ["front", "back"]) {
		const broken = design[side].elements.findIndex((element) => !isSound(element));
		if (broken >= 0) {
			const id = design[side].elements[broken]?.id;
			throw new BriefError(`${path} is damaged: item ${broken + 1} on the ${side}${typeof id === "string" ? ` (${id})` : ""} isn't a whole card element. Get the draft again with get_campaign_design and save the whole answer.`);
		}
	}
	if (design.size !== "6.5x9") assertSize(design.size, deliveryMethodForPostcard(design.size, design.deliveryMethod));
	return {
		...answer,
		design
	};
}
function withoutMemory(design) {
	const side = (name) => ({
		...design[name],
		elements: design[name].elements.map(({ sample, ...element }) => typeof sample === "boolean" ? element : {
			...element,
			sample
		})
	});
	return {
		...design,
		front: side("front"),
		back: side("back")
	};
}
function methodOf(value) {
	if (value === void 0) return void 0;
	if (!METHODS.includes(value)) throw new BriefError(`--method must be ${METHODS.join(" or ")}.`);
	return value;
}
function briefFrom(input, options) {
	const { angles, front } = Object(input);
	if (angles !== void 0 || front && typeof front === "object" && !front.layout) throw new BriefError("This brief has no layout chosen yet. Run concepts with it first, then use the a.json, b.json or c.json it writes. To choose one yourself, set front.layout: layouts lists them.");
	return parseBrief(input, {
		size: options.size,
		method: methodOf(options.method)
	});
}
const brandOf = ({ brand }) => brand === void 0 ? void 0 : parseBrand(readJson(need(brand, "The brand file")));
function branded(input, options) {
	const brand = brandOf(options);
	return brand ? {
		...withBrand(input, brand),
		sender: brand.sender
	} : {
		input,
		notes: []
	};
}
function readCard(path, options) {
	const read = readJson(path);
	const saved = readDraft(path, read)?.design;
	if (saved) {
		const { sender } = brandOf(options) ?? {};
		const note = `${path} is a finished card, so its words stay as they are. From the brand file it only takes the return address.`;
		return {
			design: withStandIns(withoutMemory(saved), true),
			notes: options.brand === void 0 ? [] : [note],
			sender
		};
	}
	const { input, notes, sender } = branded(read, options);
	const brief = briefFrom(input, options);
	return {
		design: withStandIns(compose(brief)),
		brief,
		notes,
		sender
	};
}
const NAMED_PHOTO = /^([\w-]+)=(.+)$/;
const keepInputs = (options, ...files) => keep(...files, options.brand, options.draft, ...(options.photo ?? []).flatMap((item) => [item, NAMED_PHOTO.exec(item)?.[2]]));
const picturesOn = (...designs) => designs.flatMap(({ front, back }) => [...front.elements, ...back.elements]).filter((element) => element.kind === "image");
const nameOf = ({ id, url }) => pictureId(url) || id;
const isCalled = (name) => (picture) => nameOf(picture) === name;
const leadsOf = ({ front, back }, isOpen) => [front, back].map(({ elements }) => elements.filter((element) => element.kind === "image").filter(isOpen)).find((some) => some.length > 0)?.sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h) ?? [];
function aimPhotos(designs, wanted = []) {
	const pictures = picturesOn(...designs);
	const cards = designs.length > 1 ? "these cards" : "this card";
	const names = `The pictures on ${cards}: ${[...new Set(pictures.map(nameOf))].join(", ")}.`;
	const aims = wanted.map((item) => {
		const [, name = "", path = ""] = NAMED_PHOTO.exec(item) ?? [];
		if (name && pictures.some(isCalled(name))) return {
			item,
			path,
			name,
			isFor: isCalled(name)
		};
		const there = [...new Set(pictures.filter(({ id }) => id === name).map(nameOf))];
		if (there.length > 1) throw new BriefError(`${name} isn't the same picture on all of ${cards}, so use its uploadId, as in --photo ${there[0]}=photo.jpg. ${names}`);
		return there.length > 0 ? {
			item,
			path,
			name,
			isFor: isCalled(there[0])
		} : {
			item,
			path: item
		};
	});
	const isOpen = (picture) => !aims.some(({ isFor }) => isFor?.(picture));
	const empty = pictures.filter(({ url }) => isLibraryPicture(url));
	const open = [
		empty.filter(({ url }) => pictureId(url)),
		empty,
		pictures
	].map((some) => some.filter(isOpen)).find((some) => some.length > 0);
	const unnamed = aims.filter(({ item, name }) => !name && (!NAMED_PHOTO.test(item) || existsSync(item)));
	if (!open || unnamed.length === 0) return aims;
	const keyOf = (picture) => isLibraryPicture(picture.url) ? nameOf(picture) : picture.url ?? picture.id;
	const isStarter = open.every(({ url }) => isStarterPhoto(url));
	const leads = designs.map((design) => leadsOf(design, isOpen));
	const rivals = isStarter ? leads.length > 1 ? [] : leads[0] : open;
	if (unnamed.length > 1 || new Set(rivals.map(keyOf)).size > 1) throw new BriefError(`${designs.length > 1 ? "These cards have" : "This card has"} more than one picture, so say which one each file is for, as in --photo name=photo.jpg. ${names}`);
	const first = new Set(isStarter ? leads.flatMap((some) => some.slice(0, 1)) : open.filter((picture) => keyOf(picture) === keyOf(open[0])));
	unnamed[0].isFor = (picture) => first.has(picture);
	return aims;
}
function placePhotos(design, aims) {
	const pictures = picturesOn(design);
	const photos = /* @__PURE__ */ new Map();
	const sizes = /* @__PURE__ */ new Map();
	const unplaced = [];
	for (const { item, path, name, isFor } of aims) {
		const ids = isFor ? pictures.filter(isFor).map(({ id }) => id) : [];
		if (ids.length === 0) {
			unplaced.push(item);
			continue;
		}
		if (ids.every((id) => photos.has(id))) throw new BriefError(`--photo was given twice for ${name ?? ids[0]}.`);
		const bytes = readBytes(path);
		const { type, width, height } = readPicture(bytes, basename(path));
		for (const id of ids) {
			photos.set(id, `data:image/${type};base64,${bytes.toString("base64")}`);
			sizes.set(id, {
				width,
				height
			});
		}
	}
	return {
		photos,
		sizes,
		unplaced,
		names: [...new Set(pictures.map(nameOf))]
	};
}
const readPhotos = (design, wanted) => placePhotos(design, aimPhotos([design], wanted));
function refuseUnplaced({ unplaced, names }) {
	if (unplaced.length === 0) return;
	throw new BriefError(names.length === 0 ? "This card has no picture on it, so --photo has nowhere to go." : `--photo must name one of the pictures on this card: ${names.join(", ")}. There is no place for ${unplaced.join(", ")}.`);
}
function previewOnly({ front, back }, photos) {
	return [...front.elements, ...back.elements].some((element) => element.kind === "image" && photos.has(element.id) && isStarterPhoto(element.url)) ? "The photo given with --photo is only in this preview. The draft keeps its starter photo until the user puts theirs in with Sendvo's designer." : void 0;
}
const reportOf = (findings) => ({
	ok: !findings.some((item) => item.level === "stop"),
	findings
});
function starterNote({ front, back }) {
	const holds = ({ elements }) => elements.some((element) => element.kind === "image" && isStarterPhoto(element.url));
	const sides = [holds(front) && "front", holds(back) && "back"].filter(Boolean).join(" and ");
	if (!sides) return void 0;
	return `The ${sides} ${sides.includes(" ") ? "have" : "has"} a starter photo, which is an illustration. To use their own, the user opens the draft in Sendvo's designer, clicks the photo, presses Replace, uploads theirs, and then presses Crop so it fills the space again.`;
}
const draftFrom = (templateId) => templateId ? `create it from templateId ${templateId}, "${starterTemplate(templateId)?.name}" in the gallery` : "use the one that already has the picture";
function lookedAt(drawn, checked) {
	const side = (name) => name.endsWith("back") ? "back" : "front";
	const known = new Set(checked.map((item) => `${item.side} ${item.text}`));
	return [
		...drawn.pictures.map(({ side: name, count }) => ({
			level: "stop",
			code: "picture-not-loaded",
			side: side(name),
			message: `${count === 1 ? "A picture" : `${count} pictures`} didn't load, so the preview shows a gap. Get the draft again from Sendvo, or show your own file with --photo.`
		})),
		...drawn.overlaps.map(({ side: name, text, other }) => ({
			level: "warning",
			code: "words-overlap",
			side: side(name),
			text,
			message: `These words run into "${other}". Shorten one of them.`
		})),
		...drawn.outside.filter(({ side: name, text }) => !known.has(`${side(name)} ${text}`)).map(({ side: name, text }) => ({
			level: "warning",
			code: "words-outside",
			side: side(name),
			text,
			message: "These words reach the cut line. Shorten them or make them smaller."
		}))
	];
}
async function photograph(sheet, widest, question, look) {
	const chrome = findChrome();
	if (!chrome) return { problem: "Chrome wasn't found. Open the page in any browser, or set SENDVO_CHROME." };
	const folder = mkdtempSync(join(tmpdir(), "sendvo-card-"));
	try {
		const source = join(folder, "sheet.html");
		writeFileSync(source, sheet.html);
		return await withChrome(chrome, async (tab) => {
			await tab.open(pathToFileURL(source).href);
			const problem = look(await tab.evaluate(question));
			if (problem) return { problem };
			const [width, height] = [Math.ceil(sheet.width), Math.ceil(sheet.height)];
			return { png: await tab.screenshot(width, height, Math.min(2, widest / width)) };
		});
	} catch (error) {
		return { problem: error.message.split("\n")[0] };
	} finally {
		rmSync(folder, {
			recursive: true,
			force: true
		});
	}
}
async function takePicture(sheet, sides, widest = Infinity) {
	let seen;
	return {
		...await photograph(sheet, widest, INSPECT_CARDS, (drawn) => {
			if (drawn.cards !== sides) return "The browser didn't draw both sides.";
			if (drawn.fonts.length > 0) return `The card's lettering (${drawn.fonts.join(", ")}) couldn't be downloaded, and a picture with other letters would look right and be wrong. Connect to the internet and run this again.`;
			seen = drawn;
		}),
		seen
	};
}
const LAST_PAGE = 99;
function pageOf(value) {
	if (value === void 0) return 1;
	if (!/^[1-9]\d?$/.test(value)) throw new BriefError(`--page must be a whole number from 1 to ${LAST_PAGE}.`);
	return Number(value);
}
const viewsOf = (base) => [`${base}.html`, `${base}.png`];
const savePage = (base, { html }) => write(`${base}.html`, html);
const savePicture = (base, png) => png && write(`${base}.png`, png);
const formatted = (content) => `${JSON.stringify(content, null, 2)}\n`;
const list = (items) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
function shareFindings(cards) {
	const key = ({ level, text, message }) => [
		level,
		text,
		message
	].join("|");
	for (const card of cards) card.findings = [...new Map(card.findings.map((item) => [key(item), item])).values()];
	const [first, ...others] = cards;
	const shared = first.findings.filter((item) => others.every(({ findings }) => findings.some((other) => key(other) === key(item))));
	const said = new Set(shared.map(key));
	for (const card of cards) card.findings = card.findings.filter((item) => !said.has(key(item)));
	return shared;
}
const isRevision = (value) => Number.isSafeInteger(value) && value >= 0 && value < 1e9;
function campaignOf(value) {
	const id = typeof value === "string" ? value.trim() : "";
	if (/^\S{4,80}$/.test(id)) return id;
	throw new BriefError(`${JSON.stringify(value)} isn't a campaignId. Copy the one create_campaign_draft answered; it starts with cmp_.`);
}
function startOf(options, target, brief) {
	if (options.draft && options.campaign) throw new BriefError("Use --campaign for a draft nobody has edited, or --draft for one that was edited, not both.");
	if (options.draft) {
		const draft = readDraft(options.draft);
		if (!draft) throw new BriefError(`${options.draft} doesn't hold a card design. Save the whole get_campaign_design answer.`);
		const { design, campaignId, designRevision } = draft;
		if (!campaignId || !isRevision(designRevision)) throw new BriefError(`${options.draft} has the design but not its campaignId and designRevision, so Sendvo couldn't tell which draft to change. Save the whole get_campaign_design answer.`);
		return {
			design,
			campaignId: campaignOf(campaignId),
			revision: designRevision
		};
	}
	const from = options.template ?? starterFor(target, photoOf(brief)?.templateId, brief.business);
	if (!from) throw new BriefError("The brief keeps a picture that is already in the draft. Add --template with the templateId the draft was created from, or save the get_campaign_design answer and pass it with --draft.");
	if (!options.campaign) throw new BriefError(`--campaign or --draft is missing. Create the draft with create_campaign_draft from templateId "${from}", then run this again with --campaign and the campaignId it answers. For a draft that was edited before, save the get_campaign_design answer and pass it with --draft.`);
	return {
		design: newDraft(from),
		campaignId: campaignOf(options.campaign),
		revision: 0,
		from
	};
}
const editFile = (campaignId, expectedRevision, operations) => `{"campaignId":${JSON.stringify(campaignId)},"expectedRevision":${expectedRevision},"operations":[\n${operations.map((operation) => JSON.stringify(operation)).join(",\n")}\n]}\n`;
function describe(report) {
	if (report.findings.length === 0) return "Ready to print: nothing to fix. A person still has to check the facts, such as names, phone, prices, dates and links.";
	const count = (level, ...names) => {
		const { length } = report.findings.filter((item) => item.level === level);
		return `${length} ${names[length === 1 ? 0 : 1]}`;
	};
	const lines = report.findings.map((item) => {
		const where = [
			item.side,
			item.elementId,
			item.text && `"${item.text}"`
		].filter(Boolean).join(" ");
		return `${item.level.toUpperCase()} ${where ? `(${where}) ` : ""}${item.message}`;
	});
	return [`${report.ok ? "Will print" : "Not ready"}: ${[
		count("stop", "to fix", "to fix"),
		count("warning", "warning", "warnings"),
		count("tip", "tip", "tips")
	].join(", ")}.`, ...lines].join("\n");
}
const PHOTOS_A_PAGE = 12;
const allSizes = () => METHODS.flatMap((method) => sizesFor(method).map((size) => sizeFacts(size, method)));
const COMMANDS = {
	sizes(_, options) {
		const all = allSizes();
		if (options.json) {
			say(JSON.stringify(all, null, 2));
			return 0;
		}
		for (const facts of all) {
			say(`${facts.size} ${facts.method}: canvas ${facts.canvas.width} x ${facts.canvas.height} units, artwork ${facts.artworkPx.width} x ${facts.artworkPx.height} px (${facts.artworkIn.width} x ${facts.artworkIn.height} in with bleed)`);
			for (const zone of facts.zones) say(`  back ${zone.id}: x ${zone.x}, y ${zone.y}, ${zone.w} x ${zone.h}${zone.mustStayEmpty ? "  keep empty" : "  avoid"}`);
		}
		say("84 units = 1 inch. Bleed is 1/8 inch (10.5 units) past every edge.");
		return 0;
	},
	layouts(_, options) {
		const gallery = EDITIONS.map((name) => ({
			name,
			about: looksLike(name, true),
			lettering: letteringOf(name),
			wordsOn: wordsOn(name, true),
			withoutPhoto: looksLike(name, false),
			plainWordsOn: wordsOn(name, false),
			...PAIRED.has(name) ? { photos: 2 } : {}
		}));
		const madeFor = SPECIAL_NAMES.map((name) => {
			const { about, needs, holds } = special(name);
			return {
				name,
				about,
				needs,
				holds,
				prints: printsOf(name)
			};
		});
		const palettes = PALETTES.map((name) => {
			const { ink, volt, stone, paper } = inksOf(name);
			return {
				name,
				dark: ink,
				main: volt,
				second: stone,
				paper
			};
		});
		if (options.json) {
			const galleryPrints = printsOf(EDITIONS[0]);
			say(JSON.stringify({
				gallery,
				galleryPrints,
				madeFor,
				palettes
			}, null, 2));
			return 0;
		}
		say("Gallery layouts (front.layout). Each prints a headline, offer, items or event:");
		for (const one of gallery) {
			const pictured = `${one.lettering} lettering, ${one.about}${one.photos ? ", two photos" : ""}, words on ${one.wordsOn}`;
			const plain = `${one.withoutPhoto}, words on ${one.plainWordsOn}`;
			say(`  ${one.name}: ${pictured}. Without a photo: ${plain}`);
		}
		say("Made for one kind of content (front.layout):");
		for (const { name, about, needs, holds } of madeFor) say(`  ${name}: ${about}. Needs front.${needs}${holds ? ` (${[...new Set(holds)].join(" to ")})` : ""}`);
		say("Named colors (palette), for a business with none of its own:");
		say(`  ${palettes.map(({ name, main }) => `${name} ${main}`).join(", ")}`);
		return 0;
	},
	async photos(_, options) {
		const page = pageOf(options.page);
		const base = join(options.out ?? ".", page > 1 ? `photos-${page}` : "photos");
		if (options.out) makeRoom(viewsOf(base), otherFolder(options.out));
		const method = methodOf(options.method);
		const size = options.size?.toLowerCase();
		const sizes = [...new Set((method ? [method] : METHODS).flatMap((one) => sizesFor(one)))];
		if (size && !sizes.some((one) => one === size)) throw new BriefError("4x6, 6x9 and 6x11 are targeted. 5.5x11 is eddm.");
		const { find, industry } = options;
		const only = options.pairs ? showsBoth : void 0;
		const found = searchPhotos({
			size,
			method,
			find,
			industry,
			only
		});
		const all = found.photos;
		const near = find && fitNote(find, found.fit);
		const other = size && find && found.fit !== "all" ? elsewhere({
			size,
			method: method ?? (size === "5.5x11" ? "eddm" : "targeted"),
			find,
			industry,
			only
		}) : [];
		const shown = all.slice((page - 1) * PHOTOS_A_PAGE, page * PHOTOS_A_PAGE);
		if (shown.length === 0) {
			const none = all.length > 0 ? `There are only ${all.length} of these photos. Use a lower --page.` : `No starter photo fits. ${other.map((one) => `${one} `).join("")}Try one plain word for what it shows, or an --industry: ${INDUSTRIES.join(", ")}. A card can also use a photo they take themselves, or type alone ("photo": false).`;
			say(options.json ? JSON.stringify({
				total: all.length,
				note: none,
				photos: []
			}, null, 2) : none);
			return 1;
		}
		const sheet = photoSheet(shown);
		const html = options.out && savePage(base, sheet);
		const shot = html ? await photograph(sheet, Infinity, COUNT_LOST, (lost) => lost > 0 ? `${lost} of the photos didn't load. Check the internet connection.` : void 0) : {};
		const png = savePicture(base, shot.png);
		if (options.json) {
			const photos = shown.map((photo) => {
				const { plan: _, ...facts } = photo;
				return {
					...facts,
					pair: showsBoth(photo)
				};
			});
			const facts = {
				total: all.length,
				note: near ? [near, ...other].join(" ") : void 0,
				photos,
				page: html,
				picture: png
			};
			say(JSON.stringify(facts, null, 2));
			return shot.problem ? 1 : 0;
		}
		if (near) say([near, ...other].join(" "));
		say(`${shown.length} of ${all.length} photos:`);
		shown.forEach((photo, i) => {
			say(`  ${i + 1}. ${photo.templateId}  ${photo.alt}  (${photo.size} ${photo.method})`);
			if (photo.back.alt !== photo.alt) say(`     on the back: ${photo.back.alt}`);
		});
		if (png) say(`Picture: ${png}`);
		else if (html) say(`Page: ${html}\nNo picture: ${shot.problem}`);
		if (page < LAST_PAGE && all.length > page * PHOTOS_A_PAGE) say(`More: --page ${page + 1}`);
		say(`To use one, set front.photo to { "templateId": "..." } and create the draft from that same template.`);
		return shot.problem ? 1 : 0;
	},
	async concepts([path], options) {
		const file = need(path, "The brief file");
		const turn = pageOf(options.page);
		const out = options.out ?? "concepts";
		const folder = turn > 1 ? join(out, `page-${turn}`) : out;
		const base = join(folder, "concepts");
		keepInputs(options, file);
		makeRoom([...filesNamed(folder, /^[abc]\.json$/i), ...viewsOf(base)], otherFolder(out));
		const from = branded(readJson(file), options);
		const { concepts, notes: drawn } = drawConcepts(from.input, {
			size: options.size,
			method: methodOf(options.method),
			find: options.find,
			industry: options.industry,
			page: turn
		});
		const designs = concepts.map(({ card }) => withStandIns(card));
		const aims = aimPhotos(designs, options.photo);
		const cards = concepts.map((concept, i) => {
			const named = photoOf(concept.brief)?.templateId;
			const templateId = starterFor(concept.card, named, concept.brief.business);
			const design = designs[i];
			const given = placePhotos(design, aims);
			const starter = starterTemplate(named ?? "");
			const { layout } = concept.brief.front;
			return {
				concept,
				templateId,
				starter,
				design,
				given,
				photos: given.photos,
				sender: from.sender,
				values: valuesFor(design, concept.brief.listColumns),
				name: concept.name,
				caption: `Leads with ${concept.leads} (${layout})`,
				when: concept.when,
				look: concept.look,
				checked: given.sizes.size > 0 ? check(design, given.sizes).findings : concept.findings
			};
		});
		refuseUnplaced({
			unplaced: (options.photo ?? []).filter((item) => cards.every(({ given }) => given.unplaced.includes(item))),
			names: [...new Set(cards.flatMap(({ given }) => given.names))]
		});
		const notes = [
			...from.notes,
			...drawn,
			...cards.flatMap(({ name, given: { unplaced } }) => unplaced.length > 0 ? [`Card ${name} has no place for ${list(unplaced)}.`] : []),
			...new Set(cards.flatMap(({ design, photos }) => previewOnly(design, photos) ?? []))
		];
		const sheet = conceptSheet(cards);
		const page = savePage(base, sheet);
		const { png, seen, problem } = await takePicture(sheet, cards.length * 2, 2400);
		const picture = savePicture(base, png);
		const answers = cards.map(({ concept, templateId, starter, caption, when, look, checked, name }) => {
			const mine = (all) => all.filter((item) => item.side.startsWith(`${name} `));
			const drawn = seen && {
				...seen,
				pictures: mine(seen.pictures),
				overlaps: mine(seen.overlaps),
				outside: mine(seen.outside)
			};
			const findings = [...checked, ...drawn ? lookedAt(drawn, checked) : []];
			const { left, moved } = concept;
			return {
				name,
				brief: write(join(folder, `${name.toLowerCase()}.json`), formatted(concept.brief)),
				caption,
				when,
				look,
				templateId: templateId ?? null,
				template: starterTemplate(templateId ?? "")?.name,
				photo: starter?.alt,
				left,
				moved,
				findings
			};
		});
		const ok = answers.every((answer) => reportOf(answer.findings).ok);
		const shared = shareFindings(answers);
		if (options.json) {
			say(JSON.stringify({
				page,
				picture: picture ?? null,
				problem,
				notes,
				shared,
				concepts: answers
			}, null, 2));
			return ok && picture ? 0 : 1;
		}
		const tell = (findings) => {
			for (const { level, text, message } of findings) if (level !== "tip") say(`   ${level.toUpperCase()} ${text ? `"${text}" ` : ""}${message}`);
		};
		say(picture ? `Picture: ${picture}` : `Page: ${page}\nNo picture: ${problem}`);
		for (const answer of answers) {
			const { name, brief, caption, when, look, templateId, photo } = answer;
			const { left, moved, findings } = answer;
			say(`${name}  ${caption}${look ? `: ${look}` : ""}`);
			say(`   choose it if: ${when}`);
			say(`   brief: ${brief}`);
			say(`   draft: ${draftFrom(templateId)}`);
			if (photo) say(`   photo: ${photo}`);
			if (moved.length > 0) say(`   on the back: ${list(moved)}`);
			if (left.length > 0) say(`   left off: ${list(left)}. Check that no headline or text still mentions it.`);
			tell(findings);
		}
		if (shared.length > 0) say("On every card:");
		tell(shared);
		for (const note of notes) say(`Note: ${note}`);
		if (turn < LAST_PAGE) say(`Three others: --page ${turn + 1}`);
		return ok && picture ? 0 : 1;
	},
	compose([path], options) {
		keepInputs(options, path);
		if (options.out) makeRoom([options.out]);
		const { input, notes } = branded(readJson(need(path, "The brief file")), options);
		const brief = briefFrom(input, options);
		const design = compose(brief);
		const unseen = photoNote(brief, design);
		if (unseen) notes.push(unseen);
		say(options.out ? `Saved ${write(options.out, formatted(design))}` : JSON.stringify(design, null, 2));
		const tell = options.out ? say : (text) => process.stderr.write(`${text}\n`);
		for (const note of notes) tell(`Note: ${note}`);
		return 0;
	},
	check([path], options) {
		const { design, brief, notes } = readCard(need(path, "The brief, design or draft file"), options);
		const given = readPhotos(design, options.photo);
		refuseUnplaced(given);
		const report = check(design, given.sizes);
		const told = [brief && photoNote(brief, compose(brief)), smallPrint(design, brief)];
		notes.push(...told.filter((note) => note !== void 0));
		if (options.json) say(JSON.stringify({
			...report,
			notes
		}, null, 2));
		else {
			for (const note of notes) say(`Note: ${note}`);
			say(describe(report));
		}
		return report.ok ? 0 : 1;
	},
	async preview([path], options) {
		const file = need(path, "The brief, design or draft file");
		const base = join(options.out ?? ".", `${basename(file, extname(file))}-${options.blank ? "blank" : "preview"}`);
		keepInputs(options, file);
		makeRoom(viewsOf(base), otherFolder(options.out ?? "preview"));
		const { design, brief, sender, notes: changes } = readCard(file, options);
		const given = readPhotos(design, options.photo);
		refuseUnplaced(given);
		const { photos, sizes } = given;
		const look = {
			design,
			photos,
			values: valuesFor(design, brief?.listColumns, options.blank),
			sender
		};
		const checked = check(design, sizes).findings;
		const { png, seen, problem } = await takePicture(previewSheet(look, !options.plain), 2);
		const report = reportOf([...checked, ...seen ? lookedAt(seen, checked) : []]);
		const page = savePage(base, { html: previewPage(look, report) });
		const picture = savePicture(base, png);
		const linked = [...design.front.elements, ...design.back.elements].some((element) => element.kind === "image" && !photos.has(element.id) && /^https?:/.test(element.url ?? "") && !isLibraryPicture(element.url) && !isStarterPhoto(element.url));
		const target = brief && compose(brief);
		const told = [
			...brief && target ? [movedNote(brief), photoNote(brief, target)] : [],
			previewOnly(design, photos),
			smallPrint(design, brief)
		];
		const notes = [...changes, ...told.filter((note) => note !== void 0)];
		const templateId = brief && target && starterFor(target, photoOf(brief)?.templateId, brief.business);
		if (options.json) {
			const shown = {
				page,
				picture: picture ?? null,
				problem,
				templateId,
				notes,
				...report
			};
			say(JSON.stringify(shown, null, 2));
		} else {
			say(`Page: ${page}`);
			say(picture ? `Picture: ${picture}` : `No picture: ${problem}`);
			if (linked) say("The page links to pictures in your Sendvo library. Share the PNG, not the page.");
			for (const note of notes) say(`Note: ${note}`);
			if (brief) say(`Draft: ${draftFrom(templateId)}`);
			say(describe(report));
		}
		return report.ok && picture ? 0 : 1;
	},
	compile([path], options) {
		const folder = options.out ?? "edits";
		keepInputs(options, path);
		makeRoom(filesNamed(folder, /^(edit-\d+|after)\.json$/i), otherFolder(folder));
		const read = branded(readJson(need(path, "The brief file")), options);
		const brief = briefFrom(read.input, options);
		const target = compose(brief);
		const named = photoOf(brief)?.templateId;
		const { design, campaignId, revision, from } = startOf(options, target, brief);
		const plan = compile(design, target, named);
		const report = check(plan.result);
		const starter = starterNote(plan.result);
		const sizes = smallPrint(plan.result, brief);
		const done = plan.mayBeDone ? `These edits only set the brief's own pictures. If the draft shows them already, Sendvo's answer still says designRevision ${revision}. That is right too: the draft matches the brief. For the next change, save the get_campaign_design answer then and pass it with --draft, not after.json.` : void 0;
		const unseen = brief.back.photo ? photoNote(brief, target) : void 0;
		const notes = [
			...read.notes,
			...plan.notes,
			unseen,
			done,
			starter,
			sizes
		].filter((note) => note !== void 0);
		if (!report.ok) {
			const kept = [...read.notes, unseen].filter((note) => note !== void 0);
			if (options.json) say(JSON.stringify({
				files: [],
				...report,
				notes: kept
			}, null, 2));
			else {
				for (const note of kept) say(`Note: ${note}`);
				say(describe(report));
				say("No edits were written. Fix the STOP lines in the brief and run this again.");
			}
			return 1;
		}
		const files = plan.batches.map((operations, i) => write(join(folder, `edit-${i + 1}.json`), editFile(campaignId, revision + i, operations)));
		const designRevision = revision + files.length;
		const after = write(join(folder, "after.json"), `${JSON.stringify({
			campaignId,
			designRevision,
			note: plan.mayBeDone ? `The draft as it is once Sendvo has accepted the edits in this folder. If it showed these pictures already, it's still at designRevision ${revision}. For the next change, save the get_campaign_design answer then and pass it to compile with --draft, not this file.` : "The draft as it is once Sendvo has accepted every edit in this folder. For the next change, pass this file to compile with --draft.",
			design: plan.saved
		})}\n`);
		const elements = {
			front: plan.result.front.elements.length,
			back: plan.result.back.elements.length
		};
		if (options.json) {
			const { findings } = report;
			say(JSON.stringify({
				files,
				after,
				template: from,
				designRevision,
				elements,
				notes,
				findings
			}, null, 2));
			return 0;
		}
		const tell = () => {
			for (const note of notes) say(`Note: ${note}`);
			say(describe(report));
		};
		if (files.length === 0) {
			say("The draft already matches the brief. Nothing to send.");
			tell();
			return 0;
		}
		if (from) say(`For a draft created from templateId ${from} that nobody has edited yet.`);
		say(`${files.length} edit_campaign_design ${files.length === 1 ? "call" : "calls"}${files.length === 1 ? "" : ", in this order, each after the last one is accepted"}:`);
		files.forEach((file, i) => say(`  ${i + 1}. ${file} (${plan.batches[i].length} operations)`));
		say(`Sendvo's ${files.length === 1 ? "answer" : "last answer"} should show designRevision ${designRevision}${plan.mayBeDone ? ` or ${revision}` : ""}, with ${elements.front} elements on the front and ${elements.back} on the back. If it doesn't, or an edit is refused, save the get_campaign_design answer and run this again with --draft.`);
		if (!plan.mayBeDone) say(`Next change: compile the new brief with --draft ${after} and a new --out folder.`);
		tell();
		return 0;
	},
	routes([path], options) {
		keepInputs(options, path);
		if (options.out) makeRoom([options.out]);
		const amount = (value, name) => {
			if (value === void 0) return void 0;
			const parsed = Number(value.replaceAll(",", ""));
			if (!(Number.isFinite(parsed) && parsed > 0)) throw new BriefError(`${name} must be a number above zero.`);
			return parsed;
		};
		const plan = pickRoutes(unwrap(readJson(need(path, "The saved find_eddm_routes answer")), (value) => Array.isArray(value) ? Boolean(value[0]?.routeId) : Array.isArray(value.routes)), {
			goal: need(options.goal, `--goal (${Object.keys(GOALS).join(", ")})`),
			deliveryType: options.type,
			pieces: amount(options.pieces, "--pieces"),
			credits: amount(options.credits, "--credits"),
			state: options.state,
			regulated: options.regulated
		});
		const chose = plan.request !== null;
		const saved = options.out && chose ? write(options.out, formatted(plan.request)) : void 0;
		const code = (options.pieces !== void 0 || options.credits !== void 0) && !chose ? 1 : 0;
		if (options.json) {
			say(JSON.stringify(plan, null, 2));
			return code;
		}
		const many = (value) => value.toLocaleString("en-US");
		say(`${plan.picked.length} ${plan.picked.length === 1 ? "route" : "routes"}, ${many(plan.pieces)} cards${plan.credits === null ? "" : `, about ${many(plan.credits)} credits`} (goal: ${plan.goal}, mail to: ${plan.deliveryType})`);
		for (const route of plan.picked) say(`  ${route.zip} ${route.routeId}  ${many(route.pieces)} cards  ${whyRoute(route, plan)}`.trimEnd());
		for (const note of plan.notes) say(`Note: ${note}`);
		if (saved) say(`Tool input saved to ${saved}`);
		else if (chose) say(`Tool input: ${JSON.stringify(plan.request)}`);
		else if (options.out) say(`Nothing was saved to ${options.out}.`);
		return code;
	},
	guide(_, options) {
		const wanted = allSizes().filter((facts) => (!options.size || facts.size === options.size) && (!options.method || facts.method === methodOf(options.method)));
		if (wanted.length === 0) throw new BriefError("4x6, 6x9 and 6x11 are targeted. 5.5x11 is eddm.");
		const guides = wanted.flatMap(({ size, method }) => ["front", "back"].map((side) => ({
			path: join(options.out ?? ".", `${method}-${size}-${side}.svg`),
			svg: `${guideSvg(size, method, side)}\n`
		})));
		makeRoom(guides.map(({ path }) => path), otherFolder(options.out ?? "guides"));
		for (const { path, svg } of guides) say(write(path, svg));
		return 0;
	},
	artwork([front, back], options) {
		keepInputs(options, front, back);
		if (options.out) makeRoom([options.out]);
		const { size, method } = assertSize(need(options.size, "--size"), need(options.method, "--method"));
		const [frontPath, backPath] = [need(front, "The front picture"), need(back, "The back picture")];
		const out = options.out ?? `sendvo-${method}-${size}.pdf`;
		makeRoom([out]);
		const made = buildArtwork({
			front: {
				name: basename(frontPath),
				bytes: readBytes(frontPath)
			},
			back: {
				name: basename(backPath),
				bytes: readBytes(backPath)
			}
		}, size, method, options.enlarge ? "enlarge" : "exact");
		for (const stop of made.stops) say(`STOP ${stop}`);
		for (const warning of made.warnings) say(`WARNING ${warning}`);
		if (made.stops.length > 0) return 1;
		say(`Saved ${write(out, made.pdf)}`);
		say(`Two pages, front then back, ${made.facts.artworkIn.width} x ${made.facts.artworkIn.height} in each.`);
		return 0;
	}
};
async function main(argv) {
	forgetFiles();
	try {
		const { values, positionals } = parseArgs({
			args: argv,
			options: OPTIONS,
			allowPositionals: true
		});
		const [name, ...rest] = positionals;
		if (values.help || !name) {
			say(HELP);
			return 0;
		}
		const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : void 0;
		if (!command) throw new BriefError(`There is no "${name}" command. Run with --help to see them.`);
		return await command(rest, values);
	} catch (error) {
		const code = error.code ?? "";
		const isExpected = error instanceof BriefError || code.startsWith("ERR_PARSE_ARGS");
		const { message } = error;
		process.stderr.write(`${isExpected ? message : `The card tool hit a problem it doesn't know: ${message}. If the file came from Sendvo, get it again and save the whole answer.`}\n`);
		return 2;
	}
}

export { main };
