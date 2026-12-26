// Breaks a headline into lines that read well, so no small word is left on its own.

const SMALL = /(?:^|\s)(?:an?|the|of|to|in|on|at|for|and|or|your|our|my|with|from|is|by|&)$/i;
const LITTLE = /^(?:an?|and|are|as|at|be|by|can|do|for|from|had|has|have|i|if|in|is|it|my|of|on|or|our|that|the|this|to|was|we|with|you|your)$/i;
const CARRIED = /^(?:us|me|them)\b/i;
const AHEAD = /[.!?]\s+\S+$/;
const CUT = new RegExp(`(?:\\d(?:\\n)(?:[ap]\\.?m\\b|off\\b|minutes?\\b|hours?\\b|days?\\b|years?\\b|miles?\\b)|\\b(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\\.?\\n\\d)`, "gi");
function stacked(words, lines) {
	let best = {
		cost: Infinity,
		text: words.join(" ")
	};
	const lengthOf = (from, to) => words.slice(from, to).reduce((sum, word) => sum + word.length + 1, -1);
	const place = (from, left, done) => {
		if (lengthOf(from, words.length) / left - 1 >= best.cost) return;
		if (left > 1) {
			for (let end = from + 1; end <= words.length - left + 1; end += 1) {
				if (lengthOf(from, end) >= best.cost) break;
				place(end, left - 1, [...done, words.slice(from, end).join(" ")]);
			}
			return;
		}
		const all = [...done, words.slice(from).join(" ")];
		const widest = Math.max(...all.map((line) => line.length));
		const loose = all.reduce((sum, line) => sum + (widest - line.length) ** 2, 0) / 40;
		const text = all.join("\n");
		const poor = all.slice(0, -1).filter((line) => SMALL.test(line) || AHEAD.test(line)).length + all.slice(0, -1).filter((line) => !SMALL.test(line) && LITTLE.test(line)).length + all.slice(1).filter((line) => CARRIED.test(line)).length + (text.match(CUT)?.length ?? 0);
		const cost = widest + loose + poor * 6 + (all.at(-1).length <= 3 ? 3 : 0);
		if (cost < best.cost) best = {
			cost,
			text
		};
	};
	place(0, lines, []);
	return best.text;
}
function breaks(text, most) {
	if (text.includes("\n")) return [text];
	const words = text.trim().split(/\s+/);
	return Array.from({ length: Math.min(words.length, most) }, (_, i) => stacked(words, i + 1));
}

export { CARRIED, LITTLE, breaks, stacked };
