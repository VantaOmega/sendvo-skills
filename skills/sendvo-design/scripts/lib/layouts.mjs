// Sendvo's card layouts, front and back.

import { eddmPostalChromeBoxes, formatFor, inkFreeZoneFor, isLegacyImplicitEddmSize, noInkZones } from "./design-rules.mjs";
import { arc, band, beside, bleed, bow, circle, counterfoil, flow, gap, halved, plaque, rays, ribbon, rounded, scallops, side, sparkle, stack, tag, ticket, torn, trimmed, turned, upright, wave, withHole } from "./layout-parts.mjs";

function postalGuideShape(id, box) {
	return {
		id,
		kind: "shape",
		shapeKind: "rectangle",
		box,
		color: "#B8B8B8",
		fill: "outline",
		strokeWidth: .75,
		strokeStyle: "dashed",
		locked: true,
		removable: false
	};
}
function postalGuideLabel(id, text, box) {
	return {
		id,
		kind: "text",
		role: "caption",
		text,
		box,
		font: "sans",
		textAlign: "center",
		sizePx: 7,
		weight: 500,
		lineHeight: 1,
		letterSpacingEm: .08,
		locked: true,
		removable: false,
		contentEditable: false,
		color: "#9A9A9A"
	};
}
function postcardBackPostalGuides(size, deliveryMethod) {
	if (deliveryMethod === "eddm" || isLegacyImplicitEddmSize(size)) {
		const { white, postage, localPostalCustomer } = eddmPostalChromeBoxes(size);
		const whiteBox = roundBox(white);
		const postageBox = roundBox(postage);
		const addressBox = roundBox(localPostalCustomer);
		return [
			{
				id: "postal-guide-white-zone",
				kind: "shape",
				shapeKind: "rectangle",
				box: whiteBox,
				color: "#FFFFFF",
				strokeColor: "#B8B8B8",
				strokeWidth: .5,
				locked: true,
				removable: false
			},
			postalGuideShape("postal-guide-postage", postageBox),
			postalGuideLabel("postal-guide-postage-label", "EDDM RETAIL", {
				x: postageBox.x,
				y: postageBox.y + Math.round(postageBox.h / 2) - 4,
				w: postageBox.w,
				h: 8
			}),
			postalGuideShape("postal-guide-target", addressBox),
			postalGuideLabel("postal-guide-target-label", "LOCAL POSTAL CUSTOMER", {
				x: addressBox.x,
				y: addressBox.y + Math.round(addressBox.h / 2) - 4,
				w: addressBox.w,
				h: 8
			})
		];
	}
	const white = inkFreeZoneFor(size);
	const inset = 12;
	const returnBox = {
		x: Math.round(white.x + inset),
		y: Math.round(white.y + inset),
		w: Math.round(white.w * .55),
		h: 46
	};
	const postageBox = {
		x: Math.round(white.x + white.w - inset - 44),
		y: Math.round(white.y + inset),
		w: 44,
		h: 54
	};
	const targetBox = {
		x: Math.round(white.x + inset),
		y: Math.round(white.y + white.h * .42),
		w: Math.round(white.w - inset * 2 - 20),
		h: 58
	};
	const barcodeBox = {
		x: Math.round(white.x + inset),
		y: Math.round(white.y + white.h - inset - 20),
		w: Math.round(white.w - inset * 2),
		h: 20
	};
	return [
		{
			id: "postal-guide-white-zone",
			kind: "shape",
			shapeKind: "rectangle",
			box: {
				x: Math.round(white.x),
				y: Math.round(white.y),
				w: Math.round(white.w),
				h: Math.round(white.h)
			},
			color: "#FFFFFF",
			strokeColor: "#B8B8B8",
			strokeWidth: .5,
			locked: true,
			removable: false
		},
		postalGuideShape("postal-guide-return", returnBox),
		postalGuideLabel("postal-guide-return-label", "RETURN ADDRESS", {
			x: returnBox.x,
			y: returnBox.y + 19,
			w: returnBox.w,
			h: 8
		}),
		postalGuideShape("postal-guide-postage", postageBox),
		postalGuideLabel("postal-guide-postage-label", "POSTAGE", {
			x: postageBox.x,
			y: postageBox.y + 23,
			w: postageBox.w,
			h: 8
		}),
		postalGuideShape("postal-guide-target", targetBox),
		postalGuideLabel("postal-guide-target-label", "TARGET ADDRESS", {
			x: targetBox.x,
			y: targetBox.y + 25,
			w: targetBox.w,
			h: 8
		}),
		postalGuideShape("postal-guide-barcode", barcodeBox),
		postalGuideLabel("postal-guide-barcode-label", "BARCODE", {
			x: barcodeBox.x,
			y: barcodeBox.y + 6,
			w: barcodeBox.w,
			h: 8
		})
	];
}
function roundBox(box) {
	return {
		x: Math.round(box.x),
		y: Math.round(box.y),
		w: Math.round(box.w),
		h: Math.round(box.h)
	};
}

const looks = {
	folio: {
		picture: "bow",
		stock: "paper",
		reply: "ink"
	},
	arc: {
		picture: "dome",
		stock: "ink",
		reply: "bright",
		voice: "button"
	},
	night: {
		picture: "fade",
		stock: "ink",
		reply: "bright",
		list: "ruled"
	},
	stub: {
		picture: "ticket",
		stock: "paper",
		reply: "ink",
		voice: "button"
	},
	broadside: {
		picture: "slant",
		stock: "ink",
		reply: "bright"
	},
	crest: {
		picture: "wave",
		stock: "paper",
		reply: "ink"
	},
	signal: {
		picture: "chevron",
		stock: "ash",
		reply: "ink",
		voice: "button"
	},
	margin: {
		picture: "torn",
		stock: "paper",
		reply: "ink",
		voice: "hand",
		last: true
	},
	current: {
		picture: "wave",
		stock: "ink",
		reply: "ash",
		voice: "button",
		last: true
	},
	souvenir: {
		picture: "print",
		stock: "ash",
		reply: "ink"
	},
	ledger: {
		picture: "tiles",
		stock: "ink",
		reply: "bright",
		voice: "button"
	},
	gallery: {
		picture: "fade",
		stock: "ink",
		reply: "paper",
		list: "ruled",
		last: true
	},
	sleeve: {
		picture: "torn",
		stock: "ink",
		reply: "bright"
	},
	frame: {
		picture: "plaque",
		stock: "paper",
		reply: "ink",
		list: "ruled"
	},
	market: {
		picture: "scallops",
		stock: "paper",
		reply: "bright",
		voice: "button"
	},
	pennant: {
		picture: "slant",
		stock: "bright",
		reply: "ink",
		voice: "button",
		last: true
	},
	field: {
		picture: "tiles",
		stock: "ash",
		reply: "ink",
		voice: "button"
	},
	seal: {
		picture: "scallops",
		stock: "ash",
		reply: "ink",
		last: true
	},
	corner: {
		picture: "dome",
		stock: "bright",
		reply: "ink",
		last: true
	},
	journal: {
		picture: "print",
		stock: "paper",
		reply: "ash",
		voice: "hand"
	}
};
function lookOf({ layout, photos }) {
	const look = looks[layout];
	if (photos) return look;
	if (look.picture === "print") return {
		...look,
		picture: "scallops"
	};
	if (look.picture === "tiles") return {
		...look,
		picture: "chevron"
	};
	return look;
}
const depths = {
	bow: 30,
	dome: 38,
	wave: 22,
	scallops: 14,
	torn: 15,
	slant: 40,
	chevron: 26
};
function cutEdge(cut, u0, u1, v, way, deep) {
	const at = (share) => v + deep * share * way;
	switch (cut) {
		case "bow": return bow([u0, at(.35)], [u1, at(1)], -.35 * deep * way);
		case "dome": return bow([u0, at(1)], [u1, at(1)], -deep * way);
		case "wave": return wave(u0, u1, at(.5), deep / 2, 1.15, .12);
		case "scallops": {
			const n = Math.ceil((u1 - u0) / (deep * 2));
			return scallops(u0, u1, at(1), (u1 - u0) / n, way);
		}
		case "torn": return torn(at(.5), u0, u1, deep / 2.6, 9).map(([y, x]) => [x, y]);
		case "slant": return [[u0, at(1)], [u1, at(0)]];
		case "chevron": return [
			[u0, at(1)],
			[(u0 + u1) / 2, at(0)],
			[u1, at(1)]
		];
	}
}
function dress(bright) {
	const inkOf = (stock) => stock === "bright" ? bright.fill : stock;
	const textOn = (stock) => stock === "bright" ? bright.on : stock === "ink" ? "paper" : "ink";
	const spark = (stock) => stock === "bright" ? bright.on : stock === "ash" ? "ink" : stock === "paper" ? "volt" : bright.fill === "volt" ? "ash" : bright.fill;
	const button = (stock) => stock === "ink" ? {
		pair: {
			fill: spark("ink"),
			on: bright.fill === "volt" ? "ink" : bright.on
		},
		icon: {
			fill: bright.fill === "volt" ? "ink" : bright.on,
			on: spark("ink")
		}
	} : {};
	const stripes = (stock) => stock === "ink" ? ["stone", "ash"] : stock === "paper" ? ["volt", "stone"] : stock === "ash" ? ["ink", "stone"] : ["paper", bright.fill === "stone" ? "volt" : "stone"];
	return {
		inkOf,
		textOn,
		spark,
		button,
		stripes
	};
}

