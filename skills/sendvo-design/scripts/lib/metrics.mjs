// Wraps text the way it will print, from letter widths measured in a real browser.

import { filledIn } from "./fields.mjs";
import { LETTERS } from "./letters.mjs";
import { readFileSync } from "node:fs";

var font_widths_default = JSON.parse(readFileSync(new URL("../data/font-widths.json", import.meta.url), "utf8"));

const table = /* @__PURE__ */ new Map();
for (const [face, row] of Object.entries(font_widths_default)) {
	const widths = row.split(" ").map((value) => Number(value) / 1e3);
	table.set(face, new Map(Array.from(LETTERS, (letter, i) => [letter, widths[i]])));
}
const SLACK = 1.012;
const UNKNOWN_LETTER = 1.05;
const EMOJI = 1.4;
function faceName(font) {
	if (typeof font === "object" && "google" in font) return font.google.family;
	return font === "handwritten" ? "Caveat" : "Inter";
}
const faceOf = (how) => `${faceName(how.font)} ${how.weight >= 500 ? 600 : 400}`;
function lineWidth(text, how) {
	const face = faceOf(how);
	const widths = table.get(face);
	if (!widths) throw new Error(`This tool has no letter widths for ${face}. Get the latest Sendvo skills.`);
	let em = 0;
	for (const letter of letters(text.replaceAll("\xA0", " "))) em += (widths.get(letter) ?? guess(letter, widths)) + how.tracking;
	return em * how.sizePx * SLACK;
}
const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" });
const words = new Intl.Segmenter("en", { granularity: "word" });
const SIMPLE = /^[\u0020-\u024F\u2010-\u2026]*$/;
function letters(text) {
	return SIMPLE.test(text) ? text : Array.from(graphemes.segment(text), (part) => part.segment);
}
function guess(letter, widths) {
	const plain = widths.get(letter.normalize("NFD")[0] ?? "");
	if (plain !== void 0) return plain;
	return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(letter) ? EMOJI : UNKNOWN_LETTER;
}
const borrowedLetters = (text) => Array.from(new Set(letters(text.replace(/\s/g, "")))).filter((letter) => !/^\p{sc=Latin}/u.test(letter) && !LETTERS.includes(letter)).join("");
const UNSPACED = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]/u;
function pieces(paragraph) {
	const spaced = paragraph.split(/(?<=[ -])/);
	if (!UNSPACED.test(paragraph)) return spaced;
	return spaced.flatMap((piece) => {
		const made = [];
		for (const { segment } of words.segment(piece)) {
			const last = made.at(-1);
			if (last === void 0 || !(UNSPACED.test(last.at(-1)) || UNSPACED.test(segment[0])) || /^[^\p{L}\p{N}\p{Ps}\p{Pi}]/u.test(segment) || /[\p{Ps}\p{Pi}]$/u.test(last)) made[Math.max(0, made.length - 1)] = (last ?? "") + segment;
			else made.push(segment);
		}
		return made;
	});
}
function wrap(text, how, width) {
	const lines = [];
	for (const paragraph of text.split("\n")) {
		let line = "";
		for (const word of pieces(paragraph)) {
			const next = line + word;
			if (lineWidth(next.trimEnd(), how) <= width) {
				line = next;
				continue;
			}
			if (lineWidth(word.trimEnd(), how) > width) return null;
			lines.push(line.trimEnd());
			line = word;
		}
		lines.push(line.trimEnd());
	}
	return lines;
}
const SNUG = 1.045;
function letteringOf(node) {
	const { fontRef: font, typography: type } = node;
	if (node.textEffect || (node.columns ?? 1) > 1 || font === "serif" || font === "mono") return void 0;
	const how = {
		font,
		weight: type.weight,
		tracking: Number.parseFloat(type.letterSpacing) || 0,
		sizePx: type.sizePx
	};
	return table.has(faceOf(how)) ? how : void 0;
}
function linesOf(node, how) {
	const text = node.textCase === "uppercase" || node.typography.textTransform === "uppercase" ? filledIn(node.text).toUpperCase() : filledIn(node.text);
	return wrap(text, how, node.box.w + .5) ?? wrap(text, how, node.box.w * SNUG);
}

export { borrowedLetters, letteringOf, lineWidth, linesOf };
