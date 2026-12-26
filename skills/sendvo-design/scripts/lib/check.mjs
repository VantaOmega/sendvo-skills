// Everything that can go wrong with a card before it prints: Sendvo's own rules
// first, then the things a careful designer would catch by eye.

import { BLEED_DESIGN_UNITS, TRACKING_NUMBER_KEY, deliveryMethodForPostcard, formatFor, isFinishedArtworkElementId, isOrphanMailingWhiteShape, isPostalGuideElementId } from "./design-rules.mjs";
import { isStandardMergeField, layout } from "./lettering.mjs";
import { FIELD, likelyFields, unknownField } from "./fields.mjs";
import { findBlanks, linkTrouble } from "./brief.mjs";
import { starterShot } from "./photos.mjs";
import { isOneHome, showsHome } from "./trades.mjs";
import { borrowedLetters, letteringOf, lineWidth, linesOf } from "./metrics.mjs";
import { cornersOf, encloses, lettersOf, meet, printedAt } from "./ground.mjs";
import { hostOf, pageOf } from "./web.mjs";
import { contrastRatio, preflightDesign, resolveColor, samplePhones } from "./drawing.mjs";
import { isLibraryPicture, pictureId } from "./compile.mjs";

const POINTS_PER_UNIT = 72 / 84;
const SAFE = BLEED_DESIGN_UNITS;
const SOFT_PHOTO = 200;
const BLURRY_PHOTO = 120;
const SMALLEST_QR = 63;
const ADVICE = {
	"off-bounds": "Part of this sits past the bleed and will be cut off. Pull it in.",
	"zone-barcode": "This covers the strip where the mailing barcode prints. Move it off.",
	"zone-address": "This covers the space where the address prints. Move it off.",
	"zone-indicia": "This sits in the postage corner. Move it unless it is only a background color.",
	"zone-return": "This sits in the return address corner. Move it unless it is only a background color.",
	"tiny-text": "This is under 8 points and won't print clearly. Make it bigger or cut words.",
	"starter-placeholder": "This is still sample text. Replace it or remove it.",
	"sample-offer": "This is still a sample offer. Put in the real one or take it out.",
	"sample-schedule": "These are still sample days or hours. Put in the real ones or take them out.",
	"stock-stand-in": "This photo stands in for one of the business's own work, team or place. Use a real one.",
	"autofit-pending": "This box is set to shrink its text by itself, which can't be mailed yet. Give it a fixed size.",
	"autofit-overflow": "The text doesn't fit its box at any readable size. Cut words or enlarge the box.",
	"text-overflow-zone": "Long names or extra lines here could run into the mailing area. Leave more room."
};
const RISKY_WORDS = [
	{
		pattern: /\b(final|official|urgent|immediate|legal) (notice|response|attention|action)\b|do not discard|government (program|notice|benefit)|\b(past|amount|balance) due\b|\binvoice (enclosed|attached|number|no\.?|#)|\bthis is (not )?an? (invoice|bill)\b/i,
		message: "This reads like an official notice. Mail that looks like it comes from a government office, a bank or a court can break the law. Say plainly who you are."
	},
	{
		pattern: /\bguaranteed? (results?|savings|approval|returns?|sale|cure)\b|\bpre-?approved\b|\brisk[- ]free\b|\b\d+(\.\d+)?% ?(apr|apy)\b/i,
		message: "A claim like this needs proof or legal disclosures. Confirm it or take it out."
	},
	{
		pattern: /\b(perfect|ideal|great) for (families|couples|singles|retirees|young professionals|christians?)\b|\bno (kids|children)\b|\badults only\b|\bsafe (neighbou?rhood|area|community|street|part of town)\b|\b(exclusive|integrated) neighborhood\b/i,
		message: "For housing, lending or insurance, describe the property or service and not who it is for. Fair housing rules cover this."
	}
];
function check(given, photos = /* @__PURE__ */ new Map()) {
	const design = {
		...given,
		deliveryMethod: deliveryMethodForPostcard(given.size, given.deliveryMethod)
	};
	const findings = [];
	const { hardBlocks, softWarnings } = preflightDesign(design);
	for (const issue of [...hardBlocks, ...softWarnings]) findings.push({
		level: issue.severity === "hard" ? "stop" : "warning",
		code: issue.code,
		message: ADVICE[issue.code] ?? issue.message,
		side: issue.side,
		elementId: issue.elementId,
		text: textOf(design, issue.side, issue.elementId)
	});
	if (!hardBlocks.some((issue) => issue.code === "structural")) for (const side of ["front", "back"]) findings.push(...checkSide(design, side));
	if (Array.isArray(design.front?.elements) && Array.isArray(design.back?.elements)) findings.push(...checkCard(design), ...checkPictures(design, photos));
	const named = new Set(findings.flatMap(({ code, side, elementId }) => /^sample-(contact|qr)$/.test(code) ? [`${side} ${elementId}`] : []));
	const told = findings.filter(({ code, side, elementId }) => code !== "starter-placeholder" || !named.has(`${side} ${elementId}`));
	const rank = {
		stop: 0,
		warning: 1,
		tip: 2
	};
	told.sort((a, b) => rank[a.level] - rank[b.level]);
	return {
		ok: !told.some((finding) => finding.level === "stop"),
		findings: told
	};
}
const isUploadId = (id) => /^upl_[a-z0-9]{18}$/.test(id);
function checkPictures(design, photos) {
	const findings = [];
	const oneHome = isOneHome([...design.front.elements, ...design.back.elements].flatMap((element) => wordsOf(element).map(({ text }) => text)).join(" "));
	for (const side of ["front", "back"]) for (const element of design[side].elements) {
		if (element.kind !== "image") continue;
		const add = (level, code, message) => findings.push({
			level,
			code,
			message,
			side,
			elementId: element.id
		});
		const uploadId = element.uploadId ?? pictureId(element.url);
		const given = photos.get(element.id);
		if (/^YOUR_/i.test(element.id) || uploadId && !isUploadId(uploadId)) {
			add(given ? "tip" : "stop", "sample-picture", given ? `"${uploadId || element.id}" stands in for this photo. Before compile, upload the file to Sendvo and put the uploadId it answers in the brief.` : "This photo is still a placeholder. Copy the uploadId Sendvo answered, which starts with upl_, or pass the file with --photo to look at the card first.");
			if (!given) continue;
		}
		const starter = starterShot(element.url);
		if (starter && !given && oneHome && showsHome(starter.alt)) add("stop", "other-home", `The card is about one home and this gallery photo shows a different one, so people will take it for the home that sold or is for sale. Use a real photo of that home, with permission, or set ${side}.photo to false for a card without one.`);
		const file = given ?? starter;
		if (!file) {
			if (isLibraryPicture(element.url)) add("tip", "picture-unseen", "This picture joins the card inside Sendvo, so it wasn't checked here. Pass the file with --photo to check how sharp it prints, or look at the draft.");
			continue;
		}
		const across = element.box.w / file.width;
		const down = element.box.h / file.height;
		const units = element.objectFit === "contain" ? Math.min(across, down) : Math.max(across, down);
		const sharpness = Math.floor(84 / (units * (element.cropZoom ?? 1)));
		if (sharpness >= SOFT_PHOTO) continue;
		if (!given) {
			if (sharpness < BLURRY_PHOTO) add("warning", "soft-photo", `This starter photo prints at ${sharpness} per inch here, which looks soft up close. Choose another photo, a layout that shows it smaller, or the user's own picture.`);
			continue;
		}
		const need = Math.ceil(SOFT_PHOTO / sharpness * file.width);
		add(sharpness < BLURRY_PHOTO ? "stop" : "warning", "soft-photo", `This photo is ${file.width} x ${file.height} pixels and prints at ${sharpness} per inch here, which looks ${sharpness < BLURRY_PHOTO ? "blurry" : "a little soft"}. Use a version at least ${need} pixels wide.`);
	}
	return findings;
}
function textOf(design, side, id) {
	if (!side || !id) return void 0;
	const element = design[side].elements.find((item) => item.id === id);
	const text = element?.kind === "text" ? element.text : void 0;
	return text ? short(text) : void 0;
}
const short = (text) => {
	const line = text.replace(/\s+/g, " ").trim();
	return line.length > 60 ? `${line.slice(0, 57)}...` : line;
};
const SOME = .15;
const HALF = .5;
function checkSide(design, side) {
	const findings = [];
	const { designW, designH } = formatFor(design.size);
	const { nodes } = layout(design, side, design.size);
	const add = (level, code, message, node) => findings.push({
		level,
		code,
		message,
		side,
		elementId: node?.id,
		text: node?.kind === "text" ? short(node.text) : void 0
	});
	const placed = [];
	const unmeasured = [];
	nodes.forEach((node, index) => {
		if (isPostalGuideElementId(node.id) || isFinishedArtworkElementId(node.id)) return;
		if (node.kind === "qr") {
			if (Math.min(node.box.w, node.box.h) < SMALLEST_QR) add("warning", "small-qr", "This QR code is under 0.75 inch. Phones will struggle with it.", node);
			const trouble = linkTrouble(node.value);
			if (trouble) add("stop", "qr-link", trouble, node);
			if (outside(cornersOf(node.box, node.box, node.rotation), designW, designH, SAFE - 3)) add("warning", "near-edge", "This QR code is within 1/8 inch of the cut line. Move it in.", node);
			const above = nodes.slice(index + 1);
			const hidden = share(gridOf(node), (point) => printedAt(above, point));
			if (hidden > 0) add(hidden >= SOME ? "stop" : "warning", "hidden-qr", hidden >= SOME ? "Something covers this QR code, so phones can't read it. Move one of them, or bring the code to the front." : "Something sits on the edge of this QR code and may stop it scanning. Move them apart.", node);
			return;
		}
		if (node.kind === "shape" && side === "back") {
			if (isOrphanMailingWhiteShape(node, design.size, design.deliveryMethod)) add("warning", "white-shape", "A white box this close to the mailing panel is removed in print. Tint it slightly or move it.", node);
			return;
		}
		if (node.kind !== "text" || !node.text.trim()) return;
		const measured = measure(node);
		if (measured === "too-wide") {
			add("stop", "word-too-wide", "A word here is wider than its box and will be cut or broken. Make the text smaller or the box wider.", node);
			return;
		}
		if (!measured) unmeasured.push(node);
		const { corners, letters } = measured ?? spread(node, [node.box]);
		const over = nodes.slice(index + 1);
		const covered = share(letters, (point) => printedAt(over, point));
		if (covered >= SOME) {
			add(design[side].elements.find((item) => item.id === node.id)?.removable === false ? "tip" : "warning", "hidden-text", covered > .95 ? "Something solid covers this text, so it won't show. Fine if the template left it behind. If you want it read, bring it to the front." : "Something covers part of this text. Move one of them, or bring the text to the front.", node);
			if (covered > .95) return;
		}
		if (measured) {
			placed.push(measured);
			if (outside(corners, designW, designH, SAFE)) {
				const cut = outside(corners, designW, designH, 0);
				add(cut ? "stop" : "warning", cut ? "cut-off" : "near-edge", cut ? "This text runs past the cut line." : "This text is within 1/8 inch of the cut line. Move it in.", node);
			}
		}
		checkGround(design, nodes.slice(0, index), node, letters, add);
	});
	if (unmeasured.length > 0) findings.push({
		level: "tip",
		code: "not-measured",
		side,
		text: short(unmeasured.map((node) => node.text).join(" / ")),
		message: "This text is curved, in columns or in a font this tool doesn't measure, so whether it fits wasn't checked. Look at it in the preview."
	});
	for (let i = 0; i < placed.length; i += 1) for (let j = i + 1; j < placed.length; j += 1) {
		const [a, b] = [placed[i], placed[j]];
		if (!meet(a.corners, b.corners, 2)) continue;
		const mixed = Math.max(share(b.letters, (point) => encloses(a.corners, point)), share(a.letters, (point) => encloses(b.corners, point)));
		add(mixed >= HALF ? "stop" : "warning", "text-overlap", `This text ${mixed >= HALF ? "prints on top of" : "runs into"} "${short(a.node.text)}".`, b.node);
	}
	return findings;
}
function measure(node) {
	const { typography: type } = node;
	const how = letteringOf(node);
	const lines = how && linesOf(node, how);
	if (!lines) return lines === null ? "too-wide" : void 0;
	const line = type.sizePx * type.lineHeight;
	const air = Math.max(0, line - type.sizePx * .8) / 2;
	return spread(node, lines.map((words, row) => {
		const w = Math.min(lineWidth(words, how), node.box.w);
		const slack = {
			center: .5,
			right: 1
		}[node.textAlign] ?? 0;
		return {
			x: node.box.x + (node.box.w - w) * slack,
			y: node.box.y + row * line + air,
			w,
			h: line - air * 2
		};
	}));
}
function spread(node, lines) {
	const [x, y] = [Math.min(...lines.map((at) => at.x)), Math.min(...lines.map((at) => at.y))];
	return {
		node,
		corners: cornersOf({
			x,
			y,
			w: Math.max(...lines.map((at) => at.x + at.w)) - x,
			h: Math.max(...lines.map((at) => at.y + at.h)) - y
		}, node.box, node.rotation),
		letters: lettersOf(lines.filter(({ w }) => w > 0), node.box, node.rotation)
	};
}
const outside = (corners, w, h, margin) => corners.some(({ x, y }) => x < margin - .5 || y < margin - .5 || x > w - margin + .5 || y > h - margin + .5);
const gridOf = ({ box, rotation }) => {
	return lettersOf(Array.from({ length: 5 }, (_, row) => ({
		...box,
		y: box.y + row * box.h / 5,
		h: box.h / 5
	})), box, rotation);
};
const share = (points, test) => points.filter(test).length / Math.max(points.length, 1);
function hexOf(role, design) {
	return role ? resolveColor(role, "print", design.paletteOverride) : void 0;
}
function checkGround(design, below, node, letters, add) {
	const grounds = letters.map((point) => printedAt(below, point));
	const on = (test) => grounds.filter(test).length / Math.max(grounds.length, 1);
	if (on((ground) => ground?.kind === "qr") > 0) add("warning", "text-overlap", "This text runs into the QR code, so it may not scan.", node);
	if (on((ground) => ground?.kind === "image") >= SOME) add("tip", "text-on-photo", "This text sits right on a photo. Check it is easy to read, or put a solid panel behind it.", node);
	const isHex = (color) => /^#[0-9a-f]{6}$/i.test(color ?? "");
	const color = node.color ?? hexOf(node.colorRole, design);
	if (!isHex(color)) return;
	const points = node.typography.sizePx * POINTS_PER_UNIT;
	const large = points >= 18 || points >= 14 && node.typography.weight >= 600;
	const colors = grounds.map((ground) => {
		if (!ground) return hexOf("paper", design);
		if (ground.kind !== "shape") return void 0;
		const filled = ground.shapeKind === "freeform";
		return (filled ? ground.fillColor : ground.color) ?? hexOf(filled && ground.fillRole || ground.colorRole, design);
	});
	const ratioOn = (ground) => contrastRatio(color, ground);
	const hard = colors.filter(isHex).filter((ground) => ratioOn(ground) < (large ? 3 : 4.5));
	if (hard.length / Math.max(grounds.length, 1) < SOME) return;
	const worst = hard.reduce((a, b) => ratioOn(b) < ratioOn(a) ? b : a);
	add("warning", "low-contrast", `${color} on ${worst} is hard to read (contrast ${ratioOn(worst).toFixed(1)}, aim for ${large ? 3 : 4.5} or more).`, node);
}
function checkCard(design) {
	const findings = [];
	const everything = [];
	let hasQr = false;
	let flatArtwork = false;
	let opens;
	for (const side of ["front", "back"]) {
		let words = 0;
		let biggest = 0;
		let isEmpty = true;
		for (const element of design[side].elements) {
			if (isPostalGuideElementId(element.id)) continue;
			if (element.kind !== "shape" && (element.kind !== "text" || element.text?.trim())) isEmpty = false;
			if (isFinishedArtworkElementId(element.id) || element.id.startsWith("pdfimport-bg-")) {
				flatArtwork = true;
				continue;
			}
			if (element.kind === "qr") {
				hasQr = true;
				if (findBlanks(element.value).length > 0 || /[{}]/.test(element.value) || SAMPLE_SITE.test(element.value) || /YOUR[-_]/i.test(element.value)) findings.push({
					level: "stop",
					code: "sample-qr",
					message: `This QR code still opens the sample address ${short(element.value)}. Put in the real page.`,
					side,
					elementId: element.id
				});
				else if (!linkTrouble(element.value)) {
					const page = pageOf(element.value);
					if (page !== hostOf(page)) opens = {
						side,
						elementId: element.id,
						page
					};
				}
			}
			for (const { text, tokens } of wordsOf(element)) {
				const found = (level, code, message) => findings.push({
					level,
					code,
					message,
					side,
					elementId: element.id,
					text: short(text)
				});
				everything.push(text);
				const borrowed = borrowedLetters(text);
				if (borrowed) found("tip", "borrowed-letters", `Another font may fill in for ${short(borrowed)}. Look at these letters on the draft in Sendvo before approving.`);
				words += text.split(/\s+/).length;
				checkWords(design, text, tokens, found);
			}
			if (element.kind === "text") biggest = Math.max(biggest, element.sizePx ?? 0);
		}
		if (isEmpty) findings.push({
			level: side === "front" ? "stop" : "warning",
			code: "empty-side",
			side,
			message: side === "front" ? "The front has no words and no picture." : "The back has no words and no picture beside the mailing area. Say who sent the card and what to do next."
		});
		if (side === "front" && biggest > 0 && biggest * POINTS_PER_UNIT < 22) findings.push({
			level: "tip",
			code: "quiet-front",
			side,
			message: "Nothing on the front is bigger than 22 points. One line should win from across a room."
		});
		if (side === "front" && words > 75) findings.push({
			level: "tip",
			code: "wordy-front",
			side,
			message: `The front has ${words} words. Move the details to the back.`
		});
	}
	const copy = everything.join("\n");
	if (flatArtwork) findings.push({
		level: "tip",
		code: "artwork-not-read",
		message: "Part of this card is one flat picture, so its words, contrast and phone number weren't checked. Read it on the preview."
	});
	else if (!hasQr && !/\d{3}[^\d]{0,3}\d{4}|[a-z0-9-]{2,}\.[a-z]{2,}(?=[/\s,.;)]|$)/i.test(copy)) findings.push({
		level: "warning",
		code: "no-next-step",
		message: "The card has no phone number, website or QR code, so nobody can respond."
	});
	const printed = [...copy.matchAll(ADDRESS)].map(([address]) => pageOf(address));
	if (opens && printed.length > 0 && printed.every((each) => each === hostOf(each))) {
		const { page, ...where } = opens;
		findings.push({
			...where,
			level: "tip",
			code: "other-page",
			message: `The code opens ${short(page)}, but anyone who types ${printed[0]} gets the home page. If they should see the same page, print a short address that opens it: back.qr.label in a brief.`
		});
	}
	return findings;
}
const ADDRESS = /(?<![@\w.-])(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s,;)]*[^\s,;).])?(?![\w@-])/gi;
const SAMPLE_SITE = /\.example\b|\bexample\.(com|org|net)\b/i;
function wordsOf(element) {
	if (element.kind === "text") return element.text ? [{
		text: element.text,
		tokens: element.tokens ?? []
	}] : [];
	if (element.kind !== "table") return [];
	return element.cells.flat().flatMap(({ text, tokens }) => text ? [{
		text,
		tokens: tokens ?? []
	}] : []);
}
const READS_BROKEN = /\s[\s,.!?;:'’]|^[\s,.!?;:'’]+\S|[\s,]$/;
function checkWords(design, given, tokens, found) {
	const text = given.replace(/\s+/g, " ");
	if (findBlanks([text, ...tokens.flatMap(({ fallback }) => fallback ?? [])]).length > 0) found("stop", "blank", "This still has a blank to fill in.");
	if (/\{\{|\}\}|\{\s*\w+\s*\}/.test(text.replace(FIELD, ""))) found("stop", "merge-field", "This {{field}} is missing a brace, so it would print as typed. Write it like {{first_name}}.");
	for (const [, name] of text.matchAll(FIELD)) {
		if (name === "__tracking_number" && design.trackingNumber) continue;
		if (design.deliveryMethod === "eddm") found("stop", "merge-field", "Every Door Direct Mail has no names or addresses, so {{fields}} can't be filled in. Use a line that fits everyone.");
		else if (!isStandardMergeField(name) && !tokens.some(({ key }) => key === name)) found("stop", "merge-field", unknownField(name));
		else if (!isStandardMergeField(name) && likelyFields(name).length > 0) found("warning", "own-field", `${unknownField(name)} Keep it only if the user's own list has that column.`);
		else if (!isStandardMergeField(name)) {
			const bare = given.replace(FIELD, (all, key) => key === name ? "" : all);
			if (READS_BROKEN.test(bare)) found("warning", "own-field", `A row of the list with no {{${name}}} prints "${bare}". Make sure every row has one, or give {{${name}}} a line of its own.`);
			else found("tip", "own-field", `{{${name}}} is one of your own list's columns. A row without a value prints nothing there. See how that reads with preview --blank.`);
		}
	}
	if (samplePhones(text).length > 0 || SAMPLE_SITE.test(text)) found("stop", "sample-contact", "This is a sample phone number or website. Put in the real one.");
	if (/\bsample (review|figures?|testimonial|quote|text)\b|\buse your own\b/i.test(text)) found("stop", "sample-text", "This is still a sample. Use a real one or take it out.");
	if (/\b(licen[cs]e|lic|nmls|dre|mls|reg)\b[^\d\n]{0,8}0{4,}\b/i.test(text)) found("stop", "sample-license", "This license number is all zeros. Put in the real one.");
	for (const { pattern, message } of RISKY_WORDS) if (pattern.test(text)) found("warning", "wording", message);
}

export { check };
