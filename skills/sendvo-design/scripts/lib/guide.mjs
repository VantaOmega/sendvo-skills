// Outline drawings of a card: cut line, bleed, safe area and the parts mail needs.

import { BLEED_DESIGN_UNITS, formatFor, inkFreeZoneFor, noInkZoneSeverity, noInkZones, printDimensions } from "./design-rules.mjs";

const ZONE_NAMES = {
	address: "Address prints here. Keep empty",
	barcode: "Mail barcode prints here. Keep empty",
	indicia: "Postage",
	return: "Return address"
};
const tidy = (value) => Math.round(value * 100) / 100;
function sizeFacts(size, method) {
	const { designW, designH } = formatFor(size);
	const { printW, printH } = printDimensions(size);
	const { x, y, w, h } = inkFreeZoneFor(size, method);
	return {
		size,
		method,
		canvas: {
			width: designW,
			height: designH
		},
		trimIn: {
			width: designW / 84,
			height: designH / 84
		},
		artworkIn: {
			width: (designW + BLEED_DESIGN_UNITS * 2) / 84,
			height: (designH + BLEED_DESIGN_UNITS * 2) / 84
		},
		artworkPx: {
			width: printW,
			height: printH
		},
		panel: {
			x: tidy(x),
			y: tidy(y),
			w: tidy(w),
			h: tidy(h)
		},
		zones: noInkZones(size, "back", method).map((zone) => ({
			id: zone.id,
			mustStayEmpty: noInkZoneSeverity(zone.id) === "hard",
			x: tidy(zone.x),
			y: tidy(zone.y),
			w: tidy(zone.w),
			h: tidy(zone.h)
		}))
	};
}
const rect = (box, style) => `<rect x="${tidy(box.x)}" y="${tidy(box.y)}" width="${tidy(box.w)}" height="${tidy(box.h)}" ${style}/>`;
const words = (x, y, text, size, color, anchor = "middle") => `<text x="${tidy(x)}" y="${tidy(y)}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" fill="${color}" text-anchor="${anchor}">${text}</text>`;
function guideLines(size, method, side, sample = false) {
	const { canvas, zones } = sizeFacts(size, method);
	const { width: W, height: H } = canvas;
	const parts = [rect({
		x: 0,
		y: 0,
		w: W,
		h: H
	}, `fill="none" stroke="#E5007E" stroke-width="1.2"`), rect({
		x: BLEED_DESIGN_UNITS,
		y: BLEED_DESIGN_UNITS,
		w: W - BLEED_DESIGN_UNITS * 2,
		h: H - BLEED_DESIGN_UNITS * 2
	}, `fill="none" stroke-dasharray="6 4" stroke="#0091D5" stroke-width="1"`)];
	if (side === "back") for (const zone of zones) {
		const color = zone.mustStayEmpty ? "#D92D20" : "#B7791F";
		parts.push(rect(zone, `fill="${color}" fill-opacity="0.1" stroke="${color}" stroke-width="1"`));
		if (sample && !zone.mustStayEmpty) continue;
		parts.push(sample ? words(zone.x + 6, zone.y + 11, ZONE_NAMES[zone.id], 8, color, "start") : words(zone.x + zone.w / 2, zone.y + zone.h / 2 + 3, ZONE_NAMES[zone.id], 9, color));
	}
	return parts.join("");
}
function guideSvg(size, method, side) {
	const facts = sizeFacts(size, method);
	const { width: W, height: H } = facts.canvas;
	const page = {
		x: -BLEED_DESIGN_UNITS,
		y: -BLEED_DESIGN_UNITS,
		w: W + BLEED_DESIGN_UNITS * 2,
		h: H + BLEED_DESIGN_UNITS * 2
	};
	const middle = side === "front" ? W / 2 : facts.panel.x / 2;
	const top = side === "front" ? H / 2 - 24 : H / 2 + 20;
	const small = side === "front" ? 10.5 : Math.min(10.5, (facts.panel.x - 24) / 24);
	const note = (line, text, bold = false) => words(middle, top + line * 16, text, bold ? 15 : tidy(small), "#3A3F47");
	return [
		`<svg xmlns="http://www.w3.org/2000/svg" width="${facts.artworkPx.width}" height="${facts.artworkPx.height}" viewBox="${page.x} ${page.y} ${page.w} ${page.h}">`,
		`<title>Sendvo ${size} ${method} ${side} guide. Remove before exporting.</title>`,
		`<path fill-rule="evenodd" fill="#E5007E" fill-opacity="0.16" d="M${page.x} ${page.y}h${page.w}v${page.h}h${-page.w}zM0 0v${H}h${W}v${-H}z"/>`,
		guideLines(size, method, side),
		note(0, `${size} ${side}`, true),
		note(1.4, `Make the file ${facts.artworkPx.width} x ${facts.artworkPx.height} px`),
		note(2.4, `(${facts.artworkIn.width} x ${facts.artworkIn.height} in at 300 DPI)`),
		note(3.6, "Pink edge is cut off: run backgrounds through it"),
		note(4.6, "Words stay inside the blue dashes, 1/8 in"),
		note(5.6, "from the cut. 1/4 in is safer"),
		note(6.8, "Delete this layer before you export"),
		"</svg>"
	].join("\n");
}

export { guideLines, guideSvg, sizeFacts };
