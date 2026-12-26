// The colors, shapes and blocks that card layouts are built from.

import { BLEED_DESIGN_UNITS } from "./design-rules.mjs";
import { applyListMarkers, freeIn, isCalendarDate, lineWidthPx, measureTextHeight, oneLine, piecesIn, samePiece, sameWords, sentenceAround, splitOffer } from "./lettering.mjs";

const TOLERANCE = .1;
const radians = (degrees) => degrees * Math.PI / 180;
function arc(cx, cy, r, from, to, ry = r) {
	const step = 2 * Math.acos(1 - TOLERANCE / Math.max(r, ry, 1));
	const n = Math.max(2, Math.ceil(Math.abs(radians(to - from)) / step));
	return Array.from({ length: n + 1 }, (_, i) => {
		const angle = radians(from + (to - from) * i / n);
		return [cx + r * Math.cos(angle), cy + ry * Math.sin(angle)];
	});
}
const circle = (cx, cy, r) => arc(cx, cy, r, 0, 360).slice(0, -1);
const band = (cx, cy, r, width, from, to) => [...arc(cx, cy, r + width, from, to), ...arc(cx, cy, r, to, from)];
function curve(a, b, c, d) {
	const reach = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(d[0] - c[0], d[1] - c[1]);
	const n = Math.min(80, Math.max(6, Math.ceil((reach + Math.hypot(c[0] - b[0], c[1] - b[1])) / 9)));
	return Array.from({ length: n + 1 }, (_, i) => {
		const t = i / n;
		const [p, q, r, s] = [
			(1 - t) ** 3,
			3 * t * (1 - t) ** 2,
			3 * t * t * (1 - t),
			t ** 3
		];
		return [p * a[0] + q * b[0] + r * c[0] + s * d[0], p * a[1] + q * b[1] + r * c[1] + s * d[1]];
	});
}
function bow(a, b, depth) {
	const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
	const length = Math.hypot(dx, dy);
	const [nx, ny] = [-dy / length * depth * 1.333, dx / length * depth * 1.333];
	return curve(a, [a[0] + dx * .3 + nx, a[1] + dy * .3 + ny], [a[0] + dx * .7 + nx, a[1] + dy * .7 + ny], b);
}
function wave(x0, x1, y, height, cycles = 1, phase = 0) {
	const n = Math.ceil((x1 - x0) / 6);
	return Array.from({ length: n + 1 }, (_, i) => {
		const t = i / n;
		return [x0 + (x1 - x0) * t, y + height * Math.sin(2 * Math.PI * (cycles * t + phase))];
	});
}
function scallops(x0, x1, y, size, lift = 1) {
	const n = Math.round((x1 - x0) / size);
	const step = (x1 - x0) / n;
	return Array.from({ length: n }, (_, i) => arc(x0 + step * (i + .5), y, step / 2, 180, 180 + 180 * lift)).flat();
}
function torn(x, y0, y1, depth, seed = 7) {
	let state = seed;
	const next = () => {
		state = state * 16807 % 2147483647;
		return state / 2147483647 - .5;
	};
	const points = [];
	let ragged = 0;
	for (let y = y0; y < y1; y += 2.5 + 3 * (next() + .5)) {
		const slow = Math.sin(y / 58 + seed) * .5 + Math.sin(y / 21 + seed * 2) * .26;
		ragged = ragged * .62 + next() * .4;
		points.push([x + depth * (slow + ragged), y]);
	}
	return [...points, [x, y1]];
}
const upright = (path) => path.map(([x, y]) => [-y, x]);
function rounded(x, y, w, h, radius) {
	const r = Math.min(radius, w / 2, h / 2);
	return [
		...arc(x + r, y + r, r, 180, 270),
		...arc(x + w - r, y + r, r, 270, 360),
		...arc(x + w - r, y + h - r, r, 0, 90),
		...arc(x + r, y + h - r, r, 90, 180)
	];
}
function plaque(x, y, w, h, r) {
	return [
		...arc(x, y, r, 90, 0),
		...arc(x + w, y, r, 180, 90),
		...arc(x + w, y + h, r, 270, 180),
		...arc(x, y + h, r, 0, -90)
	];
}
function ticket(x, y, w, h, tear, notch = 12, corner = 8) {
	return [
		...arc(x + corner, y + corner, corner, 180, 270),
		...arc(x + w - corner, y + corner, corner, 270, 360),
		...arc(x + w, tear, notch, 270, 90),
		...arc(x + w - corner, y + h - corner, corner, 0, 90),
		...arc(x + corner, y + h - corner, corner, 90, 180),
		...arc(x, tear, notch, 90, -90)
	];
}
const counterfoil = (x, y, w, h, tear, notch = 12, corner = 8) => [
	...arc(x, tear, notch, 90, 0),
	...arc(x + w, tear, notch, 180, 90),
	...arc(x + w - corner, y + h - corner, corner, 0, 90),
	...arc(x + corner, y + h - corner, corner, 90, 180)
];
function tag(x, y, w, h, hole = 8) {
	const s = Math.min(w * .26, 46);
	return withHole([
		[x + s, y],
		[x + w - s, y],
		[x + w, y + s],
		...arc(x + w - 8, y + h - 8, 8, 0, 90),
		...arc(x + 8, y + h - 8, 8, 90, 180),
		[x, y + s]
	], circle(x + w / 2, y + 22, hole));
}
function ribbon(x, y, w, h, cut = "both") {
	const d = h * .38;
	return [
		[x, y],
		[x + w, y],
		...cut === "left" ? [] : [[x + w - d, y + h / 2]],
		[x + w, y + h],
		[x, y + h],
		...cut === "right" ? [] : [[x + d, y + h / 2]]
	];
}
function petals(cx, cy, r, count = 20) {
	const turn = 360 / count;
	const size = r * Math.sin(radians(turn / 2));
	return Array.from({ length: count }, (_, i) => {
		const middle = turn * i;
		return arc(cx + r * Math.cos(radians(middle)), cy + r * Math.sin(radians(middle)), size, middle - 90, middle + 90);
	}).flat();
}
function burst(cx, cy, r, inner = .88, count = 26) {
	return Array.from({ length: count * 2 }, (_, i) => {
		const radius = i % 2 ? r * inner : r;
		const angle = radians(180 * i / count);
		return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
	});
}
function sparkle(cx, cy, r) {
	const tips = [
		[cx, cy - r],
		[cx + r * .72, cy],
		[cx, cy + r],
		[cx - r * .72, cy]
	];
	const waist = r * .13;
	return tips.flatMap((tip, i) => {
		const angle = radians(-45 + 90 * i);
		return [tip, [cx + waist * Math.cos(angle), cy + waist * Math.sin(angle)]];
	});
}
const swash = (x, y, w, thick) => [...curve([x, y + thick], [x + w * .3, y - thick * .6], [x + w * .72, y - thick * .9], [x + w, y]), ...curve([x + w, y], [x + w * .7, y + thick * .35], [x + w * .34, y + thick * .7], [x, y + thick])];
function rays(cx, cy, r, count, from = 0, to = 360) {
	const turn = (to - from) / count;
	return Array.from({ length: count }, (_, i) => {
		const a = radians(from + turn * i);
		const b = radians(from + turn * (i + .5));
		return [
			[cx, cy],
			[cx + r * Math.cos(a), cy + r * Math.sin(a)],
			[cx + r * Math.cos(b), cy + r * Math.sin(b)]
		];
	});
}
const at = (path, x, y, size) => path.map(([px, py]) => [x + px * size, y + py * size]);
const handset = (x, y, size) => at([
	...curve([.08, .16], [.07, .1], [.1, .06], [.16, .06]),
	...curve([.3, .06], [.35, .06], [.37, .09], [.38, .13]),
	...curve([.43, .32], [.44, .36], [.43, .39], [.4, .42]),
	...curve([.31, .49], [.38, .62], [.41, .65], [.53, .71]),
	...curve([.6, .61], [.63, .58], [.66, .57], [.7, .58]),
	...curve([.89, .63], [.93, .64], [.96, .67], [.96, .72]),
	...curve([.96, .86], [.96, .92], [.92, .95], [.86, .94]),
	...curve([.86, .94], [.44, .9], [.12, .58], [.08, .16])
], x, y, size);
const pointer = (x, y, size) => [
	[.04, .4],
	[.56, .4],
	[.56, .12],
	[.98, .5],
	[.56, .88],
	[.56, .6],
	[.04, .6]
].map(([u, v]) => [x + u * size, y + v * size]);
const envelope = (x, y, size) => at(withHole(rounded(.04, .18, .92, .64, .08), [
	[.12, .24],
	[.5, .54],
	[.88, .24],
	[.88, .33],
	[.5, .63],
	[.12, .33]
]), x, y, size);
function calendar(x, y, size) {
	const day = (column, row) => at(rounded(.24 + column * .2, .47 + row * .2, .12, .12, .02), 0, 0, 1);
	const holes = [
		0,
		1,
		2
	].flatMap((column) => [day(column, 0), day(column, 1)]);
	const tab = (left) => [
		[left, .16],
		[left, .04],
		[left + .1, .04],
		[left + .1, .16]
	];
	const page = [
		[.18, .16],
		...tab(.26),
		...tab(.64),
		...arc(.84, .24, .08, 270, 360),
		...arc(.84, .86, .08, 0, 90),
		...arc(.16, .86, .08, 90, 180),
		...arc(.16, .24, .08, 180, 270)
	];
	return at([...holes, rounded(.16, .32, .68, .06, .02)].reduce(withHole, page), x, y, size);
}
const bubble = (x, y, size) => at([
	.3,
	.5,
	.7
].map((dot) => circle(dot, .42, .06)).reduce(withHole, [
	[.24, .72],
	...arc(.22, .58, .14, 90, 180),
	...arc(.22, .24, .14, 180, 270),
	...arc(.78, .24, .14, 270, 360),
	...arc(.78, .58, .14, 0, 90),
	[.48, .72],
	[.24, .94]
]), x, y, size);
const checkmark = (cx, cy, r) => withHole(circle(cx, cy, r), at([
	[-.5, .02],
	[-.34, -.14],
	[-.12, .1],
	[.36, -.4],
	[.52, -.24],
	[-.12, .42]
], cx, cy, r));
function turned(path, cx, cy, degrees) {
	const [cos, sin] = [Math.cos(radians(degrees)), Math.sin(radians(degrees))];
	return path.map(([x, y]) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]);
}
const area = (path) => path.reduce((sum, [x, y], i) => {
	const [nx, ny] = path[(i + 1) % path.length];
	return sum + x * ny - nx * y;
}, 0);
function withHole(outer, hole) {
	const [x, y] = outer[0];
	const away = ([px, py]) => Math.hypot(px - x, py - y);
	const ring = area(outer) * area(hole) > 0 ? [...hole].reverse() : [...hole];
	const near = ring.reduce((best, point, i) => away(point) < away(ring[best]) ? i : best, 0);
	const inner = [...ring.slice(near), ...ring.slice(0, near)];
	return [
		...outer,
		outer[0],
		...inner,
		inner[0]
	];
}
function trimmed(path, [x, y, w, h]) {
	const edges = [
		[
			(p) => p[0] >= x,
			0,
			x
		],
		[
			(p) => p[0] <= x + w,
			0,
			x + w
		],
		[
			(p) => p[1] >= y,
			1,
			y
		],
		[
			(p) => p[1] <= y + h,
			1,
			y + h
		]
	];
	let result = [...path];
	for (const [inside, axis, limit] of edges) {
		const source = result;
		result = [];
		source.forEach((point, i) => {
			const previous = source[(i + source.length - 1) % source.length];
			if (inside(point) !== inside(previous)) {
				const t = (limit - previous[axis]) / (point[axis] - previous[axis]);
				const cross = previous[1 - axis] + t * (point[1 - axis] - previous[1 - axis]);
				result.push(axis === 0 ? [limit, cross] : [cross, limit]);
			}
			if (inside(point)) result.push(point);
		});
	}
	return result;
}

