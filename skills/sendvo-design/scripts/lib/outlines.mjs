// Makes the outlines of a card's cut shapes short. An assistant sends every point of them to
// Sendvo itself, so a point nobody can see in print only costs the user time.

const UNSEEN = .2;
const HARDLY_SEEN = .42;
const LONG = 100;
function shorten(line, slack) {
	const keep = new Set([0, line.length - 1]);
	const spans = [[0, line.length - 1]];
	while (spans.length > 0) {
		const [start, end] = spans.pop();
		const [from, to] = [line[start], line[end]];
		const [dx, dy] = [to.x - from.x, to.y - from.y];
		const length = dx * dx + dy * dy;
		let [worst, far] = [slack, -1];
		for (let i = start + 1; i < end; i++) {
			const { x, y } = line[i];
			const along = length ? ((x - from.x) * dx + (y - from.y) * dy) / length : 0;
			const t = Math.max(0, Math.min(1, along));
			const away = Math.hypot(x - from.x - t * dx, y - from.y - t * dy);
			if (away > worst) [worst, far] = [away, i];
		}
		if (far < 0) continue;
		keep.add(far);
		spans.push([start, far], [far, end]);
	}
	return line.filter((_, i) => keep.has(i));
}
function isCircle(line, w, h) {
	const r = w / 2;
	return line.length >= 16 && Math.abs(w - h) < .5 && line.every(({ x, y }) => Math.abs(Math.hypot(x - r, y - h / 2) - r) < UNSEEN);
}
const PIXEL = .875;
const toPixel = (value) => Math.round(value / PIXEL) * PIXEL;
const share = (value, whole) => Number((value / whole).toFixed(whole > 120 ? 4 : 3));
const elementsOf = ({ front, back }) => [...front.elements, ...back.elements];
const outlinePoints = (design) => elementsOf(design).reduce((sum, element) => sum + (element.kind === "shape" ? element.points?.length ?? 0 : 0), 0);
function shortenOutlines(design) {
	for (const element of elementsOf(design)) {
		if (element.kind !== "shape" || element.shapeKind !== "freeform" || !element.points) continue;
		const { w, h } = element.box;
		const line = element.points.map(({ x, y }) => ({
			x: x * w,
			y: y * h
		}));
		if (element.fillRole !== void 0 && element.fillRole === element.colorRole && isCircle(line, w, h)) {
			element.shapeKind = "circle";
			const { x, y } = element.box;
			const size = toPixel(w);
			const at = (start) => toPixel(start + (w - size) / 2);
			element.box = {
				x: at(x),
				y: at(y),
				w: size,
				h: size
			};
			for (const key of [
				"points",
				"fillRole",
				"strokeWidth"
			]) delete element[key];
			continue;
		}
		let short = shorten(line, UNSEEN);
		if (short.length > LONG) short = shorten(line, HARDLY_SEEN);
		element.points = short.map(({ x, y }) => ({
			x: share(x, w),
			y: share(y, h)
		}));
	}
}

export { outlinePoints, shortenOutlines };
