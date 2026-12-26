// Fronts for content the studio layouts have no place for: price lists, coupons, steps, figures,
// a customer's words, a letter, and a before and after. They are drawn with the studio's own tools
// and borrow the type, the cut edge and the reply side of one of its layouts.

import { formatFor } from "./design-rules.mjs";
import { lineWidthPx } from "./lettering.mjs";
import { cutEdge, depths, dress, looks } from "./layouts.mjs";
import { beside, bleed, circle, counterfoil, flow, gap, rays, ribbon, rounded, side, ticket, trimmed, turned } from "./layout-parts.mjs";
import { stacked } from "./lines.mjs";
import { lineWidth } from "./metrics.mjs";

const CUTS = {
	fade: "bow",
	print: "torn",
	ticket: "chevron",
	plaque: "scallops",
	tiles: "slant"
};
const cutOf = (like) => {
	const { picture } = looks[like];
	return CUTS[picture] ?? picture;
};
const offerWords = (offer, say) => [
	offer.value,
	offer.label,
	offer.detail,
	offer.expires && say.expires(offer.expires),
	offer.code && say.code(offer.code),
	offer.terms
];
const flip = (path) => path.map(([u, v]) => [v, u]);
function sheet({ s, page, cut, ink }, from, at, stock, within = page) {
	const [x, y, w, h] = within;
	const [end, foot] = [x + w, y + h];
	const deep = depths[cut];
	const path = {
		left: (d) => [
			...flip(cutEdge(cut, y, foot, at + d, -1, deep)),
			[x, foot],
			[x, y]
		],
		bottom: (d) => [
			...cutEdge(cut, x, end, at - d, 1, deep),
			[end, foot],
			[x, foot]
		],
		top: (d) => [
			...cutEdge(cut, x, end, at + d, -1, deep),
			[end, y],
			[x, y]
		]
	}[from];
	const [far, near] = ink.stripes(stock);
	s.shape(near, path(20));
	s.shape(far, path(9));
	s.shape(ink.inkOf(stock), path(0));
}
function pitchColumn({ s, c, ink, small }, stock, box, size) {
	const on = ink.textOn(stock);
	const under = c.offer ? s.deal("chip", ink.inkOf(stock), { size: small ? 64 : 58 }) : s.lede(small ? 25 : 21, on);
	flow(box, [
		s.brand(on),
		gap(10),
		s.rule(ink.spark(stock), 3, 44),
		gap(14, 1),
		s.title(size, on),
		gap(14, .6),
		...under,
		gap(16, 1),
		s.dial(small ? 33 : 31, {
			...ink.button(stock),
			action: true,
			ground: on
		})
	]);
}
const figuresOf = ({ display }) => display.google.family === "Playfair Display" ? "sans" : display;
const widest = (texts, font, tracking = 0) => Math.max(...texts.map((text) => lineWidthPx(text, 100, font, 600, tracking))) / 100;
const poised = ({ s }, id, text, size, color, look) => (k, x, w) => {
	const words = text.split(/\s+/);
	const across = (lines) => widest(lines.split("\n"), look.font ?? "sans", look.tracking) * size * k * 1.02;
	const fits = (lines) => across(lines) < w - 4;
	let lines = text;
	for (let count = Math.ceil(across(text) / w); count <= Math.min(words.length, 6); count += 1) {
		lines = stacked(words, count);
		if (fits(lines)) break;
	}
	return s.words(id, fits(lines) ? lines : text, size, color, look)(k, x, w);
};
function evenly({ small }, texts, width, most, font, tracking = 0) {
	const unit = small ? 2 / 3 : 1;
	const size = Math.min(most, (width - 6) * .95 / widest(texts, font, tracking));
	return Math.floor(size * unit) / unit;
}
function amount({ s }, text, on, width, height) {
	const leading = 1;
	const font = figuresOf(s);
	const look = {
		font,
		weight: 600,
		leading,
		tracking: -.03,
		keep: true
	};
	const words = text.toUpperCase().trim().split(/\s+/);
	const leads = (line) => /\d|FREE|HALF/.test(line);
	const isFigure = words.some((word) => leads(word));
	let best = {
		lines: [],
		sizes: [],
		worth: -1
	};
	const place = (from, lines) => {
		if (from < words.length) {
			if (lines.length === 3) return;
			for (let end = from + 1; end <= words.length; end += 1) place(end, [...lines, words.slice(from, end).join(" ")]);
			return;
		}
		if (lines.slice(0, -1).some((line) => /(?:^|\s)\d+$/.test(line))) return;
		const widths = lines.map((line) => (width - 4) * .97 / widest([line], font, -.03));
		const sizesAt = (most) => lines.map((line, i) => Math.min(widths[i], isFigure && !leads(line) ? most * .4 : most));
		let most = Math.min(280, ...widths.filter((_, i) => leads(lines[i])));
		while (most > 20 && sizesAt(most).reduce((sum, size) => sum + size, 0) * leading > height) most -= 2;
		const sizes = sizesAt(most);
		const torn = lines.slice(0, -1).filter((line) => !line.endsWith(",")).length;
		const worth = (Math.max(...sizes) + Math.min(...sizes) * .35) * (text.includes(",") && torn > 1 ? .9 : 1);
		if (worth > best.worth) best = {
			lines,
			sizes,
			worth
		};
	};
	place(0, []);
	const [figure, off] = [words.slice(0, -1).join(" "), words.at(-1)];
	if (off === "OFF" && figure) {
		const [wide, narrow] = [figure, off].map((part) => widest([part], font, -.03) * 1.04);
		const printed = lineWidth(figure, {
			font,
			weight: 600,
			tracking: -.03,
			sizePx: 1
		});
		const size = Math.min(280, height / leading, (width - 14) / (wide + narrow * .42));
		if (size * 1.3 >= best.worth) return (k, x) => {
			const main = s.words("offer", figure, size, on, {
				...look,
				role: "headline"
			});
			const side = s.words("off", off, size * .42, on, look);
			const [left, right] = [main(k, x, wide * size * k + 4), side(k, x + (printed + .06) * size * k, narrow * size * .42 * k + 4)];
			return {
				h: left.h,
				draw(y) {
					left.draw?.(y);
					right.draw?.(y + size * .12 * k);
				}
			};
		};
	}
	const { lines, sizes } = best;
	const base = Math.min(...sizes);
	return (k, x, w) => s.words("offer", lines.join("\n"), base, on, {
		...look,
		role: "headline",
		floor: 20,
		room: sizes.reduce((sum, size) => sum + size, 0) * 1.02 * k,
		inline: (px) => {
			let at = 0;
			return lines.flatMap((line, i) => {
				const start = at;
				at += line.length + 1;
				const sizePx = Math.floor(sizes[i] / base * px);
				return sizePx > px ? [{
					start,
					end: start + line.length,
					sizePx
				}] : [];
			});
		}
	})(k, x, w);
}
function footer({ s, c, w, h, page, small, ink }, above) {
	const [left, top, wide, tall] = page;
	const bar = h - (small ? 64 : 56);
	const same = s.bright.fill === ink.inkOf(above);
	s.shape(same ? "ink" : s.bright.fill, [
		[left, bar],
		[left + wide, bar],
		[left + wide, top + tall],
		[left, top + tall]
	]);
	const on = same ? "paper" : s.bright.on;
	flow([
		36,
		bar + 2,
		w - 72,
		h - bar - 8
	], [beside(s.call(24, on), s.phone(34, on, "right"), callShare(c))]);
	return bar;
}
function callShare({ action, phone }) {
	const [call, number] = [widest([action], "sans") * 24, widest([phone], "sans") * 34];
	return Math.min(.62, Math.max(.5, call / (call + number)));
}
const splitOf = (small) => small ? .5 : .47;
function listed(kit, tilt, tallest, rows, split = kit.w * splitOf(kit.small)) {
	const { s, c, w, h, page, bg, small } = kit;
	const [left, top, wide, tall] = page;
	bg("paper");
	s.photo([
		split - 60,
		top,
		left + wide - split + 60,
		tall
	]);
	sheet(kit, "left", split, "ink");
	pitchColumn(kit, "ink", [
		small ? 34 : 36,
		34,
		split - (small ? 66 : 80),
		h - 66
	], small ? 60 : 58);
	const room = Math.min(tallest, h - 60, c.photos ? h * (small ? .76 : .7) : h);
	const y = c.photos ? h - 30 - room : (h - room) / 2;
	const card = [
		split + 34,
		y,
		w - split - 34 - 30,
		room
	];
	const middle = [card[0] + card[2] / 2, card[1] + card[3] / 2];
	const inset = small ? 20 : 24;
	s.shape("paper", turned(rounded(...card, 6), ...middle, tilt), { shadow: "lifted" });
	s.tilt(tilt, middle, () => flow([
		card[0] + inset,
		card[1] + 16,
		card[2] - inset * 2,
		card[3] - 32
	], rows));
}
function columns(kit, count, stock, gutter, column, { share = .4, note } = {}) {
	const { s, c, w, h, page, ink, small } = kit;
	const [left, top, wide] = page;
	const end = left + wide;
	const header = stock === "ink" ? "bright" : "ink";
	const on = ink.textOn(header);
	const y = h * share;
	const sealed = Boolean(c.offer);
	kit.bg(ink.inkOf(header));
	const room = c.photos ? w * (small ? .6 : .56) : w;
	if (c.photos) {
		s.photo([
			room - 50,
			top,
			end - room + 50,
			y + 50 - top
		]);
		const lean = 46;
		s.shape(ink.stripes(header)[0], [
			[left, top],
			[room + lean + 10, top],
			[room + 10, y + 50],
			[left, y + 50]
		]);
		s.shape(ink.inkOf(header), [
			[left, top],
			[room + lean, top],
			[room, y + 50],
			[left, y + 50]
		]);
	} else {
		const beams = trimmed(rays(w * .78, y + 40, w, 40).flat(), [
			left,
			top,
			wide,
			y + 60 - top
		]);
		s.shape(header === "ink" ? "ash" : ink.textOn(header), beams, { opacity: .1 });
	}
	sheet(kit, "bottom", y + 6, stock);
	const r = small ? 78 : 68;
	const bar = footer(kit, stock);
	flow([
		36,
		24,
		c.photos ? room - 70 : w - 72 - (sealed ? r * 2 + 20 : 0),
		y - 34
	], [
		s.brand(on),
		gap(8, .6),
		s.title(small ? 46 : 52, on),
		gap(8, .4),
		...s.lede(small ? 24 : 20, on, "left", ", ")
	]);
	if (sealed) s.seal(w - r - 34, Math.max(r + 22, y / 2), r, {
		cut: "burst",
		turn: 6
	});
	const [from, to] = [y + 34, bar - (note ? 30 : 14)];
	const each = (w - 72 - gutter * (count - 1)) / count;
	for (let i = 0; i < count; i += 1) column(i, [
		36 + i * (each + gutter),
		from,
		each,
		to - from
	]);
	if (note) {
		const color = ink.textOn(stock);
		flow([
			36,
			bar - 28,
			w - 72,
			24
		], [s.words("source", note, 13, color, { floor: 11 })]);
	}
}
const SPECIALS = {
	"big-offer": {
		about: "One deal, with the amount as large as it goes",
		like: "signal",
		needs: "offer",
		says: ({ offer }) => [offer.label, offer.detail],
		draw(kit) {
			const { s, c, front, w, h, page, small, ink, bg } = kit;
			const { value, label, detail } = front.offer;
			const [left, top, wide, tall] = page;
			const on = ink.textOn("bright");
			bg(ink.inkOf("bright"));
			const split = c.photos ? w * (small ? .62 : .58) : w;
			if (c.photos) {
				s.photo([
					split - 60,
					top,
					left + wide - split + 60,
					tall
				]);
				sheet(kit, "left", split, "bright");
			} else s.shape(on, trimmed(rays(w, h * .9, w * 1.3, 40).flat(), page), { opacity: .08 });
			const bar = footer(kit, "bright");
			const column = [
				36,
				28,
				split - 36 - (c.photos ? 50 : 36),
				bar - 28 - 14
			];
			const about = label ? detail : c.detail;
			const around = [
				[s.brand(on), gap(12, 1)],
				c.title ? [poised(kit, "title", c.title.replaceAll("\n", " "), small ? 32 : 28, on, {
					font: s.display,
					weight: 600,
					leading: 1.1,
					role: "sub-headline"
				}), gap(8)] : [],
				[
					...label && value ? [gap(5), poised(kit, "label", label, (small ? 34 : 31) * (label.length > 28 ? .8 : 1), on, {
						font: s.display,
						weight: 600,
						leading: 1.08,
						role: "sub-headline"
					})] : [],
					...about ? [gap(4), poised(kit, "detail", about, small ? 24 : 20, on, {
						weight: 500,
						leading: 1.2
					})] : [],
					gap(8, 1),
					...c.terms ? [s.words("terms", c.terms, small ? 18 : 14, on, {
						leading: 1.22,
						floor: 12,
						even: true
					})] : []
				]
			];
			const taken = around.flat().reduce((sum, row) => sum + row(1, column[0], column[2]).h, 0);
			const figure = amount(kit, value ?? label, on, column[2], column[3] - taken);
			flow(column, [
				...around[0],
				...around[1],
				figure,
				...around[2]
			]);
		}
	},
	"price-list": {
		about: "What common jobs cost, on a list",
		like: "field",
		needs: "prices",
		holds: [2, 8],
		says: ({ prices = [] }) => prices.flatMap(({ name, price }) => [name, price]),
		draw(kit) {
			const { s, front, small } = kit;
			const prices = front.prices;
			const figures = s.serif ? "sans" : s.display;
			const split = kit.w * (small ? .46 : .47);
			const across = kit.w - split - (small ? 104 : 112);
			const most = small ? 27 : prices.length > 5 ? 19 : 22;
			const names = widest(prices.map(({ name }) => name), "sans") * 1.06;
			const amounts = widest(prices.map(({ price }) => price), figures) * 1.5;
			const fits = Math.floor((across - 18) / (names + amounts));
			const size = fits >= (small ? 21 : 16) ? Math.min(most, fits) : small ? 22 : 20;
			const share = 1 - (amounts * size + 6) / (across - 12);
			listed(kit, 0, prices.length * (small ? 84 : 72) + 40, prices.flatMap(({ name, price }, i) => [...i ? [
				gap(7, 1),
				s.rule("stone", 1),
				gap(7, 1)
			] : [], beside(s.words(`item-${i}`, name, size, "ink", {
				weight: 500,
				leading: 1.15
			}), s.words(`price-${i}`, price, size * 1.36, "ink", {
				align: "right",
				font: figures,
				weight: 600,
				tracking: -.02,
				keep: true,
				role: "headline"
			}), Math.max(.45, share), 12)]), split);
		}
	},
	checklist: {
		about: "Signs to look for, or everything that's included",
		like: "corner",
		needs: "items",
		holds: [3, 7],
		says: ({ items = [] }) => items,
		draw(kit) {
			const { s, small, front } = kit;
			const size = small ? 28 : front.items.length > 5 ? 21 : 24;
			listed(kit, -1.4, front.items.length * size * 3.1 + 40, [s.checks(size, "ink", s.bright.fill, 15)]);
		}
	},
	steps: {
		about: "How it works, in two to four steps",
		like: "current",
		needs: "steps",
		holds: [2, 4],
		says: ({ steps = [] }) => steps.flatMap(({ title, text }) => [title, text]),
		draw(kit) {
			const { s, front, small } = kit;
			const steps = front.steps;
			const [r, wide] = [small ? 25 : 30, 24];
			const each = (kit.w - 72 - wide * (steps.length - 1)) / steps.length;
			const titles = steps.map(({ title }) => title);
			const [most, least] = small ? [30, 25] : [27, 20];
			const fits = evenly(kit, titles, each, most, s.display);
			const size = fits >= least ? fits : least + 2;
			columns(kit, steps.length, "paper", wide, (i, [x, y, w, h]) => {
				const { title, text } = steps[i];
				if (i < steps.length - 1) s.panel("stone", [
					x + r * 2 + 10,
					y + r,
					w + wide - r * 2 - 20,
					1
				], "perforation", 2);
				s.shape(s.bright.fill, circle(x + r, y + r, r));
				flow([
					x,
					y,
					r * 2,
					r * 2
				], [s.words(`number-${i}`, String(i + 1), small ? 30 : 34, s.bright.on, {
					align: "center",
					font: figuresOf(s),
					weight: 600,
					leading: 1
				})]);
				flow([
					x,
					y + r * 2 + 10,
					w,
					h - r * 2 - 10
				], [
					s.words(`step-${i}`, title, size, "ink", {
						font: s.display,
						weight: 600,
						leading: 1.08,
						room: fits >= least ? 0 : size * 2.2,
						role: "sub-headline"
					}),
					...text ? [gap(5), s.words(`about-${i}`, text, small ? 23 : 19, "ink", { leading: 1.25 })] : [],
					gap(0, 1)
				]);
			}, { share: small ? .37 : .4 });
		}
	},
	stats: {
		about: "Two to four figures that make the case",
		like: "gallery",
		needs: "stats",
		holds: [2, 4],
		says: ({ stats = [], source }) => [...stats.flatMap(({ value, label }) => [value, label]), source],
		draw(kit) {
			const { s, front, small, ink } = kit;
			const stats = front.stats;
			const each = (kit.w - 72 - 36 * (stats.length - 1)) / stats.length;
			const font = s.serif ? "sans" : s.display;
			const size = evenly(kit, stats.map(({ value }) => value), each, small ? 96 : 104, font, -.035);
			columns(kit, stats.length, "ink", 36, (i, [x, y, w, h]) => {
				const { value, label } = stats[i];
				if (i) s.panel("stone", [
					x - 18,
					y + 10,
					1.5,
					h - 20
				]);
				flow([
					x,
					y,
					w,
					h
				], [
					gap(small ? 0 : 8),
					s.words(`figure-${i}`, value, size, ink.spark("ink"), {
						font,
						weight: 600,
						tracking: -.035,
						leading: 1.02,
						keep: true,
						role: "headline"
					}),
					gap(4),
					s.words(`label-${i}`, label, small ? 25 : 21, "paper", {
						weight: 500,
						leading: 1.2,
						room: small ? 61 : 52
					}),
					gap(0, 1)
				]);
			}, { note: front.source });
		}
	},
	coupons: {
		about: "Two or three coupons to cut out",
		like: "stub",
		needs: "offers",
		holds: [2, 3],
		says: ({ offers = [] }, say) => offers.flatMap((offer) => offerWords(offer, say)),
		draw(kit) {
			const { s, front, small } = kit;
			const offers = front.offers;
			const each = (kit.w - 72 - 18 * (offers.length - 1)) / offers.length;
			const font = figuresOf(s);
			const size = evenly(kit, offers.map(({ value, label }) => value ?? label), each - 24, small ? 78 : 74, font, -.03);
			columns(kit, offers.length, "ink", 18, (i, [x, y, w, h]) => {
				const [value, label, detail, expires, code, terms] = offerWords(offers[i], kit.say);
				const tear = y + h * .42;
				s.shape("paper", ticket(x, y, w, h, tear, 11, 9));
				s.shape(s.bright.fill, turned(counterfoil(x, 0, w, h, h * .58, 11, 9), x + w / 2, h / 2, 180).map(([px, py]) => [px, py + y]));
				s.panel("ink", [
					x + 16,
					tear - .5,
					w - 32,
					1
				], "perforation", 1.6);
				flow([
					x + 12,
					y + 6,
					w - 24,
					tear - y - 12
				], [s.words(`value-${i}`, value ?? label, size, s.bright.on, {
					align: "center",
					font,
					weight: 600,
					tracking: -.03,
					leading: 1.02,
					keep: true,
					role: "headline"
				})]);
				const line = (id, text, size, weight) => text ? [gap(3), s.words(`${id}-${i}`, text, size, "ink", {
					align: "center",
					weight,
					leading: 1.16,
					even: true,
					floor: 12
				})] : [];
				flow([
					x + 16,
					tear + 8,
					w - 32,
					y + h - tear - 16
				], [
					...line("what", value ? label : void 0, small ? 26 : 22, 600),
					...line("more", detail, small ? 21 : 17, 400),
					...line("until", [expires, code].filter(Boolean).join(" · "), small ? 20 : 15.5, 600),
					...line("rules", terms, small ? 18 : 13.5, 400)
				]);
			}, { share: .34 });
		}
	},
	review: {
		about: "A real customer's words, set large",
		like: "folio",
		needs: "review",
		says: ({ review }) => [review.quote.replace(/^["“]|["”]$/g, ""), review.by],
		draw(kit) {
			const { s, c, front, w, h, page, small, ink, bg } = kit;
			const { quote, by } = front.review;
			const [left, top, wide, tall] = page;
			const said = `“${quote.replace(/^["“]|["”]$/g, "")}”`;
			const stock = c.photos ? "paper" : "ink";
			const on = ink.textOn(stock);
			bg(ink.inkOf(stock));
			const room = c.photos ? w * .6 : w;
			if (c.photos) {
				s.photo([
					room - 50,
					top,
					left + wide - room + 50,
					tall
				]);
				sheet(kit, "left", room, stock);
			} else {
				const beams = trimmed(rays(w, h, w * 1.3, 40).flat(), page);
				s.shape(ink.spark(stock), beams, { opacity: .09 });
				s.panel(ink.spark(stock), [
					18,
					18,
					w - 36,
					h - 36
				], "outline", 1.6);
			}
			const size = quote.length < 70 ? 52 : quote.length < 130 ? 42 : quote.length < 220 ? 33 : 27;
			flow([
				40,
				34,
				room - 40 - (c.photos ? 58 : 40),
				h - 66
			], [
				s.brand(on),
				gap(12, 1),
				s.words("quote", said, size * (small ? 1.1 : 1), on, {
					font: s.display,
					weight: s.serif ? 400 : 600,
					italic: s.serif,
					leading: 1.14,
					tracking: -.015,
					role: "headline",
					floor: 18
				}),
				gap(10),
				beside(s.rule(ink.spark(stock), 3), s.words("by", by, small ? 24 : 19, on, {
					weight: 600,
					role: "caption"
				}), .1, 12),
				gap(14, 1),
				...c.title ? [s.words("title", c.title.replaceAll("\n", " "), small ? 27 : 23, on, {
					weight: 600,
					leading: 1.15,
					role: "sub-headline"
				})] : [],
				...c.offer ? [gap(8), ...s.deal("chip", ink.inkOf(stock), { size: small ? 54 : 44 })] : c.detail ? [gap(5), ...s.lede(small ? 24 : 19, on, "left", ", ")] : [],
				gap(14, 1),
				s.dial(small ? 33 : 32, {
					...ink.button(stock),
					action: true,
					ground: on
				})
			]);
		}
	},
	letter: {
		about: "A short signed note from one person",
		like: "margin",
		needs: "letter",
		says: ({ letter }) => [
			letter.greeting,
			...letter.body.split("\n"),
			letter.signature,
			letter.title
		],
		draw(kit) {
			const { s, c, front, w, h, page, small, bg } = kit;
			const { greeting, body, signature, title } = front.letter;
			const [left, top, wide, tall] = page;
			bg("ink");
			const split = w * (small ? .64 : .66);
			s.photo([
				split - 80,
				top,
				left + wide - split + 80,
				c.photos ? h * .6 - top : tall
			]);
			if (c.photos) s.shape("ink", [
				[left, h * .56],
				[left + wide, h * .52],
				[left + wide, top + tall],
				[left, top + tall]
			]);
			const card = [
				28,
				24,
				split - 28,
				h - 48
			];
			const middle = [card[0] + card[2] / 2, card[1] + card[3] / 2];
			s.shape("paper", turned(rounded(...card, 3), ...middle, -1), { shadow: "lifted" });
			const hand = body.length < 260;
			const voice = hand ? {
				font: "handwritten",
				weight: 500,
				leading: 1.14
			} : { leading: 1.36 };
			const size = hand ? small ? 36 : 33 : small ? 24 : 19;
			s.tilt(-1, middle, () => flow([
				card[0] + 30,
				card[1] + 20,
				card[2] - 60,
				card[3] - 38
			], [
				...c.title ? [s.title(small ? 42 : 38, "ink"), gap(12)] : [],
				...greeting ? [s.words("greeting", greeting, size, "ink", voice), gap(8)] : [],
				s.words("letter", body, size, "ink", voice),
				gap(10),
				...signature ? [s.words("signature", signature, small ? 58 : 50, "volt", {
					font: "handwritten",
					weight: 600,
					leading: 1,
					keep: true
				})] : [],
				...title ? [s.words("role", title, small ? 21 : 16, "ink", { weight: 500 })] : []
			]));
			const r = small ? 28 : 24;
			const handset = (pair) => (k, left) => ({
				h: r * 2 * k,
				draw(at) {
					s.shape(pair.fill, circle(left + r * k, at + r * k, r * k));
					s.handsetAt(left + r * k, at + r * k, r * 1.06 * k, pair.on);
				}
			});
			const [x, y] = [split + 24, c.photos ? h * .6 : 40];
			const on = c.photos ? "paper" : s.bright.on;
			flow([
				x,
				y,
				w - x - 24,
				h - y - 34
			], [
				s.brand(on),
				gap(12, 1),
				...c.offer ? [...s.deal("plain", c.photos ? "ink" : s.bright.fill, { size: 54 }), gap(12, 1)] : [],
				handset(c.photos ? s.bright : {
					fill: s.bright.on,
					on: s.bright.fill
				}),
				gap(8),
				s.call(small ? 24 : 21, on),
				gap(3),
				s.phone(small ? 34 : 32, on)
			]);
		}
	},
	"before-after": {
		about: "The same place before and after the work",
		like: "pennant",
		needs: "photos",
		holds: [2, 2],
		says: ({ photos = [] }) => photos.map(({ label }) => label),
		draw(kit) {
			const { s, c, front, say, w, h, page, small, bg } = kit;
			const [left, top, wide, tall] = page;
			const [end, foot] = [left + wide, top + tall];
			const y = h * .52;
			const mid = w / 2;
			bg("ink");
			s.photo([
				mid - 20,
				top,
				end - mid + 20,
				y + 50 - top
			], {
				use: "letter",
				id: "photo-2"
			});
			s.photo([
				left,
				top,
				mid - 20 - left,
				y + 50 - top
			]);
			s.shape("paper", [
				[mid - 26, top],
				[mid - 14, top],
				[mid - 14, foot],
				[mid - 26, foot]
			]);
			const [before, after] = front.photos.map((photo, i) => photo.label ?? [say.before, say.after][i]);
			const plate = (id, text, x, fill, on) => {
				const start = Math.max(x + 14, 36);
				const [room, ph] = [small ? 116 : 88, small ? 46 : 38];
				s.shape(fill, ribbon(x, 26, start - x + room + 20, ph, "right"));
				flow([
					start,
					26,
					room,
					ph
				], [s.words(id, text, small ? 25 : 20, on, {
					weight: 600,
					keep: true
				})]);
			};
			plate("before", before, left, "paper", "ink");
			plate("after", after, mid - 14, s.bright.fill, s.bright.on);
			sheet(kit, "bottom", y, "ink");
			const bar = footer(kit, "ink");
			const r = small ? 82 : 74;
			if (c.offer) s.seal(w - r - 30, y + 14, r, {
				cut: "burst",
				turn: 7
			});
			flow([
				36,
				y + 42,
				w - 72 - (c.offer ? r * 2 + 20 : 0),
				bar - y - 54
			], [
				s.brand("paper"),
				gap(6, 1),
				s.title(small ? 60 : 56, "paper"),
				gap(5, .5),
				...s.lede(small ? 24 : 20, "paper", "left", ", "),
				gap(0, .5)
			]);
		}
	}
};
const SPECIAL_NAMES = Object.keys(SPECIALS);
const isSpecial = (name) => Object.hasOwn(SPECIALS, name);
const special = (name) => SPECIALS[name];
function specialCover(name, c, front, size, say) {
	const { designW, designH } = formatFor(size);
	const small = designW === 504;
	const scale = small ? 2 / 3 : 1;
	const [w, h, b] = [
		designW / scale,
		designH / scale,
		bleed / scale
	];
	const page = [
		-b,
		-b,
		w + 2 * b,
		h + 2 * b
	];
	const s = side(name === "checklist" ? {
		...c,
		points: front.items
	} : c, "f-", page, scale);
	special(name).draw({
		s,
		c,
		front,
		say,
		w,
		h,
		page,
		small,
		cut: cutOf(c.layout),
		ink: dress(s.bright),
		bg: (color) => s.panel(color, page, "background")
	});
	return s.items;
}

export { SPECIAL_NAMES, isSpecial, special, specialCover };