const editions = {
	folio: ["6x9", "Newsreader"],
	arc: ["6x9", "Fraunces"],
	night: ["6x11", "Playfair Display"],
	stub: ["6x11", "Archivo"],
	broadside: ["6x9", "Barlow Condensed"],
	crest: ["4x6", "Fraunces"],
	signal: ["6x9", "Space Grotesk"],
	margin: ["6x11", "Newsreader"],
	current: ["6x9", "DM Sans"],
	souvenir: ["4x6", "Playfair Display"],
	ledger: ["6x11", "Space Grotesk"],
	gallery: ["6x9", "Newsreader"],
	sleeve: ["4x6", "Archivo"],
	frame: ["6x9", "Playfair Display"],
	market: ["6x9", "Fraunces"],
	pennant: ["6x11", "Archivo"],
	field: ["6x9", "DM Sans"],
	seal: ["4x6", "Newsreader"],
	corner: ["6x9", "Archivo"],
	journal: ["6x11", "Fraunces"]
};

const stock = {
	spruce: [
		"153D35",
		"FAF6E7",
		"E47744",
		"E7B960",
		"A3C6A0"
	],
	bluejay: [
		"132E4F",
		"F5F4E8",
		"2865C1",
		"ECA341",
		"9ECAE5"
	],
	burgundy: [
		"531D30",
		"FCF0E3",
		"C84142",
		"EC9F61",
		"EEBDB5"
	],
	honey: [
		"362419",
		"FFF3D9",
		"D78127",
		"FBBC3A",
		"B4BD84"
	],
	paprika: [
		"431E16",
		"FFF0D6",
		"B93422",
		"FAAC41",
		"E9B59A"
	],
	surf: [
		"0C3C4C",
		"F8F5DC",
		"008784",
		"F39647",
		"A3DED4"
	],
	lake: [
		"0B3356",
		"E7F6FC",
		"1173A7",
		"E85E37",
		"9FDFEC"
	],
	alpine: [
		"173B30",
		"F9F6EB",
		"287351",
		"F3BD49",
		"A6C2B0"
	],
	iris: [
		"292248",
		"FCF6E9",
		"644592",
		"EB785C",
		"C7B4E9"
	],
	clay: [
		"54281C",
		"F8EDD7",
		"AB4B28",
		"E5AC57",
		"BDCCA1"
	],
	plum: [
		"41273C",
		"FFF2EF",
		"A4345E",
		"F09971",
		"E5C1CC"
	],
	flame: [
		"20222F",
		"FFF6E8",
		"E34328",
		"FFB634",
		"B3C3CB"
	],
	harbor: [
		"122D39",
		"F8F3E8",
		"29646B",
		"F18358",
		"9AC3BE"
	],
	field: [
		"263C22",
		"FAF7E0",
		"618436",
		"E7B634",
		"C9D999"
	],
	cobalt: [
		"142458",
		"F6F2E2",
		"294BB2",
		"FD9C31",
		"A8C5FB"
	],
	ink: [
		"201E1A",
		"FCF6EA",
		"C74723",
		"D59F64",
		"C6C0AB"
	],
	fig: [
		"422042",
		"FAEDE7",
		"734074",
		"E28E55",
		"EEB9C0"
	],
	rose: [
		"52222C",
		"FFF3E5",
		"BE4654",
		"FFAF74",
		"F6C9C2"
	],
	twilight: [
		"172047",
		"F8F1E9",
		"3E4F8F",
		"FFA657",
		"B6C8FF"
	],
	petrol: [
		"10343A",
		"F0F5E6",
		"267765",
		"F1B74D",
		"A0D6B8"
	],
	olive: [
		"293728",
		"FFF6DC",
		"757933",
		"C96734",
		"DAD5A1"
	],
	brick: [
		"411E21",
		"FEF1DB",
		"9F2C2D",
		"D9963C",
		"E2AB96"
	],
	sky: [
		"172938",
		"F6F4ED",
		"31638C",
		"F67749",
		"B0D2F1"
	],
	marina: [
		"123756",
		"FEF7E4",
		"235589",
		"DC4935",
		"B1D6D4"
	],
	sage: [
		"1B3935",
		"F6F6E9",
		"4F8068",
		"EBA769",
		"C1DABB"
	],
	wheat: [
		"492E1D",
		"FFF9DF",
		"97532B",
		"EEB54B",
		"DACE94"
	],
	coral: [
		"1C343D",
		"FFF2E2",
		"DE5543",
		"F4AC56",
		"96C3BC"
	],
	mint: [
		"0E3437",
		"EEFAF3",
		"13887C",
		"FB8E5E",
		"A1E6D1"
	],
	lilac: [
		"2A2647",
		"FFF7EE",
		"8B579B",
		"EC7358",
		"D9C5ED"
	],
	oxide: [
		"1A282C",
		"F3F1E6",
		"BD3D24",
		"ECA045",
		"93B7B6"
	],
	forest: [
		"142E25",
		"F5F5DE",
		"356947",
		"DA763D",
		"C0D29F"
	],
	orchard: [
		"213C2D",
		"FFF2D5",
		"CA4829",
		"F6BD45",
		"ACCA83"
	],
	orchid: [
		"342143",
		"F5EEFB",
		"8842A4",
		"F5735A",
		"DCB8ED"
	],
	dusk: [
		"28243D",
		"FFF3D8",
		"5C5795",
		"F59752",
		"C7B2E2"
	],
	rust: [
		"273237",
		"F8F0DD",
		"AD5128",
		"EEA451",
		"B4CFCC"
	],
	racing: [
		"152333",
		"FCF9E8",
		"C72D2C",
		"FCB82D",
		"A7C8D5"
	]
};
const stocks = Object.keys(stock);
function palette(inks) {
	if (typeof inks !== "string") return inks;
	const [ink, paper, volt, stone, ash] = stock[inks];
	return {
		ink: "#" + ink,
		volt: "#" + volt,
		paper: "#" + paper,
		stone: "#" + stone,
		ash: "#" + ash
	};
}
function luminance(hex) {
	const [r, g, b] = [
		1,
		3,
		5
	].map((at) => {
		const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
		return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
	});
	return .2126 * r + .7152 * g + .0722 * b;
}
function contrast(a, b) {
	const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (light + .05) / (dark + .05);
}
function accent(inks, lead) {
	const pairs = [
		{
			fill: "stone",
			on: "ink"
		},
		{
			fill: "volt",
			on: "paper"
		},
		{
			fill: "ash",
			on: "ink"
		}
	];
	const readable = pairs.filter(({ fill, on }) => contrast(inks[fill], inks[on]) >= 4.5);
	return readable.find(({ fill }) => fill === lead) ?? readable[0] ?? pairs[2];
}