function replySide(c, size, method) {
	const { designW: w, designH: h } = formatFor(size);
	const zone = inkFreeZoneFor(size, method);
	const compact = size === "4x6";
	const route = method === "eddm";
	const wide = w > 800;
	const b = bleed;
	const s = side(c, "r-", [
		-b,
		-b,
		w + 2 * b,
		h + 2 * b
	], 1, compact);
	const { items, bright, sealed, panel, shape, fade, tilt, photo } = s;
	const { title, brand, address, detail, lede, deal, dial, seal, scrawl } = s;
	const { call, phone, reach, code } = s;
	const { inkOf, textOn, spark, button, stripes } = dress(bright);
	const look = lookOf(c);
	const picture = c.coupon ? "ticket" : look.picture;
	const longest = c.sender && wide ? 12 : 20;
	const headline = c.reply.includes("\n") || c.reply.length < longest ? c.reply : halved(c.reply);
	const split = Math.floor(zone.x) - 9;
	const top = route ? -b : Math.max(...noInkZones(size, "back", method).filter((z) => z.id === "return" || z.id === "indicia").map((z) => z.y + z.h)) + 6;
	const foot = h + b;
	const base = h - (compact ? 17 : 26);
	const margin = compact ? 17 : 30;
	const gutter = compact ? 11 : 22;
	const petals = picture === "scallops" || picture === "print";
	const r = compact ? petals ? 47 : 40 : petals ? 64 : route ? 64 : 58;
	const timed = s.sealHours(petals ? r * .9 : r);
	const story = c.sender ? c.note : "";
	const personal = !story && c.note.includes("{{first_name}}");
	const list = (size, stock, align = "left") => personal ? s.personal(size * 1.36, textOn(stock), align) : look.list === "ruled" ? s.ruled(size, textOn(stock), spark(stock), compact ? 5 : 8, align) : s.checks(size, textOn(stock), spark(stock), compact ? 6 : 9);
	const pick = (versions, x, width, room) => versions.find((rows) => stack(rows)(1, x, width).h <= room) ?? versions[versions.length - 1];
	const placed = !!(c.sender?.address ?? c.license);
	const header = [brand("ink", "center", 12), ...address(11, "ink", "center")];
	const moved = compact && placed && stack(header)(.92, 218, w - 218 - 130).h > 59;
	const located = (tint) => moved ? address(11, tint) : [];
	const told = (tint, opening, offer, align, ticketed, web) => {
		const close = (size) => {
			const reasons = list(size, look.stock, align);
			return compact && c.sender?.site ? stack([
				reasons,
				gap(c.points.length ? 7 : 0),
				web ?? code(70, tint, align),
				...located(tint)
			]) : moved ? stack([reasons, ...located(tint)]) : reasons;
		};
		const said = (size) => story ? [
			gap(3),
			s.message(size, tint, align),
			gap(4)
		] : [];
		const facts = c.offer || c.day || c.hours || c.where || c.terms;
		const about = (size) => facts || !story ? [gap(compact ? 3 : 6), ...offer(size, true)] : [];
		const price = compact ? 36 : 50;
		const [head, tell, tick, fact] = compact ? [
			25,
			13.5,
			13,
			12.5
		] : wide ? [
			42,
			20,
			18,
			19
		] : [
			38,
			17,
			17,
			18
		];
		const spare = gap(compact ? 7 : 13, 1);
		const tightly = (text) => s.words("note", text, 12, tint, {
			align,
			leading: 1.28,
			floor: 11
		});
		const reasons = look.list === "ruled" ? s.ruled(12, tint, spark(look.stock), 3, align) : s.checks(12, tint, spark(look.stock), 3);
		const lines = [c.note, ...c.points.map((point) => point.length > 31 ? halved(point) : point)].join("\n");
		const closed = (words) => [
			...opening(head * .86),
			...words,
			spare,
			web ?? code(67, tint, align),
			...located(tint)
		];
		return [
			[
				...opening(head),
				...said(tell),
				...about(ticketed ? price : fact),
				spare,
				close(tick)
			],
			[
				...opening(head),
				...said(tell),
				spare,
				close(tick)
			],
			[
				...opening(head * .86),
				...said(tell * .92),
				spare,
				close(tick * .92)
			],
			...compact ? [closed([
				tightly(c.note),
				gap(5),
				reasons
			]), closed([tightly(lines)])] : []
		];
	};
	const versions = (stock, align = "left", ticketed = false) => {
		const tint = textOn(stock);
		const opening = (size) => [
			...route ? [
				brand(tint, align),
				...address(12.5, tint, align),
				gap(12, .7)
			] : [],
			title(size, tint, align, headline),
			gap(compact ? 7 : 10, .6)
		];
		const offer = (size, shallow = false) => ticketed ? deal("plain", stock === "bright" ? "paper" : stock, {
			size,
			shallow
		}) : lede(size, tint, align, shallow ? ", " : "\n", timed ? void 0 : c.hours);
		const reasons = list(compact ? 13.5 : 17, stock, align);
		if (c.sender) return told(tint, opening, offer, align, ticketed);
		if (!compact) return [[
			...opening(route ? 44 : 40),
			...offer(ticketed ? 56 : 19),
			gap(15, 1),
			reasons
		]];
		const lead = opening(27);
		return [
			[
				...lead,
				...offer(ticketed ? 40 : 14.5),
				gap(9, 1),
				reasons
			],
			...sealed || personal ? [[...lead, reasons]] : [],
			...personal ? [[...opening(23), list(11.8, stock, align)]] : [],
			[
				...lead,
				...offer(ticketed ? 40 : 14.5),
				gap(0, 1)
			],
			ticketed ? offer(44) : [
				...opening(23),
				...offer(13, true),
				gap(0, 1)
			],
			...ticketed ? [] : [[
				...opening(23),
				detail(13, tint, align),
				gap(0, 1)
			]]
		];
	};
	const stock = look.stock;
	const whole = c.sender && compact ? versions(stock).pop() : void 0;
	const crowded = whole && (moved || stack(whole)(1, margin, split - margin - gutter).h > 132);
	if (!route) flow(crowded ? [
		218,
		5,
		w - 218 - 130,
		59
	] : [
		222,
		placed ? 9 : 14,
		w - 222 - (compact ? 132 : 140),
		placed ? 62 : 56
	], [brand("ink", "center", compact ? crowded ? 12 : 14 : 19), ...moved ? [] : address(compact ? 11 : 12.5, "ink", "center")]);
	const sticker = (cx, cy, radius = r) => {
		if (sealed || picture === "ticket") return;
		const pair = look.stock === "bright" ? {
			fill: "ink",
			on: "paper"
		} : bright;
		seal(cx, cy, radius, {
			cut: petals ? "petals" : "round",
			pair,
			hours: timed
		});
	};
	const place = (path) => wide ? path.map(([u, v]) => [v, u]) : path;
	const [u0, u1] = wide ? [top + .5, foot] : [-b, split - .5];
	const [near, far] = wide ? [-b, split] : [top, foot];
	const way = look.last ? -1 : 1;
	if (crowded) {
		const tint = textOn(stock);
		const width = split - margin - gutter;
		const site = c.sender?.site;
		const scan = site?.url;
		const worded = (web) => told(tint, () => [], (size, shallow) => lede(size, tint, "left", shallow ? ", " : "\n", timed ? void 0 : c.hours), "left", false, web);
		const cut = picture in depths ? picture : void 0;
		const deep = cut ? depths[cut] * .6 : 0;
		const label = site && s.words("web", site.label, 17, tint, {
			weight: 500,
			keep: true,
			floor: 11,
			...scan ? { group: "r-web" } : {}
		});
		const least = deep + (scan ? 92 : 74);
		const beside = c.photos ? worded(label ?? gap(0)).find((rows) => stack(rows)(1, margin, width).h <= foot - top - 16 - least) : void 0;
		if (beside) {
			const need = stack(beside)(1, margin, width).h;
			const v = top + 6 + need + 10 + deep;
			photo([
				-b,
				v - deep,
				split + b,
				foot - v + deep
			], { use: "letter" });
			const sheet = (at, role) => shape(role, [
				...cut ? cutEdge(cut, -b, split - .5, at, -1, deep) : [[-b, at], [split - .5, at]],
				[split - .5, top],
				[-b, top]
			]);
			sheet(v + 5, stripes(stock)[0]);
			sheet(v, inkOf(stock));
			flow([
				margin,
				top + 6,
				width,
				need
			], beside);
			if (scan) {
				const size = 70;
				items.push({
					id: "r-qr",
					kind: "qr",
					box: {
						x: split - size - 11,
						y: h - size - 11,
						w: size,
						h: size
					},
					value: scan,
					label: "Website QR code",
					groupId: "r-web"
				});
			}
		} else {
			panel(inkOf(stock), [
				-b,
				top,
				split + b,
				foot - top
			]);
			panel(stripes(stock)[0], [
				split - 5,
				top,
				5,
				foot - top
			]);
			const room = base + 2 - top;
			flow([
				margin,
				top + 6,
				width,
				room
			], pick(worded(), margin, width, room));
		}
		flow([
			margin,
			64.5,
			350,
			top - 67
		], [title(25, "ink", "left", c.reply.replaceAll("\n", " "))]);
	} else if (picture === "tiles") {
		const [m, g, corner] = compact ? [
			12,
			7,
			13
		] : [
			14,
			10,
			18
		];
		const ground = inkOf(stock);
		const x0 = m;
		const y0 = route ? m : top;
		const tile = (role, x, y, tw, th) => shape(role, rounded(x, y, tw, th, corner));
		if (wide) {
			const px = 226;
			photo([
				x0,
				y0,
				px,
				h - m - y0
			], {
				use: "letter",
				radius: corner
			});
			const tx = x0 + px + g;
			const tw = split - tx;
			const contrasting = stock === "ash" ? bright.fill : "ash";
			const on = stock === "ash" ? bright.on : "ink";
			const reasons = personal ? s.personal(17 * 1.36, on) : s.checks(17, on, on);
			const more = personal || c.points.length > 0;
			const under = more ? reasons(1, tx, tw - 40).h + 36 : -g;
			const edge = h - m - under;
			tile(ground, tx, y0, tw, edge - y0 - g);
			flow([
				tx + 20,
				y0 + 16,
				tw - 40,
				edge - y0 - g - 32
			], versions(stock)[0].slice(0, -2));
			if (more) {
				tile(contrasting, tx, edge, tw, under);
				flow([
					tx + 20,
					edge + 14,
					tw - 40,
					under - 28
				], [reasons]);
			}
			sticker(x0 + px - r - 10, h - m - r - 12);
		} else {
			const [pad, least] = compact ? [12, personal ? 72 : 88] : [20, 128];
			const tw = split - x0;
			const rows = pick(versions(stock), x0 + pad, tw - 2 * pad, h - m - y0 - least - 2 * pad);
			const need = stack(rows)(1, x0 + pad, tw - 2 * pad).h + 2 * pad - 2;
			const v = Math.max(y0 + least, Math.min(h - m - need, y0 + 290));
			photo([
				x0,
				y0,
				tw,
				v - g - y0
			], {
				use: "letter",
				radius: corner
			});
			tile(ground, x0, v, tw, h - m - v);
			flow([
				x0 + pad,
				v + pad - 3,
				tw - 2 * pad,
				h - m - v - 2 * pad + 6
			], rows);
			sticker(split - r - (compact ? 5 : 12), Math.max(v - g - r - 8, y0 + r - (compact ? 4 : 0)));
		}
	} else if (picture === "ticket" || picture === "plaque") {
		const ticketed = picture === "ticket";
		const lift = compact ? "soft" : "lifted";
		const align = ticketed ? "left" : "center";
		const pad = compact ? ticketed ? 12 : 19 : ticketed ? 22 : 30;
		const cx = wide ? 196 : compact ? 13 : 20;
		const cw = split - cx - (compact ? 9 : 16);
		const floor = h - (compact ? 13 : 18);
		const deeper = !route && !wide && !compact && !ticketed && !sealed && placed ? 32 : 0;
		const ceiling = route ? 18 : top + (compact && !ticketed && !sealed ? r + 8 : 14) + deeper;
		const rows = pick(versions("paper", align, ticketed), cx + pad, cw - 2 * pad, floor - ceiling - 2 * pad - (wide ? 0 : compact ? 26 : 40));
		const need = stack(rows)(1, cx + pad, cw - 2 * pad).h + 2 * pad;
		const ch = Math.min(need + 8, floor - ceiling - (wide ? 0 : compact ? 0 : 30));
		const cy = wide ? (ceiling + floor - ch) / 2 : floor - ch;
		const ends = c.sender && c.photos && !wide ? cy + Math.min(ch / 2, compact ? 34 : 60) : foot;
		photo([
			-b,
			top,
			split + b,
			ends - top
		], { use: "letter" });
		if (ends < foot) {
			panel("ink", [
				-b,
				ends,
				split + b,
				foot - ends
			]);
			panel(stripes("ink")[0], [
				-b,
				ends,
				split + b,
				compact ? 4 : 6
			]);
		}
		if (ticketed) if (!(!compact && (personal || c.points.length > 0))) {
			shape("paper", rounded(cx, cy, cw, ch, 6), { shadow: lift });
			panel("volt", [
				cx + 5,
				cy + 5,
				cw - 10,
				ch - 10
			], "perforation", 1.4);
			flow([
				cx + pad,
				cy + pad,
				cw - 2 * pad,
				ch - 2 * pad
			], rows);
		} else {
			const stub = stack(rows.slice(-1))(1, cx + pad, cw - 2 * pad).h;
			const tear = cy + ch - pad - stub - 12;
			shape("paper", ticket(cx, cy, cw, ch, tear, 11, 10), { shadow: lift });
			panel("ink", [
				cx + 18,
				tear - .5,
				cw - 36,
				1
			], "perforation", 1.6);
			flow([
				cx + pad,
				cy + pad,
				cw - 2 * pad,
				tear - cy - pad - 8
			], rows.slice(0, -2));
			flow([
				cx + pad,
				tear + 8,
				cw - 2 * pad,
				cy + ch - tear - 8 - pad * .6
			], rows.slice(-1));
		}
		else {
			shape("paper", plaque(cx, cy, cw, ch, 16), { shadow: lift });
			shape("volt", plaque(cx + 7, cy + 7, cw - 14, ch - 14, 14));
			shape("paper", plaque(cx + 8.4, cy + 8.4, cw - 16.8, ch - 16.8, 14));
			flow([
				cx + pad,
				cy + pad - 4,
				cw - 2 * pad,
				ch - 2 * pad + 8
			], rows);
			if (wide) sticker(98, cy + ch - r);
			else {
				const from = route ? 8 : compact ? 0 : deeper ? 74 : 56;
				const round = Math.min(r, Math.max(44, (cy + pad - 8 - from) / 2));
				sticker(split - round - 12, Math.max(cy - round * .84, from + round), round);
			}
		}
	} else if (picture === "print") {
		panel(inkOf(stock), [
			-b,
			top,
			split + b,
			foot - top
		]);
		const [tx, ty, tw] = wide ? [
			272,
			route ? 30 : top + 20,
			split - 272 - gutter
		] : [
			margin,
			0,
			split - margin - gutter
		];
		const roomy = compact ? 80 : 150;
		const start = route ? 0 : top;
		const rows = pick(versions(stock), tx, tw, base - start - roomy);
		const need = stack(rows)(1, tx, tw).h;
		const v = wide ? foot : Math.max(start + roomy, Math.min(base - need - 6, start + 300));
		const bp = compact ? 6 : 11;
		const [px, py, pw, ph] = wide ? [
			30,
			(route ? 0 : top) + 40,
			206,
			h - (route ? 0 : top) - 96
		] : [
			margin + 8,
			start + bp + (compact ? 7 : 16),
			tw - (compact ? 10 : 22),
			v - start - bp * 2 - (compact ? 14 : 34)
		];
		const middle = [px + pw / 2, py + ph / 2];
		shape(stock === "ash" ? "paper" : "ash", circle(middle[0], middle[1], Math.min(pw, ph) * .62), { opacity: .6 });
		tilt(wide ? -3.5 : -2.5, middle, () => photo([
			px,
			py,
			pw,
			ph
		], {
			use: "letter",
			border: bp
		}));
		const [tapeW, tapeH] = compact ? [44, 13] : [84, 24];
		shape("stone", turned([
			[middle[0] - tapeW / 2, py - bp - tapeH / 2],
			[middle[0] + tapeW / 2, py - bp - tapeH / 2],
			[middle[0] + tapeW / 2, py - bp + tapeH / 2],
			[middle[0] - tapeW / 2, py - bp + tapeH / 2]
		], middle[0], py - bp, wide ? 4 : 3), { opacity: .86 });
		if (wide) flow([
			tx,
			ty,
			tw,
			base - ty
		], rows);
		else flow([
			tx,
			v + 2,
			tw,
			base - v - 2
		], rows);
		sticker(Math.min(px + pw - r * .72, split - r - 3), py + ph - r * (wide ? .6 : .86));
	} else {
		const cut = picture;
		const scale = compact ? .6 : 1;
		const deep = cut === "fade" ? 0 : depths[cut] * scale;
		const clear = deep + (compact ? 7 : 12);
		const lined = compact && cut === "fade";
		const [tx, tw] = wide ? [0, split + b - 220 - clear - (look.last ? margin + b : gutter)] : lined ? [24, split - 44] : [margin, split - margin - gutter];
		const shallow = sealed ? 54 : 85 - clear;
		const least = compact ? personal && !petals ? shallow : 76 : 136;
		const most = compact ? 140 : route ? 330 : 232;
		const outlined = cut === "fade" && !compact;
		const start = route ? outlined ? 34 : 24 : top + (lined ? 17 : compact ? 10 : outlined ? 30 : 16);
		const room = (look.last ? foot - start : base - near) - clear - least;
		const rows = pick(versions(stock), tx, tw, room);
		const need = stack(rows)(1, tx, tw).h;
		const v = wide ? look.last ? split - 220 : -b + 220 : look.last ? Math.max(foot - most, Math.min(start + need + clear + 6, foot - least)) : Math.max(near + least, Math.min(base - need - clear - 6, near + most));
		const end = look.last ? near : far;
		const start0 = look.last ? far : near;
		const under = v + deep * way;
		const [p0, p1] = [Math.min(start0, under), Math.max(start0, under)];
		photo(wide ? [
			p0,
			top,
			p1 - p0,
			foot - top
		] : [
			-b,
			p0,
			split + b,
			p1 - p0
		], { use: "letter" });
		const sheet = (at, role) => shape(role, place([
			...cutEdge(cut, u0, u1, at, way, deep),
			[u1, end],
			[u0, end]
		]));
		const ground = inkOf(stock);
		if (cut === "fade") {
			const f = Math.min(110, look.last ? foot - v : v - near);
			const [f0, f1] = look.last ? [v - 1, v + f] : [v - f, v + 1];
			fade(ground, wide ? [
				f0,
				top,
				f1 - f0,
				foot - top
			] : [
				-b,
				f0,
				split + b,
				f1 - f0
			], wide ? look.last ? "right" : "left" : look.last ? "down" : "up");
			const [g0, g1] = [Math.min(v, end), Math.max(v, end)];
			panel(ground, wide ? [
				g0,
				top,
				g1 - g0,
				foot - top
			] : [
				-b,
				g0,
				split + b,
				g1 - g0
			]);
			const inset = compact ? 11 : 16;
			const y0 = route ? inset : top + (compact ? 9 : 14);
			panel(spark(stock), [
				inset,
				y0,
				split - 2 * inset + 2,
				h - inset - y0
			], "outline", 1.2);
		} else {
			const [first, second] = stripes(stock);
			if (cut === "torn") sheet(v - 9 * scale * way, first);
			else {
				sheet(v - 18 * scale * way, second);
				sheet(v - 9 * scale * way, first);
			}
			sheet(v, ground);
		}
		if (wide) {
			const left = look.last ? margin : v + clear;
			const width = look.last ? v - clear - margin : split - gutter - left;
			flow([
				left,
				start + 4,
				width,
				base - start - 4
			], rows);
			sticker(look.last ? split - r - 16 : v - r - 14, base - r + 4);
		} else if (look.last) {
			flow([
				tx,
				start,
				tw,
				v - clear - start
			], rows);
			const round = compact ? Math.min(r, Math.max(40, (h - 8 - v + clear) / 2)) : r;
			sticker(split - round - 14, Math.min(v + round + 14, (compact ? h - 8 : base + 6) - round), round);
		} else {
			flow([
				tx,
				v + clear,
				tw,
				base - v - clear
			], rows);
			const round = compact ? Math.min(r, Math.max(40, (v - near - 6) / 2)) : r;
			sticker(split - round - 14, Math.max(v - round - 12 * scale, near + round + (route ? b + 8 : compact ? 3 : 6)), round);
		}
	}
	const answer = look.reply;
	const [ground, tint] = [inkOf(answer), textOn(answer)];
	const x0 = split;
	const x1 = w + b;
	const y0 = route ? Math.ceil(zone.y + zone.h) + 8 : top;
	const y1 = route ? foot : Math.floor(zone.y) - 7;
	if (compact) {
		panel(ground, [
			x0,
			y0,
			x1 - x0,
			y1 - y0
		]);
		flow([
			x0 + 12,
			y0 + 1,
			w - x0 - 26,
			y1 - y0 - 2
		], [reach(15.5, tint)]);
	} else {
		const shaped = picture !== "tiles";
		const cut = picture === "print" ? "torn" : picture === "fade" || picture === "ticket" || picture === "plaque" || picture === "tiles" ? null : picture;
		const deep = cut ? Math.min(depths[cut], cut === "scallops" ? 11 : 16) : 0;
		const stripe = 6;
		const [edge, back, facing] = route ? [
			y0,
			y1,
			1
		] : [
			y1,
			y0,
			-1
		];
		const sheet = (at, role) => shape(role, [
			...cut ? cutEdge(cut, x0, x1, at, facing, deep) : [[x0, at], [x1, at]],
			[x1, back],
			[x0, back]
		]);
		if (shaped) {
			sheet(edge, stripes(answer)[0]);
			sheet(edge + stripe * facing, ground);
		} else {
			const m = 14;
			const [ty, tb] = route ? [y0, h - m] : [y0, y1];
			shape(ground, rounded(x0 + 10, ty, w - m - x0 - 10, tb - ty, 18));
		}
		const lost = shaped ? stripe + deep : 0;
		const box = [
			x0 + (shaped ? 26 : 30),
			y0 + (route ? lost + 14 : 13),
			w - x0 - (shaped ? 26 : 30) - (shaped ? 28 : 34),
			0
		];
		box[3] = (route ? base : y1 - lost - 10) - box[1];
		const qr = route ? wide ? 104 : 128 : 74;
		const voice = look.voice === "hand" ? [
			scrawl(route ? 38 : 32, tint, spark(answer)),
			gap(4),
			phone(42, tint)
		] : look.voice === "button" ? [
			call(route ? 26 : 22, tint),
			gap(7),
			dial(route ? 38 : 33, {
				...button(answer),
				action: false
			})
		] : [call(route ? 27 : 23, tint), phone(route ? 46 : 42, tint)];
		flow(box, c.sender && !c.sender.site?.url ? [
			gap(0, 1),
			...voice,
			gap(c.sender?.site ? 14 : 0),
			code(qr, tint),
			gap(0, 1)
		] : [
			...voice,
			gap(10, 1),
			code(qr, tint)
		]);
	}
	return [...items, ...postcardBackPostalGuides(size, method)];
}

