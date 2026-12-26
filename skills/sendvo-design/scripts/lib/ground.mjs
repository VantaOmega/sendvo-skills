// What is really behind and in front of a piece of text. Panels here are cut to any shape, tilted
// and faded, so boxes alone can't say what a letter prints on. Points can.

function turn({ x, y }, around, degrees) {
	if (!degrees) return {
		x,
		y
	};
	const angle = degrees * Math.PI / 180;
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const [dx, dy] = [x - around.x, y - around.y];
	return {
		x: around.x + dx * cos - dy * sin,
		y: around.y + dx * sin + dy * cos
	};
}
const cornersOf = ({ x, y, w, h }, around = {
	x,
	y
}, degrees = 0) => [
	{
		x,
		y
	},
	{
		x: x + w,
		y
	},
	{
		x: x + w,
		y: y + h
	},
	{
		x,
		y: y + h
	}
].map((corner) => turn(corner, around, degrees));
function meet(a, b, slack) {
	return [a, b].every((corners) => [0, 1].every((side) => {
		const [from, to] = [corners[side], corners[side + 1]];
		const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
		const axis = {
			x: (to.x - from.x) / length,
			y: (to.y - from.y) / length
		};
		const reach = (points) => points.map(({ x, y }) => x * axis.x + y * axis.y);
		const [one, two] = [reach(a), reach(b)];
		const start = Math.max(Math.min(...one), Math.min(...two));
		return Math.min(Math.max(...one), Math.max(...two)) - start > slack;
	}));
}
const lettersOf = (lines, around, degrees = 0) => lines.flatMap(({ x, y, w, h }) => [
	.06,
	.28,
	.5,
	.72,
	.94
].flatMap((across) => [.3, .7].map((down) => turn({
	x: x + w * across,
	y: y + h * down
}, around, degrees))));
function within(node, point) {
	const { x, y, w, h } = node.box;
	const flat = turn(point, node.box, -(node.rotation || 0));
	const [across, down] = [(flat.x - x) / w, (flat.y - y) / h];
	return across >= 0 && across <= 1 && down >= 0 && down <= 1 ? {
		x: across,
		y: down
	} : void 0;
}
function encloses(outline, { x, y }) {
	let winding = 0;
	outline.forEach((from, index) => {
		const to = outline[(index + 1) % outline.length];
		if (from.y <= y === to.y <= y) return;
		if (from.x + (y - from.y) / (to.y - from.y) * (to.x - from.x) > x) winding += to.y > from.y ? 1 : -1;
	});
	return winding !== 0;
}
const FADES = {
	right: ({ x }) => 1 - x,
	left: ({ x }) => x,
	down: ({ y }) => 1 - y,
	up: ({ y }) => y
};
function inks(node, point) {
	if (node.fill === "outline" || (node.opacity ?? 1) <= .6) return false;
	const at = within(node, point);
	if (!at) return false;
	if (node.fadeTo && (FADES[node.fadeTo]?.(at) ?? 1) < .6) return false;
	const middle = Math.hypot((at.x - .5) * 2, (at.y - .5) * 2);
	switch (node.shapeKind) {
		case "rectangle":
		case "rounded-rect": return true;
		case "circle":
		case "oval": return middle <= 1;
		case "burst":
		case "hexagon": return middle <= .85;
		case "diamond": return Math.abs(at.x - .5) + Math.abs(at.y - .5) <= .5;
		case "freeform": return Boolean((node.fillRole || node.fillColor) && node.points && encloses(node.points, at));
		default: return false;
	}
}
function printedAt(nodes, point) {
	for (let index = nodes.length - 1; index >= 0; index--) {
		const node = nodes[index];
		if (node.kind === "shape" ? inks(node, point) : isPicture(node) && within(node, point)) return node;
	}
}
const isPicture = (node) => node.kind === "image" || node.kind === "qr";

export { cornersOf, encloses, lettersOf, meet, printedAt };
