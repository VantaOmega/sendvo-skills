// What a new draft of a Sendvo starter template holds, so a card can be planned before anyone
// reads the draft back. Values that differ between templates are unknown here, which only means
// the plan sets them again.

import { BriefError } from "./brief.mjs";
import { BACK_PHOTO, PHOTOS, SECOND_PHOTO, TEMPLATE_PHOTO, industryOf, isStarterPhoto, starterTemplate } from "./photos.mjs";
import { readFileSync } from "node:fs";

var starter_plans_default = JSON.parse(readFileSync(new URL("../data/starter-plans.json", import.meta.url), "utf8"));

const { shapes, sides, guides } = starter_plans_default;
const UNKNOWN = "?";
const count = (side) => sides[side].split(" ").length;
const held = ({ url, libraryAlt, back }) => ({
	[TEMPLATE_PHOTO]: {
		url,
		alt: libraryAlt
	},
	[SECOND_PHOTO]: {
		url: back.url,
		alt: back.libraryAlt
	},
	[BACK_PHOTO]: {
		url: back.url,
		alt: back.libraryAlt
	}
});
function elements(side, pictures) {
	return sides[side].split(" ").map((entry) => {
		const [id, shape] = entry.split(":");
		return {
			id,
			...shapes[Number(shape)],
			...pictures[id]
		};
	});
}
const showsBoth = ({ plan }) => sides[plan.front].includes(`${SECOND_PHOTO}:`);
function starterFor(card, named, business) {
	const side = (name) => card[name].elements.filter((element) => element.kind === "image" && !element.uploadId);
	const wanted = [...side("front"), ...side("back")];
	if (!wanted.every(({ url }) => isStarterPhoto(url))) return void 0;
	const size = ({ plan }) => count(plan.front) + count(plan.back);
	const fitting = PHOTOS.filter((photo) => {
		if (photo.size !== card.size || photo.method !== card.deliveryMethod) return false;
		const pictures = held(photo);
		return wanted.every(({ id, url }) => pictures[String(id)]?.url === url && (id !== "f-photo-2" || showsBoth(photo)));
	});
	const industry = business && industryOf(business.trade ?? business.name);
	const isKin = (photo) => Number(wanted.length === 0 && photo.industry === industry);
	fitting.sort((a, b) => isKin(b) - isKin(a) || size(a) - size(b));
	const best = fitting.find(({ templateId }) => templateId === named) ?? fitting[0];
	if (!best) throw new BriefError(`No ${card.size} ${card.deliveryMethod} starter template brings these pictures together.`);
	return best.templateId;
}
function newDraft(templateId) {
	const starter = starterTemplate(templateId);
	if (!starter) throw new BriefError(`"${templateId}" isn't a starter template this command knows, so it can't tell what the draft holds. Save the whole get_campaign_design answer and pass it with --draft instead of --campaign.`);
	const { size, method, plan } = starter;
	return {
		schemaVersion: 2,
		size,
		deliveryMethod: method,
		mode: "guided",
		treatment: "photo",
		paletteOverride: "?",
		front: { elements: elements(plan.front, held(starter)) },
		back: { elements: [...elements(plan.back, held(starter)), ...structuredClone(guides[`${size} ${method}`])] }
	};
}

export { newDraft, showsBoth, starterFor };