const fixed = (n) => Math.round(n * 100) / 100;
const extraWidth = (text) => Math.max(...text.split("\n").map((line) => (line.match(/[mwMW]/g)?.length ?? 0) * .25 + (line.match(/[OQCGD&]/g)?.length ?? 0) * .1));
const merged = [
	{
		key: "first_name",
		fallback: "neighbor",
		longest: "Higginbotham-Worthington"
	},
	{
		key: "last_name",
		fallback: "",
		longest: "Worthington"
	},
	{
		key: "property_city",
		fallback: "your area",
		longest: "Rancho Santa Margarita County"
	},
	{
		key: "avm_cents",
		fallback: "On request",
		longest: "$12,250,000"
	},
	{
		key: "mailing_line1",
		fallback: "123 Any Street",
		longest: "12927 Via Del Toro"
	},
	{
		key: "mailing_line2",
		fallback: "",
		longest: "Apt 2104"
	},
	{
		key: "mailing_city",
		fallback: "Your City",
		longest: "Rancho Santa Margarita"
	},
	{
		key: "mailing_state",
		fallback: "ST",
		longest: "CA"
	},
	{
		key: "mailing_postal_code",
		fallback: "00000",
		longest: "92688-1234"
	}
];
const books = /^(?:book|plan|schedule|reserve|save|pick|arrange|join|set|find a|request)\b/i;
const CODE = /\b[A-Z]{3,}\d{1,3}\b/g;
const SCHEDULE = /\b(?:every|from|to|through) \w+day\b|\b\w+days\b|\b\w+day,? (?:from|at|to|until)\b/;
const LONGEST_OFFER = 64;
const bleed = BLEED_DESIGN_UNITS;
function offersOf(c) {
	const made = drafted.get(c);
	if (made) return made;
	const offers = c.offer ? [oneLine(c.offer)] : [];
	let free = c.offer && freeIn(c.offer).length ? offers[0] : void 0;
	let schedule = c.day && !isCalendarDate(c.day) ? oneLine(c.day) : void 0;
	const letter = c;
	const copy = [
		c.detail,
		c.terms,
		c.title,
		...c.points,
		c.reply,
		c.action,
		c.note
	];
	for (const text of [
		...copy,
		letter.letter,
		letter.close,
		letter.ps
	]) {
		if (!text) continue;
		const avoid = exampleSpans(c, text);
		const phrase = (span) => {
			const { start, end } = sentenceAround(text, span, avoid);
			return end - start <= LONGEST_OFFER ? oneLine(text.slice(start, end)) : void 0;
		};
		for (const figure of piecesIn(text, "figure")) if (!offers.some((offer) => piecesIn(offer, "figure").some((f) => f.text === figure.text))) offers.push(phrase(figure) ?? figure.text);
		for (const span of freeIn(text)) if (!free) {
			free = phrase(span) ?? freePhrase(text, span);
			offers.push(free);
		}
		for (const day of piecesIn(text, "day")) {
			const said = c.day ? void 0 : phrase(day);
			if (!schedule && said && SCHEDULE.test(said)) {
				schedule = said;
				offers.push(said);
			}
		}
		for (const time of piecesIn(text, "time")) {
			const said = phrase(time);
			if (said && !c.hours?.includes(time.text) && !offers.some((o) => o.includes(time.text))) offers.push(said);
		}
	}
	const all = {
		offers,
		...free ? { free } : {},
		...schedule ? { schedule } : {}
	};
	drafted.set(c, all);
	return all;
}
const drafted = /* @__PURE__ */ new WeakMap();
function freePhrase(text, { start, end }) {
	return oneLine(text.slice(start, end) + /^(?: (?!(?:and|or|on|at|by|with|from|for|in|to|of|is|are|starts)\b)[\w’'-]+){0,3}/.exec(text.slice(end).replaceAll("\n", " "))[0]);
}
function exampleFacts(c, text) {
	const line = text.replaceAll("\n", " ").toLowerCase();
	const found = [];
	const add = (kind, value) => {
		if (!value) return;
		const words = value.replaceAll("\n", " ").toLowerCase();
		for (let at = line.indexOf(words); at >= 0; at = line.indexOf(words, at + 1)) {
			const span = {
				start: at,
				end: at + words.length
			};
			if (!found.some((other) => overlaps(other, span))) found.push({
				...span,
				kind,
				text: text.slice(span.start, span.end)
			});
		}
	};
	add("business", c.brand);
	add("person", c.signer);
	add(c.where && isCalendarDate(c.where) ? "date" : c.venue ? "place" : "address", c.where);
	add("license", c.license);
	add(c.day && isCalendarDate(c.day) ? "date" : "offer", c.day);
	add("offer", c.hours);
	return found;
}
const overlaps = (a, b) => a.start < b.end && b.start < a.end;
const exampleSpans = (c, text) => exampleFacts(c, text);
function sampleFacts(c, text) {
	if (c.sender) return [];
	const found = exampleFacts(c, text);
	const { offers, free, schedule } = offersOf(c);
	const add = (kind, { start, end }, of) => {
		if (found.some((other) => overlaps(other, {
			start,
			end
		}))) return;
		const printed = text.slice(start, end);
		found.push({
			start,
			end,
			kind,
			text: printed,
			...of && !sameWords(of, printed) ? { of: oneLine(of) } : {}
		});
	};
	const line = text.replaceAll("\n", " ").toLowerCase();
	for (const offer of [...offers].sort((a, b) => b.length - a.length)) {
		const words = offer.toLowerCase();
		if (words === "free") continue;
		for (let at = line.indexOf(words); at >= 0; at = line.indexOf(words, at + 1)) if (!/\w/.test(line[at + words.length] ?? " ") && !/[\w$]/.test(line[at - 1] ?? " ")) add("offer", {
			start: at,
			end: at + words.length
		});
	}
	for (const figure of piecesIn(text, "figure")) add("offer", figure, offers.find((offer) => piecesIn(offer, "figure").some((f) => f.text === figure.text)));
	for (const m of text.matchAll(CODE)) add("offer", {
		start: m.index,
		end: m.index + m[0].length
	});
	for (const span of freeIn(text)) {
		const around = sentenceAround(text, span, found);
		const short = around.end - around.start <= LONGEST_OFFER;
		const phrase = freePhrase(text, span);
		add("offer", short ? around : {
			start: span.start,
			end: span.start + phrase.length
		}, free);
	}
	const day = c.day ?? c.where;
	const dated = day && isCalendarDate(day) ? day : void 0;
	for (const piece of ["day", "date"]) for (const said of piecesIn(text, piece)) {
		const of = [dated, schedule].find((whole) => piecesIn(whole ?? "", piece).some((p) => samePiece(p.text, said.text)));
		if (of) add(of === dated ? "date" : "offer", said, of);
	}
	return found.sort((a, b) => a.start - b.start).filter((fact, i, facts) => facts.findIndex((f) => f.text === fact.text) === i).map(({ start: _start, end: _end, ...fact }) => fact);
}
const gap = (h, grow = 0) => (k) => ({
	h: h * k,
	grow
});
const stack = (rows) => (k, x, w) => {
	const laid = rows.map((row) => row(k, x, w));
	return {
		h: laid.reduce((sum, row) => sum + row.h, 0),
		draw(y) {
			for (const row of laid) {
				row.draw?.(y);
				y += row.h;
			}
		}
	};
};
const beside = (left, right, split, gutter = 16) => (k, x, w) => {
	const first = (w - gutter) * split;
	const a = left(k, x, first);
	const b = right(k, x + first + gutter, w - gutter - first);
	const h = Math.max(a.h, b.h);
	return {
		h,
		draw(y) {
			a.draw?.(y + (h - a.h) / 2);
			b.draw?.(y + (h - b.h) / 2);
		}
	};
};
let tightest = 1;
function fitOf(draw) {
	tightest = 1;
	return {
		drawn: draw(),
		fit: tightest
	};
}
function flow([x, y, w, h], rows) {
	let k = 1;
	let laid = rows.map((row) => row(k, x, w));
	const total = () => laid.reduce((sum, row) => sum + row.h, 0);
	while (total() > h && k > .5) {
		k -= .03;
		laid = rows.map((row) => row(k, x, w));
	}
	tightest = Math.min(tightest, total() > h + 1 ? 0 : k);
	const spare = Math.max(0, h - total());
	const shares = laid.reduce((sum, row) => sum + (row.grow ?? 0), 0);
	let at = shares ? y : y + spare / 2;
	for (const row of laid) {
		row.draw?.(at);
		at += row.h + (shares ? spare * (row.grow ?? 0) / shares : 0);
	}
}
function side(c, prefix, page, scale = 1, compact = false) {
	const items = [];
	const inks = palette(c.stock);
	const bright = accent(inks, c.sender?.lead);
	const font = editions[c.layout][1];
	const display = { google: { family: font } };
	const serif = [
		"Playfair Display",
		"Fraunces",
		"Newsreader"
	].includes(font);
	const heavy = serif ? 400 : 600;
	const roomy = font === "Fraunces" || font === "Playfair Display";
	const figures = font === "Playfair Display" ? "sans" : display;
	const small = compact ? 13.5 : scale === 1 ? 17 : 23;
	const pocket = scale !== 1;
	const readable = 17 / scale;
	const sealed = !c.offer && !c.day;
	function box([x, y, w, h]) {
		return {
			x: fixed(x * scale),
			y: fixed(y * scale),
			w: fixed(w * scale),
			h: fixed(h * scale)
		};
	}
	function panel(colorRole, b, style = "rectangle", thickness = 1, id = "s" + items.length) {
		const base = style === "background";
		items.push({
			kind: "shape",
			id: base ? "bg" : prefix + id,
			shapeKind: style === "oval" || style === "ring" ? "oval" : "rectangle",
			box: box(b),
			colorRole,
			...base ? {
				locked: true,
				removable: false
			} : {},
			...style === "outline" || style === "ring" || style === "perforation" ? {
				fill: "outline",
				strokeWidth: fixed(scale * thickness)
			} : {},
			...style === "perforation" ? { strokeStyle: "dashed" } : {}
		});
	}
	function shape(colorRole, path, look = {}) {
		const cut = trimmed(path, page);
		if (cut.length > 2) freeform(colorRole, cut, 1, look, colorRole);
	}
	const stroke = (colorRole, path, thickness = 2, look = {}) => freeform(colorRole, path, thickness, look);
	function freeform(colorRole, path, thickness, look, fillRole) {
		const [xs, ys] = [path.map((p) => p[0]), path.map((p) => p[1])];
		const [left, top] = [Math.min(...xs), Math.min(...ys)];
		const [w, h] = [Math.max(...xs) - left, Math.max(...ys) - top];
		const { group, ...rest } = look;
		items.push({
			kind: "shape",
			id: prefix + "s" + items.length,
			shapeKind: "freeform",
			box: box([
				left,
				top,
				w,
				h
			]),
			points: path.map(([x, y]) => ({
				x: Number(((x - left) / w).toFixed(4)),
				y: Number(((y - top) / h).toFixed(4))
			})),
			colorRole,
			...fillRole ? { fillRole } : {},
			strokeWidth: fillRole ? 1 : Math.max(1, fixed(thickness * scale)),
			...rest,
			...group ? { groupId: group } : {}
		});
	}
	function fade(colorRole, [x, y, w, h], fadeTo) {
		const lap = 4;
		const b = fadeTo === "right" ? [
			x - lap,
			y,
			w + lap,
			h
		] : fadeTo === "down" ? [
			x,
			y - lap,
			w,
			h + lap
		] : fadeTo === "left" ? [
			x,
			y,
			w + lap,
			h
		] : [
			x,
			y,
			w,
			h + lap
		];
		items.push({
			kind: "shape",
			id: prefix + "s" + items.length,
			shapeKind: "rectangle",
			box: box(b),
			colorRole,
			fadeTo
		});
	}
	function tilt(degrees, [cx, cy], draw) {
		const from = items.length;
		draw();
		for (const [i, item] of items.entries()) {
			if (i < from) continue;
			const [[x, y]] = turned([[item.box.x, item.box.y]], cx * scale, cy * scale, degrees);
			items[i] = {
				...item,
				box: {
					...item.box,
					x: fixed(x),
					y: fixed(y)
				},
				rotation: degrees
			};
		}
	}
	function photo(b, { radius = 0, use = "postcard", border = 0, id = "photo", tint = bright.fill } = {}) {
		if (!c.photos) {
			const [x, y, w, h] = b;
			if (border) shape("paper", rounded(x - border, y - border, w + border * 2, h + border * 2, 2), { shadow: "lifted" });
			shape(tint, rounded(x, y, w, h, radius));
			const inset = radius * .3;
			const beams = rays(x + w / 2, y + h, Math.hypot(w, h), 44).flat();
			shape(tint === bright.fill ? bright.on : "paper", trimmed(beams, [
				x + inset,
				y + inset,
				w - inset * 2,
				h - inset * 2
			]), { opacity: .12 });
			return;
		}
		items.push({
			id: prefix + id,
			kind: "image",
			box: box(b),
			objectFit: "cover",
			...radius ? { cornerRadius: fixed(radius * scale) } : {},
			...border ? {
				outlineColor: "#FFFFFF",
				outlineWidth: fixed(border * scale),
				shadow: "lifted"
			} : {},
			...c.photos[use]
		});
	}
	function words(id, text, size, colorRole, opts = {}) {
		const font = opts.font ?? "sans";
		const weight = opts.weight ?? 400;
		const letterSpacingEm = opts.tracking ?? 0;
		const lineHeight = opts.leading ?? 1.16;
		const tokens = merged.filter(({ key }) => text.includes("{{" + key + "}}"));
		const longest = opts.longest ?? tokens.reduce((line, token) => line.replaceAll("{{" + token.key + "}}", token.longest), text);
		const measured = applyListMarkers(opts.caps ? longest.toUpperCase() : longest, opts.list);
		const floor = Math.max(opts.keep || opts.floor === 11 ? 11 : 12, Math.round((opts.floor ?? 13) * scale));
		const em = Math.max(...(opts.keep ? [measured] : measured.split(/[\s-]+/)).map((part) => naturalWidth(part, 1, font, weight, letterSpacingEm) + (font === display && roomy ? extraWidth(part) : 0)));
		return (k, x, w) => {
			const boxW = fixed(w * scale);
			let sizePx = Math.max(floor, Math.round(size * k * scale));
			if (em) sizePx = Math.max(floor, Math.min(sizePx, Math.floor((boxW - 2) / em)));
			const heightIn = (width) => Math.ceil(measureTextHeight({
				text: measured,
				boxW: width - 2,
				font,
				weight,
				letterSpacingEm,
				lineHeight,
				sizePx
			}).heightPx) + 1;
			const measuredPx = heightIn(boxW);
			if (opts.even && measuredPx > sizePx * lineHeight * 1.5) {
				for (const share of [
					.7,
					.76,
					.82,
					.88,
					.94
				]) if (heightIn(boxW * share) === measuredPx) {
					if (opts.align === "center") x += w * (1 - share) / 2;
					if (opts.align === "right") x += w * (1 - share);
					w *= share;
					break;
				}
			}
			const h = Math.max(measuredPx / scale, opts.room ?? 0);
			const set = tokens.length || opts.inline || opts.list || opts.sample ? text : brokenAtDots(text, (part) => naturalWidth(opts.caps ? part.toUpperCase() : part, sizePx, font, weight, letterSpacingEm) <= w * scale - 2);
			const sample = opts.sample ?? sampleFacts(c, set);
			return {
				h,
				draw(y) {
					if (em * sizePx > boxW + 1) tightest = 0;
					items.push({
						id: prefix + id,
						kind: "text",
						text: set,
						role: opts.role ?? "body",
						colorRole,
						font,
						sizePx,
						weight,
						lineHeight,
						box: box([
							x,
							y,
							w,
							h
						]),
						...letterSpacingEm ? { letterSpacingEm } : {},
						...opts.italic ? { italic: true } : {},
						...opts.caps ? { textCase: "uppercase" } : {},
						...opts.inline ? { inlineStyleRanges: opts.inline(sizePx) } : {},
						...opts.align ? { textAlign: opts.align } : {},
						...opts.list ? { listStyle: opts.list } : {},
						...opts.group ? { groupId: opts.group } : {},
						...tokens.length ? { tokens: tokens.map(({ key, fallback }) => ({
							key,
							fallback: c.fallbacks?.[key] ?? fallback
						})) } : {},
						...sample.length ? { sample } : {}
					});
				}
			};
		};
	}
	const rule = (colorRole, thickness = 1, width, align = "left") => (_k, x, w) => {
		const length = Math.min(width ?? w, w);
		const left = align === "center" ? (w - length) / 2 : align === "right" ? w - length : 0;
		return {
			h: thickness,
			draw: (y) => panel(colorRole, [
				x + left,
				y,
				length,
				thickness
			])
		};
	};
	const block = (colorRole, rows, { pad = 14, style = "rectangle", spill = [0, 0] } = {}) => (k, x, w) => {
		const lift = pad * .75 * k;
		const inner = stack(rows)(k, x + pad, w - 2 * pad);
		const h = inner.h + 2 * lift;
		return {
			h,
			draw(y) {
				panel(colorRole, [
					x - spill[0],
					y,
					w + spill[0] + spill[1],
					h
				], style, style === "rectangle" ? 1 : 1.6);
				inner.draw?.(y + lift);
			}
		};
	};
	const title = (size, color, align = "left", text = c.title, turn = text.indexOf("\n")) => {
		return words("title", text, size, color, {
			align,
			font: display,
			weight: heavy,
			role: "headline",
			leading: 1.05,
			tracking: serif ? -.034 : -.028,
			keep: !text.includes("{{"),
			floor: 20,
			...turn < 0 ? {} : { inline: () => serif ? [{
				start: turn + 1,
				end: text.length,
				italic: true
			}] : [{
				start: 0,
				end: turn,
				weight: 400
			}] }
		});
	};
	const poster = (size, color, align = "left", text = c.title) => (k, x, w) => {
		const lines = text.split("\n");
		const room = w * scale - 3;
		const sizes = lines.map((line) => Math.floor(Math.min(size * k * scale, room / naturalWidth(line.toUpperCase(), 1, display, 600, -.01))));
		const base = Math.min(...sizes);
		const sample = sampleFacts(c, text);
		const h = (sizes.reduce((sum, px) => sum + px * .94, 0) + 3) / scale;
		let at = 0;
		const inline = lines.flatMap((line, i) => {
			const start = at;
			at += line.length + 1;
			return sizes[i] > base ? [{
				start,
				end: start + line.length,
				sizePx: sizes[i]
			}] : [];
		});
		return {
			h,
			draw(y) {
				if (base < 20) tightest = 0;
				items.push({
					id: prefix + "title",
					kind: "text",
					text,
					role: "headline",
					colorRole: color,
					font: display,
					sizePx: base,
					weight: 600,
					lineHeight: .94,
					letterSpacingEm: -.01,
					textCase: "uppercase",
					box: box([
						x,
						y,
						w,
						h
					]),
					...align === "left" ? {} : { textAlign: align },
					...inline.length ? { inlineStyleRanges: inline } : {},
					...sample.length ? { sample } : {}
				});
			}
		};
	};
	const flourish = (color, width = 150, align = "left") => (k, x, w) => ({
		h: 13 * k,
		draw: (y) => shape(color, swash(align === "center" ? x + (w - width) / 2 : x, y + 3, width, 6 * k))
	});
	const logo = prefix === "r-" ? void 0 : c.sender?.logo;
	const mark = (picture, align) => (k, x, w) => {
		const h = (scale === 1 ? 50 : 72) * k;
		const width = Math.min(h * 2.3, w);
		const left = align === "center" ? x + (w - width) / 2 : align === "right" ? x + w - width : x;
		const pad = h * .12;
		return {
			h: h + 4,
			draw(y) {
				shape("paper", rounded(left, y, width, h, h * .18));
				items.push({
					id: prefix + "logo",
					kind: "image",
					box: box([
						left + pad,
						y + pad,
						width - 2 * pad,
						h - 2 * pad
					]),
					objectFit: "contain",
					...picture
				});
			}
		};
	};
	const brand = (color, align = "left", size = scale === 1 ? 18 : 21) => logo ? mark(logo, align) : (k, x, w) => {
		const name = c.brand.toUpperCase();
		const whole = naturalWidth(name, Math.max(11, Math.round(13 * scale)), "sans", 600, .115) <= w * scale - 2;
		return words("brand", name, size, color, {
			align,
			role: "eyebrow",
			leading: 1.13,
			tracking: .115,
			weight: 600,
			floor: Math.min(13, size),
			keep: whole || !c.sender,
			room: c.sender ? 0 : scale === 1 ? 30 : 35
		})(k, x, w);
	};
	const address = (size, color, align = "left") => {
		const text = c.sender?.address ?? c.license;
		return text ? [gap(3), words(c.sender?.address ? "address" : "license", text, size, color, {
			align,
			even: true,
			leading: 1.18,
			role: "caption",
			floor: 11
		})] : [];
	};
	const detail = (size, color, align = "left") => c.detail ? words("detail", c.detail, size, color, {
		align,
		even: true,
		weight: 500,
		role: "sub-headline",
		floor: compact ? 12 : scale === 1 ? 15 : 22
	}) : gap(0);
	const terms = (color, align = "left") => c.terms ? [gap(6), words("terms", c.terms, small * .84, color, {
		align,
		even: true,
		leading: 1.22,
		role: "caption"
	})] : [];
	const act = (w, weight) => pocket && naturalWidth(c.action, readable, "sans", weight, 0) + 3 / scale > w ? halved(c.action) : c.action;
	const call = (size, color, align = "left", floor = 15) => (k, x, w) => words("call", act(w, 500), size, color, {
		align,
		weight: 500,
		role: "caption",
		keep: true,
		floor: pocket ? readable : floor
	})(k, x, w);
	const phone = (size, color, align = "left", id = "phone", floor = 17) => words(id, c.phone, size, color, {
		align,
		weight: 600,
		tracking: -.026,
		role: "caption",
		keep: true,
		floor: pocket ? readable : floor
	});
	const reach = (size, color) => (_k, x, w) => {
		const gutter = 10;
		const widths = (px) => [naturalWidth(c.action, Math.round(px), "sans", 500, 0) + 9, naturalWidth(c.phone, Math.round(px * 1.28), "sans", 600, -.026) + 6];
		let px = size;
		while (px > 11 && widths(px)[0] + widths(px)[1] > w - gutter) px -= .25;
		const [action, number] = widths(px);
		return beside(call(px, color, "left", 11), phone(px * 1.28, color, "right", "phone", 14), action / (action + number), gutter)(1, x, w);
	};
	const time = [c.day, c.hours].filter(Boolean).join(", ");
	const support = (size, color, align = "left", join = "\n") => time || c.where ? [gap(8), words("when", [time, c.where].filter(Boolean).join(join), size, color, {
		align,
		weight: 600,
		leading: 1.25,
		role: "caption"
	})] : [];
	const partOfOffer = (text) => c.sender ? [] : [{
		kind: "offer",
		text,
		...sameWords(text, c.offer) ? {} : { of: oneLine(c.offer) }
	}];
	function price(size, color, on, align = "left") {
		const [, from, figure] = /^(From )?(.+)$/.exec(c.offer);
		const look = {
			align,
			font: figures,
			weight: 600,
			leading: serif && figures === display ? 1.1 : 1.02,
			tracking: -.03,
			role: "headline",
			keep: true,
			floor: 26
		};
		const amount = [...from ? [words("from", "FROM", small * .84, on, {
			align,
			weight: 600,
			tracking: .1,
			role: "eyebrow",
			sample: partOfOffer("FROM")
		}), gap(2)] : [], words("offer", figure, size, color, {
			...look,
			sample: partOfOffer(figure)
		})];
		const line = detail(size * .36, on);
		return (k, x, w) => {
			const natural = naturalWidth(figure, size * k, figures, 600, -.03) + 4;
			const rest = w - natural - 6;
			if (align !== "center" && rest >= Math.max(w * .42, 118)) {
				const pair = beside(stack(amount), line, natural / (w - 6), 6)(k, x, w);
				if (pair.h <= size * k * 1.6 + (from ? 20 : 0)) return pair;
			}
			return stack([
				...amount,
				gap(3),
				detail(size * .36, on, align)
			])(k, x, w);
		};
	}
	function deal(look, stock, { align = "left", size = 70, spill = [0, 0], shallow = false } = {}) {
		const join = shallow ? ", " : "\n";
		const text = stock === "ink" ? "paper" : "ink";
		const on = look === "chip" ? bright.on : text;
		const figure = look === "chip" || stock !== "ink" ? on : bright.fill === "volt" ? "ash" : bright.fill;
		const wrap = (rows) => look === "plain" ? rows : look === "chip" ? [block(bright.fill, rows, { spill })] : [block(text, rows, { style: "perforation" })];
		if (c.offer) return [
			...wrap([price(size, figure, on, align)]),
			...support(small, text, align, join),
			...terms(text, align)
		];
		if (!c.day) return [
			detail(size * .42, text, align),
			...support(small, text, align, join),
			...terms(text, align)
		];
		const place = [c.hours, c.where].filter(Boolean).join(join);
		return [
			detail(size * .36, text, align),
			gap(10),
			...wrap([words("day", c.day, size * .48, figure, {
				align,
				font: display,
				weight: 600,
				leading: 1.05,
				role: "headline",
				keep: true,
				floor: 20
			}), ...place ? [gap(4), words("when", place, small + 1, on, {
				align,
				weight: 500,
				leading: 1.25,
				role: "caption"
			})] : []]),
			...terms(text, align)
		];
	}
	function figure(size, color, align = "center") {
		const { from, figure: amount, off } = splitOffer(c.offer);
		const priced = amount.startsWith("$");
		const aside = (id, text, share) => words(id, text, size * share, color, {
			align,
			weight: 600,
			tracking: .12,
			role: "eyebrow",
			sample: partOfOffer(text)
		});
		return [
			...from ? [aside("from", from, .2)] : [],
			words("offer", amount, priced ? size : size * .72, color, {
				align,
				font: figures,
				weight: 600,
				leading: 1.02,
				tracking: -.035,
				role: "headline",
				keep: priced,
				floor: 20,
				sample: partOfOffer(amount)
			}),
			...off ? [aside("off", off, .3)] : []
		];
	}
	function pitch(size, color, align = "center", hours = true) {
		if (c.offer) return figure(size, color, align);
		if (c.day) return [words("day", c.day.replace(", ", ",\n"), size * .44, color, {
			align,
			font: display,
			weight: 600,
			leading: 1.04,
			tracking: -.02,
			role: "headline",
			floor: 12.5
		}), ...c.hours && hours ? [gap(size * .05), words("hours", c.hours, size * .24, color, {
			align,
			weight: 500,
			role: "caption",
			keep: true,
			floor: 12
		})] : []];
		if (pocket) return [(k, x, w) => {
			const fits = (text) => naturalWidth(text, readable, "sans", 600, 0) + 3 / scale <= w;
			const two = halved(c.action);
			return words("call", fits(two) ? two : thirds(c.action).find(fits) ?? c.action, size * .29, color, {
				align,
				weight: 600,
				leading: 1.12,
				role: "caption",
				floor: readable
			})(k, x, w);
		}];
		return [
			glyph(size * .42, color, align, books.test(c.action) ? calendar : bubble),
			gap(size * .07),
			words("call", c.action.includes("-") ? halved(c.action) : c.action, size * .29, color, {
				align,
				weight: 600,
				leading: 1.12,
				role: "caption"
			})
		];
	}
	const glyph = (size, color, align, draw) => (k, x, w) => ({
		h: size * k,
		draw: (y) => shape(color, draw(align === "center" ? x + (w - size * k) / 2 : x, y, size * k))
	});
	const online = c.sender?.online;
	const reached = !online ? handset : online === "text" ? bubble : online === "email" ? envelope : pointer;
	const handsetAt = (cx, cy, size, color) => shape(color, reached(cx - size / 2, cy - size / 2, size));
	function seal(cx, cy, r, { cut = "round", turn = 0, pair = bright, hours = true } = {}) {
		const from = items.length;
		if (pocket && sealed) {
			const share = (cut === "round" ? .92 : .83) * .86 * 2;
			const [lines, longest] = [halved(c.action), halved(c.action).split(/[\s-]+/).join("\n")].map((text) => (naturalWidth(text, readable, "sans", 600, 0) + 6) / share);
			const most = r + 14;
			r = Math.max(r, lines <= most ? lines : Math.min(longest, most));
			const [px, py, pw, ph] = page;
			const edge = bleed / scale + r + 12;
			cx = Math.min(Math.max(cx, px + edge), px + pw - edge);
			cy = Math.min(Math.max(cy, py + edge), py + ph - edge);
		}
		const edge = {
			round: () => circle(cx, cy, r),
			petals: () => petals(cx, cy, r * .93, 22),
			burst: () => burst(cx, cy, r)
		}[cut]();
		shape(pair.fill, edge, { shadow: "soft" });
		const ring = r * (cut === "round" ? .92 : .83);
		panel(pair.on, [
			cx - ring,
			cy - ring,
			ring * 2,
			ring * 2
		], "ring", 1.3);
		const [rw, rh] = [ring * .86, ring * (pocket && sealed ? .88 : .52)];
		tilt(turn, [cx, cy], () => flow([
			cx - rw,
			cy - rh,
			rw * 2,
			rh * 2
		], pitch(r * .82, pair.on, "center", hours)));
		for (let i = from; i < items.length; i++) items[i] = {
			...items[i],
			groupId: prefix + "seal"
		};
	}
	const sealHours = (r) => {
		const day = c.day?.includes(", ") || (c.day?.length ?? 0) > 10 ? 2 : 1;
		return !c.hours || naturalWidth(c.hours, 12, "sans", 500, 0) <= r * 1.42 && day * 17 + 15 <= r * 1.1;
	};
	const lede = (size, color, align = "left", join = "\n", hours) => {
		const place = [c.offer ? time : hours, c.where].filter(Boolean).join(join);
		return [
			detail(size, color, align),
			...place ? [gap(7), words("when", place, small, color, {
				align,
				weight: 600,
				leading: 1.25,
				role: "caption"
			})] : [],
			...terms(color, align)
		];
	};
	const pill = (size, pair, icon, align, action, ground) => (_k, x, w) => {
		const verb = readable;
		const verbWidth = naturalWidth(c.action, verb, "sans", 600, 0) + 6;
		const lead = (s) => s * 1.68;
		const width = (s) => lead(s) + naturalWidth(c.phone, s, "sans", 600, -.026) + 8 + s * .55;
		const both = (s) => width(s) + verbWidth + s * .7;
		const joined = action && both(readable) <= w;
		let s = size;
		while (s > readable && (joined ? both(s) : width(s)) > w) s = Math.max(readable, s - .5);
		const whole = Math.min(w, joined ? both(s) : width(s));
		const left = align === "center" ? x + (w - whole) / 2 : align === "right" ? x + w - whole : x;
		const label = (color) => words("call", joined ? c.action : act(w, 600), verb, color, {
			align: joined ? "left" : align,
			weight: 600,
			role: "caption",
			keep: true,
			floor: readable
		});
		const above = action && !joined ? label(ground)(1, x, w) : null;
		const inside = joined ? label(pair.on)(1, left + lead(s), verbWidth) : null;
		const start = left + lead(s) + (joined ? verbWidth + s * .7 : 0);
		const number = phone(s, pair.on, joined ? "right" : "center")(1, start, left + whole - s * (joined ? .55 : .4) - start);
		const h = s * 1.62;
		const top = above ? above.h + 6 : 0;
		return {
			h: top + h,
			draw(y) {
				above?.draw?.(y);
				const middle = y + top + h / 2;
				shape(pair.fill, rounded(left, y + top, whole, h, h / 2));
				shape(icon.fill, circle(left + h / 2, middle, s * .63));
				handsetAt(left + h / 2, middle, s * .68, icon.on);
				inside?.draw?.(middle - inside.h / 2);
				number.draw?.(middle - number.h / 2);
			}
		};
	};
	const dial = (size, { pair = {
		fill: "ink",
		on: "paper"
	}, icon = bright, align = "left", action = !sealed, ground = pair.fill === "ink" ? "ink" : "paper" } = {}) => (k, x, w) => {
		if (pocket) return pill(Math.max(size * k, readable), pair, icon, align, action, ground)(1, x, w);
		const s = size * k;
		const badge = s * (action ? 1.62 : 1.3);
		const inset = s * .22;
		const lead = inset + badge + s * .34;
		const widest = Math.max(naturalWidth(c.phone, s, "sans", 600, -.026), action ? naturalWidth(c.action, s * .54, "sans", 500, 0) : 0);
		const inner = Math.min(widest + 8, w - lead - s * .7);
		const width = lead + inner + s * .7;
		const left = align === "center" ? x + (w - width) / 2 : align === "right" ? x + w - width : x;
		const text = stack([...action ? [call(size * .54, pair.on, "left", 12)] : [], phone(size, pair.on)])(k, left + lead, inner);
		const h = Math.max(badge + inset * 2, text.h + s * .3);
		return {
			h,
			draw(y) {
				const middle = y + h / 2;
				shape(pair.fill, rounded(left, y, width, h, h / 2));
				shape(icon.fill, circle(left + inset + badge / 2, middle, badge / 2));
				handsetAt(left + inset + badge / 2, middle, badge * .54, icon.on);
				text.draw?.(middle - text.h / 2);
			}
		};
	};
	const scrawl = (size, color, ink = "volt") => (k, x, w) => {
		const s = size * k;
		const natural = Math.min(naturalWidth(c.action, s, "handwritten", 500, 0) + 8, w);
		const text = words("call", c.action, size, color, {
			font: "handwritten",
			weight: 500,
			role: "caption",
			leading: 1.05,
			floor: pocket ? readable : 16,
			keep: true
		})(k, x, w);
		return {
			h: text.h + s * .16,
			draw(y) {
				text.draw?.(y);
				const [ax, ay] = [x + natural * .76 + s * .2, y + text.h * .46];
				const [bx, by] = [ax + s * .5, y + text.h + s * .24];
				stroke(ink, curve([ax, ay], [ax + s * .9, ay - s * .2], [ax + s * 1.3, ay + s * .4], [bx, by]), s * .085);
				stroke(ink, [
					[bx + s * .04, by - s * .36],
					[bx, by],
					[bx + s * .38, by + s * .04]
				], s * .085);
			}
		};
	};
	const points = (size, color) => words("points", c.points.join("\n"), size, color, {
		list: "bullet",
		leading: 1.42
	});
	const message = (size, color, align = "left", tight = false) => {
		if (tight) return words("note", [c.note, c.points.join(" · ")].filter(Boolean).join("\n"), size, color, {
			align,
			leading: 1.28,
			floor: 11
		});
		const personal = c.note.includes("{{first_name}}") && c.note.length < 130;
		return words("note", c.note, personal ? size * 1.36 : size, color, {
			align,
			leading: personal ? 1.12 : 1.36,
			...personal ? {
				font: "handwritten",
				weight: 500
			} : {}
		});
	};
	const personal = (size, color, align = "left") => words("note", c.note, size, color, {
		align,
		font: "handwritten",
		weight: 500,
		leading: 1.12
	});
	const snug = (size, w) => {
		const over = c.points.map((point) => naturalWidth(point, size, "sans", 500, 0) * 1.03 / w);
		return size / Math.max(1, ...over.filter((share) => share < 1.13));
	};
	const reason = (i, size, w) => {
		const point = c.points[i];
		const wide = (text) => naturalWidth(text, size, "sans", 500, 0) > w - 2;
		const split = halved(point);
		return wide(point) && !wide(split) ? split : point;
	};
	const ruled = (size, color, line = "stone", space = 8, align = "left") => (k, x, w) => {
		const fit = snug(size * k, w) / k;
		return stack(c.points.flatMap((_, i) => [...i ? [
			gap(space),
			rule(line, 1),
			gap(space)
		] : [], words("point-" + (i + 1), reason(i, fit * k, w), fit, color, {
			leading: 1.2,
			align
		})]))(k, x, w);
	};
	const checks = (size, color, badge, space = 9) => (k, x, w) => {
		const room = w - size * k * 1.79;
		const fit = snug(size * k, room) / k;
		return stack(c.points.flatMap((_, i) => [...i ? [gap(space)] : [], ticked(fit, badge, words("point-" + (i + 1), reason(i, fit * k, room), fit, color, {
			leading: 1.2,
			weight: 500
		}))]))(k, x, w);
	};
	const abreast = (size, color, badge, gutter = 18) => (k, x, w) => {
		const width = (w - gutter * (c.points.length - 1)) / c.points.length;
		const laid = c.points.map((_, i) => ticked(size, badge, words("point-" + (i + 1), reason(i, size * k, width - size * k * 1.79), size, color, {
			leading: 1.22,
			weight: 500
		}))(k, x + i * (width + gutter), width));
		return {
			h: Math.max(0, ...laid.map((row) => row.h)),
			draw: (y) => laid.forEach((row) => row.draw?.(y))
		};
	};
	const ticked = (size, badge, line) => (k, x, w) => {
		const r = size * k * .62;
		const lead = r * 2 + size * k * .55;
		const text = line(k, x + lead, w - lead);
		return {
			h: Math.max(text.h, r * 2),
			draw(y) {
				shape(badge, checkmark(x + r, y + r, r));
				text.draw?.(y + Math.max(0, r - size * k * 1.2 / 2));
			}
		};
	};
	const scanWidth = (size, type = 15) => size + 18 + naturalWidth(c.sender?.site?.label ?? "", type, "sans", 500, 0);
	function code(size, color, align = "left") {
		const group = prefix + "web";
		const site = c.sender?.site;
		if (c.sender && !site?.url) return site ? words("web", site.label, 19, color, {
			align,
			weight: 500,
			keep: true,
			floor: 11
		}) : gap(0);
		if (site?.url) return (_k, x, w) => {
			const beneath = scanWidth(size, 11) > w;
			const caption = words("web", site.label, beneath ? 14 : 19, color, {
				weight: 500,
				keep: true,
				floor: 11,
				group
			});
			const label = beneath ? caption(1, x, w) : caption(1, x + size + 14, w - size - 14);
			return {
				h: size + (beneath ? label.h + 3 : 0),
				draw(y) {
					items.push({
						id: prefix + "qr",
						kind: "qr",
						box: box([
							x,
							y,
							size,
							size
						]),
						value: site.url,
						label: "Website QR code",
						groupId: group
					});
					label.draw?.(beneath ? y + size + 3 : y + (size - label.h) / 2);
				}
			};
		};
		return (_k, x, w) => {
			const caption = words("web", "See more\nonline", size > 95 ? 18 : 17, color, {
				weight: 500,
				leading: 1.2,
				role: "caption",
				group
			});
			const left = align === "center" ? (w - size - 98) / 2 : 0;
			const label = caption(1, x + left + size + 12, 86);
			return {
				h: size,
				draw(y) {
					items.push({
						id: prefix + "qr",
						kind: "qr",
						box: box([
							x + left,
							y,
							size,
							size
						]),
						value: "https://example.com/",
						label: "Website",
						groupId: group
					});
					label.draw?.(y + (size - label.h) / 2);
				}
			};
		};
	}
	return {
		items,
		inks,
		display,
		bright,
		sealed,
		panel,
		shape,
		stroke,
		fade,
		tilt,
		photo,
		poster,
		flourish,
		figure,
		pitch,
		handsetAt,
		seal,
		sealHours,
		lede,
		dial,
		scrawl,
		words,
		rule,
		block,
		title,
		brand,
		address,
		detail,
		deal,
		call,
		phone,
		reach,
		points,
		message,
		scanWidth,
		personal,
		ruled,
		checks,
		abreast,
		code,
		serif
	};
}
function brokenAtDots(text, fits) {
	const filled = (parts, joint) => parts.reduce((lines, part) => {
		const last = lines[lines.length - 1];
		if (last !== void 0 && fits(last + joint + part)) lines[lines.length - 1] += joint + part;
		else lines.push(part);
		return lines;
	}, []);
	return text.split("\n").map((line) => {
		const parts = line.split(" · ");
		if (parts.length < 2 || fits(line)) return line;
		const wrapped = (text) => filled(text.split(" "), " ").length;
		const lines = filled(parts, " · ");
		return lines.reduce((sum, part) => sum + wrapped(part), 0) > wrapped(line) ? line : lines.join("\n");
	}).join("\n");
}
const TOGETHER = /^(?:(?:jan|feb|mar|apr|may|june?|july?|aug|sep|oct|nov|dec)[a-z]*\.? \d|\S*\d [ap]\.?m\b)/i;
function halved(text) {
	const words = text.split(" ");
	if (words.length < 2) return text;
	const cost = (at) => Math.max(words.slice(0, at).join(" ").length, words.slice(at).join(" ").length) + (TOGETHER.test(words[at - 1] + " " + words[at]) ? 12 : 0);
	let best = 1;
	for (let at = 2; at < words.length; at++) if (cost(at) < cost(best)) best = at;
	return words.slice(0, best).join(" ") + "\n" + words.slice(best).join(" ");
}
function thirds(text) {
	const words = text.split(" ");
	const ways = [];
	for (let one = 1; one < words.length - 1; one++) for (let two = one + 1; two < words.length; two++) ways.push([
		words.slice(0, one).join(" "),
		words.slice(one, two).join(" "),
		words.slice(two).join(" ")
	]);
	const longest = (lines) => Math.max(...lines.map((line) => line.length));
	return ways.sort((a, b) => longest(a) - longest(b)).map((lines) => lines.join("\n"));
}
function naturalWidth(text, sizePx, font, weight, letterSpacingEm) {
	return Math.max(...text.split("\n").map((line) => lineWidthPx(line, sizePx, font, weight, letterSpacingEm)));
}

export { arc, band, beside, bleed, bow, bubble, circle, contrast, counterfoil, editions, fitOf, flow, gap, halved, handset, palette, plaque, pointer, rays, ribbon, rounded, scallops, side, sparkle, stack, stocks, tag, ticket, torn, trimmed, turned, upright, wave, withHole };
