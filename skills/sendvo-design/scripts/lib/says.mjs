// Whether a card already says something, going by whole words.

const plain = (text) => text.toLowerCase().replace(/[\s·]+/g, "");
const LETTER = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u;
const DIGIT = /\d/;
const isInWord = (char = "") => LETTER.test(char) || DIGIT.test(char);
function runsOn(text, at) {
	const [before, after, next] = [
		text[at - 1],
		text[at],
		text[at + 1]
	];
	if (isInWord(before) && isInWord(after)) return true;
	if (DIGIT.test(before ?? "")) return after === "%" || /[.,]/.test(after) && DIGIT.test(next);
	return /[.,]/.test(before ?? "") && DIGIT.test(after ?? "") && DIGIT.test(text[at - 2] ?? "");
}
function says(text, words) {
	const wanted = plain(words);
	let said = "";
	const breaks = new Set([0]);
	for (const part of text.toLowerCase().split(/[\s·]+/)) {
		said += part;
		breaks.add(said.length);
	}
	const isBreak = (at) => breaks.has(at) || !runsOn(said, at);
	for (let at = said.indexOf(wanted); at >= 0; at = said.indexOf(wanted, at + 1)) {
		const end = at + wanted.length;
		const isMany = LETTER.test(said[end - 1] ?? "") && said[end] === "s" && isBreak(end + 1);
		if (isBreak(at) && (isBreak(end) || isMany)) return true;
	}
	return false;
}

export { says };
