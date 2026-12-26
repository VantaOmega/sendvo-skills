// Describes each gallery layout in a few words: what its headline sits on, and how its lettering feels.

import { layout } from "./lettering.mjs";
import { editions } from "./layout-parts.mjs";
import { printedAt } from "./ground.mjs";
import { compose } from "./compose.mjs";

const SAMPLE = {
	uploadId: "sample",
	alt: "A sample"
};
const COLORS = {
	paper: "light",
	ink: "dark",
	volt: "the main color",
	ash: "a tint of the main color"
};
const FEEL = {
	Newsreader: "classic, bookish",
	Fraunces: "warm, soft",
	"Playfair Display": "elegant, upscale",
	Archivo: "bold, plain-spoken",
	"Barlow Condensed": "loud, tall capitals",
	"Space Grotesk": "modern, technical",
	"DM Sans": "friendly, rounded"
};
const letteringOf = (name) => FEEL[editions[name][1]];
function wordsOn(name, pictured) {
	const alone = groundOf(name, pictured, {});
	const withDeal = groundOf(name, pictured, { offer: { value: "$10 off" } });
	return alone === withDeal ? alone : `${alone}, or ${withDeal} beside an offer`;
}
function groundOf(name, pictured, more) {
	const photo = pictured && SAMPLE;
	const design = compose({
		size: "6x11",
		deliveryMethod: "targeted",
		colors: { primary: "#1F5B3A" },
		business: {
			name: "Sample",
			phone: "(555) 010-0100"
		},
		front: {
			layout: name,
			headline: "A sample headline",
			photo,
			...more
		},
		back: { photo }
	});
	const { nodes } = layout(design, "front", design.size);
	const title = nodes.findIndex(({ id }) => id === "f-title");
	const { x, y, w, h } = nodes[title].box;
	const ground = printedAt(nodes.slice(0, title), {
		x: x + w / 2,
		y: y + h / 2
	});
	return COLORS[ground?.kind === "shape" && (ground.fillRole || ground.colorRole) || ""] ?? "a photo";
}

export { letteringOf, wordsOn };