const typePlans = {
	stub: "ticket",
	sleeve: "ticket",
	ledger: "ticket",
	signal: "ticket",
	broadside: "poster",
	pennant: "poster",
	corner: "poster",
	field: "poster",
	frame: "framed",
	gallery: "framed",
	seal: "framed",
	crest: "framed",
	folio: "split",
	arc: "split",
	margin: "split",
	journal: "split",
	night: "sun",
	current: "sun",
	market: "sun",
	souvenir: "sun"
};
function fill(box, max, rows) {
	const [x, , w, h] = box;
	let size = max;
	const tall = () => rows(size).reduce((sum, row) => sum + row(1, x, w).h, 0) > h;
	while (size > 56 && tall()) size -= 4;
	flow(box, rows(size));
}
function typeCover(c, size) {
	const { designW, designH } = formatFor(size);
	const scale = designW === 504 ? 2 / 3 : 1;
	const w = designW / scale;
	const h = designH / scale;
	const b = bleed / scale;
	const [left, top, end, foot] = [
		-b,
		-b,
		w + b,
		h + b
	];
	const page = [
		left,
		top,
		w + 2 * b,
		h + 2 * b
	];
	const s = side(c, "f-", page, scale);
	const { items, bright, sealed, panel, shape, stroke, tilt } = s;
	const { rule, title, brand, lede, dial, seal, pitch, call, phone } = s;
	const bg = (ink) => panel(ink, page, "background");
	const center = "center";
	const body = scale === 1 ? 23 : 27;
	const strip = scale === 1 ? 80 : 104;
	const reply = scale === 1 ? [h - 106, 76] : [h - 128, 104];
	const lit = {
		pair: bright,
		icon: {
			fill: bright.on,
			on: bright.fill
		}
	};
	const dark = {
		pair: {
			fill: "ink",
			on: "paper"
		},
		icon: bright
	};
	const beams = (cx, cy, r, count) => trimmed(rays(cx, cy, r, count).flat(), page);
	switch (typePlans[c.layout]) {
		case "ticket": {
			bg("ink");
			shape(bright.fill, beams(w / 2, h / 2, w, 30), { opacity: .2 });
			const [tx, ty, tw, th] = [
				46,
				38,
				w - 92,
				h - 76
			];
			const tear = ty + th * .64;
			const middle = [w / 2, h / 2];
			const edge = [
				tx,
				ty,
				tw,
				th,
				tear,
				20,
				16
			];
			shape("paper", turned(ticket(...edge), ...middle, -1.2), { shadow: "lifted" });
			shape(bright.fill, turned(counterfoil(...edge), ...middle, -1.2));
			tilt(-1.2, middle, () => {
				panel("ink", [
					tx + 32,
					tear - .5,
					tw - 64,
					1
				], "perforation", 2);
				fill([
					tx + 44,
					ty + 24,
					tw - 88,
					tear - ty - 40
				], 150, (size) => [
					brand("ink", center),
					gap(4, 1),
					title(size, "ink", center),
					gap(6, 1),
					...lede(body, "ink", center, ", ")
				]);
				const inner = [
					tx + 44,
					tear + 14,
					tw - 88,
					ty + th - tear - 28
				];
				if (sealed) flow(inner, [dial(46, {
					...dark,
					align: center,
					action: true,
					ground: bright.on
				})]);
				else fill(inner, 124, (size) => [beside(stack(pitch(size, bright.on)), stack([call(27, bright.on), phone(44, bright.on)]), .42, 20)]);
			});
			break;
		}
		case "poster": {
			bg(bright.fill);
			shape(bright.on === "ink" ? "paper" : "ink", beams(left, h - 120, w * 1.3, 44), { opacity: .12 });
			const y = h - 72 - strip;
			const slab = (d) => [
				[left, y + 24 - d],
				[end, y - 24 - d],
				[end, foot],
				[left, foot]
			];
			shape("paper", slab(12));
			shape("ink", slab(0));
			const column = w - 72 - (sealed ? 0 : 184);
			flow([
				36,
				34,
				column,
				40
			], [brand(bright.on)]);
			fill([
				36,
				80,
				column,
				y - 24 - 80 - 10
			], 230, (size) => [s.poster(size, bright.on)]);
			flow([
				36,
				y + 34,
				w * .46,
				strip + 14
			], lede(body, "paper"));
			flow([
				w * .46 + 56,
				y + 14,
				w * .54 - 88,
				h - y - 38
			], [dial(38, {
				...lit,
				align: "right",
				action: true
			})]);
			if (!sealed) seal(w - 116, 122, 92, {
				cut: "burst",
				turn: 8,
				pair: dark.pair
			});
			break;
		}
		case "framed": {
			bg("ink");
			shape(bright.fill, beams(w / 2, h / 2, w, 36), { opacity: .22 });
			const low = scale !== 1 && !sealed;
			const [fx, fy, fw, fh] = low ? [
				34,
				24,
				w - 68,
				h - 137
			] : [
				34,
				34,
				w - 68,
				h - 104
			];
			shape("paper", plaque(fx, fy, fw, fh, 30), { shadow: "lifted" });
			const inner = plaque(fx + 13, fy + 13, fw - 26, fh - 26, 27);
			stroke("volt", [...inner, inner[0]], 2);
			const inset = sealed ? 58 : 196;
			const base = fy + fh - 52;
			const small = strip + 14;
			fill([
				fx + 46,
				fy + 34,
				fw - 92,
				base - small - fy - 40
			], 168, (size) => [
				brand("ink", center),
				gap(14, 1),
				title(size, "ink", center),
				gap(8, 1)
			]);
			flow([
				fx + inset,
				base - small,
				fw - inset * 2,
				small
			], [
				rule("volt", 3, 56, center),
				gap(8, .6),
				...lede(body, "ink", center, ", ")
			]);
			flow(low ? [
				fx,
				h - 102,
				fw - 200,
				84
			] : [
				fx,
				h - 108,
				fw - (sealed ? 0 : 150),
				78
			], [dial(38, {
				...lit,
				align: center,
				action: true
			})]);
			if (!sealed) seal(w - 126, h - 128, 96, { cut: "petals" });
			break;
		}
		case "split": {
			bg("ink");
			const x = w * .62;
			const panelAt = (d) => [
				...bow([x - 26 - d, top], [x + 26 - d, foot], 30),
				[end, foot],
				[end, top]
			];
			shape("stone", panelAt(22));
			shape("paper", panelAt(10));
			shape(bright.fill, panelAt(0));
			const cx = x + (w - x) / 2 + 6;
			fill([
				38,
				40,
				x - 100,
				h - 80
			], 158, (size) => [
				brand("paper"),
				gap(12, 1),
				title(size, "paper"),
				gap(14, .6),
				rule("stone", 4, 60),
				gap(14, .6),
				...lede(body, "paper")
			]);
			const r = Math.min((w - x) * .42, 150);
			const mid = h * .4;
			shape(bright.on, trimmed(band(cx, mid, r + 8, 2, 0, 360), page), { opacity: .5 });
			shape(bright.on, circle(cx, mid, r));
			fill([
				cx - r * .76,
				mid - r * .5,
				r * 1.52,
				r
			], 120, (size) => pitch(size, bright.fill));
			flow([
				x + 40,
				mid + r + 18,
				w - x - 66,
				h - mid - r - 44
			], sealed ? [phone(42, bright.on, center)] : [
				call(25, bright.on, center),
				gap(4),
				phone(42, bright.on, center)
			]);
			break;
		}
		case "sun": {
			bg("paper");
			const beam = (cx, cy) => shape("stone", beams(cx, cy, w * 1.1, 48), { opacity: .22 });
			const disc = (cx, cy, r) => {
				shape("ink", trimmed(circle(cx, cy, r + 20), page));
				shape("paper", trimmed(circle(cx, cy, r + 11), page));
				shape(bright.fill, trimmed(circle(cx, cy, r), page));
			};
			if (sealed) {
				const r = w * .56;
				const horizon = h - strip - 52;
				const cy = horizon - r;
				beam(w / 2, cy);
				disc(w / 2, cy, r);
				fill([
					w * .15,
					36,
					w * .7,
					horizon - 36 - 50
				], 168, (size) => [
					brand(bright.on, center),
					gap(6, 1),
					title(size, bright.on, center),
					gap(2, 1)
				]);
				flow([
					38,
					h - 30 - strip,
					w * .44,
					strip
				], lede(body, "ink"));
				flow([
					w * .5,
					reply[0],
					w * .5 - 34,
					reply[1]
				], [dial(40, {
					...dark,
					align: "right",
					action: true
				})]);
				break;
			}
			const r = Math.min(h * .33, w * .23, (reply[0] - 72) / 2);
			const [cx, cy] = [w - r - 34, r + 40];
			const column = cx - r - 20 - 38 - 14;
			beam(cx, cy);
			disc(cx, cy, r);
			flow([
				38,
				40,
				column,
				30
			], [brand("ink")]);
			fill([
				38,
				78,
				column,
				h - 78 - strip - 44
			], 150, (size) => [title(size, "ink")]);
			fill([
				cx - r * .8,
				cy - r * .55,
				r * 1.6,
				r * 1.1
			], 140, (size) => pitch(size, bright.on));
			flow([
				38,
				h - 30 - strip,
				w * .46,
				strip
			], lede(body, "ink"));
			flow([
				w * .5,
				reply[0],
				w * .5 - 34,
				reply[1]
			], [dial(40, {
				...dark,
				align: "right",
				action: true
			})]);
			break;
		}
	}
	return items;
}

