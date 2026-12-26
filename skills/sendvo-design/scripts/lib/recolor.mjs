// Fills a front with the business's main color, and keeps what is on it readable.

import { layout } from "./lettering.mjs";
import { contrast } from "./layout-parts.mjs";
import { printedAt } from "./ground.mjs";

const roleOf = (item) => item?.kind === "shape" ? item.fillRole || item.colorRole : void 0;
const GLYPH = 40;
function fillWithMain(design, main) {
	const { elements } = design.front;
	const { nodes } = layout(design, "front", design.size);
	const behind = roleOf(nodes.find(({ id }) => id === "bg"));
	if (behind === main) return;
	if (behind !== "ink" && shareOf(nodes, main) >= shareOf(nodes, "ink")) return;
	const swapped = (role) => role === "ink" ? main : role === main ? "ink" : role;
	const colors = design.paletteOverride;
	const onMain = contrast(colors.ink, colors[main]) >= 4.5 ? "ink" : "paper";
	const grounds = new Map(nodes.map((node, i) => {
		const { x, y, w, h } = node.box;
		const under = printedAt(nodes.slice(0, i), {
			x: x + w / 2,
			y: y + h / 2
		});
		return [node.id, swapped(roleOf(under))];
	}));
	for (const item of elements) {
		const ground = grounds.get(item.id);
		const isGlyph = item.kind === "shape" && Math.max(item.box.w, item.box.h) <= GLYPH;
		if (item.kind === "text" || isGlyph && roleOf(item) === "paper") {
			if (ground === main) paint(item, onMain);
			else if (ground === "ink") paint(item, "paper");
		} else if (item.kind === "shape") paint(item, swapped(roleOf(item)));
	}
}
function paint(item, role) {
	if (item.kind !== "text" && item.kind !== "shape") return;
	if (!role) return;
	if (item.colorRole) item.colorRole = role;
	if (item.kind === "shape" && item.fillRole) item.fillRole = role;
}
function shareOf(nodes, role) {
	const { w, h } = nodes.find(({ id }) => id === "bg")?.box ?? {
		w: 924,
		h: 504
	};
	let count = 0;
	for (let x = 12; x < w; x += 24) for (let y = 12; y < h; y += 24) if (roleOf(printedAt(nodes, {
		x,
		y
	})) === role) count += 1;
	return count;
}

export { fillWithMain };
