// Makes a headline as large as its space on the front allows.

import { formatFor } from "./design-rules.mjs";
import { filledIn } from "./fields.mjs";
import { CARRIED, LITTLE, breaks } from "./lines.mjs";
import { lineWidth } from "./metrics.mjs";

const LEADING = .94;
const SNUG = .985;
function fillPoster({ front, size }, headline, isOnPhoto) {
	const item = front.elements.find(({ id }) => id === "f-title");
	if (!item?.text || !item.font) return;
	const { designW, designH } = formatFor(size);
	const scale = size === "4x6" ? 2 / 3 : 1;
	const strip = scale === 1 ? 80 : 104;
	const [top, tall, most] = isOnPhoto ? [
		designH - 226 * scale,
		160 * scale,
		118 * scale
	] : [
		80 * scale,
		designH - (72 + strip + 114) * scale,
		230 * scale
	];
	const { box } = item;
	const isAlone = !front.elements.some((other) => other.kind === "text" && other.box.x > box.x + box.w && other.box.y < top + tall && other.box.y + other.box.h > top);
	const width = isOnPhoto && isAlone ? designW - box.x * 2 : box.w;
	const how = {
		font: item.font,
		weight: 600,
		tracking: -.01,
		sizePx: 1
	};
	let best = {
		worth: 0,
		text: "",
		sizes: [],
		high: 0
	};
	for (const text of breaks(headline, 4)) {
		const lines = text.split("\n");
		const widest = lines.map((line) => width * SNUG / lineWidth(filledIn(line).toUpperCase(), how));
		const highAt = (cap) => widest.reduce((sum, line) => sum + Math.min(cap, line), 0) * LEADING + 3;
		let cap = most;
		while (cap > 8 && highAt(cap) > tall) cap -= 1;
		const sizes = widest.map((line) => Math.floor(Math.min(cap, line)));
		const worth = sizes.reduce((sum, line) => sum + line, 0) / lines.length * (lines.some((line) => LITTLE.test(line)) || lines.slice(1).some((line) => CARRIED.test(line)) ? .8 : 1);
		if (worth > best.worth) best = {
			worth,
			text,
			sizes,
			high: highAt(cap)
		};
	}
	const base = Math.min(...best.sizes);
	if (!best.text || base <= (item.sizePx ?? 0)) return;
	let at = 0;
	const ranges = best.text.split("\n").flatMap((line, i) => {
		const start = at;
		at += line.length + 1;
		const sizePx = best.sizes[i];
		return sizePx > base ? [{
			start,
			end: start + line.length,
			sizePx
		}] : [];
	});
	const middle = box.y + box.h / 2;
	const y = Math.min(Math.max(middle - best.high / 2, top), top + tall - best.high);
	const { inlineStyleRanges: _, ...rest } = item;
	front.elements[front.elements.indexOf(item)] = {
		...rest,
		text: best.text,
		sizePx: base,
		box: {
			...box,
			y,
			w: width,
			h: best.high
		},
		...ranges.length > 0 && { inlineStyleRanges: ranges }
	};
}

export { fillPoster };