function cover(c, size) {
	if (!c.photos) return typeCover(c, size);
	const { designW, designH } = formatFor(size);
	const scale = designW === 504 ? 2 / 3 : 1;
	const w = designW / scale;
	const h = designH / scale;
	const b = bleed / scale;
	const mid = w / 2;
	const [left, top, end, foot] = [
		-b,
		-b,
		w + b,
		h + b
	];
	const s = side(c, "f-", [
		left,
		top,
		w + 2 * b,
		h + 2 * b
	], scale);
	const { items, bright, sealed, panel, shape, stroke, fade, tilt, photo } = s;
	const { rule, title, brand, lede, dial, seal, pitch, scrawl, call, phone } = s;
	const bg = (ink) => panel(ink, [
		left,
		top,
		w + 2 * b,
		h + 2 * b
	], "background");
	const center = "center";
	const small = scale !== 1;
	const body = small ? 26 : 22;
	const onInk = {
		fill: bright.fill,
		on: bright.on
	};
	const inverse = {
		fill: bright.on,
		on: bright.fill
	};
	const accent = (color, align) => [...c.sender ? [gap(small ? 11 : 9)] : [], rule(color, 3, 44, align)];
	const lit = {
		pair: onInk,
		icon: inverse
	};
	switch (c.layout) {
		case "folio": {
			bg("paper");
			photo([
				322,
				top,
				end - 322,
				h + 2 * b
			]);
			const page = (d) => [
				[left, top],
				...bow([mid - 2 + d * .3, top], [mid - 40 + d * .3, foot], -(44 + d)),
				[left, foot]
			];
			shape("ash", page(26));
			shape("volt", page(12));
			shape("paper", page(0));
			flow([
				36,
				36,
				mid - 72,
				h - 70
			], [
				brand("ink"),
				...accent("volt"),
				gap(16, 1),
				title(70, "ink"),
				gap(16, .6),
				...lede(body, "ink"),
				gap(18, 1),
				dial(33)
			]);
			seal(mid + 82, h - 92, 74);
			break;
		}
		case "arc": {
			bg("ink");
			photo([
				26,
				26,
				366,
				foot - 26
			]);
			const arch = (d) => [
				[50 - d, foot],
				...arc(210, 210, 160 + d, 180, 360),
				[370 + d, foot]
			];
			shape("ink", [
				[left, foot],
				[left, top],
				[420, top],
				[420, foot],
				...arch(0).reverse()
			]);
			const hoop = (d, thick) => [...arch(d + thick), ...arch(d).reverse()];
			shape("volt", hoop(9, 9));
			shape("stone", hoop(22, 6));
			shape("ash", hoop(33, 3));
			flow([
				430,
				42,
				w - 462,
				h - 80
			], [
				brand("paper", center),
				...accent("stone", center),
				gap(16, 1),
				title(60, "paper", center),
				gap(16, .6),
				...lede(body, "paper", center),
				gap(18, 1),
				dial(31, {
					...lit,
					align: center
				})
			]);
			seal(78, 78, 64);
			break;
		}
		case "night":
			bg("ink");
			if (c.inset) photo([
				w - 440,
				46,
				394,
				h - 92
			]);
			else {
				photo([
					347,
					top,
					end - 347,
					h + 2 * b
				]);
				fade("ink", [
					346,
					top,
					290,
					h + 2 * b
				], "right");
			}
			panel("stone", [
				20,
				20,
				w - 40,
				h - 40
			], "outline", 1.4);
			shape("stone", sparkle(396, 82, 21));
			shape("ash", sparkle(426, 52, 10));
			flow([
				48,
				50,
				c.inset ? 396 : 372,
				h - 100
			], [
				brand("paper"),
				gap(14, 1),
				title(86, "paper"),
				gap(16, .6),
				...lede(24, "paper"),
				gap(20, 1),
				dial(36, lit)
			]);
			seal(w - 116, h - 116, 78);
			break;
		case "stub": {
			bg("ink");
			const x = w - 398;
			photo([
				left,
				top,
				x + b,
				h + 2 * b
			]);
			shape("ash", trimmed(rays(x + 190, h / 2, 700, 22).flat(), [
				x,
				top,
				end - x,
				h + 2 * b
			]), { opacity: .14 });
			panel("volt", [
				x,
				top,
				10,
				h + 2 * b
			]);
			const [tx, ty, tw, th] = [
				x - 58,
				30,
				424,
				h - 60
			];
			const tear = ty + th * .61;
			const middle = [tx + tw / 2, h / 2];
			shape("paper", turned(ticket(tx, ty, tw, th, tear, 15, 14), ...middle, -2.5), { shadow: "lifted" });
			shape(bright.fill, turned(counterfoil(tx, ty, tw, th, tear, 15, 14), ...middle, -2.5));
			tilt(-2.5, middle, () => {
				panel("ink", [
					tx + 24,
					tear - .5,
					tw - 48,
					1
				], "perforation", 2);
				flow([
					tx + 32,
					ty + 22,
					tw - 64,
					tear - ty - 38
				], [
					brand("ink", center),
					gap(10, 1),
					title(66, "ink", center),
					gap(12, 1),
					...lede(23, "ink", center)
				]);
				const inner = [
					tx + 28,
					tear + 16,
					tw - 56,
					ty + th - tear - 32
				];
				if (sealed) flow(inner, [dial(36, {
					align: center,
					action: true,
					icon: inverse,
					ground: bright.on
				})]);
				else flow(inner, [beside(stack(pitch(96, bright.on)), stack([call(24, bright.on), phone(36, bright.on)]), small ? .35 : .4, 14)]);
			});
			break;
		}
		case "broadside": {
			bg("ink");
			const y = h - 268;
			const bar = h - (small ? 63 : 58);
			photo([
				left,
				top,
				w + 2 * b,
				y + 66 + b
			]);
			const slab = (d) => [
				[left, y + 34 - d],
				[end, y - 22 - d],
				[end, foot],
				[left, foot]
			];
			shape("ash", slab(30));
			shape("volt", slab(18));
			shape("ink", slab(0));
			if (!sealed) {
				shape("ink", [
					[left, 28],
					[286, 28],
					[268, 78],
					[left, 78]
				]);
				flow([
					32,
					34,
					218,
					38
				], [brand("paper")]);
			}
			flow([
				32,
				y + 42,
				440,
				160
			], [s.poster(118, "paper")]);
			flow([
				500,
				y + 24,
				w - 532,
				172
			], lede(23, "paper"));
			shape(bright.fill, [
				[left, bar],
				[end, bar],
				[end, foot],
				[left, foot]
			]);
			flow([
				32,
				bar + 1,
				w - 64,
				45
			], [beside(sealed ? brand(bright.on) : call(25, bright.on), phone(36, bright.on, "right"), .5)]);
			seal(w - 106, 104, 82, {
				cut: "burst",
				turn: 8
			});
			break;
		}
		case "crest": {
			bg("paper");
			const y = h - 286;
			photo([
				left,
				top,
				w + 2 * b,
				y + 40 + b
			]);
			const water = (d, phase) => [
				...wave(left, end, y + d, 15, 1.5, phase),
				[end, foot],
				[left, foot]
			];
			shape("ash", water(-12, .1));
			shape("volt", water(2, .24));
			shape("paper", water(18, .38));
			shape("volt", ribbon(mid - 214, y - 14, 428, 46));
			shape("ink", rounded(mid - 176, y - 26, 352, 50, 4));
			flow([
				mid - 160,
				y - 21,
				320,
				40
			], [brand("paper", center)]);
			flow([
				31,
				y + 38,
				w - 62,
				h - y - 62
			], [
				title(74, "ink", center),
				gap(6, 1),
				...lede(25, "ink", center, ", "),
				gap(8, 1),
				dial(34, { align: center })
			]);
			seal(w - 108, 106, 90, { cut: "petals" });
			break;
		}
		case "signal": {
			bg("ink");
			const y = h - 98;
			photo([
				326,
				top,
				end - 326,
				y + b
			]);
			const arrow = (from, to) => {
				const edge = (d) => [
					[334 + d, top],
					[424 + d, y / 2],
					[334 + d, y]
				];
				return [...edge(to), ...edge(from).reverse()];
			};
			shape("ash", arrow(50, 58));
			shape("stone", arrow(28, 42));
			shape("volt", arrow(-4, 20));
			shape("ink", [
				[left, top],
				[334, top],
				[424, y / 2],
				[334, y],
				[left, y]
			]);
			flow([
				36,
				34,
				304,
				y - 60
			], [
				brand("paper"),
				gap(12, 1),
				title(68, "paper"),
				gap(14, .6),
				...lede(body, "paper"),
				gap(0, 1)
			]);
			panel("paper", [
				left,
				y,
				w + 2 * b,
				foot - y
			]);
			shape("volt", circle(66, y + 49, 30));
			s.handsetAt(66, y + 49, 32, "paper");
			flow([
				114,
				y + 8,
				w - 150,
				84
			], [beside(call(29, "ink"), phone(48, "ink", "right"), small ? .5 : .42)]);
			if (!sealed) seal(w - 98, 98, 76);
			break;
		}
		case "margin": {
			bg("paper");
			photo([
				left,
				top,
				w - 350 + b,
				h + 2 * b
			]);
			const x = w - 392;
			shape("volt", [
				...torn(x - 12, top, foot, 16, 11),
				[end, foot],
				[end, top]
			]);
			shape("paper", [
				...torn(x, top, foot, 16, 5),
				[end, foot],
				[end, top]
			], { shadow: "lifted" });
			flow([
				x + 40,
				44,
				w - x - 76,
				h - 88
			], [
				brand("ink"),
				gap(14, 1),
				title(76, "ink"),
				gap(6),
				s.flourish("volt", 170),
				gap(14, .5),
				...lede(23, "ink"),
				gap(18, 1),
				scrawl(36, "ink"),
				gap(4),
				phone(44, "ink")
			]);
			if (!sealed) seal(x - 62, h - 104, 76);
			break;
		}
		case "current": {
			bg("paper");
			const y = h - (small ? 280 : 256);
			photo([
				left,
				top,
				w + 2 * b,
				y + 52 + b
			]);
			const water = (d, phase) => [
				...wave(left, end, y + d, 20, .9, phase),
				[end, foot],
				[left, foot]
			];
			shape("ash", water(-18, 0));
			shape("volt", water(0, .09));
			shape("paper", water(22, .18));
			flow([
				36,
				y + 48,
				366,
				h - y - 76
			], [
				brand("ink"),
				gap(6, 1),
				title(70, "ink"),
				gap(0, 1)
			]);
			flow([
				430,
				y + 60,
				w - 464,
				h - y - 86
			], [
				...lede(22, "ink"),
				gap(12, 1),
				dial(31)
			]);
			seal(w - 108, y - 44, 78);
			break;
		}
		case "souvenir": {
			bg("ash");
			shape("paper", circle(212, h / 2, 322), { opacity: .55 });
			const spot = [204, h / 2];
			tilt(8, spot, () => photo([
				72,
				58,
				268,
				h - 128
			], {
				use: "letter",
				border: 13,
				id: "photo-2"
			}));
			tilt(-4, spot, () => photo([
				54,
				56,
				300,
				h - 112
			], { border: 13 }));
			shape("stone", turned([
				[156, 34],
				[262, 34],
				[262, 66],
				[156, 66]
			], 209, 50, -7), { opacity: .86 });
			flow([
				430,
				42,
				w - 464,
				h - 84
			], [
				brand("ink", center),
				gap(12, 1),
				title(66, "ink", center),
				gap(4),
				s.flourish("volt", 130, center),
				gap(14, .6),
				...lede(24, "ink", center),
				gap(18, 1),
				dial(33, {
					align: center,
					action: true
				})
			]);
			if (!sealed) seal(346, h - 92, 78, { cut: "petals" });
			break;
		}
		case "ledger": {
			bg("paper");
			const [m, g, r] = [
				24,
				12,
				22
			];
			const narrow = w < 800;
			const a = narrow ? 396 : 430;
			const row = 252;
			const low = h - m * 2 - g - row;
			const half = (a - g) / 2;
			const x = m + a + g;
			shape("ink", rounded(m, m, a, row, r));
			flow([
				m + 28,
				m + 22,
				a - 56,
				row - 42
			], [
				brand("paper"),
				gap(8, 1),
				title(66, "paper"),
				gap(12, 1),
				...lede(21, "paper")
			]);
			shape(bright.fill, rounded(m, m + row + g, half, low, r));
			flow([
				m + 16,
				m + row + g + 14,
				half - 32,
				low - 28
			], pitch(88, bright.on));
			photo([
				m + half + g,
				m + row + g,
				half,
				low
			], {
				use: "letter",
				radius: r,
				id: "photo-2"
			});
			photo([
				x,
				m,
				w - x - m,
				h - m * 2 - g - 104
			], { radius: r });
			shape("ash", rounded(x, h - m - 104, w - x - m, 104, r));
			if (!narrow) {
				shape("ink", circle(x + 58, h - m - 52, 32));
				s.handsetAt(x + 58, h - m - 52, 34, "paper");
			}
			const indent = narrow ? 22 : 108;
			flow([
				x + indent,
				h - m - (small ? 98 : 94),
				w - x - m - indent - (narrow ? 18 : 26),
				small ? 92 : 84
			], sealed ? [phone(50, "ink")] : [call(23, "ink"), phone(42, "ink")]);
			break;
		}
		case "gallery":
			bg("ink");
			if (c.inset) {
				photo([
					282,
					top,
					end - 282,
					h + 2 * b
				]);
				fade("ink", [
					281,
					top,
					220,
					h + 2 * b
				], "right");
				flow([
					36,
					40,
					280,
					h - 76
				], [
					brand("paper"),
					gap(14, 1),
					title(66, "paper"),
					gap(14, .6),
					...lede(body, "paper"),
					gap(18, 1),
					dial(31, lit)
				]);
			} else {
				const [y, x] = small ? [h - 222, 420] : [h - 170, 444];
				photo([
					left,
					top,
					w + 2 * b,
					h + 2 * b
				]);
				panel("ink", [
					left,
					y,
					w + 2 * b,
					h - y + b
				]);
				fade("ink", [
					left,
					y - 202,
					w + 2 * b,
					203
				], "up");
				flow([
					36,
					h - 212,
					x - 60,
					184
				], [
					brand("paper"),
					gap(4),
					title(76, "paper")
				]);
				panel("stone", [
					x,
					y + 2,
					1.4,
					h - y - 34
				]);
				flow([
					x + 24,
					y - 6,
					w - x - 58,
					h - y - 22
				], [
					...lede(21, "paper"),
					gap(12, .4),
					dial(29, lit)
				]);
			}
			seal(w - 102, 102, 76);
			break;
		case "sleeve": {
			bg("ink");
			photo([
				left,
				top,
				420 + b,
				h + 2 * b
			]);
			const [cx, cy, r] = [
				156,
				h / 2,
				232
			];
			shape("ink", withHole([
				[left, top],
				[430, top],
				[430, foot],
				[left, foot]
			], circle(cx, cy, r)));
			shape("volt", band(cx, cy, r, 13, -90, 90));
			shape("volt", band(cx, cy, r, 13, 90, 270));
			shape("stone", band(cx, cy, r + 24, 5, -90, 90));
			shape("stone", band(cx, cy, r + 24, 5, 90, 270));
			flow([
				444,
				40,
				w - 476,
				h - 78
			], [
				brand("paper"),
				gap(12, 1),
				title(62, "paper"),
				gap(14, .6),
				...lede(body, "paper"),
				gap(18, 1),
				dial(32, lit)
			]);
			seal(352, h - 88, 74);
			break;
		}
		case "frame": {
			bg("ink");
			const [lx, lw, lh] = [
				96,
				w - 192,
				250
			];
			const ly = h - 96 - lh;
			const shelf = h - 158;
			photo([
				left,
				top,
				w + 2 * b,
				shelf + b
			]);
			shape("volt", [
				[left, shelf],
				[end, shelf],
				[end, shelf + 10],
				[left, shelf + 10]
			]);
			shape("paper", plaque(lx, ly, lw, lh, 24), { shadow: "lifted" });
			const inner = plaque(lx + 11, ly + 11, lw - 22, lh - 22, 22);
			stroke("volt", [...inner, inner[0]], 1.6);
			flow([
				lx + 44,
				ly + 24,
				lw - 88,
				lh - 46
			], [
				brand("ink", center),
				gap(6, 1),
				title(70, "ink", center),
				gap(10, 1),
				...lede(22, "ink", center, ", ")
			]);
			flow(small ? [
				40,
				h - 84,
				w - 80,
				66
			] : [
				lx,
				h - 84,
				lw,
				66
			], [dial(sealed ? 36 : 31, {
				...lit,
				align: center
			})]);
			seal(w - 78, ly - 6, 68);
			break;
		}
		case "market": {
			bg("paper");
			const y = h - (small ? 252 : 206);
			photo([
				left,
				top,
				w + 2 * b,
				y + 24 + b
			]);
			shape("volt", [
				...scallops(left, end, y - 8, 43),
				[end, foot],
				[left, foot]
			]);
			shape("paper", [
				...scallops(left, end, y + 10, 43),
				[end, foot],
				[left, foot]
			]);
			flow([
				36,
				y + 26,
				372,
				h - y - 54
			], [
				brand("ink"),
				gap(8, 1),
				title(66, "ink"),
				gap(0, .6)
			]);
			flow([
				436,
				y + 28,
				w - 470,
				h - y - 56
			], [
				...lede(21, "ink"),
				gap(12, 1),
				dial(31)
			]);
			const [tx, ty, tw, th] = [
				w - 222,
				y - 178,
				160,
				196
			];
			const hook = [tx + tw / 2, ty + 22];
			stroke("paper", [
				[tx + tw / 2 - 24, ty - 60],
				hook,
				[tx + tw / 2 + 14, ty - 64]
			], 2);
			shape(bright.fill, turned(tag(tx, ty, tw, th), ...hook, 7), { shadow: "lifted" });
			tilt(7, hook, () => flow([
				tx + 14,
				ty + 42,
				tw - 28,
				th - 58
			], pitch(72, bright.on)));
			break;
		}
		case "pennant": {
			bg("ink");
			photo([
				left,
				top,
				w - 356 + b,
				h + 2 * b
			]);
			const slash = (from, to = 9999) => [
				[w - 390 - from, top],
				[Math.min(end, w - 390 - from + to), top],
				[Math.min(end, w - 480 - from + to), foot],
				[w - 480 - from, foot]
			];
			shape("ash", slash(66, 10));
			shape("stone", slash(48, 14));
			shape("volt", slash(26, 26));
			shape("ink", [
				[w - 390, top],
				[end, top],
				[end, foot],
				[w - 480, foot]
			]);
			flow([
				w - 368,
				40,
				334,
				h - 78
			], [
				brand("paper"),
				gap(14, 1),
				s.poster(116, "paper"),
				gap(14, .6),
				...lede(24, "paper"),
				gap(18, 1),
				dial(34, lit)
			]);
			seal(w - 500, h - 104, 84, {
				cut: "burst",
				turn: -8
			});
			break;
		}
		case "field": {
			bg("ash");
			const y = h - 232;
			photo([
				24,
				24,
				w - 48,
				y - 24
			], { radius: 26 });
			shape("paper", rounded(24, y - 46, 300, 60, 26));
			flow([
				46,
				y - 38,
				262,
				42
			], [brand("ink")]);
			flow([
				32,
				y + (small ? 13 : 16),
				w - 64,
				small ? 74 : 80
			], [title(76, "ink", "left", c.title.replace("\n", " "))]);
			const [ty, th] = small ? [h - 140, 118] : [h - 130, 106];
			shape("paper", rounded(24, ty, 404, th, 24));
			flow([
				46,
				ty + 10,
				360,
				th - 20
			], lede(22, "ink"));
			shape("ink", rounded(440, ty, w - 464, th, 24));
			flow([
				462,
				ty + 10,
				w - 508,
				th - 20
			], sealed ? [phone(40, "paper")] : [call(21, "paper"), phone(38, "paper")]);
			seal(w - 104, y - (small ? 78 : 46), 74);
			break;
		}
		case "seal": {
			bg("paper");
			photo([
				mid - 24,
				top,
				mid + 24 + b,
				h + 2 * b
			]);
			const lace = (d) => [
				[left, foot],
				...upright(scallops(-foot, -top, 0, 46)).map(([x, y]) => [mid + d + x, -y]),
				[left, top]
			];
			shape("volt", lace(12));
			shape("paper", lace(0));
			flow([
				34,
				40,
				mid - 66,
				h - 78
			], [
				brand("ink"),
				...accent("volt"),
				gap(14, 1),
				title(68, "ink"),
				gap(14, .6),
				...lede(body, "ink"),
				gap(18, 1),
				dial(33)
			]);
			seal(w - 118, h - 118, 96, { cut: "petals" });
			break;
		}
		case "corner": {
			bg("ink");
			photo([
				left,
				top,
				end - 160 + b,
				h + 2 * b
			]);
			const r = Math.max(516, h + 2 * b - 9);
			shape("ash", circle(end, foot, r + 34));
			shape("volt", circle(end, foot, r + 22));
			shape("ink", circle(end, foot, r));
			flow([
				small ? 442 : 452,
				104,
				w - (small ? 474 : 484),
				h - 138
			], [
				(k, x, room) => {
					const across = Math.min(room, 290);
					return brand("paper", "right")(k, x + room - across, across);
				},
				gap(10, 1),
				title(60, "paper", "right"),
				gap(14, .6),
				...lede(body, "paper", "right"),
				gap(18, 1),
				dial(32, {
					...lit,
					align: "right"
				})
			]);
			seal(254, h - 90, 74);
			break;
		}
		case "journal": {
			bg("paper");
			tilt(-3, [270, h / 2], () => photo([
				42,
				48,
				446,
				h - 112
			], { border: 14 }));
			tilt(5, [470, h - 130], () => photo([
				376,
				h - 214,
				188,
				166
			], {
				use: "letter",
				border: 10,
				id: "photo-2"
			}));
			const tape = (x, y, turn) => shape("stone", turned([
				[x, y],
				[x + 104, y],
				[x + 104, y + 30],
				[x, y + 30]
			], x + 52, y + 15, turn), { opacity: .84 });
			tape(208, 34, -5);
			tape(424, h - 232, 9);
			const x = 604;
			flow([
				x,
				40,
				w - x - 36,
				h - 80
			], [
				brand("ink"),
				gap(14, 1),
				title(72, "ink"),
				gap(6),
				s.flourish("volt", 150),
				gap(14, .5),
				...lede(23, "ink"),
				gap(18, 1),
				scrawl(35, "ink"),
				gap(4),
				phone(42, "ink")
			]);
			if (!sealed) seal(104, h - 98, 74, { cut: "petals" });
			break;
		}
	}
	return items;
}

export { cover, cutEdge, depths, dress, looks, replySide, typePlans };
